import Anthropic from '@anthropic-ai/sdk';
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
 * Configuration specifically for Claude provider
 */
export interface ClaudeProviderConfig extends LLMProviderConfig {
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
 * Anthropic Claude LLM Provider
 * Implements ILLMProvider for Claude API
 */
export class ClaudeProvider implements ILLMProvider {
  public readonly name = 'Anthropic Claude';
  public readonly version = '1.0.0';
  public readonly supportedModalities = ['text', 'image'] as const;
  public readonly supportsStreaming = true;
  public readonly supportsToolUse = true;

  private client: Anthropic | null = null;
  private config: ClaudeProviderConfig | null = null;

  /**
   * Configure the Claude provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: ClaudeProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Claude provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...config };
    this.client = new Anthropic({
      apiKey: config.apiKey,
      baseURL: config.baseURL,
      timeout: config.timeout,
      // Anthropic uses apiVersion as a header: anthropic-version
      // If not provided, SDK uses its default version
      ...(config.apiVersion && {
        defaultHeaders: {
          'anthropic-version': config.apiVersion,
        },
      }),
    });
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: LLMProviderConfig): boolean {
    const claudeConfig = config as ClaudeProviderConfig;
    return typeof claudeConfig.apiKey === 'string' && claudeConfig.apiKey.length > 0;
  }

  /**
   * Send a message to Claude
   * @param request - LLM request
   * @returns Promise that returns LLM response
   * @throws AIProviderError on API errors
   */
  public async sendMessage(request: LLMRequest): Promise<LLMResponse> {
    this.ensureConfigured();

    try {
      // Extract system message if present
      const systemMessage = request.messages.find((m) => m.role === 'system');
      const systemContent = systemMessage
        ? typeof systemMessage.content === 'string'
          ? systemMessage.content
          : ''
        : undefined;

      // Determine if we should use prompt caching beta API
      const useCaching = request.cacheControl !== undefined;

      // Build system parameter with cache control if needed
      const systemParam = this.buildSystemParam(systemContent, request.cacheControl?.system);

      // Build messages with cache control if needed
      const messages = this.convertMessages(request.messages, request.cacheControl?.lastNMessages);

      // Build tools with cache control if needed
      const tools = request.tools
        ? this.convertTools(request.tools, request.cacheControl?.tools)
        : undefined;

      if (useCaching) {
        // Use prompt caching beta API
        const response = await this.client!.beta.promptCaching.messages.create({
          model: this.config!.model || 'claude-sonnet-4-5-20250929',
          max_tokens: this.config!.maxTokens || 4096,
          temperature: this.config!.temperature,
          top_p: this.config!.topP,
          top_k: this.config!.topK,
          stop_sequences: this.config!.stopSequences,
          system: systemParam,
          messages: messages as Anthropic.Beta.PromptCaching.PromptCachingBetaMessageParam[],
          tools: tools as Anthropic.Beta.PromptCaching.PromptCachingBetaTool[] | undefined,
        });

        return this.convertResponse(response);
      } else {
        // Use regular API
        const response = await this.client!.messages.create({
          model: this.config!.model || 'claude-sonnet-4-5-20250929',
          max_tokens: this.config!.maxTokens || 4096,
          temperature: this.config!.temperature,
          top_p: this.config!.topP,
          top_k: this.config!.topK,
          stop_sequences: this.config!.stopSequences,
          system: systemContent,
          messages: messages as Anthropic.MessageParam[],
          tools: tools as Anthropic.Tool[] | undefined,
        });

        return this.convertResponse(response);
      }
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Send a streaming message to Claude
   * @param request - LLM request
   * @returns Async iterator of stream chunks
   * @throws AIProviderError on API errors
   */
  public async *sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk> {
    this.ensureConfigured();

    try {
      // Extract system message if present
      const systemMessage = request.messages.find((m) => m.role === 'system');
      const systemContent = systemMessage
        ? typeof systemMessage.content === 'string'
          ? systemMessage.content
          : ''
        : undefined;

      const stream = await this.client!.messages.stream({
        model: this.config!.model || 'claude-sonnet-4-5-20250929',
        max_tokens: this.config!.maxTokens || 4096,
        temperature: this.config!.temperature,
        top_p: this.config!.topP,
        top_k: this.config!.topK,
        stop_sequences: this.config!.stopSequences,
        system: systemContent,
        messages: this.convertMessages(request.messages),
        tools: request.tools ? this.convertTools(request.tools) : undefined,
      });

      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          yield {
            type: 'content',
            content: event.delta.text,
          };
        } else if (event.type === 'message_stop') {
          const finalMessage = await stream.finalMessage();
          yield {
            type: 'done',
            usage: {
              inputTokens: finalMessage.usage.input_tokens,
              outputTokens: finalMessage.usage.output_tokens,
              totalTokens: finalMessage.usage.input_tokens + finalMessage.usage.output_tokens,
            },
            finishReason: this.convertStopReason(finalMessage.stop_reason),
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
    // Claude API doesn't have a models endpoint, return static list
    return [
      {
        id: 'claude-sonnet-4-5-20250929',
        name: 'Claude Sonnet 4.5',
        description: 'Highest intelligence across most tasks',
        contextWindow: 200000,
        maxOutputTokens: 8192,
        supportedModalities: ['text', 'image'],
      },
      {
        id: 'claude-opus-4-1-20250805',
        name: 'Claude Opus 4.1',
        description: 'Exceptional for specialized complex tasks',
        contextWindow: 200000,
        maxOutputTokens: 16384,
        supportedModalities: ['text', 'image'],
      },
      {
        id: 'claude-sonnet-4-20250514',
        name: 'Claude Sonnet 4',
        description: 'Balanced performance and cost',
        contextWindow: 200000,
        maxOutputTokens: 8192,
        supportedModalities: ['text', 'image'],
      },
      {
        id: 'claude-3-7-sonnet-20250219',
        name: 'Claude 3.7 Sonnet',
        description: 'Extended thinking capabilities',
        contextWindow: 200000,
        maxOutputTokens: 8192,
        supportedModalities: ['text', 'image'],
      },
      {
        id: 'claude-3-5-haiku-20241022',
        name: 'Claude Haiku 3.5',
        description: 'Fastest model for simple tasks',
        contextWindow: 200000,
        maxOutputTokens: 8192,
        supportedModalities: ['text', 'image'],
      },
      {
        id: 'claude-3-haiku-20240307',
        name: 'Claude Haiku 3',
        description: 'Cost-effective for high-volume tasks',
        contextWindow: 200000,
        maxOutputTokens: 4096,
        supportedModalities: ['text', 'image'],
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
      await this.client.messages.create({
        model: 'claude-3-haiku-20240307',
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
   * Uses a simple approximation: ~4 characters per token
   * For accurate token counting, consider using a tokenizer library
   * @param text - Text to count tokens for
   * @param _model - Model to use for tokenization (ignored, uses approximation)
   * @returns Number of tokens
   */
  public countTokens(text: string, _model: string = 'claude-sonnet-4-5-20250929'): number {
    // Simple approximation: ~4 characters per token
    // Claude API doesn't provide a native token counting endpoint
    // For production use, consider using the @anthropic-ai/tokenizer package
    const approxTokens = Math.ceil(text.length / 4);
    return approxTokens;
  }

  // Private helper methods

  private buildSystemParam(
    systemContent: string | undefined,
    enableCaching?: boolean
  ): string | Anthropic.Beta.PromptCaching.PromptCachingBetaTextBlockParam[] | undefined {
    if (!systemContent) return undefined;
    if (!enableCaching) return systemContent;

    // Return as array with cache control
    return [
      {
        type: 'text' as const,
        text: systemContent,
        cache_control: { type: 'ephemeral' as const },
      },
    ];
  }

  private convertMessages(
    messages: LLMMessage[],
    cacheLastN?: number
  ): Anthropic.MessageParam[] | Anthropic.Beta.PromptCaching.PromptCachingBetaMessageParam[] {
    // Convert AnyAI messages to Anthropic format
    // Handle system messages separately (extract to system parameter)
    const filteredMessages = messages.filter((m) => m.role !== 'system');

    if (!cacheLastN) {
      return filteredMessages.map((msg) => ({
        role: msg.role as 'user' | 'assistant',
        content:
          typeof msg.content === 'string' ? msg.content : this.convertContentParts(msg.content),
      }));
    }

    // Add cache control to the last N messages
    const totalMessages = filteredMessages.length;
    const cacheStartIndex = Math.max(0, totalMessages - cacheLastN);

    return filteredMessages.map((msg, index) => {
      const shouldCache = index >= cacheStartIndex && index === totalMessages - 1;
      const content =
        typeof msg.content === 'string' ? msg.content : this.convertContentParts(msg.content);

      if (shouldCache && typeof content === 'string') {
        // Convert string to text block with cache control
        return {
          role: msg.role as 'user' | 'assistant',
          content: [
            {
              type: 'text' as const,
              text: content,
              cache_control: { type: 'ephemeral' as const },
            } as Anthropic.Beta.PromptCaching.PromptCachingBetaTextBlockParam,
          ],
        };
      } else if (shouldCache && Array.isArray(content)) {
        // Add cache control to last content block
        const contentCopy = [...content] as Array<
          | Anthropic.TextBlock
          | Anthropic.ImageBlockParam
          | Anthropic.Beta.PromptCaching.PromptCachingBetaTextBlockParam
        >;
        const lastBlock = contentCopy[contentCopy.length - 1];
        if (lastBlock && 'text' in lastBlock) {
          contentCopy[contentCopy.length - 1] = {
            type: 'text' as const,
            text: lastBlock.text,
            cache_control: { type: 'ephemeral' as const },
          } as Anthropic.Beta.PromptCaching.PromptCachingBetaTextBlockParam;
        }
        return {
          role: msg.role as 'user' | 'assistant',
          content: contentCopy,
        };
      }

      return {
        role: msg.role as 'user' | 'assistant',
        content,
      };
    });
  }

  private convertContentParts(
    parts: ContentPart[]
  ): Array<Anthropic.TextBlock | Anthropic.ImageBlockParam> {
    // Convert AnyAI content parts to Anthropic format
    const result: Array<Anthropic.TextBlock | Anthropic.ImageBlockParam> = [];

    for (const part of parts) {
      if (part.type === 'text') {
        result.push({ type: 'text' as const, text: part.text });
      } else {
        if (part.source.type === 'base64') {
          result.push({
            type: 'image' as const,
            source: {
              type: 'base64' as const,
              media_type: (part.source.mimeType || 'image/jpeg') as
                | 'image/jpeg'
                | 'image/png'
                | 'image/gif'
                | 'image/webp',
              data: part.source.data,
            },
          });
        } else {
          result.push({
            type: 'image',
            source: {
              type: 'url',
              url: part.source.data,
            },
          } as unknown as Anthropic.ImageBlockParam);
        }
      }
    }

    return result;
  }

  private convertTools(
    tools: Tool[],
    enableCaching?: boolean
  ): Anthropic.Tool[] | Anthropic.Beta.PromptCaching.PromptCachingBetaTool[] {
    if (!enableCaching) {
      return tools.map((tool) => ({
        name: tool.name,
        description: tool.description,
        input_schema: tool.inputSchema,
      }));
    }

    // Add cache control to the last tool
    return tools.map((tool, index) => {
      const isLastTool = index === tools.length - 1;
      return {
        name: tool.name,
        description: tool.description,
        input_schema: tool.inputSchema,
        ...(isLastTool ? { cache_control: { type: 'ephemeral' as const } } : {}),
      };
    });
  }

  private convertResponse(
    response: Anthropic.Message | Anthropic.Beta.PromptCaching.PromptCachingBetaMessage
  ): LLMResponse {
    const textContent = response.content
      .filter((c): c is Anthropic.TextBlock => c.type === 'text')
      .map((c) => c.text)
      .join('');

    const toolCalls: ToolCall[] = response.content
      .filter((c): c is Anthropic.ToolUseBlock => c.type === 'tool_use')
      .map((c) => ({
        id: c.id,
        name: c.name,
        input: c.input as Record<string, unknown>,
      }));

    // Check if response has cache usage info (from prompt caching beta)
    const usage = response.usage as Anthropic.Beta.PromptCaching.PromptCachingBetaUsage;
    const hasCacheInfo =
      'cache_creation_input_tokens' in usage || 'cache_read_input_tokens' in usage;

    return {
      content: textContent,
      toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
      usage: {
        inputTokens: usage.input_tokens,
        outputTokens: usage.output_tokens,
        totalTokens: usage.input_tokens + usage.output_tokens,
        ...(hasCacheInfo
          ? {
              cacheCreationInputTokens: usage.cache_creation_input_tokens || 0,
              cacheReadInputTokens: usage.cache_read_input_tokens || 0,
            }
          : {}),
      },
      model: response.model,
      finishReason: this.convertStopReason(response.stop_reason),
    };
  }

  private convertStopReason(
    reason: string | null
  ): 'stop' | 'length' | 'content_filter' | 'tool_calls' {
    switch (reason) {
      case 'end_turn':
        return 'stop';
      case 'max_tokens':
        return 'length';
      case 'tool_use':
        return 'tool_calls';
      default:
        return 'stop';
    }
  }

  private handleError(error: Error | AIProviderError): AIProviderError {
    if (error instanceof AIProviderError) {
      return error;
    }
    if (error instanceof Anthropic.APIError) {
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
