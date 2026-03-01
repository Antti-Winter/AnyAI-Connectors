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
 * Configuration specifically for Code Llama provider
 */
export interface CodeLlamaProviderConfig extends CodeGenProviderConfig {
  apiKey: string;
  model?: string;
  maxCompletions?: number;
  timeout?: number;
  temperature?: number;
  maxTokens?: number;
  baseURL?: string;
}

/**
 * Code Llama Provider
 * Implements ICodeGenProvider for Code Llama API (via Hugging Face Inference API)
 *
 * Features:
 * - Open-source Meta model (7B-70B parameters)
 * - Multi-language support (Python, C++, Java, PHP, JS, C#, Bash, TypeScript, etc.)
 * - Code completion, generation, debugging, natural language explanations
 * - Multiple model sizes: 7B, 13B, 34B, 70B
 * - API Access: Hugging Face, Ollama, Replicate, Clarifai
 * - Fine-tuning available for domain-specific tasks
 */
export class CodeLlamaProvider implements ICodeGenProvider {
  public readonly name = 'Code Llama';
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

  private config: CodeLlamaProviderConfig | null = null;

  /**
   * Configure the Code Llama provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: CodeLlamaProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Code Llama provider',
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
    const codeLlamaConfig = config as CodeLlamaProviderConfig;
    return typeof codeLlamaConfig.apiKey === 'string' && codeLlamaConfig.apiKey.length > 0;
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
      const prompt = this.buildCompletionPrompt(request);
      const model = this.config!.model || 'codellama/CodeLlama-7b-hf';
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
            num_return_sequences: this.config!.maxCompletions || request.maxCompletions || 1,
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new AIProviderError(
          (errorData as { error?: string }).error ||
            `HTTP ${response.status}: ${response.statusText}`,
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

      const completions: CodeCompletion[] = data.map((item, index) => ({
        text: item.generated_text || '',
        score: 1.0 - index * 0.1,
        range: request.cursor
          ? {
              start: request.cursor,
              end: request.cursor + (item.generated_text?.length || 0),
            }
          : undefined,
      }));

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
   * @param code - Code to review
   * @param language - Programming language
   * @returns Promise that returns code review result
   * @throws AIProviderError on API errors or when not configured
   */
  public async reviewCode(code: string, language: ProgrammingLanguage): Promise<CodeReviewResult> {
    this.ensureConfigured();

    try {
      const prompt = `Review this ${language} code and provide:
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
}

Code to review:
\`\`\`${language}
${code}
\`\`\``;

      const model = this.config!.model || 'codellama/CodeLlama-7b-hf';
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
            return_full_text: false,
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new AIProviderError(
          (errorData as { error?: string }).error ||
            `HTTP ${response.status}: ${response.statusText}`,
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
        result = JSON.parse(content);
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
   * Explain what the code does
   * @param code - Code to explain
   * @param language - Programming language
   * @returns Promise that returns explanation string
   * @throws AIProviderError on API errors or when not configured
   */
  public async explainCode(code: string, language: ProgrammingLanguage): Promise<string> {
    this.ensureConfigured();

    try {
      const prompt = `Explain this ${language} code in clear, concise terms. Cover what it does, how it works, and any important details.

Code:
\`\`\`${language}
${code}
\`\`\`

Explanation:`;

      const model = this.config!.model || 'codellama/CodeLlama-7b-hf';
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
            return_full_text: false,
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new AIProviderError(
          (errorData as { error?: string }).error ||
            `HTTP ${response.status}: ${response.statusText}`,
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
      const model = this.config.model || 'codellama/CodeLlama-7b-hf';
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
   * Build completion prompt from request
   * @param request - Code completion request
   * @returns Formatted prompt string
   */
  private buildCompletionPrompt(request: CodeCompletionRequest): string {
    const parts: string[] = [];

    if (request.context) {
      parts.push(`Context: ${request.context}\n`);
    }

    parts.push(`Complete this ${request.language} code:\n`);
    parts.push(`\`\`\`${request.language}`);
    parts.push(request.code);
    parts.push('```');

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
