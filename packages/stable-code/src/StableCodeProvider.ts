import type {
  ICodeGenProvider,
  CodeGenProviderConfig,
  CodeCompletionRequest,
  CodeCompletionResponse,
  CodeReviewResult,
  ProgrammingLanguage,
  CodeCompletion,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Configuration specifically for Stable Code base provider
 */
export interface StableCodeProviderConfig extends CodeGenProviderConfig {
  /** Hugging Face API key (required) */
  apiKey: string;
  /** Model ID on Hugging Face (default: stabilityai/stable-code-3b) */
  model?: string;
  /** Maximum number of completions to return */
  maxCompletions?: number;
  /** Request timeout in milliseconds */
  timeout?: number;
  /** Sampling temperature (0.0-1.0) */
  temperature?: number;
  /** Maximum tokens to generate */
  maxTokens?: number;
  /** Custom base URL for the API endpoint */
  baseURL?: string;
}

/**
 * Stable Code 3B Base Provider
 * Implements ICodeGenProvider for Stable Code base model (via Hugging Face Inference API)
 *
 * Features:
 * - 2.7B parameter base code completion model by Stability AI
 * - Fill-in-the-Middle (FIM) support with StarCoder-compatible tokens
 * - 16,384 token context window
 * - Simple left-to-right completion (no instruction tuning)
 * - Multi-language support (18 languages)
 * - Designed for edge/laptop deployment
 * - API Access: Hugging Face Inference API
 */
export class StableCodeProvider implements ICodeGenProvider {
  public readonly name = 'StableCode';
  public readonly version = '1.0.0';
  public readonly supportedLanguages: readonly ProgrammingLanguage[] = [
    'typescript',
    'javascript',
    'python',
    'java',
    'csharp',
    'go',
    'rust',
    'cpp',
    'c',
    'ruby',
    'php',
    'swift',
    'kotlin',
  ] as const;

  private config: StableCodeProviderConfig | null = null;

  /**
   * Configure the Stable Code provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: StableCodeProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for StableCode provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }
    this.config = { ...config };
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: CodeGenProviderConfig): boolean {
    const stableConfig = config as StableCodeProviderConfig;
    return typeof stableConfig.apiKey === 'string' && stableConfig.apiKey.length > 0;
  }

  /**
   * Complete code based on the given request
   * @param request - Code completion request
   * @returns Promise that returns code completion response
   * @throws AIProviderError on API errors or when not configured
   */
  public async completeCode(request: CodeCompletionRequest): Promise<CodeCompletionResponse> {
    this.ensureConfigured();

    try {
      const useFIM = this.shouldUseFIM(request);
      const prompt = useFIM ? this.buildFIMPrompt(request) : this.buildCompletionPrompt(request);
      const model = this.config!.model || 'stabilityai/stable-code-3b';
      const baseURL = this.config!.baseURL || 'https://api-inference.huggingface.co/models';

      const response = await fetch(baseURL + '/' + model, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + this.config!.apiKey,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(this.config!.timeout || 30000),
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            max_new_tokens: this.config!.maxTokens || 512,
            temperature: this.config!.temperature || 0.2,
            return_full_text: false,
            num_return_sequences: request.maxCompletions || this.config!.maxCompletions || 1,
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new AIProviderError(
          (errorData as { error?: string }).error ||
            'HTTP ' + response.status + ': ' + response.statusText,
          'API_ERROR',
          response.status,
          this.name
        );
      }

      const data = await response.json();
      if (!Array.isArray(data)) {
        throw new AIProviderError(
          'Invalid API response format',
          'INVALID_RESPONSE',
          undefined,
          this.name
        );
      }

      const completions: CodeCompletion[] = data.map(
        (item: { generated_text?: string }, index: number) => ({
          text: item.generated_text || '',
          score: 1.0 - index * 0.1,
          range: request.cursor
            ? { start: request.cursor, end: request.cursor + (item.generated_text?.length || 0) }
            : undefined,
        })
      );

      return { completions, model };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Review code and provide feedback
   * @param code - Code to review
   * @param language - Programming language
   * @returns Promise that returns code review result
   */
  public async reviewCode(code: string, language: ProgrammingLanguage): Promise<CodeReviewResult> {
    this.ensureConfigured();

    try {
      const prompt =
        '# Code Review for ' +
        language +
        ' code\n# Review the following code:\n\n' +
        code +
        '\n\n# Review Result (JSON):\n';

      const model = this.config!.model || 'stabilityai/stable-code-3b';
      const baseURL = this.config!.baseURL || 'https://api-inference.huggingface.co/models';

      const response = await fetch(baseURL + '/' + model, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + this.config!.apiKey,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(this.config!.timeout || 30000),
        body: JSON.stringify({
          inputs: prompt,
          parameters: { max_new_tokens: 1024, temperature: 0.3, return_full_text: false },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new AIProviderError(
          (errorData as { error?: string }).error ||
            'HTTP ' + response.status + ': ' + response.statusText,
          'API_ERROR',
          response.status,
          this.name
        );
      }

      const data = await response.json();
      const content = Array.isArray(data) ? data[0]?.generated_text : '';

      let result: {
        issues?: Array<{
          severity?: string;
          message?: string;
          line?: number;
          column?: number;
          code?: string;
        }>;
        suggestions?: Array<{ message?: string; line?: number; replacement?: string }>;
        overallScore?: number;
        summary?: string;
      };

      try {
        result = JSON.parse(content);
      } catch {
        result = {
          issues: [],
          suggestions: [],
          overallScore: 7.0,
          summary: content || 'Code review completed.',
        };
      }

      return {
        issues: (result.issues || []).map((issue) => ({
          severity: (issue.severity as 'error' | 'warning' | 'info') || 'info',
          message: issue.message || '',
          line: issue.line,
          column: issue.column,
          code: issue.code,
        })),
        suggestions: (result.suggestions || []).map((s) => ({
          message: s.message || '',
          line: s.line,
          replacement: s.replacement,
        })),
        overallScore: result.overallScore || 7.0,
        summary: result.summary || 'Code review completed.',
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Explain what the code does
   * @param code - Code to explain
   * @param language - Programming language
   * @returns Promise that returns explanation string
   */
  public async explainCode(code: string, language: ProgrammingLanguage): Promise<string> {
    this.ensureConfigured();

    try {
      const prompt = '# Explain this ' + language + ' code\n\n' + code + '\n\n# Explanation:\n# ';
      const model = this.config!.model || 'stabilityai/stable-code-3b';
      const baseURL = this.config!.baseURL || 'https://api-inference.huggingface.co/models';

      const response = await fetch(baseURL + '/' + model, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + this.config!.apiKey,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(this.config!.timeout || 30000),
        body: JSON.stringify({
          inputs: prompt,
          parameters: { max_new_tokens: 512, temperature: 0.5, return_full_text: false },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new AIProviderError(
          (errorData as { error?: string }).error ||
            'HTTP ' + response.status + ': ' + response.statusText,
          'API_ERROR',
          response.status,
          this.name
        );
      }

      const data = await response.json();
      const explanation = Array.isArray(data) ? data[0]?.generated_text : '';
      return explanation || 'Unable to explain code.';
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Check provider health
   * @returns Promise that returns true if healthy
   */
  public async healthCheck(): Promise<boolean> {
    if (!this.config) return false;
    try {
      const model = this.config.model || 'stabilityai/stable-code-3b';
      const baseURL = this.config.baseURL || 'https://api-inference.huggingface.co/models';
      const response = await fetch(baseURL + '/' + model, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + this.config.apiKey,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(this.config.timeout || 30000),
        body: JSON.stringify({ inputs: 'test', parameters: { max_new_tokens: 10 } }),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  private shouldUseFIM(request: CodeCompletionRequest): boolean {
    if (request.fillInMiddle) return true;
    if (request.cursor !== undefined && request.cursor < request.code.length) return true;
    return false;
  }

  private buildFIMPrompt(request: CodeCompletionRequest): string {
    const cursor = request.cursor || 0;
    const prefix = request.code.substring(0, cursor);
    const suffix = request.code.substring(cursor);
    return '<fim_prefix>' + prefix + '<fim_suffix>' + suffix + '<fim_middle>';
  }

  private buildCompletionPrompt(request: CodeCompletionRequest): string {
    const parts: string[] = [];
    if (request.context) {
      parts.push('# ' + request.context);
    }
    parts.push(request.code);
    return parts.join('\n');
  }

  private ensureConfigured(): void {
    if (!this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }
  }

  private handleError(error: Error | AIProviderError): AIProviderError {
    if (error instanceof AIProviderError) return error;
    return new AIProviderError(error.message, 'UNKNOWN_ERROR', undefined, this.name);
  }
}
