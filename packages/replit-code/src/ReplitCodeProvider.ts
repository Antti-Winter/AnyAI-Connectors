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
 * Configuration specifically for Replit Code provider
 */
export interface ReplitCodeProviderConfig extends CodeGenProviderConfig {
  /** Hugging Face API key (required) */
  apiKey: string;
  /** Model ID on Hugging Face (default: replit/replit-code-v1_5-3b) */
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
 * Replit Code v1.5 3B Provider
 * Implements ICodeGenProvider for Replit Code API (via Hugging Face Inference API)
 *
 * Features:
 * - 3.3B parameter code completion model by Replit
 * - MPT architecture with Grouped Query Attention (GQA) and ALiBi positional embeddings
 * - 30 programming language support (v1.5)
 * - 4,096 token context window
 * - Simple left-to-right completion (no instruction tuning, no FIM)
 * - Trained on 1T tokens from diverse code sources
 * - Apache-2.0 license for commercial use
 * - Designed for fast inference on consumer hardware
 * - API Access: Hugging Face Inference API
 */
export class ReplitCodeProvider implements ICodeGenProvider {
  public readonly name = 'ReplitCode';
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

  private config: ReplitCodeProviderConfig | null = null;

  /**
   * Configure the Replit Code provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: ReplitCodeProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for ReplitCode provider',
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
    const replitConfig = config as ReplitCodeProviderConfig;
    return typeof replitConfig.apiKey === 'string' && replitConfig.apiKey.length > 0;
  }

  /**
   * Complete code based on the given request
   * Replit Code uses simple left-to-right completion (no instruction tuning or FIM)
   * @param request - Code completion request
   * @returns Promise that returns code completion response
   * @throws AIProviderError on API errors or when not configured
   */
  public async completeCode(request: CodeCompletionRequest): Promise<CodeCompletionResponse> {
    this.ensureConfigured();

    try {
      const prompt = this.buildCompletionPrompt(request);
      const model = this.config!.model || 'replit/replit-code-v1_5-3b';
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
            top_p: 0.95,
            top_k: 4,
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

      const cursorPos = request.cursor;
      const completions: CodeCompletion[] = data.map(
        (item: { generated_text?: string }, index: number) => ({
          text: item.generated_text || '',
          score: 1.0 - index * 0.1,
          range:
            cursorPos !== undefined
              ? {
                  start: cursorPos,
                  end: cursorPos + (item.generated_text?.length || 0),
                }
              : undefined,
        })
      );

      return {
        completions,
        model,
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Review code and provide feedback
   * Uses completion-style prompting since Replit Code is not instruction-tuned
   * @param code - Code to review
   * @param language - Programming language
   * @returns Promise that returns code review result
   * @throws AIProviderError on API errors or when not configured
   */
  public async reviewCode(code: string, language: ProgrammingLanguage): Promise<CodeReviewResult> {
    this.ensureConfigured();

    try {
      const prompt =
        '# Code Review for ' +
        language +
        ' code\n' +
        '# Review the following code and provide feedback\n\n' +
        code +
        '\n\n' +
        '# Review Result (JSON format):\n' +
        '# {"issues": [{"severity": "error|warning|info", "message": "...", "line": 1}],\n' +
        '#  "suggestions": [{"message": "...", "line": 1, "replacement": "..."}],\n' +
        '#  "overallScore": 7.5, "summary": "..."}\n';

      const model = this.config!.model || 'replit/replit-code-v1_5-3b';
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
            max_new_tokens: 1024,
            temperature: 0.3,
            top_p: 0.95,
            top_k: 4,
            return_full_text: false,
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
      const content = Array.isArray(data) ? data[0]?.generated_text : '';

      let result: {
        issues?: Array<{
          severity?: string;
          message?: string;
          line?: number;
          column?: number;
          code?: string;
        }>;
        suggestions?: Array<{
          message?: string;
          line?: number;
          replacement?: string;
        }>;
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
        suggestions: (result.suggestions || []).map((suggestion) => ({
          message: suggestion.message || '',
          line: suggestion.line,
          replacement: suggestion.replacement,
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
   * Uses completion-style prompting since Replit Code is not instruction-tuned
   * @param code - Code to explain
   * @param language - Programming language
   * @returns Promise that returns explanation string
   * @throws AIProviderError on API errors or when not configured
   */
  public async explainCode(code: string, language: ProgrammingLanguage): Promise<string> {
    this.ensureConfigured();

    try {
      const prompt =
        '# Explain this ' + language + ' code\n\n' + code + '\n\n' + '# Explanation:\n# ';

      const model = this.config!.model || 'replit/replit-code-v1_5-3b';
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
            max_new_tokens: 512,
            temperature: 0.5,
            top_p: 0.95,
            top_k: 4,
            return_full_text: false,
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
    if (!this.config) {
      return false;
    }

    try {
      const model = this.config.model || 'replit/replit-code-v1_5-3b';
      const baseURL = this.config.baseURL || 'https://api-inference.huggingface.co/models';

      const response = await fetch(baseURL + '/' + model, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + this.config.apiKey,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(this.config.timeout || 30000),
        body: JSON.stringify({
          inputs: 'test',
          parameters: {
            max_new_tokens: 10,
          },
        }),
      });

      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Build completion prompt for Replit Code
   * Replit Code uses simple left-to-right completion (no instruction format)
   * When cursor is provided, uses code up to cursor as prefix
   * @param request - Code completion request
   * @returns Formatted prompt string
   */
  private buildCompletionPrompt(request: CodeCompletionRequest): string {
    const parts: string[] = [];

    if (request.context) {
      parts.push('# ' + request.context);
    }

    if (request.cursor !== undefined && request.cursor < request.code.length) {
      parts.push(request.code.substring(0, request.cursor));
    } else {
      parts.push(request.code);
    }

    return parts.join('\n');
  }

  /**
   * Ensure provider is configured
   * @throws AIProviderError if not configured
   */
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

  /**
   * Handle errors from API
   * @param error - Error object
   * @returns AIProviderError
   */
  private handleError(error: Error | AIProviderError): AIProviderError {
    if (error instanceof AIProviderError) {
      return error;
    }

    return new AIProviderError(error.message, 'UNKNOWN_ERROR', undefined, this.name);
  }
}
