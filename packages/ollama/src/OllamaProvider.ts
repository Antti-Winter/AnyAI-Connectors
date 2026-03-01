import {
  Ollama,
  type Message,
  type ChatResponse,
  type ListResponse,
  type ModelDetails,
} from 'ollama';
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
  ContentPart,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Configuration specifically for Ollama provider
 */
export interface OllamaProviderConfig extends LLMProviderConfig {
  /**
   * Base URL for Ollama API
   * @default 'http://localhost:11434'
   */
  baseURL?: string;

  /**
   * Model to use (e.g., 'llama3.1', 'deepseek-r1', 'qwen3')
   */
  model?: string;

  /**
   * Maximum number of tokens to generate
   */
  maxTokens?: number;

  /**
   * Sampling temperature (0.0 to 2.0)
   */
  temperature?: number;

  /**
   * Top-p sampling
   */
  topP?: number;

  /**
   * Top-k sampling
   */
  topK?: number;

  /**
   * Stop sequences
   */
  stopSequences?: string[];

  /**
   * Request timeout in milliseconds
   * @default 30000
   */
  timeout?: number;

  /**
   * Keep model loaded in memory (minutes)
   * Set to -1 to keep indefinitely
   * @default 5
   */
  keepAlive?: number;
}

/**
 * Ollama embedding configuration
 */
export interface OllamaEmbeddingConfig {
  /**
   * Model to use for embeddings
   * @default 'nomic-embed-text'
   */
  model?: string;

  /**
   * Truncate input text to fit model context
   */
  truncate?: boolean;

  /**
   * Keep model loaded in memory (minutes)
   */
  keepAlive?: number;
}

/**
 * Ollama LLM Provider
 * Implements ILLMProvider for Ollama API
 * Supports local execution with zero cost and complete privacy
 */
export class OllamaProvider implements ILLMProvider {
  public readonly name = 'Ollama';
  public readonly version = '1.0.0';
  public readonly supportedModalities = ['text', 'image'] as const;
  public readonly supportsStreaming = true;
  public readonly supportsToolUse = true;

  private client: Ollama | null = null;
  private config: OllamaProviderConfig | null = null;

  /**
   * Configure the Ollama provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: OllamaProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Ollama provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...config };
    this.client = new Ollama({
      host: config.baseURL || 'http://localhost:11434',
    });
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: LLMProviderConfig): boolean {
    // Ollama doesn't require API key, just check for model
    const ollamaConfig = config as OllamaProviderConfig;
    return (
      ollamaConfig.model === undefined ||
      (typeof ollamaConfig.model === 'string' && ollamaConfig.model.length > 0)
    );
  }

  /**
   * Send a message to Ollama
   * @param request - LLM request
   * @returns Promise that returns LLM response
   * @throws AIProviderError on API errors
   */
  public async sendMessage(request: LLMRequest): Promise<LLMResponse> {
    this.ensureConfigured();

    try {
      // Convert messages to Ollama format
      const messages = this.convertMessages(request.messages);

      // Build options
      const options = this.buildOptions();

      // Make chat request
      const response = await this.client!.chat({
        model: this.config!.model || 'llama3.1',
        messages,
        options,
        tools: request.tools ? this.convertTools(request.tools) : undefined,
        stream: false,
      });

      return this.convertResponse(response as ChatResponse);
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Send a streaming message to Ollama
   * @param request - LLM request
   * @returns Async iterator of stream chunks
   * @throws AIProviderError on API errors
   */
  public async *sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk> {
    this.ensureConfigured();

    try {
      // Convert messages to Ollama format
      const messages = this.convertMessages(request.messages);

      // Build options
      const options = this.buildOptions();

      // Make streaming chat request
      const stream = await this.client!.chat({
        model: this.config!.model || 'llama3.1',
        messages,
        options,
        tools: request.tools ? this.convertTools(request.tools) : undefined,
        stream: true,
      });

      let totalInputTokens = 0;
      let totalOutputTokens = 0;
      let finishReason: 'stop' | 'length' | 'content_filter' | 'tool_calls' = 'stop';

      for await (const chunk of stream) {
        // Yield content
        if (chunk.message?.content) {
          yield {
            type: 'content',
            content: chunk.message.content,
          };
        }

        // Yield tool calls
        if (chunk.message?.tool_calls && chunk.message.tool_calls.length > 0) {
          for (const toolCall of chunk.message.tool_calls) {
            yield {
              type: 'tool_call',
              toolCall: {
                id: `tool_${Date.now()}`,
                name: toolCall.function?.name || '',
                input:
                  typeof toolCall.function?.arguments === 'string'
                    ? JSON.parse(toolCall.function.arguments)
                    : toolCall.function?.arguments || {},
              },
            };
          }
        }

        // Check if done
        if (chunk.done) {
          totalInputTokens = chunk.prompt_eval_count || 0;
          totalOutputTokens = chunk.eval_count || 0;

          // Determine finish reason
          if (chunk.message?.tool_calls && chunk.message.tool_calls.length > 0) {
            finishReason = 'tool_calls';
          } else if (chunk.done_reason === 'length') {
            finishReason = 'length';
          } else {
            finishReason = 'stop';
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
    this.ensureConfigured();

    try {
      const response: ListResponse = await this.client!.list();

      return response.models.map((model) => {
        // Extract context window from model details
        const contextWindow = this.extractContextWindow(model.details);

        return {
          id: model.name,
          name: model.name,
          description: `${model.details?.family || 'Unknown'} - ${this.formatSize(model.size)}`,
          contextWindow,
          maxOutputTokens: Math.floor(contextWindow * 0.5), // Estimate: 50% of context
          supportedModalities: this.extractModalities(model.name),
        };
      });
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Check provider health
   * @returns true if healthy
   */
  public async healthCheck(): Promise<boolean> {
    try {
      if (!this.client) return false;

      // Try to list models as health check
      await this.client.list();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Create embeddings for text
   * Uses Ollama embeddings API
   * @param texts - Text or array of texts to embed
   * @param config - Embedding configuration
   * @returns Promise with embedding vectors
   * @throws AIProviderError on API errors
   */
  public async createEmbeddings(
    texts: string | string[],
    config?: OllamaEmbeddingConfig
  ): Promise<{ embeddings: number[][]; usage: { totalTokens: number } }> {
    this.ensureConfigured();

    try {
      const textsArray = Array.isArray(texts) ? texts : [texts];
      const embeddings: number[][] = [];
      let totalTokens = 0;

      // Process each text separately
      for (const text of textsArray) {
        const response = await this.client!.embeddings({
          model: config?.model || 'nomic-embed-text',
          prompt: text,
          keep_alive: config?.keepAlive,
        });

        embeddings.push(response.embedding);
        // Estimate tokens (Ollama doesn't provide this directly)
        totalTokens += Math.ceil(text.length / 4);
      }

      return {
        embeddings,
        usage: {
          totalTokens,
        },
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Pull a model from Ollama library
   * @param modelName - Name of the model to pull
   * @returns Promise that resolves when pull is complete
   * @throws AIProviderError on API errors
   */
  public async pullModel(modelName: string): Promise<void> {
    this.ensureConfigured();

    try {
      const stream = await this.client!.pull({
        model: modelName,
        stream: true,
      });

      // Wait for pull to complete
      for await (const _ of stream) {
        // Just consume the stream
      }
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Delete a model from local storage
   * @param modelName - Name of the model to delete
   * @returns Promise that resolves when deletion is complete
   * @throws AIProviderError on API errors
   */
  public async deleteModel(modelName: string): Promise<void> {
    this.ensureConfigured();

    try {
      await this.client!.delete({
        model: modelName,
      });
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  // Private helper methods

  private buildOptions(): Record<string, unknown> {
    const options: Record<string, unknown> = {};

    if (this.config!.maxTokens !== undefined) {
      options['num_predict'] = this.config!.maxTokens;
    }
    if (this.config!.temperature !== undefined) {
      options['temperature'] = this.config!.temperature;
    }
    if (this.config!.topP !== undefined) {
      options['top_p'] = this.config!.topP;
    }
    if (this.config!.topK !== undefined) {
      options['top_k'] = this.config!.topK;
    }
    if (this.config!.stopSequences !== undefined) {
      options['stop'] = this.config!.stopSequences;
    }

    return options;
  }

  private convertMessages(messages: LLMMessage[]): Message[] {
    // Convert AnyAI messages to Ollama format
    return messages.map((msg) => {
      // Handle string content
      if (typeof msg.content === 'string') {
        return {
          role: msg.role as 'system' | 'user' | 'assistant',
          content: msg.content,
        };
      }

      // Handle multimodal content
      const textParts = msg.content.filter((part) => part.type === 'text') as { text: string }[];
      const imageParts = msg.content.filter((part) => part.type === 'image');

      // Extract text
      const text = textParts.map((part) => part.text).join('\n');

      // Extract images (base64 only)
      const images: string[] = [];
      for (const imagePart of imageParts) {
        const part = imagePart as ContentPart & {
          type: 'image';
          source: { type: 'base64' | 'url'; data: string };
        };
        if (part.source.type === 'base64') {
          images.push(part.source.data);
        }
      }

      return {
        role: msg.role as 'system' | 'user' | 'assistant',
        content: text,
        images: images.length > 0 ? images : undefined,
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
    // Convert AnyAI tools to Ollama format
    return tools.map((tool) => ({
      type: 'function' as const,
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.inputSchema || {},
      },
    }));
  }

  private convertResponse(response: ChatResponse): LLMResponse {
    // Extract text content
    const textContent = response.message?.content || '';

    // Extract tool calls if present
    const toolCalls: ToolCall[] | undefined =
      response.message?.tool_calls && response.message.tool_calls.length > 0
        ? response.message.tool_calls.map((tc) => ({
            id: `tool_${Date.now()}`,
            name: tc.function?.name || '',
            input:
              typeof tc.function?.arguments === 'string'
                ? JSON.parse(tc.function.arguments)
                : tc.function?.arguments || {},
          }))
        : undefined;

    // Determine finish reason
    let finishReason: 'stop' | 'length' | 'content_filter' | 'tool_calls' = 'stop';
    if (toolCalls && toolCalls.length > 0) {
      finishReason = 'tool_calls';
    } else if (response.done_reason === 'length') {
      finishReason = 'length';
    }

    return {
      content: textContent,
      toolCalls,
      usage: {
        inputTokens: response.prompt_eval_count || 0,
        outputTokens: response.eval_count || 0,
        totalTokens: (response.prompt_eval_count || 0) + (response.eval_count || 0),
      },
      model: this.config!.model || 'llama3.1',
      finishReason,
    };
  }

  private extractContextWindow(details?: ModelDetails): number {
    // Try to extract from parameter size or use defaults
    if (details?.parameter_size) {
      const size = details.parameter_size.toLowerCase();
      if (size.includes('405b')) return 128000; // Llama 3.1 405B
      if (size.includes('70b')) return 128000; // Llama 3.1 70B
      if (size.includes('8b')) return 128000; // Llama 3.1 8B
      if (size.includes('7b')) return 32000; // Qwen, Mistral
      if (size.includes('1.5b')) return 32000; // Qwen 1.5B
    }

    // Default to 128K for modern models
    return 128000;
  }

  private extractModalities(modelName: string): string[] {
    const name = modelName.toLowerCase();

    // Vision models
    if (name.includes('llava') || name.includes('bakllava') || name.includes('llama3.2-vision')) {
      return ['text', 'image'];
    }

    // Text-only models
    return ['text'];
  }

  private formatSize(bytes: number): string {
    const gb = bytes / 1024 ** 3;
    if (gb >= 1) {
      return `${gb.toFixed(1)} GB`;
    }
    const mb = bytes / 1024 ** 2;
    return `${mb.toFixed(0)} MB`;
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
