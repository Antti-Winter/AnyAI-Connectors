import type {
  ILLMProvider,
  LLMProviderConfig,
  LLMRequest,
  LLMResponse,
  LLMStreamChunk,
  ModelInfo,
  LLMMessage,
  ContentPart,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Perplexity-specific search domain filters
 */
export type SearchDomainFilter = string[];

/**
 * Perplexity-specific search recency filters
 */
export type SearchRecencyFilter = 'hour' | 'day' | 'week' | 'month' | 'year';

/**
 * Configuration specifically for Perplexity provider
 */
export interface PerplexityProviderConfig extends LLMProviderConfig {
  apiKey: string;
  model?: string;
  maxTokens?: number;
  temperature?: number; // Perplexity supports 0.0-2.0
  topP?: number;
  topK?: number;
  stopSequences?: string[];
  baseURL?: string;
  timeout?: number;
  // Perplexity-specific parameters
  searchDomainFilter?: SearchDomainFilter; // e.g. ["arxiv.org"] for academic sources
  searchRecencyFilter?: SearchRecencyFilter; // e.g. "month" for recent results
  returnCitations?: boolean; // Default: true
  returnImages?: boolean; // Default: false
  returnRelatedQuestions?: boolean; // Default: false
}

/**
 * Perplexity API response structure
 */
interface PerplexityResponse {
  id: string;
  model: string;
  created: number;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  citations?: string[];
  images?: string[];
  related_questions?: string[];
  choices: Array<{
    index: number;
    finish_reason: string;
    message: {
      role: string;
      content: string;
    };
    delta?: {
      role?: string;
      content?: string;
    };
  }>;
}

/**
 * Perplexity AI LLM Provider
 * Implements ILLMProvider for Perplexity Sonar API
 * Provides real-time web search with citations and advanced filtering
 */
export class PerplexityProvider implements ILLMProvider {
  public readonly name = 'Perplexity';
  public readonly version = '1.0.0';
  public readonly supportedModalities = ['text'] as const;
  public readonly supportsStreaming = true;
  public readonly supportsToolUse = false; // Perplexity doesn't support function calling

  private config: PerplexityProviderConfig | null = null;

  /**
   * Configure the Perplexity provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: PerplexityProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Perplexity provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = {
      ...config,
      baseURL: config.baseURL || 'https://api.perplexity.ai',
      returnCitations: config.returnCitations !== false, // Default: true
      returnImages: config.returnImages || false,
      returnRelatedQuestions: config.returnRelatedQuestions || false,
    };
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: LLMProviderConfig): boolean {
    const perplexityConfig = config as PerplexityProviderConfig;
    return typeof perplexityConfig.apiKey === 'string' && perplexityConfig.apiKey.length > 0;
  }

  /**
   * Send a message to Perplexity
   * @param request - LLM request
   * @returns Promise that returns LLM response with citations
   * @throws AIProviderError on API errors
   */
  public async sendMessage(request: LLMRequest): Promise<LLMResponse> {
    this.ensureConfigured();

    try {
      const body = this.buildRequestBody(request, false);

      const response = await fetch(`${this.config!.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config!.apiKey}`,
        },
        body: JSON.stringify(body),
        signal: this.config!.timeout ? AbortSignal.timeout(this.config!.timeout) : undefined,
      });

      if (!response.ok) {
        const errorData = (await response.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        throw new AIProviderError(
          errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`,
          'API_ERROR',
          response.status,
          this.name
        );
      }

      const data = (await response.json()) as PerplexityResponse;
      return this.convertResponse(data);
    } catch (error) {
      if (error instanceof AIProviderError) {
        throw error;
      }
      if (error instanceof Error) {
        throw new AIProviderError(error.message, 'NETWORK_ERROR', undefined, this.name);
      }
      throw new AIProviderError('Unknown error occurred', 'UNKNOWN_ERROR', undefined, this.name);
    }
  }

  /**
   * Send a streaming message to Perplexity
   * @param request - LLM request
   * @returns Async iterator of stream chunks
   * @throws AIProviderError on API errors
   */
  public async *sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk> {
    this.ensureConfigured();

    try {
      const body = this.buildRequestBody(request, true);

      const response = await fetch(`${this.config!.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config!.apiKey}`,
        },
        body: JSON.stringify(body),
        signal: this.config!.timeout ? AbortSignal.timeout(this.config!.timeout) : undefined,
      });

      if (!response.ok) {
        const errorData = (await response.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        throw new AIProviderError(
          errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`,
          'API_ERROR',
          response.status,
          this.name
        );
      }

      if (!response.body) {
        throw new AIProviderError('No response body', 'API_ERROR', undefined, this.name);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = '';
      let totalInputTokens = 0;
      let totalOutputTokens = 0;
      let finishReason: 'stop' | 'length' | 'content_filter' | 'tool_calls' = 'stop';

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim() || !line.startsWith('data: ')) continue;

          const data = line.slice(6);
          if (data === '[DONE]') continue;

          try {
            const chunk: PerplexityResponse = JSON.parse(data);

            // Handle content chunks
            const delta = chunk.choices[0]?.delta;
            if (delta?.content) {
              yield {
                type: 'content',
                content: delta.content,
              };
            }

            // Accumulate token usage
            if (chunk.usage) {
              totalInputTokens = chunk.usage.prompt_tokens || 0;
              totalOutputTokens = chunk.usage.completion_tokens || 0;
            }

            // Check for finish
            const choice = chunk.choices[0];
            if (choice?.finish_reason) {
              finishReason = this.convertFinishReason(choice.finish_reason);
            }
          } catch {
            // Skip malformed chunks
            continue;
          }
        }
      }

      // Send done chunk
      yield {
        type: 'done',
        usage: {
          inputTokens: totalInputTokens,
          outputTokens: totalOutputTokens,
          totalTokens: totalInputTokens + totalOutputTokens,
        },
        finishReason,
      };
    } catch (error) {
      if (error instanceof AIProviderError) {
        throw error;
      }
      if (error instanceof Error) {
        throw new AIProviderError(error.message, 'NETWORK_ERROR', undefined, this.name);
      }
      throw new AIProviderError('Unknown error occurred', 'UNKNOWN_ERROR', undefined, this.name);
    }
  }

  /**
   * List available models
   * @returns Array of model information
   */
  public async listModels(): Promise<ModelInfo[]> {
    // Perplexity API doesn't have a models endpoint, return static list
    return [
      {
        id: 'sonar',
        name: 'Sonar',
        description: 'Lightweight, cost-effective search model with grounding',
        contextWindow: 127072,
        maxOutputTokens: 4096,
        supportedModalities: ['text'],
      },
      {
        id: 'sonar-pro',
        name: 'Sonar Pro',
        description: 'Advanced search with double citations and larger context',
        contextWindow: 200000,
        maxOutputTokens: 4096,
        supportedModalities: ['text'],
      },
    ];
  }

  /**
   * Check provider health
   * @returns true if healthy
   */
  public async healthCheck(): Promise<boolean> {
    if (!this.config) return false;

    try {
      const response = await fetch(`${this.config.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: 'sonar',
          messages: [{ role: 'user', content: 'test' }],
          max_tokens: 10,
        }),
        signal: AbortSignal.timeout(5000),
      });

      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Count tokens in text
   * Uses simple approximation: ~4 characters per token
   * @param text - Text to count tokens for
   * @param _model - Model to use for tokenization (unused for Perplexity)
   * @returns Number of tokens
   */
  public countTokens(text: string, _model: string = 'sonar'): number {
    // Perplexity uses Llama-based tokenization
    // Simple approximation: ~4 characters per token
    return Math.ceil(text.length / 4);
  }

  // Private helper methods

  /**
   * Build request body for Perplexity API
   */
  private buildRequestBody(request: LLMRequest, stream: boolean): Record<string, unknown> {
    const body: Record<string, unknown> = {
      model: this.config!.model || 'sonar',
      messages: this.convertMessages(request.messages),
      max_tokens: this.config!.maxTokens || 4096,
      stream,
    };

    // Add optional parameters
    if (this.config!.temperature !== undefined) {
      body['temperature'] = this.config!.temperature;
    }
    if (this.config!.topP !== undefined) {
      body['top_p'] = this.config!.topP;
    }
    if (this.config!.topK !== undefined) {
      body['top_k'] = this.config!.topK;
    }
    if (this.config!.stopSequences && this.config!.stopSequences.length > 0) {
      body['stop'] = this.config!.stopSequences;
    }

    // Add Perplexity-specific parameters
    if (this.config!.searchDomainFilter && this.config!.searchDomainFilter.length > 0) {
      body['search_domain_filter'] = this.config!.searchDomainFilter;
    }
    if (this.config!.searchRecencyFilter) {
      body['search_recency_filter'] = this.config!.searchRecencyFilter;
    }
    if (this.config!.returnCitations !== undefined) {
      body['return_citations'] = this.config!.returnCitations;
    }
    if (this.config!.returnImages !== undefined) {
      body['return_images'] = this.config!.returnImages;
    }
    if (this.config!.returnRelatedQuestions !== undefined) {
      body['return_related_questions'] = this.config!.returnRelatedQuestions;
    }

    return body;
  }

  /**
   * Convert AnyAI messages to Perplexity format
   */
  private convertMessages(
    messages: LLMMessage[]
  ): Array<{ role: string; content: string | ContentPart[] }> {
    return messages.map((msg) => {
      // Perplexity only supports text content
      if (typeof msg.content === 'string') {
        return {
          role: msg.role,
          content: msg.content,
        };
      } else {
        // Extract text from content parts
        const textContent = msg.content
          .filter((part): part is { type: 'text'; text: string } => part.type === 'text')
          .map((part) => part.text)
          .join('\n');

        return {
          role: msg.role,
          content: textContent,
        };
      }
    });
  }

  /**
   * Convert Perplexity response to AnyAI format
   */
  private convertResponse(response: PerplexityResponse): LLMResponse {
    const choice = response.choices[0];

    if (!choice || !choice.message) {
      throw new AIProviderError('No message in response', 'API_ERROR', undefined, this.name);
    }

    const content = choice.message.content || '';

    // Append citations if available
    let finalContent = content;
    if (response.citations && response.citations.length > 0) {
      finalContent +=
        '\n\nCitations:\n' + response.citations.map((c, i) => `[${i + 1}] ${c}`).join('\n');
    }

    // Append related questions if available
    if (response.related_questions && response.related_questions.length > 0) {
      finalContent +=
        '\n\nRelated Questions:\n' +
        response.related_questions.map((q, i) => `${i + 1}. ${q}`).join('\n');
    }

    return {
      content: finalContent,
      usage: {
        inputTokens: response.usage.prompt_tokens,
        outputTokens: response.usage.completion_tokens,
        totalTokens: response.usage.total_tokens,
      },
      model: response.model,
      finishReason: this.convertFinishReason(choice.finish_reason),
    };
  }

  /**
   * Convert Perplexity finish reason to AnyAI format
   */
  private convertFinishReason(
    reason: string | null
  ): 'stop' | 'length' | 'content_filter' | 'tool_calls' {
    switch (reason) {
      case 'stop':
        return 'stop';
      case 'length':
        return 'length';
      default:
        return 'stop';
    }
  }

  /**
   * Ensure provider is configured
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
}
