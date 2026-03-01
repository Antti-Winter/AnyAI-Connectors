import { CohereClientV2 } from 'cohere-ai';
import type {
  ILLMProvider,
  LLMProviderConfig,
  LLMRequest,
  LLMResponse,
  LLMStreamChunk,
  ModelInfo,
  LLMMessage,
  Tool,
  ToolCall,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Configuration specifically for Cohere provider
 */
export interface CohereProviderConfig extends LLMProviderConfig {
  apiKey: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  topK?: number;
  stopSequences?: string[];
  baseURL?: string;
  timeout?: number;
}

/**
 * Cohere embedding configuration
 */
export interface CohereEmbeddingConfig {
  model?: string;
  inputType?: 'search_document' | 'search_query' | 'classification' | 'clustering';
  embeddingTypes?: Array<'float' | 'int8' | 'uint8' | 'binary' | 'ubinary'>;
  truncate?: 'NONE' | 'START' | 'END';
}

/**
 * Cohere rerank configuration
 */
export interface CohereRerankConfig {
  model?: string;
  topN?: number;
  returnDocuments?: boolean;
}

/**
 * Cohere LLM Provider
 * Implements ILLMProvider for Cohere API
 * Supports Command R+/Command A chat, Embed v4, and Rerank 3.5
 */
export class CohereProvider implements ILLMProvider {
  public readonly name = 'Cohere';
  public readonly version = '1.0.0';
  public readonly supportedModalities = ['text'] as const;
  public readonly supportsStreaming = true;
  public readonly supportsToolUse = true;

  private client: CohereClientV2 | null = null;
  private config: CohereProviderConfig | null = null;

  /**
   * Configure the Cohere provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: CohereProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Cohere provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...config };
    this.client = new CohereClientV2({
      token: config.apiKey,
      ...(config.baseURL ? { environment: config.baseURL } : {}),
    });
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: LLMProviderConfig): boolean {
    const cohereConfig = config as CohereProviderConfig;
    return typeof cohereConfig.apiKey === 'string' && cohereConfig.apiKey.length > 0;
  }

  /**
   * Send a message to Cohere
   * @param request - LLM request
   * @returns Promise that returns LLM response
   * @throws AIProviderError on API errors
   */
  public async sendMessage(request: LLMRequest): Promise<LLMResponse> {
    this.ensureConfigured();

    try {
      // Convert messages to Cohere format
      const messages = this.convertMessages(request.messages);

      // Build request parameters
      const response = await this.client!.chat({
        model: this.config!.model || 'command-a-03-2025',
        messages,
        maxTokens: this.config!.maxTokens,
        temperature: this.config!.temperature,
        p: this.config!.topP,
        k: this.config!.topK,
        stopSequences: this.config!.stopSequences,
        tools: request.tools ? this.convertTools(request.tools) : undefined,
      });

      return this.convertResponse(response);
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Send a streaming message to Cohere
   * @param request - LLM request
   * @returns Async iterator of stream chunks
   * @throws AIProviderError on API errors
   */
  public async *sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk> {
    this.ensureConfigured();

    try {
      // Convert messages to Cohere format
      const messages = this.convertMessages(request.messages);

      // Build request parameters
      const stream = await this.client!.chatStream({
        model: this.config!.model || 'command-a-03-2025',
        messages,
        maxTokens: this.config!.maxTokens,
        temperature: this.config!.temperature,
        p: this.config!.topP,
        k: this.config!.topK,
        stopSequences: this.config!.stopSequences,
        tools: request.tools ? this.convertTools(request.tools) : undefined,
      });

      let totalInputTokens = 0;
      let totalOutputTokens = 0;
      let finishReason: 'stop' | 'length' | 'content_filter' | 'tool_calls' = 'stop';

      for await (const event of stream) {
        if (event.type === 'content-delta') {
          yield {
            type: 'content',
            content: event.delta?.message?.content?.text || '',
          };
        } else if (event.type === 'message-end') {
          // Extract usage information
          if (event.delta?.usage) {
            totalInputTokens = event.delta.usage.tokens?.inputTokens || 0;
            totalOutputTokens = event.delta.usage.tokens?.outputTokens || 0;
          }

          // Extract finish reason
          if (event.delta?.finishReason) {
            finishReason = this.convertFinishReason(event.delta.finishReason);
          }

          yield {
            type: 'done',
            usage: {
              inputTokens: totalInputTokens,
              outputTokens: totalOutputTokens,
              totalTokens: totalInputTokens + totalOutputTokens,
            },
            finishReason,
          };
        }
      }
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * List available models
   * @returns Array of model information
   */
  public async listModels(): Promise<ModelInfo[]> {
    // Cohere API doesn't have a models endpoint, return static list
    return [
      {
        id: 'command-a-03-2025',
        name: 'Command A',
        description: 'Advanced model with 256K context window, RAG-optimized',
        contextWindow: 256000,
        maxOutputTokens: 4096,
        supportedModalities: ['text'],
      },
      {
        id: 'command-r-plus',
        name: 'Command R+',
        description: 'Enhanced model for complex reasoning tasks',
        contextWindow: 128000,
        maxOutputTokens: 4096,
        supportedModalities: ['text'],
      },
      {
        id: 'command-r',
        name: 'Command R',
        description: 'Balanced model for general tasks',
        contextWindow: 128000,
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
    try {
      if (!this.client) return false;
      // Simple test message using a basic model
      await this.client.chat({
        model: 'command-r',
        messages: [{ role: 'user', content: 'Hello' }],
        maxTokens: 10,
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Count tokens in text
   * Uses a simple approximation: ~4 characters per token
   * @param text - Text to count tokens for
   * @param _model - Model to use for tokenization (ignored, uses approximation)
   * @returns Number of tokens
   */
  public countTokens(text: string, _model: string = 'command-r'): number {
    // Simple approximation: ~4 characters per token
    // Cohere API doesn't provide a native token counting endpoint
    const approxTokens = Math.ceil(text.length / 4);
    return approxTokens;
  }

  /**
   * Create embeddings for text
   * Uses Cohere Embed v4 API
   * @param texts - Text or array of texts to embed
   * @param config - Embedding configuration
   * @returns Promise with embedding vectors and usage info
   * @throws AIProviderError on API errors
   */
  public async createEmbeddings(
    texts: string | string[],
    config?: CohereEmbeddingConfig
  ): Promise<{ embeddings: number[][]; usage: { totalTokens: number } }> {
    this.ensureConfigured();

    try {
      const textsArray = Array.isArray(texts) ? texts : [texts];

      const response = await this.client!.embed({
        model: config?.model || 'embed-english-v4.0',
        texts: textsArray,
        inputType: config?.inputType || 'search_document',
        embeddingTypes: config?.embeddingTypes || ['float'],
        truncate: config?.truncate,
      });

      // Extract float embeddings
      const embeddings: number[][] = [];
      if (response.embeddings?.float) {
        for (const embedding of response.embeddings.float) {
          embeddings.push(Array.from(embedding));
        }
      }

      return {
        embeddings,
        usage: {
          totalTokens: response.meta?.billedUnits?.inputTokens || 0,
        },
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Rerank documents based on relevance to query
   * Uses Cohere Rerank 3.5 API
   * @param query - Search query
   * @param documents - List of documents to rerank
   * @param config - Rerank configuration
   * @returns Promise with reranked results
   * @throws AIProviderError on API errors
   */
  public async rerank(
    query: string,
    documents: string[],
    config?: CohereRerankConfig
  ): Promise<{
    results: Array<{
      index: number;
      relevanceScore: number;
      document?: string;
    }>;
    usage: { totalTokens: number };
  }> {
    this.ensureConfigured();

    try {
      const response = await this.client!.rerank({
        model: config?.model || 'rerank-v3.5',
        query,
        documents,
        topN: config?.topN,
      });

      const results = (response.results || []).map((result) => ({
        index: result.index,
        relevanceScore: result.relevanceScore,
        document:
          config?.returnDocuments && typeof documents[result.index] === 'string'
            ? documents[result.index]
            : undefined,
      }));

      return {
        results,
        usage: {
          totalTokens: response.meta?.billedUnits?.searchUnits || 0,
        },
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  // Private helper methods

  private convertMessages(
    messages: LLMMessage[]
  ): Array<{ role: 'user' | 'assistant' | 'system'; content: string }> {
    // Convert AnyAI messages to Cohere format
    return messages.map((msg) => {
      // Extract text content
      let content: string;
      if (typeof msg.content === 'string') {
        content = msg.content;
      } else {
        // Extract text from content parts
        content = msg.content
          .filter((part) => part.type === 'text')
          .map((part) => (part as { text: string }).text)
          .join('\n');
      }

      return {
        role: msg.role as 'user' | 'assistant' | 'system',
        content,
      };
    });
  }

  private convertTools(tools: Tool[]): Array<{
    type: 'function';
    function: {
      name: string;
      description: string;
      parameters: Record<string, unknown>;
    };
  }> {
    // Convert AnyAI tools to Cohere format
    return tools.map((tool) => ({
      type: 'function' as const,
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.inputSchema || {},
      },
    }));
  }

  private convertResponse(response: unknown): LLMResponse {
    // Type assertion for Cohere response
    const cohereResponse = response as {
      message?: {
        content?: Array<{
          type: string;
          text?: string;
        }>;
        toolCalls?: Array<{
          id: string;
          function: {
            name: string;
            arguments?: string;
          };
        }>;
      };
      usage?: {
        tokens?: {
          inputTokens?: number;
          outputTokens?: number;
        };
      };
      finishReason?: string;
    };

    // Extract text content
    const textContent =
      cohereResponse.message?.content
        ?.filter((c) => c.type === 'text')
        .map((c) => c.text || '')
        .join('') || '';

    // Extract tool calls if present
    const toolCalls: ToolCall[] | undefined = cohereResponse.message?.toolCalls?.map((tc) => ({
      id: tc.id,
      name: tc.function.name,
      input: tc.function.arguments ? JSON.parse(tc.function.arguments) : {},
    }));

    return {
      content: textContent,
      toolCalls: toolCalls && toolCalls.length > 0 ? toolCalls : undefined,
      usage: {
        inputTokens: cohereResponse.usage?.tokens?.inputTokens || 0,
        outputTokens: cohereResponse.usage?.tokens?.outputTokens || 0,
        totalTokens:
          (cohereResponse.usage?.tokens?.inputTokens || 0) +
          (cohereResponse.usage?.tokens?.outputTokens || 0),
      },
      model: this.config!.model || 'command-a-03-2025',
      finishReason: this.convertFinishReason(cohereResponse.finishReason || ''),
    };
  }

  private convertFinishReason(reason: string): 'stop' | 'length' | 'content_filter' | 'tool_calls' {
    switch (reason) {
      case 'COMPLETE':
        return 'stop';
      case 'MAX_TOKENS':
        return 'length';
      case 'TOOL_CALL':
        return 'tool_calls';
      default:
        return 'stop';
    }
  }

  private handleError(error: Error | AIProviderError): AIProviderError {
    if (error instanceof AIProviderError) {
      return error;
    }
    return new AIProviderError(error.message, 'API_ERROR', undefined, this.name);
  }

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
}
