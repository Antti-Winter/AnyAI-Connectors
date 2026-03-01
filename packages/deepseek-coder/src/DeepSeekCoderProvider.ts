import OpenAI from 'openai';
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
 * Configuration specifically for DeepSeek Coder provider
 */
export interface DeepSeekCoderProviderConfig extends CodeGenProviderConfig {
  apiKey: string;
  model?: string;
  maxCompletions?: number;
  timeout?: number;
  temperature?: number;
  topP?: number;
  enableCaching?: boolean;
  useOffPeakPricing?: boolean;
}

/**
 * DeepSeek Coder Provider
 * Implements ICodeGenProvider for DeepSeek Coder API
 * Uses OpenAI-compatible API at https://api.deepseek.com
 *
 * Features:
 * - Ultra-low cost ($0.07/M cache hit, $0.27/M input, $1.10/M output)
 * - 128K context window
 * - Dual-mode: deepseek-chat (non-thinking) and deepseek-reasoner (thinking)
 * - FIM (Fill-in-the-Middle) support
 * - Context caching (10x cost reduction)
 * - Off-peak discounts (50-75% during 16:30-00:30 UTC)
 * - OpenAI-compatible API
 * - Function calling and JSON output
 * - Multi-language code support
 */
export class DeepSeekCoderProvider implements ICodeGenProvider {
  public readonly name = 'DeepSeek Coder';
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

  private client: OpenAI | null = null;
  private config: DeepSeekCoderProviderConfig | null = null;

  /**
   * Configure the DeepSeek Coder provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: DeepSeekCoderProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for DeepSeek Coder provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...config };
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: 'https://api.deepseek.com',
      timeout: config.timeout,
    });
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: CodeGenProviderConfig): boolean {
    const deepseekConfig = config as DeepSeekCoderProviderConfig;
    return typeof deepseekConfig.apiKey === 'string' && deepseekConfig.apiKey.length > 0;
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
      // Determine if FIM mode should be used
      const useFIM = this.shouldUseFIM(request);
      const prompt = this.buildCompletionPrompt(request, useFIM);

      // Build messages for API call
      const messages = [];

      // System message
      messages.push({
        role: 'system',
        content: useFIM
          ? `You are DeepSeek Coder with Fill-in-the-Middle support. Complete the code at the cursor position, considering both prefix and suffix context. Return ONLY the completion without explanations.`
          : `You are DeepSeek Coder, a code completion AI assistant. Complete the given ${request.language} code naturally and accurately. Return ONLY the completion without explanations.`,
      });

      // User message with prompt
      messages.push({
        role: 'user',
        content: prompt,
      });

      // Prepare API request parameters
      const apiParams: Record<string, unknown> = {
        model: this.config!.model || 'deepseek-chat',
        max_tokens: 1000,
        temperature: this.config!.temperature || 0.3,
        top_p: this.config!.topP,
        n: this.config!.maxCompletions || request.maxCompletions || 1,
        messages,
      };

      // Add tools if provided (function calling)
      if (request.tools && request.tools.length > 0) {
        apiParams['tools'] = request.tools.map((tool) => ({
          type: 'function',
          function: {
            name: tool.name,
            description: tool.description,
            parameters: tool.inputSchema,
          },
        }));
      }

      const response = await this.client!.chat.completions.create(apiParams as never);

      const completions: CodeCompletion[] = response.choices.map((choice, index) => ({
        text: choice.message.content || '',
        score: 1.0 - index * 0.1, // Assign decreasing scores
        range: request.cursor
          ? {
              start: request.cursor,
              end: request.cursor + (choice.message.content?.length || 0),
            }
          : undefined,
      }));

      return {
        completions,
        model: response.model,
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Review code and provide feedback
   * @param code - Code to review
   * @param language - Programming language
   * @returns Promise that returns code review result
   * @throws AIProviderError on API errors or when not configured
   */
  public async reviewCode(code: string, language: ProgrammingLanguage): Promise<CodeReviewResult> {
    this.ensureConfigured();

    try {
      const response = await this.client!.chat.completions.create({
        model: this.config!.model || 'deepseek-chat',
        max_tokens: 2000,
        temperature: 0.3,
        messages: [
          {
            role: 'system',
            content: `You are DeepSeek Coder, a code review assistant. Review the given ${language} code and provide:
1. Issues (errors, warnings, info) with severity, message, line, column
2. Suggestions for improvement with message, line, replacement
3. Overall score (0-10)
4. Brief summary

Respond in JSON format:
{
  "issues": [{"severity": "error|warning|info", "message": "...", "line": 1, "column": 5, "code": "..."}],
  "suggestions": [{"message": "...", "line": 1, "replacement": "..."}],
  "overallScore": 7.5,
  "summary": "..."
}`,
          },
          {
            role: 'user',
            content: `Review this ${language} code:\n\n\`\`\`${language}\n${code}\n\`\`\``,
          },
        ],
        response_format: { type: 'json_object' },
      });

      const content = response.choices[0]?.message.content || '{}';
      const result = JSON.parse(content) as {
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
   * Explain what the code does
   * @param code - Code to explain
   * @param language - Programming language
   * @returns Promise that returns explanation string
   * @throws AIProviderError on API errors or when not configured
   */
  public async explainCode(code: string, language: ProgrammingLanguage): Promise<string> {
    this.ensureConfigured();

    try {
      const response = await this.client!.chat.completions.create({
        model: this.config!.model || 'deepseek-chat',
        max_tokens: 1500,
        temperature: 0.5,
        messages: [
          {
            role: 'system',
            content: `You are DeepSeek Coder, an AI code explanation assistant. Explain the given ${language} code in clear, concise terms. Cover what it does, how it works, and any important details.`,
          },
          {
            role: 'user',
            content: `Explain this ${language} code:\n\n\`\`\`${language}\n${code}\n\`\`\``,
          },
        ],
      });

      return response.choices[0]?.message.content || 'Unable to explain code.';
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Check provider health
   * @returns Promise that returns true if healthy
   */
  public async healthCheck(): Promise<boolean> {
    if (!this.client || !this.config) {
      return false;
    }

    try {
      await this.client.chat.completions.create({
        model: this.config.model || 'deepseek-chat',
        max_tokens: 10,
        messages: [
          {
            role: 'user',
            content: 'test',
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Check if current time is in off-peak pricing window
   * Off-peak hours: 16:30-00:30 UTC (50-75% discount)
   * @returns true if currently in off-peak hours
   */
  public isOffPeakTime(): boolean {
    const now = new Date();
    const utcHours = now.getUTCHours();
    const utcMinutes = now.getUTCMinutes();
    const totalMinutes = utcHours * 60 + utcMinutes;

    // Off-peak: 16:30 (990 minutes) to 00:30 (30 minutes)
    const offPeakStart = 16 * 60 + 30; // 990 minutes
    const offPeakEnd = 0 * 60 + 30; // 30 minutes

    // Handle time range that crosses midnight
    return totalMinutes >= offPeakStart || totalMinutes < offPeakEnd;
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
   * Build completion prompt from request
   * @param request - Code completion request
   * @param useFIM - Whether to use Fill-in-the-Middle mode
   * @returns Formatted prompt string
   */
  private buildCompletionPrompt(request: CodeCompletionRequest, useFIM: boolean): string {
    const parts: string[] = [];

    if (request.context) {
      parts.push(`Context: ${request.context}\n`);
    }

    if (useFIM && request.cursor !== undefined) {
      // Fill-in-the-Middle: split code at cursor position
      const prefix = request.code.substring(0, request.cursor);
      const suffix = request.code.substring(request.cursor);

      parts.push(`Complete the code at the cursor position (marked with <CURSOR>):`);
      parts.push(`\n\`\`\`${request.language}`);
      parts.push(prefix);
      parts.push('<CURSOR>');
      parts.push(suffix);
      parts.push('```');
      parts.push(`\nProvide ONLY the code that should replace <CURSOR>.`);
    } else {
      // Normal completion: continue from end
      parts.push(`Complete the following ${request.language} code:`);
      parts.push(`\n\`\`\`${request.language}`);
      parts.push(request.code);
      parts.push('```');

      if (request.cursor !== undefined) {
        parts.push(`\nCursor position: ${request.cursor}`);
      }
    }

    return parts.join('\n');
  }

  /**
   * Ensure provider is configured
   * @throws AIProviderError if not configured
   */
  private ensureConfigured(): void {
    if (!this.client || !this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }
  }

  /**
   * Handle errors from OpenAI SDK
   * @param error - Error object
   * @returns AIProviderError
   */
  private handleError(error: Error | AIProviderError): AIProviderError {
    if (error instanceof OpenAI.APIError) {
      return new AIProviderError(error.message, error.type || 'API_ERROR', error.status, this.name);
    }

    if (error instanceof AIProviderError) {
      return error;
    }

    return new AIProviderError(error.message, 'UNKNOWN_ERROR', undefined, this.name);
  }
}
