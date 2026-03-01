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
 * Configuration specifically for DeepSeek R1 Distill Qwen Coder provider
 */
export interface DeepSeekR1DistillQwenCoderProviderConfig extends CodeGenProviderConfig {
  /** API key for authenticating with the DeepSeek API */
  apiKey: string;
  /** Model identifier (default: deepseek-ai/DeepSeek-R1-Distill-Qwen-32B) */
  model?: string;
  /** Maximum number of completions to return */
  maxCompletions?: number;
  /** Request timeout in milliseconds */
  timeout?: number;
  /** Temperature for generation (0.0-2.0) */
  temperature?: number;
  /** Maximum number of tokens to generate */
  maxTokens?: number;
  /** Base URL for the API (default: https://api.deepseek.com/v1) */
  baseURL?: string;
}

/**
 * Response format for chat completion choices
 */
interface ChatCompletionChoice {
  index: number;
  message: {
    role: string;
    content: string;
  };
  finish_reason: string;
}

/**
 * Response format from the DeepSeek chat completions API
 */
interface ChatCompletionResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: ChatCompletionChoice[];
}

/**
 * DeepSeek R1 Distill Qwen Coder Provider
 * Implements ICodeGenProvider for DeepSeek R1 Distill Qwen model via OpenAI-compatible API
 *
 * Features:
 * - Reasoning-enhanced code generation with chain-of-thought (<think> tokens)
 * - Distilled from DeepSeek R1 into Qwen 32B architecture
 * - 128K context window
 * - OpenAI-compatible chat API format (messages array with role/content)
 * - NO FIM (Fill-in-the-Middle) support - this is a chat-based reasoning model
 * - Strips <think>...</think> reasoning blocks from final output
 * - Multi-language code support
 */
export class DeepSeekR1DistillQwenCoderProvider implements ICodeGenProvider {
  /** Provider name */
  public readonly name = 'DeepSeekR1DistillQwenCoder';
  /** Provider version */
  public readonly version = '1.0.0';
  /** Supported programming languages */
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

  private config: DeepSeekR1DistillQwenCoderProviderConfig | null = null;

  /**
   * Configure the DeepSeek R1 Distill Qwen Coder provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: DeepSeekR1DistillQwenCoderProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for DeepSeek R1 Distill Qwen Coder provider',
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
    const dsConfig = config as DeepSeekR1DistillQwenCoderProviderConfig;
    return typeof dsConfig.apiKey === 'string' && dsConfig.apiKey.length > 0;
  }

  /**
   * Complete code based on the given request.
   * This model does NOT support FIM (Fill-in-the-Middle).
   * Reasoning tokens (<think>...</think>) are stripped from the response.
   * @param request - Code completion request
   * @returns Promise that returns code completion response
   * @throws AIProviderError on API errors or when not configured
   */
  public async completeCode(request: CodeCompletionRequest): Promise<CodeCompletionResponse> {
    this.ensureConfigured();

    try {
      const prompt = this.buildCompletionPrompt(request);
      const model = this.config!.model || 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B';
      const baseURL = this.config!.baseURL || 'https://api.deepseek.com/v1';

      const messages = [
        {
          role: 'system',
          content:
            'You are DeepSeek R1 Distill Qwen Coder, a reasoning-enhanced code completion AI assistant. Complete the given ' +
            request.language +
            ' code naturally and accurately. Return ONLY the completion without explanations.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ];

      const body: Record<string, string | number | Array<{ role: string; content: string }>> = {
        model: model,
        max_tokens: this.config!.maxTokens || 1000,
        temperature: this.config!.temperature || 0.3,
        n: this.config!.maxCompletions || request.maxCompletions || 1,
      };
      body['messages'] = messages;

      const response = await fetch(baseURL + '/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + this.config!.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: this.config!.timeout ? AbortSignal.timeout(this.config!.timeout) : undefined,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new AIProviderError(
          (errorData as { error?: string }).error ||
            'HTTP ' + String(response.status) + ': ' + response.statusText,
          'API_ERROR',
          response.status,
          this.name
        );
      }

      const data = (await response.json()) as ChatCompletionResponse;

      if (!data.choices || !Array.isArray(data.choices)) {
        throw new AIProviderError(
          'Invalid API response format: missing choices array',
          'INVALID_RESPONSE',
          undefined,
          this.name
        );
      }

      const completions: CodeCompletion[] = data.choices.map((choice, index) => {
        const rawContent = choice.message.content || '';
        const cleanedContent = this.stripThinkTokens(rawContent);
        return {
          text: cleanedContent,
          score: 1.0 - index * 0.1,
          range: request.cursor
            ? {
                start: request.cursor,
                end: request.cursor + cleanedContent.length,
              }
            : undefined,
        };
      });

      return {
        completions,
        model: data.model || model,
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Review code and provide feedback.
   * Reasoning tokens (<think>...</think>) are stripped from the response.
   * @param code - Code to review
   * @param language - Programming language
   * @returns Promise that returns code review result
   * @throws AIProviderError on API errors or when not configured
   */
  public async reviewCode(code: string, language: ProgrammingLanguage): Promise<CodeReviewResult> {
    this.ensureConfigured();

    try {
      const model = this.config!.model || 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B';
      const baseURL = this.config!.baseURL || 'https://api.deepseek.com/v1';

      const systemContent =
        'You are DeepSeek R1 Distill Qwen Coder, a code review assistant. Review the given ' +
        language +
        ' code and provide:\n' +
        '1. Issues (errors, warnings, info) with severity, message, line, column\n' +
        '2. Suggestions for improvement with message, line, replacement\n' +
        '3. Overall score (0-10)\n' +
        '4. Brief summary\n\n' +
        'Respond in JSON format:\n' +
        '{\n' +
        '  "issues": [{"severity": "error|warning|info", "message": "...", "line": 1, "column": 5, "code": "..."}],\n' +
        '  "suggestions": [{"message": "...", "line": 1, "replacement": "..."}],\n' +
        '  "overallScore": 7.5,\n' +
        '  "summary": "..."\n' +
        '}';

      const userContent =
        'Review this ' + language + ' code:\n\n' + '```' + language + '\n' + code + '\n' + '```';

      const messages = [
        { role: 'system', content: systemContent },
        { role: 'user', content: userContent },
      ];

      const response = await fetch(baseURL + '/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + this.config!.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: model,
          max_tokens: 2000,
          temperature: 0.3,
          messages: messages,
        }),
        signal: this.config!.timeout ? AbortSignal.timeout(this.config!.timeout) : undefined,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new AIProviderError(
          (errorData as { error?: string }).error ||
            'HTTP ' + String(response.status) + ': ' + response.statusText,
          'API_ERROR',
          response.status,
          this.name
        );
      }

      const data = (await response.json()) as ChatCompletionResponse;
      const rawContent = data.choices[0]?.message.content || '{}';
      const content = this.stripThinkTokens(rawContent);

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
        result = JSON.parse(content) as typeof result;
      } catch {
        result = {
          issues: [],
          suggestions: [],
          overallScore: 5.0,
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
        overallScore: result.overallScore || 5.0,
        summary: result.summary || 'Code review completed.',
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Explain what the code does.
   * Reasoning tokens (<think>...</think>) are stripped from the response.
   * @param code - Code to explain
   * @param language - Programming language
   * @returns Promise that returns explanation string
   * @throws AIProviderError on API errors or when not configured
   */
  public async explainCode(code: string, language: ProgrammingLanguage): Promise<string> {
    this.ensureConfigured();

    try {
      const model = this.config!.model || 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B';
      const baseURL = this.config!.baseURL || 'https://api.deepseek.com/v1';

      const systemContent =
        'You are DeepSeek R1 Distill Qwen Coder, an AI code explanation assistant. Explain the given ' +
        language +
        ' code in clear, concise terms. Cover what it does, how it works, and any important details.';

      const userContent =
        'Explain this ' + language + ' code:\n\n' + '```' + language + '\n' + code + '\n' + '```';

      const messages = [
        { role: 'system', content: systemContent },
        { role: 'user', content: userContent },
      ];

      const response = await fetch(baseURL + '/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + this.config!.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: model,
          max_tokens: 1500,
          temperature: 0.5,
          messages: messages,
        }),
        signal: this.config!.timeout ? AbortSignal.timeout(this.config!.timeout) : undefined,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new AIProviderError(
          (errorData as { error?: string }).error ||
            'HTTP ' + String(response.status) + ': ' + response.statusText,
          'API_ERROR',
          response.status,
          this.name
        );
      }

      const data = (await response.json()) as ChatCompletionResponse;
      const rawContent = data.choices[0]?.message.content || '';
      const content = this.stripThinkTokens(rawContent);

      return content || 'Unable to explain code.';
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
      const model = this.config.model || 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B';
      const baseURL = this.config.baseURL || 'https://api.deepseek.com/v1';

      const response = await fetch(baseURL + '/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + this.config.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: model,
          max_tokens: 10,
          messages: [
            {
              role: 'user',
              content: 'test',
            },
          ],
        }),
        signal: this.config.timeout ? AbortSignal.timeout(this.config.timeout) : undefined,
      });

      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Strip <think>...</think> reasoning blocks from the response content.
   * DeepSeek R1 Distill models include reasoning tokens wrapped in think tags.
   * These should be removed from the final output to the user.
   * @param content - Raw response content that may contain think tokens
   * @returns Cleaned content with think blocks removed
   */
  public stripThinkTokens(content: string): string {
    // Remove all <think>...</think> blocks including multiline content
    const stripped = content.replace(/<think>[\s\S]*?<\/think>/g, '');
    return stripped.trim();
  }

  /**
   * Get the default base URL for the DeepSeek API
   * @returns The default base URL string
   */
  public getDefaultBaseURL(): string {
    return 'https://api.deepseek.com/v1';
  }

  /**
   * Get the default model identifier
   * @returns The default model identifier string
   */
  public getDefaultModel(): string {
    return 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B';
  }

  /**
   * Get the context window size in tokens
   * @returns Context window size (128K tokens)
   */
  public getContextWindowSize(): number {
    return 128000;
  }

  /**
   * Check if this provider supports Fill-in-the-Middle (FIM)
   * @returns false - this is a chat-based reasoning model without FIM support
   */
  public supportsFIM(): boolean {
    return false;
  }

  /**
   * Build completion prompt from request
   * @param request - Code completion request
   * @returns Formatted prompt string
   */
  private buildCompletionPrompt(request: CodeCompletionRequest): string {
    const parts: string[] = [];

    if (request.context) {
      parts.push('Context: ' + request.context + '\n');
    }

    parts.push('Complete the following ' + request.language + ' code:');
    parts.push('\n```' + request.language);
    parts.push(request.code);
    parts.push('```');

    if (request.cursor !== undefined) {
      parts.push('\nCursor position: ' + String(request.cursor));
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
   * Handle errors from API calls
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
