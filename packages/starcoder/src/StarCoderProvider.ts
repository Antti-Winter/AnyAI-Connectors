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
 * FIM (Fill-in-the-Middle) special tokens for StarCoder/StarCoder2
 */
export const FIM_PREFIX = '<fim_prefix>';
export const FIM_SUFFIX = '<fim_suffix>';
export const FIM_MIDDLE = '<fim_middle>';

/**
 * Maximum context window size for StarCoder2 (16,384 tokens)
 */
export const MAX_CONTEXT_WINDOW = 16384;

/**
 * Default model identifier for StarCoder2 15B
 */
export const DEFAULT_MODEL = 'bigcode/starcoder2-15b';

/**
 * Default Hugging Face Inference API base URL
 */
export const DEFAULT_BASE_URL = 'https://api-inference.huggingface.co/models';

/**
 * Configuration specifically for StarCoder provider
 */
export interface StarCoderProviderConfig extends CodeGenProviderConfig {
  /** Hugging Face API key */
  apiKey: string;
  /** Model identifier (default: bigcode/starcoder2-15b) */
  model?: string;
  /** Maximum number of completions to generate */
  maxCompletions?: number;
  /** Request timeout in milliseconds */
  timeout?: number;
  /** Sampling temperature (0.0 - 1.0) */
  temperature?: number;
  /** Maximum number of new tokens to generate */
  maxTokens?: number;
  /** Base URL for the Hugging Face Inference API */
  baseURL?: string;
}

/**
 * StarCoder Provider
 * Implements ICodeGenProvider for StarCoder/StarCoder2 models via Hugging Face Inference API
 *
 * StarCoder2 is a base code generation model (not instruction-tuned).
 * It performs simple left-to-right code completion without instruction formatting.
 *
 * Features:
 * - Open-source BigCode model (3B, 7B, 15B parameters)
 * - Fill-in-the-Middle (FIM) support with special tokens
 * - 16,384 token context window (StarCoder2)
 * - Trained on 600+ programming languages from The Stack v2
 * - Multi-language code completion
 * - API access via Hugging Face Inference API
 * - No instruction format - pure code completion
 */
export class StarCoderProvider implements ICodeGenProvider {
  public readonly name = 'StarCoder';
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

  private config: StarCoderProviderConfig | null = null;

  /**
   * Configure the StarCoder provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: StarCoderProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for StarCoder provider',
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
    const starCoderConfig = config as StarCoderProviderConfig;
    return typeof starCoderConfig.apiKey === 'string' && starCoderConfig.apiKey.length > 0;
  }

  /**
   * Complete code based on the given request.
   * StarCoder uses simple left-to-right completion (base model, no instruction format).
   * Supports FIM (Fill-in-the-Middle) with special tokens.
   * @param request - Code completion request
   * @returns Promise that returns code completion response
   * @throws AIProviderError on API errors or when not configured
   */
  public async completeCode(request: CodeCompletionRequest): Promise<CodeCompletionResponse> {
    this.ensureConfigured();

    try {
      const prompt = this.buildCompletionPrompt(request);
      const model = this.config!.model || DEFAULT_MODEL;
      const baseURL = this.config!.baseURL || DEFAULT_BASE_URL;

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
            num_return_sequences: this.config!.maxCompletions || request.maxCompletions || 1,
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
            ? {
                start: request.cursor,
                end: request.cursor + (item.generated_text?.length || 0),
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
   * Review code and provide feedback.
   * StarCoder is a base completion model, so review is performed by generating
   * a structured analysis prompt and parsing the output.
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
        '# Analyzing the following code for issues and suggestions\n\n' +
        code +
        '\n\n' +
        '# Review Result (JSON):\n' +
        '{"issues": [{"severity": "';

      const model = this.config!.model || DEFAULT_MODEL;
      const baseURL = this.config!.baseURL || DEFAULT_BASE_URL;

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

      // Try to parse JSON from the response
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
        // Attempt to reconstruct the JSON since we primed it with the beginning
        const jsonString = '{"issues": [{"severity": "' + content;
        result = JSON.parse(jsonString);
      } catch {
        // If parsing fails, create a basic review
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
   * Explain what the code does.
   * StarCoder generates explanations by using a comment-based prompt
   * since it is a base model without instruction tuning.
   * @param code - Code to explain
   * @param language - Programming language
   * @returns Promise that returns explanation string
   * @throws AIProviderError on API errors or when not configured
   */
  public async explainCode(code: string, language: ProgrammingLanguage): Promise<string> {
    this.ensureConfigured();

    try {
      const prompt =
        '# ' + language + ' code:\n' + code + '\n\n' + '# Explanation of what this code does:\n# ';

      const model = this.config!.model || DEFAULT_MODEL;
      const baseURL = this.config!.baseURL || DEFAULT_BASE_URL;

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
      const model = this.config.model || DEFAULT_MODEL;
      const baseURL = this.config.baseURL || DEFAULT_BASE_URL;

      const response = await fetch(baseURL + '/' + model, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + this.config.apiKey,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(this.config.timeout || 30000),
        body: JSON.stringify({
          inputs: 'def hello():',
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
   * Build completion prompt from request.
   * Uses FIM tokens when fill-in-the-middle is requested.
   * Otherwise, uses simple left-to-right completion (no instruction tokens).
   * @param request - Code completion request
   * @returns Formatted prompt string
   */
  private buildCompletionPrompt(request: CodeCompletionRequest): string {
    const useFIM = this.shouldUseFIM(request);

    if (useFIM && request.cursor !== undefined) {
      // Fill-in-the-Middle: use StarCoder FIM tokens
      const prefix = request.code.substring(0, request.cursor);
      const suffix = request.code.substring(request.cursor);

      return FIM_PREFIX + prefix + FIM_SUFFIX + suffix + FIM_MIDDLE;
    }

    // Simple left-to-right completion (base model, no instruction format)
    const parts: string[] = [];

    if (request.context) {
      parts.push('# ' + request.context);
    }

    parts.push(request.code);

    return parts.join('\n');
  }

  /**
   * Determine if Fill-in-the-Middle mode should be used
   * @param request - Code completion request
   * @returns true if FIM should be used
   */
  private shouldUseFIM(request: CodeCompletionRequest): boolean {
    // Explicit flag takes precedence
    if (request.fillInMiddle !== undefined) {
      return request.fillInMiddle;
    }

    // Auto-detect: if cursor is provided and not at the end of the code
    if (request.cursor !== undefined && request.cursor < request.code.length) {
      return true;
    }

    return false;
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
