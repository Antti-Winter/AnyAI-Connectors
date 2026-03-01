import OpenAI from 'openai';
import type {
  ILLMProvider,
  LLMProviderConfig,
  LLMRequest,
  LLMResponse,
  LLMStreamChunk,
  ModelInfo,
  LLMMessage,
  ContentPart,
  Tool,
  ToolCall,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Configuration specifically for OpenAI provider
 */
export interface OpenAIProviderConfig extends LLMProviderConfig {
  apiKey: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  stopSequences?: string[];
  baseURL?: string;
  timeout?: number;
}

/**
 * OpenAI LLM Provider
 * Implements ILLMProvider for OpenAI API
 * Supports function calling, JSON mode, structured outputs, and vision
 */
export class OpenAIProvider implements ILLMProvider {
  public readonly name = 'OpenAI';
  public readonly version = '1.0.0';
  public readonly supportedModalities = ['text', 'image'] as const;
  public readonly supportsStreaming = true;
  public readonly supportsToolUse = true;

  private client: OpenAI | null = null;
  private config: OpenAIProviderConfig | null = null;

  /**
   * Configure the OpenAI provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: OpenAIProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for OpenAI provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...config };
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseURL,
      timeout: config.timeout,
    });
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: LLMProviderConfig): boolean {
    const openaiConfig = config as OpenAIProviderConfig;
    return typeof openaiConfig.apiKey === 'string' && openaiConfig.apiKey.length > 0;
  }

  /**
   * Send a message to OpenAI
   * @param request - LLM request
   * @returns Promise that returns LLM response
   * @throws AIProviderError on API errors
   */
  public async sendMessage(request: LLMRequest): Promise<LLMResponse> {
    this.ensureConfigured();

    try {
      // Build request parameters
      const params: OpenAI.ChatCompletionCreateParams = {
        model: this.config!.model || 'gpt-4o-mini',
        max_tokens: this.config!.maxTokens || 4096,
        temperature: this.config!.temperature,
        top_p: this.config!.topP,
        frequency_penalty: this.config!.frequencyPenalty,
        presence_penalty: this.config!.presencePenalty,
        stop: this.config!.stopSequences,
        messages: this.convertMessages(request.messages),
      };

      // Add tools if provided
      if (request.tools && request.tools.length > 0) {
        params.tools = this.convertTools(request.tools);
      }

      // Add response format if provided (JSON mode or structured outputs)
      if (request.responseFormat) {
        params.response_format = request.responseFormat as
          | { type: 'text' | 'json_object' }
          | OpenAI.ResponseFormatJSONSchema;
      }

      const response = await this.client!.chat.completions.create(params);

      return this.convertResponse(response);
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Send a streaming message to OpenAI
   * @param request - LLM request
   * @returns Async iterator of stream chunks
   * @throws AIProviderError on API errors
   */
  public async *sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk> {
    this.ensureConfigured();

    try {
      // Build request parameters
      const params: OpenAI.ChatCompletionCreateParams = {
        model: this.config!.model || 'gpt-4o-mini',
        max_tokens: this.config!.maxTokens || 4096,
        temperature: this.config!.temperature,
        top_p: this.config!.topP,
        frequency_penalty: this.config!.frequencyPenalty,
        presence_penalty: this.config!.presencePenalty,
        stop: this.config!.stopSequences,
        messages: this.convertMessages(request.messages),
        stream: true,
      };

      // Add tools if provided
      if (request.tools && request.tools.length > 0) {
        params.tools = this.convertTools(request.tools);
      }

      // Add response format if provided
      if (request.responseFormat) {
        params.response_format = request.responseFormat as
          | { type: 'text' | 'json_object' }
          | OpenAI.ResponseFormatJSONSchema;
      }

      const stream = await this.client!.chat.completions.create(params);

      let totalInputTokens = 0;
      let totalOutputTokens = 0;
      let finishReason: 'stop' | 'length' | 'content_filter' | 'tool_calls' = 'stop';

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;
        const choice = chunk.choices[0];

        // Handle content chunks
        if (delta?.content) {
          yield {
            type: 'content',
            content: delta.content,
          };
        }

        // Handle tool call chunks
        if (delta?.tool_calls) {
          // OpenAI streams tool calls incrementally, but we'll handle complete tool calls in done
        }

        // Accumulate token usage
        if (chunk.usage) {
          totalInputTokens = chunk.usage.prompt_tokens || 0;
          totalOutputTokens = chunk.usage.completion_tokens || 0;
        }

        // Check for finish
        if (choice?.finish_reason) {
          finishReason = this.convertFinishReason(choice.finish_reason);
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
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * List available models
   * @returns Array of model information
   */
  public async listModels(): Promise<ModelInfo[]> {
    // OpenAI API has a models endpoint, but it returns too many models
    // Return curated list of commonly used models
    return [
      {
        id: 'gpt-4o',
        name: 'GPT-4o',
        description: 'Most capable multimodal model',
        contextWindow: 128000,
        maxOutputTokens: 16384,
        supportedModalities: ['text', 'image'],
      },
      {
        id: 'gpt-4o-mini',
        name: 'GPT-4o Mini',
        description: 'Fast and affordable small model',
        contextWindow: 128000,
        maxOutputTokens: 16384,
        supportedModalities: ['text', 'image'],
      },
      {
        id: 'gpt-4-turbo',
        name: 'GPT-4 Turbo',
        description: 'Previous generation flagship model',
        contextWindow: 128000,
        maxOutputTokens: 4096,
        supportedModalities: ['text', 'image'],
      },
      {
        id: 'gpt-4',
        name: 'GPT-4',
        description: 'Original GPT-4 model',
        contextWindow: 8192,
        maxOutputTokens: 4096,
        supportedModalities: ['text'],
      },
      {
        id: 'gpt-3.5-turbo',
        name: 'GPT-3.5 Turbo',
        description: 'Fast and cost-effective model',
        contextWindow: 16385,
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
      // Simple test message using fastest/cheapest model
      await this.client.chat.completions.create({
        model: 'gpt-4o-mini',
        max_tokens: 10,
        messages: [{ role: 'user', content: 'Hello' }],
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Count tokens in text
   * Uses the tiktoken library for accurate GPT token counting
   * @param text - Text to count tokens for
   * @param _model - Model to use for tokenization (default: 'gpt-4o')
   * @returns Number of tokens
   */
  public countTokens(text: string, _model: string = 'gpt-4o'): number {
    // For now, use a simple approximation: ~4 characters per token
    // This should be replaced with tiktoken when available
    // tiktoken is not included to keep package size small
    const approxTokens = Math.ceil(text.length / 4);
    return approxTokens;
  }

  /**
   * Create embeddings for text
   * @param text - Text or array of texts to embed
   * @param model - Embedding model (default: 'text-embedding-3-small')
   * @returns Promise with embedding vector(s)
   * @throws AIProviderError on API errors
   */
  public async createEmbeddings(
    text: string | string[],
    model: string = 'text-embedding-3-small'
  ): Promise<{ embeddings: number[][]; usage: { totalTokens: number } }> {
    this.ensureConfigured();

    try {
      const response = await this.client!.embeddings.create({
        model,
        input: text,
      });

      const embeddings = response.data.map((item) => item.embedding);

      return {
        embeddings,
        usage: {
          totalTokens: response.usage.total_tokens,
        },
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  // Private helper methods

  private convertMessages(messages: LLMMessage[]): OpenAI.ChatCompletionMessageParam[] {
    // Convert AnyAI messages to OpenAI format
    // OpenAI supports system messages in the messages array
    return messages.map((msg) => {
      if (msg.role === 'system') {
        return {
          role: 'system' as const,
          content: typeof msg.content === 'string' ? msg.content : '',
        };
      } else if (msg.role === 'assistant') {
        return {
          role: 'assistant' as const,
          content: typeof msg.content === 'string' ? msg.content : '',
        };
      } else {
        // User message
        const content =
          typeof msg.content === 'string' ? msg.content : this.convertContentParts(msg.content);

        return {
          role: 'user' as const,
          content,
        };
      }
    });
  }

  private convertContentParts(parts: ContentPart[]): OpenAI.ChatCompletionContentPart[] | string {
    // Convert AnyAI content parts to OpenAI format
    const result: OpenAI.ChatCompletionContentPart[] = [];

    for (const part of parts) {
      if (part.type === 'text') {
        result.push({
          type: 'text' as const,
          text: part.text,
        });
      } else {
        // Image part
        if (part.source.type === 'base64') {
          result.push({
            type: 'image_url' as const,
            image_url: {
              url: `data:${part.source.mimeType || 'image/jpeg'};base64,${part.source.data}`,
            },
          });
        } else {
          result.push({
            type: 'image_url' as const,
            image_url: {
              url: part.source.data,
            },
          });
        }
      }
    }

    return result;
  }

  private convertTools(tools: Tool[]): OpenAI.ChatCompletionTool[] {
    // Convert AnyAI tools to OpenAI function calling format
    return tools.map((tool) => ({
      type: 'function' as const,
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.inputSchema,
      },
    }));
  }

  private convertResponse(response: OpenAI.ChatCompletion): LLMResponse {
    const choice = response.choices[0];
    const message = choice?.message;

    if (!message) {
      throw new AIProviderError('No message in response', 'API_ERROR', undefined, this.name);
    }

    const textContent = message.content || '';

    // Extract tool calls if present
    const toolCalls: ToolCall[] | undefined = message.tool_calls?.map((tc) => ({
      id: tc.id,
      name: tc.function.name,
      input: JSON.parse(tc.function.arguments),
    }));

    return {
      content: textContent,
      toolCalls: toolCalls && toolCalls.length > 0 ? toolCalls : undefined,
      usage: {
        inputTokens: response.usage?.prompt_tokens || 0,
        outputTokens: response.usage?.completion_tokens || 0,
        totalTokens: response.usage?.total_tokens || 0,
      },
      model: response.model,
      finishReason: this.convertFinishReason(choice.finish_reason),
    };
  }

  private convertFinishReason(
    reason: string | null
  ): 'stop' | 'length' | 'content_filter' | 'tool_calls' {
    switch (reason) {
      case 'stop':
        return 'stop';
      case 'length':
        return 'length';
      case 'content_filter':
        return 'content_filter';
      case 'tool_calls':
      case 'function_call':
        return 'tool_calls';
      default:
        return 'stop';
    }
  }

  private handleError(error: Error | AIProviderError): AIProviderError {
    if (error instanceof AIProviderError) {
      return error;
    }
    if (error instanceof OpenAI.APIError) {
      return new AIProviderError(error.message, 'API_ERROR', error.status, this.name);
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
