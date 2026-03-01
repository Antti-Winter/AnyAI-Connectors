import {
  GoogleGenerativeAI,
  type GenerativeModel,
  type Content,
  type Part,
  type Tool as GeminiTool,
  type FunctionDeclarationSchema,
  type SafetySetting,
  HarmCategory,
  HarmBlockThreshold,
} from '@google/generative-ai';
import { GoogleAICacheManager } from '@google/generative-ai/server';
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
 * Gemini API response type
 * Internal type for Gemini SDK response structure
 */
interface GeminiApiResponse {
  text: () => string;
  candidates?: Array<{
    finishReason?: string;
    content?: {
      parts: Array<{
        text?: string;
        functionCall?: {
          name: string;
          args: Record<string, unknown>;
        };
      }>;
    };
  }>;
  usageMetadata?: {
    promptTokenCount: number;
    candidatesTokenCount: number;
    totalTokenCount: number;
  };
}

/**
 * Gemini Safety Setting
 * Controls content filtering for specific harm categories
 */
export interface GeminiSafetySetting {
  category: HarmCategory | string;
  threshold: HarmBlockThreshold | string;
}

/**
 * Configuration specifically for Gemini provider
 */
export interface GeminiProviderConfig extends LLMProviderConfig {
  apiKey: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  topK?: number;
  stopSequences?: string[];
  timeout?: number;
  safetySettings?: GeminiSafetySetting[];
}

/**
 * Google Gemini LLM Provider
 * Implements ILLMProvider for Gemini API
 * Supports native multimodal (text, image, video, audio), 2M context window
 */
export class GeminiProvider implements ILLMProvider {
  public readonly name = 'Google Gemini';
  public readonly version = '1.0.0';
  public readonly supportedModalities = ['text', 'image', 'video', 'audio'] as const;
  public readonly supportsStreaming = true;
  public readonly supportsToolUse = true;

  private client: GoogleGenerativeAI | null = null;
  private model: GenerativeModel | null = null;
  private config: GeminiProviderConfig | null = null;
  private cacheManager: GoogleAICacheManager | null = null;

  /**
   * Configure the Gemini provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: GeminiProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Gemini provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...config };
    this.client = new GoogleGenerativeAI(config.apiKey);
    this.cacheManager = new GoogleAICacheManager(config.apiKey);

    // Initialize model with generation config, safety settings, and cached content
    const modelName = config.model || 'gemini-1.5-flash';

    // Convert safety settings if provided
    const safetySettings: SafetySetting[] | undefined = config.safetySettings?.map((setting) => ({
      category: setting.category as HarmCategory,
      threshold: setting.threshold as HarmBlockThreshold,
    }));

    this.model = this.client.getGenerativeModel({
      model: modelName,
      generationConfig: {
        maxOutputTokens: config.maxTokens,
        temperature: config.temperature,
        topP: config.topP,
        topK: config.topK,
        stopSequences: config.stopSequences,
      },
      safetySettings,
    });
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: LLMProviderConfig): boolean {
    const geminiConfig = config as GeminiProviderConfig;
    return typeof geminiConfig.apiKey === 'string' && geminiConfig.apiKey.length > 0;
  }

  /**
   * Send a message to Gemini
   * @param request - LLM request
   * @returns Promise that returns LLM response
   * @throws AIProviderError on API errors
   */
  public async sendMessage(request: LLMRequest): Promise<LLMResponse> {
    this.ensureConfigured();

    try {
      // Convert messages to Gemini format (async for URL image fetching)
      const contents = await this.convertMessages(request.messages);

      // Convert tools if provided
      const tools =
        request.tools && request.tools.length > 0 ? this.convertTools(request.tools) : undefined;

      // Handle JSON mode - create temporary model with responseMimeType if needed
      const modelToUse = this.getModelForRequest(request);

      // Start chat session with tools
      const chat = modelToUse.startChat({
        history: contents.slice(0, -1),
        tools,
      });

      // Send last message
      const lastMessage = contents[contents.length - 1];
      if (!lastMessage) {
        throw new AIProviderError('No messages to send', 'INVALID_REQUEST', undefined, this.name);
      }
      const result = await chat.sendMessage(lastMessage.parts);

      const response = await result.response;
      return this.convertResponse(response);
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Send a streaming message to Gemini
   * @param request - LLM request
   * @returns Async iterator of stream chunks
   * @throws AIProviderError on API errors
   */
  public async *sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk> {
    this.ensureConfigured();

    try {
      // Convert messages to Gemini format (async for URL image fetching)
      const contents = await this.convertMessages(request.messages);

      // Convert tools if provided
      const tools =
        request.tools && request.tools.length > 0 ? this.convertTools(request.tools) : undefined;

      // Handle JSON mode - create temporary model with responseMimeType if needed
      const modelToUse = this.getModelForRequest(request);

      // Start chat session with tools
      const chat = modelToUse.startChat({
        history: contents.slice(0, -1),
        tools,
      });

      // Send last message with streaming
      const lastMessage = contents[contents.length - 1];
      if (!lastMessage) {
        throw new AIProviderError('No messages to send', 'INVALID_REQUEST', undefined, this.name);
      }
      const result = await chat.sendMessageStream(lastMessage.parts);

      let totalInputTokens = 0;
      let totalOutputTokens = 0;

      // Stream chunks
      for await (const chunk of result.stream) {
        const text = chunk.text();
        if (text) {
          yield {
            type: 'content',
            content: text,
          };
        }

        // Accumulate token usage if available
        if (chunk.usageMetadata) {
          totalInputTokens = chunk.usageMetadata.promptTokenCount || 0;
          totalOutputTokens = chunk.usageMetadata.candidatesTokenCount || 0;
        }
      }

      // Send done chunk with usage
      const response = await result.response;
      yield {
        type: 'done',
        usage: {
          inputTokens: response.usageMetadata?.promptTokenCount || totalInputTokens,
          outputTokens: response.usageMetadata?.candidatesTokenCount || totalOutputTokens,
          totalTokens:
            response.usageMetadata?.totalTokenCount || totalInputTokens + totalOutputTokens,
        },
        finishReason: this.convertFinishReason(response.candidates?.[0]?.finishReason),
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
    // Gemini API doesn't have a models endpoint, return curated list
    return [
      {
        id: 'gemini-2.0-flash-exp',
        name: 'Gemini 2.0 Flash Experimental',
        description: 'Next-generation model with multimodal capabilities',
        contextWindow: 1048576, // 1M tokens
        maxOutputTokens: 8192,
        supportedModalities: ['text', 'image', 'video', 'audio'],
      },
      {
        id: 'gemini-exp-1206',
        name: 'Gemini Experimental 1206',
        description: 'Experimental model with advanced reasoning',
        contextWindow: 2097152, // 2M tokens
        maxOutputTokens: 8192,
        supportedModalities: ['text', 'image'],
      },
      {
        id: 'gemini-1.5-pro',
        name: 'Gemini 1.5 Pro',
        description: 'Most capable model with 2M context',
        contextWindow: 2097152, // 2M tokens
        maxOutputTokens: 8192,
        supportedModalities: ['text', 'image', 'video', 'audio'],
      },
      {
        id: 'gemini-1.5-flash',
        name: 'Gemini 1.5 Flash',
        description: 'Fast and efficient model',
        contextWindow: 1048576, // 1M tokens
        maxOutputTokens: 8192,
        supportedModalities: ['text', 'image', 'video', 'audio'],
      },
      {
        id: 'gemini-1.5-flash-8b',
        name: 'Gemini 1.5 Flash 8B',
        description: 'Smallest and fastest model',
        contextWindow: 1048576, // 1M tokens
        maxOutputTokens: 8192,
        supportedModalities: ['text', 'image', 'video', 'audio'],
      },
    ];
  }

  /**
   * Check provider health
   * @returns true if healthy
   */
  public async healthCheck(): Promise<boolean> {
    try {
      if (!this.model) return false;

      // Simple test message using configured model
      const result = await this.model.generateContent('Hello');
      const response = await result.response;

      return !!response.text();
    } catch {
      return false;
    }
  }

  /**
   * Count tokens in text or messages
   * Uses Gemini SDK's native countTokens API for accurate token counting
   * @param input - Text string or array of messages to count tokens for
   * @returns Promise with number of tokens
   * @throws AIProviderError if provider not configured or API error occurs
   */
  public async countTokens(input: string | LLMMessage[]): Promise<number> {
    this.ensureConfigured();

    try {
      // If input is a string, count tokens directly
      if (typeof input === 'string') {
        const result = await this.model!.countTokens(input);
        return result.totalTokens;
      }

      // If input is an array of messages, convert to Gemini format and count
      const contents = await this.convertMessages(input);
      const result = await this.model!.countTokens({ contents });
      return result.totalTokens;
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Get the cache manager instance for managing content caches
   * Context caching allows you to pass some content to the model once,
   * cache the input tokens, and then refer to the cached tokens for
   * subsequent requests to reduce cost and latency
   * @returns GoogleAICacheManager instance
   * @throws AIProviderError if provider not configured
   */
  public getCacheManager(): GoogleAICacheManager {
    this.ensureConfigured();
    return this.cacheManager!;
  }

  // Private helper methods

  /**
   * Get the appropriate model for a request, handling JSON mode
   * @param request - LLM request
   * @returns GenerativeModel instance configured for the request
   */
  private getModelForRequest(request: LLMRequest): GenerativeModel {
    // If JSON mode is requested, create a temporary model with responseMimeType
    if (request.responseFormat && typeof request.responseFormat === 'object') {
      const format = request.responseFormat as { type?: string };
      if (format.type === 'json_object') {
        // Convert safety settings if provided
        const safetySettings: SafetySetting[] | undefined = this.config!.safetySettings?.map(
          (setting) => ({
            category: setting.category as HarmCategory,
            threshold: setting.threshold as HarmBlockThreshold,
          })
        );

        return this.client!.getGenerativeModel({
          model: this.config!.model || 'gemini-1.5-flash',
          generationConfig: {
            maxOutputTokens: this.config!.maxTokens,
            temperature: this.config!.temperature,
            topP: this.config!.topP,
            topK: this.config!.topK,
            stopSequences: this.config!.stopSequences,
            responseMimeType: 'application/json',
          },
          safetySettings,
        });
      }
    }

    // Otherwise use the configured model
    return this.model!;
  }

  private async convertMessages(messages: LLMMessage[]): Promise<Content[]> {
    // Gemini format: array of Content objects with role and parts
    // System messages are prepended to first user message
    const systemMessage = messages.find((m) => m.role === 'system');
    const systemContent = systemMessage
      ? typeof systemMessage.content === 'string'
        ? systemMessage.content
        : ''
      : undefined;

    const contents: Content[] = [];
    let firstUserMessageProcessed = false;

    for (const msg of messages) {
      if (msg.role === 'system') continue;

      // Convert role
      const role = msg.role === 'assistant' ? 'model' : 'user';

      // Convert content to parts
      let parts: Part[];
      if (typeof msg.content === 'string') {
        // Prepend system message to first user message
        if (msg.role === 'user' && !firstUserMessageProcessed && systemContent) {
          parts = [{ text: `${systemContent}\n\n${msg.content}` }];
          firstUserMessageProcessed = true;
        } else {
          parts = [{ text: msg.content }];
        }
      } else {
        parts = await this.convertContentPartsAsync(msg.content);
        // Prepend system message to first user message
        if (msg.role === 'user' && !firstUserMessageProcessed && systemContent) {
          parts.unshift({ text: systemContent });
          firstUserMessageProcessed = true;
        }
      }

      contents.push({ role, parts });
    }

    return contents;
  }

  private async convertContentPartsAsync(parts: ContentPart[]): Promise<Part[]> {
    // Convert AnyAI content parts to Gemini format
    const result: Part[] = [];

    for (const part of parts) {
      if (part.type === 'text') {
        result.push({ text: part.text });
      } else if (part.type === 'image') {
        // Image part
        if (part.source.type === 'base64') {
          result.push({
            inlineData: {
              mimeType: part.source.mimeType || 'image/jpeg',
              data: part.source.data,
            },
          });
        } else {
          // URL images: fetch and convert to base64
          await this.fetchAndConvertMedia(
            part.source.data,
            part.source.mimeType || 'image/jpeg',
            'IMAGE',
            result
          );
        }
      } else if (part.type === 'video') {
        // Video part - Gemini native multimodal support (up to 6h)
        if (part.source.type === 'base64') {
          result.push({
            inlineData: {
              mimeType: part.source.mimeType || 'video/mp4',
              data: part.source.data,
            },
          });
        } else {
          // URL videos: fetch and convert to base64
          await this.fetchAndConvertMedia(
            part.source.data,
            part.source.mimeType || 'video/mp4',
            'VIDEO',
            result
          );
        }
      } else if (part.type === 'audio') {
        // Audio part - Gemini native multimodal support
        if (part.source.type === 'base64') {
          result.push({
            inlineData: {
              mimeType: part.source.mimeType || 'audio/mp3',
              data: part.source.data,
            },
          });
        } else {
          // URL audio: fetch and convert to base64
          await this.fetchAndConvertMedia(
            part.source.data,
            part.source.mimeType || 'audio/mp3',
            'AUDIO',
            result
          );
        }
      }
    }

    return result;
  }

  /**
   * Fetch media from URL and convert to base64 for Gemini API
   * @param url - Media URL
   * @param mimeType - MIME type
   * @param mediaType - Media type for error messages
   * @param result - Result array to push converted media to
   */
  private async fetchAndConvertMedia(
    url: string,
    mimeType: string,
    mediaType: 'IMAGE' | 'VIDEO' | 'AUDIO',
    result: Part[]
  ): Promise<void> {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch ${mediaType.toLowerCase()}: ${response.statusText}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const base64Data = Buffer.from(arrayBuffer).toString('base64');

      // Detect MIME type from response or use provided
      const detectedMimeType = response.headers.get('content-type') || mimeType;

      result.push({
        inlineData: {
          mimeType: detectedMimeType,
          data: base64Data,
        },
      });
    } catch (error) {
      throw new AIProviderError(
        `Failed to fetch ${mediaType.toLowerCase()} from URL: ${error instanceof Error ? error.message : 'Unknown error'}`,
        `${mediaType}_FETCH_ERROR`,
        undefined,
        this.name
      );
    }
  }

  /**
   * Convert AnyAI tools to Gemini function declarations format
   * Supports both function calling and code execution
   * @param tools - Array of tools to convert
   * @returns Array of Gemini tool declarations
   */
  private convertTools(tools: Tool[]): GeminiTool[] {
    // Convert to Gemini function calling format or code execution
    return tools.map((tool) => {
      // Special case: code_execution tool
      if (tool.name === 'code_execution') {
        // Gemini SDK code execution tool format
        return { codeExecution: {} } as GeminiTool;
      }

      // Regular function calling
      return {
        functionDeclarations: [
          {
            name: tool.name,
            description: tool.description,
            // AnyAI inputSchema is compatible with Gemini FunctionDeclarationSchema
            // Type assertion is safe because both follow OpenAPI 3.0 spec
            parameters: tool.inputSchema as unknown as FunctionDeclarationSchema,
          },
        ],
      } as GeminiTool;
    });
  }

  private convertResponse(response: unknown): LLMResponse {
    const geminiResponse = response as GeminiApiResponse;
    const text = geminiResponse.text();
    const candidate = geminiResponse.candidates?.[0];

    // Extract tool calls if present
    const toolCalls: ToolCall[] = [];
    if (candidate?.content?.parts) {
      for (const part of candidate.content.parts) {
        if (part.functionCall) {
          toolCalls.push({
            id: `call_${Date.now()}`, // Gemini doesn't provide call IDs
            name: part.functionCall.name,
            input: part.functionCall.args as Record<string, unknown>,
          });
        }
      }
    }

    return {
      content: text,
      toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
      usage: {
        inputTokens: geminiResponse.usageMetadata?.promptTokenCount || 0,
        outputTokens: geminiResponse.usageMetadata?.candidatesTokenCount || 0,
        totalTokens: geminiResponse.usageMetadata?.totalTokenCount || 0,
      },
      model: this.config!.model || 'gemini-1.5-flash',
      finishReason: this.convertFinishReason(candidate?.finishReason),
    };
  }

  private convertFinishReason(
    reason: string | undefined
  ): 'stop' | 'length' | 'content_filter' | 'tool_calls' {
    switch (reason) {
      case 'STOP':
        return 'stop';
      case 'MAX_TOKENS':
        return 'length';
      case 'SAFETY':
      case 'RECITATION':
        return 'content_filter';
      case 'FUNCTION_CALL':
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
    if (!this.model || !this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }
  }
}
