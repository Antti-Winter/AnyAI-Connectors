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
 * Configuration specifically for DeepSeek provider
 */
export interface DeepSeekProviderConfig extends LLMProviderConfig {
  apiKey: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  stopSequences?: string[];
  timeout?: number;
}

/**
 * DeepSeek LLM Provider
 * Implements ILLMProvider for DeepSeek API
 * Uses OpenAI-compatible API at https://api.deepseek.com
 *
 * Supports dual-mode operation:
 * - deepseek-chat: Fast, non-thinking mode
 * - deepseek-reasoner: Thinking mode with exposed reasoning process (reasoning_content)
 */
export class DeepSeekProvider implements ILLMProvider {
  public readonly name = 'DeepSeek';
  public readonly version = '1.0.0';
  public readonly supportedModalities = ['text'] as const;
  public readonly supportsStreaming = true;
  public readonly supportsToolUse = true;

  private client: OpenAI | null = null;
  private config: DeepSeekProviderConfig | null = null;

  /**
   * Configure the DeepSeek provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: DeepSeekProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for DeepSeek provider',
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
  public validateConfig(config: LLMProviderConfig): boolean {
    const deepseekConfig = config as DeepSeekProviderConfig;
    return typeof deepseekConfig.apiKey === 'string' && deepseekConfig.apiKey.length > 0;
  }

  /**
   * Send a message to DeepSeek
   * @param request - LLM request
   * @returns Promise that returns LLM response
   * @throws AIProviderError on API errors
   */
  public async sendMessage(request: LLMRequest): Promise<LLMResponse> {
    this.ensureConfigured();

    try {
      // Build request parameters
      const params: OpenAI.ChatCompletionCreateParams = {
        model: this.config!.model || 'deepseek-chat',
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

      // Add response format if provided (JSON mode)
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
   * Send a streaming message to DeepSeek
   * @param request - LLM request
   * @returns Async iterator of stream chunks
   * @throws AIProviderError on API errors
   */
  public async *sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk> {
    this.ensureConfigured();

    try {
      // Build request parameters
      const params: OpenAI.ChatCompletionCreateParams = {
        model: this.config!.model || 'deepseek-chat',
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
          // DeepSeek streams tool calls incrementally, but we'll handle complete tool calls in done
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
    // DeepSeek API doesn't have a models endpoint, return static list
    return [
      {
        id: 'deepseek-chat',
        name: 'DeepSeek Chat',
        description: 'Fast, non-thinking mode of DeepSeek-V3.2-Exp',
        contextWindow: 128000, // 128K context
        maxOutputTokens: 8192,
        supportedModalities: ['text'],
      },
      {
        id: 'deepseek-reasoner',
        name: 'DeepSeek Reasoner',
        description: 'Thinking mode with exposed reasoning process (DeepSeek-V3.2-Exp)',
        contextWindow: 128000, // 128K context
        maxOutputTokens: 8192,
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
      // Simple test message using fastest model
      await this.client.chat.completions.create({
        model: 'deepseek-chat',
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
   *
   * Uses a simple approximation: ~4 characters per token.
   *
   * **NOTE**: This is a rough estimate based on general tokenization patterns.
   * For production use cases requiring exact token counts, consider implementing
   * a more accurate tokenization method or using a dedicated tokenizer library.
   *
   * @param text - Text to count tokens for
   * @param _model - Model to use for tokenization (ignored in approximation)
   * @returns Approximation of the number of tokens
   *
   * @example
   * ```typescript
   * const provider = new DeepSeekProvider();
   * const tokens = provider.countTokens("Hello world!");
   * console.log(tokens); // Approximately 3 tokens
   * ```
   */
  public countTokens(text: string, _model: string = 'deepseek-chat'): number {
    // Simple approximation: ~4 characters per token
    // This is a rough estimate based on general tokenization patterns
    const approxTokens = Math.ceil(text.length / 4);
    return approxTokens;
  }

  /**
   * Create embeddings for text
   *
   * **IMPORTANT**: DeepSeek does NOT officially support embeddings as of January 2025.
   * The DeepSeek API focuses on chat completions and reasoning tasks.
   *
   * This method is not implemented for DeepSeekProvider. If you need embeddings,
   * consider using OpenAI, Cohere, or other providers that officially support embeddings.
   *
   * @throws Error - Always throws as embeddings are not supported
   */
  public createEmbeddings(): never {
    throw new AIProviderError(
      'Embeddings are not supported by DeepSeek API. ' +
        'Please use OpenAI, Cohere, or other providers for embeddings functionality.',
      'NOT_SUPPORTED',
      undefined,
      this.name
    );
  }

  // Private helper methods

  private convertMessages(messages: LLMMessage[]): OpenAI.ChatCompletionMessageParam[] {
    // Convert AnyAI messages to OpenAI-compatible format
    // DeepSeek supports system messages in the messages array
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
        // User message - DeepSeek only supports text
        const content =
          typeof msg.content === 'string'
            ? msg.content
            : this.extractTextFromContentParts(msg.content);

        return {
          role: 'user' as const,
          content,
        };
      }
    });
  }

  private extractTextFromContentParts(parts: ContentPart[]): string {
    // DeepSeek only supports text, so extract text from content parts
    // and ignore any image parts
    return parts
      .filter((part) => part.type === 'text')
      .map((part) => (part.type === 'text' ? part.text : ''))
      .join('\n');
  }

  private convertTools(tools: Tool[]): OpenAI.ChatCompletionTool[] {
    // Convert AnyAI tools to OpenAI-compatible function calling format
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
