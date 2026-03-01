import { Mistral } from '@mistralai/mistralai';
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
import type * as MistralTypes from '@mistralai/mistralai/models/components';

/**
 * Configuration specifically for Mistral AI provider
 */
export interface MistralProviderConfig extends LLMProviderConfig {
  apiKey: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  stopSequences?: string[];
  baseURL?: string;
  timeout?: number;
}

/**
 * Agents API - Web Search
 */
export interface WebSearchOptions {
  connector?: 'web_search' | 'web_search_premium';
  maxResults?: number;
}

export interface WebSearchResult {
  title: string;
  url: string;
  snippet?: string;
  source?: string;
}

/**
 * Agents API - Image Generation
 */
export interface ImageGenOptions {
  width?: number;
  height?: number;
}

export interface MistralImageGenResult {
  fileId: string;
  fileName: string;
  mimeType: string;
  url?: string;
}

/**
 * Agents API - Code Execution
 */
export interface CodeExecutionResult {
  output: string;
  error?: string;
  executionTime?: number;
}

/**
 * Mistral OCR
 */
export interface MistralDocumentInput {
  content: Buffer | Uint8Array | string;
  mimeType?: string;
}

export interface MistralOCRResult {
  text: string;
  pages?: Array<{
    pageNumber: number;
    text: string;
  }>;
  language?: string;
}

/**
 * Voxtral Transcription
 */
export interface MistralAudioInput {
  content: Buffer | Uint8Array | string;
  mimeType?: string;
}

export interface TranscriptionOptions {
  language?: string;
  timestampGranularities?: 'segment'[];
}

export interface MistralTranscriptionResult {
  text: string;
  language?: string;
  segments?: Array<{
    start: number;
    end: number;
    text: string;
  }>;
}

/**
 * Codestral Fill-in-the-Middle
 */
export interface CodeCompletionRequest {
  prompt: string;
  suffix?: string;
  language?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface CodeCompletionResponse {
  completion: string;
  model: string;
}

/**
 * Mistral AI LLM Provider
 * Implements ILLMProvider for Mistral AI API
 * Supports text and audio modalities, streaming, and tool use
 */
export class MistralProvider implements ILLMProvider {
  public readonly name = 'Mistral AI';
  public readonly version = '1.0.0';
  public readonly supportedModalities = ['text', 'audio'] as const;
  public readonly supportsStreaming = true;
  public readonly supportsToolUse = true;

  private client: Mistral | null = null;
  private config: MistralProviderConfig | null = null;

  /**
   * Configure the Mistral AI provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: MistralProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Mistral AI provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...config };
    this.client = new Mistral({
      apiKey: config.apiKey,
      serverURL: config.baseURL,
      timeoutMs: config.timeout,
    });
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: LLMProviderConfig): boolean {
    const mistralConfig = config as MistralProviderConfig;
    return typeof mistralConfig.apiKey === 'string' && mistralConfig.apiKey.length > 0;
  }

  /**
   * Send a message to Mistral AI
   * @param request - LLM request
   * @returns Promise that returns LLM response
   * @throws AIProviderError on API errors
   */
  public async sendMessage(request: LLMRequest): Promise<LLMResponse> {
    this.ensureConfigured();

    try {
      const response = await this.client!.chat.complete({
        model: this.config!.model || 'mistral-large-latest',
        maxTokens: this.config!.maxTokens,
        temperature: this.config!.temperature,
        topP: this.config!.topP,
        stop: this.config!.stopSequences,
        messages: this.convertMessages(request.messages),
        tools: request.tools ? this.convertTools(request.tools) : undefined,
        responseFormat: request.responseFormat as MistralTypes.ResponseFormat | undefined,
      });

      return this.convertResponse(response);
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Send a streaming message to Mistral AI
   * @param request - LLM request
   * @returns Async iterator of stream chunks
   * @throws AIProviderError on API errors
   */
  public async *sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk> {
    this.ensureConfigured();

    try {
      const stream = await this.client!.chat.stream({
        model: this.config!.model || 'mistral-large-latest',
        maxTokens: this.config!.maxTokens,
        temperature: this.config!.temperature,
        topP: this.config!.topP,
        stop: this.config!.stopSequences,
        messages: this.convertMessages(request.messages),
        tools: request.tools ? this.convertTools(request.tools) : undefined,
        responseFormat: request.responseFormat as MistralTypes.ResponseFormat | undefined,
      });

      let totalInputTokens = 0;
      let totalOutputTokens = 0;
      let finishReason: 'stop' | 'length' | 'content_filter' | 'tool_calls' = 'stop';
      const accumulatedToolCalls: Map<number, Partial<ToolCall>> = new Map();

      for await (const event of stream) {
        if (event.data?.choices && event.data.choices.length > 0) {
          const choice = event.data.choices[0];
          if (!choice) continue;

          // Handle content delta
          if (choice.delta?.content) {
            const contentText =
              typeof choice.delta.content === 'string'
                ? choice.delta.content
                : this.extractTextFromContentChunks(choice.delta.content);

            if (contentText) {
              yield {
                type: 'content',
                content: contentText,
              };
            }
          }

          // Handle tool call deltas
          if (choice.delta?.toolCalls) {
            for (const toolCall of choice.delta.toolCalls) {
              if (toolCall.id && toolCall.function?.arguments) {
                const existing = accumulatedToolCalls.get(choice.index) || {};
                const args =
                  typeof toolCall.function.arguments === 'string'
                    ? toolCall.function.arguments
                    : JSON.stringify(toolCall.function.arguments);

                accumulatedToolCalls.set(choice.index, {
                  id: toolCall.id,
                  name: toolCall.function?.name || existing.name || '',
                  input: args ? JSON.parse(args) : existing.input || {},
                });
              }
            }
          }

          // Handle finish reason
          if (choice.finishReason) {
            finishReason = this.convertFinishReason(choice.finishReason);
          }
        }

        // Handle usage information
        if (event.data?.usage) {
          totalInputTokens = event.data.usage.promptTokens || 0;
          totalOutputTokens = event.data.usage.completionTokens || 0;
        }
      }

      // Send accumulated tool calls if any
      for (const toolCall of accumulatedToolCalls.values()) {
        if (toolCall.id && toolCall.name) {
          yield {
            type: 'tool_call',
            toolCall: toolCall as ToolCall,
          };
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
    this.ensureConfigured();

    try {
      const response = await this.client!.models.list();

      if (!response.data) {
        return this.getDefaultModels();
      }

      return response.data.map((model) => ({
        id: model.id || '',
        name: model.name || model.id || '',
        description: model.description || undefined,
        contextWindow: model.maxContextLength || 32000,
        maxOutputTokens: model.maxContextLength || 8192,
        supportedModalities: this.getModelModalities(model.id || ''),
      }));
    } catch {
      // If models API fails, return default list
      return this.getDefaultModels();
    }
  }

  /**
   * Check provider health
   * @returns true if healthy
   */
  public async healthCheck(): Promise<boolean> {
    return this.client !== null;
  }

  /**
   * Count tokens in text
   * Uses a simple approximation: ~4 characters per token
   * For accurate token counting, consider using a tokenizer library
   * @param text - Text to count tokens for
   * @param _model - Model to use for tokenization (ignored, uses approximation)
   * @returns Number of tokens
   */
  public countTokens(text: string, _model: string = 'mistral-large-latest'): number {
    // Simple approximation: ~4 characters per token
    // Mistral API doesn't provide a native token counting endpoint
    const approxTokens = Math.ceil(text.length / 4);
    return approxTokens;
  }

  // Mistral-Specific Features

  /**
   * Search the web using Mistral Agents API
   * @param query - Search query
   * @param options - Search options (connector type, max results)
   * @returns Array of search results
   * @throws AIProviderError on API errors
   */
  public async searchWeb(query: string, options?: WebSearchOptions): Promise<WebSearchResult[]> {
    this.ensureConfigured();

    try {
      const connector = options?.connector || 'web_search';

      // Create agent with web search capability
      const agent = await this.client!.beta.agents.create({
        model: this.config!.model || 'mistral-large-latest',
        name: 'Web Search Agent',
        description: 'Agent for web search',
        instructions: `Search the web for: ${query}. Provide up to ${options?.maxResults || 10} results.`,
        tools: [{ type: connector }],
      });

      // Start conversation to trigger search
      const conversation = await this.client!.beta.conversations.start({
        agentId: agent.id,
        inputs: query,
      });

      // Extract search results from conversation outputs
      const results: WebSearchResult[] = [];

      // Parse the agent's response to extract search results
      if (conversation.outputs && conversation.outputs.length > 0) {
        for (const output of conversation.outputs) {
          // Check if this is a MessageOutputEntry
          if ('content' in output && output.content) {
            // Extract structured results from the response
            const content = typeof output.content === 'string' ? output.content : '';

            // Parse the content for URLs and titles
            // This is a simplified parser - in production, you might want more robust parsing
            const urlRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
            let match;

            while (
              (match = urlRegex.exec(content)) !== null &&
              results.length < (options?.maxResults || 10)
            ) {
              results.push({
                title: match[1] || '',
                url: match[2] || '',
                snippet: content.substring(match.index, match.index + 200),
              });
            }
          }
        }
      }

      // If no results found in structured format, return basic result
      if (results.length === 0 && conversation.outputs && conversation.outputs.length > 0) {
        const lastOutput = conversation.outputs[conversation.outputs.length - 1];
        if (lastOutput && 'content' in lastOutput && lastOutput.content) {
          results.push({
            title: 'Search Result',
            url: '',
            snippet:
              typeof lastOutput.content === 'string' ? lastOutput.content.substring(0, 200) : '',
          });
        }
      }

      return results;
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Generate image using FLUX via Mistral Agents API
   * @param prompt - Image generation prompt
   * @param options - Generation options
   * @returns Generated image metadata
   * @throws AIProviderError on API errors
   */
  public async generateImage(
    prompt: string,
    options?: ImageGenOptions
  ): Promise<MistralImageGenResult> {
    this.ensureConfigured();

    try {
      // Create agent with image generation capability
      const agent = await this.client!.beta.agents.create({
        model: this.config!.model || 'mistral-medium-latest',
        name: 'Image Generation Agent',
        description: 'Agent for image generation',
        instructions: `Generate an image with the following specifications: ${prompt}${
          options?.width ? ` Width: ${options.width}px` : ''
        }${options?.height ? ` Height: ${options.height}px` : ''}. Use the image generation tool.`,
        tools: [{ type: 'image_generation' }],
        completionArgs: {
          temperature: 0.3,
          topP: 0.95,
        },
      });

      // Start conversation to trigger image generation
      const conversation = await this.client!.beta.conversations.start({
        agentId: agent.id,
        inputs: prompt,
      });

      // Extract image information from conversation outputs
      let imageResult: MistralImageGenResult | null = null;

      if (conversation.outputs && conversation.outputs.length > 0) {
        for (const output of conversation.outputs) {
          // Look for file attachments in the output
          if (
            'files' in output &&
            output.files &&
            Array.isArray(output.files) &&
            output.files.length > 0
          ) {
            const file = output.files[0];
            imageResult = {
              fileId: file.id || '',
              fileName: file.name || 'generated_image.png',
              mimeType: file.mimeType || 'image/png',
              url: file.url,
            };
            break;
          }
        }
      }

      if (!imageResult) {
        throw new AIProviderError(
          'Failed to generate image - no file returned',
          'API_ERROR',
          undefined,
          this.name
        );
      }

      return imageResult;
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Execute code using Mistral Code Interpreter (MCP)
   * @param code - Code to execute
   * @param language - Programming language
   * @returns Execution result
   * @throws AIProviderError on API errors
   */
  public async executeCode(code: string, language: string): Promise<CodeExecutionResult> {
    this.ensureConfigured();

    try {
      // Create agent with code interpreter capability
      const agent = await this.client!.beta.agents.create({
        model: this.config!.model || 'mistral-large-latest',
        name: 'Code Execution Agent',
        description: 'Agent for code execution',
        instructions: `Execute the following ${language} code and return the output. If there are any errors, include them in the error field.`,
        tools: [{ type: 'code_interpreter' }],
      });

      // Start conversation to trigger code execution
      const startTime = Date.now();
      const conversation = await this.client!.beta.conversations.start({
        agentId: agent.id,
        inputs: `Execute this ${language} code:\n\`\`\`${language}\n${code}\n\`\`\``,
      });
      const executionTime = Date.now() - startTime;

      // Extract execution results from conversation outputs
      let output = '';
      let error: string | undefined;

      if (conversation.outputs && conversation.outputs.length > 0) {
        for (const outputEntry of conversation.outputs) {
          if ('content' in outputEntry && outputEntry.content) {
            const content = typeof outputEntry.content === 'string' ? outputEntry.content : '';

            // Look for error indicators
            if (
              content.toLowerCase().includes('error') ||
              content.toLowerCase().includes('exception')
            ) {
              error = content;
            } else {
              output = content;
            }
          }
        }
      }

      return {
        output: output || '',
        error,
        executionTime,
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Extract text from PDF or image using Mistral OCR
   * @param file - Document input
   * @returns OCR result with extracted text
   * @throws AIProviderError on API errors
   */
  public async extractText(file: MistralDocumentInput): Promise<MistralOCRResult> {
    this.ensureConfigured();

    try {
      // Prepare the file content
      let fileContent: string;
      const mimeType = file.mimeType || 'image/jpeg';

      if (typeof file.content === 'string') {
        // If it's already a string (base64 or URL), use it directly
        if (file.content.startsWith('http://') || file.content.startsWith('https://')) {
          fileContent = file.content;
        } else {
          fileContent = `data:${mimeType};base64,${file.content}`;
        }
      } else if (Buffer.isBuffer(file.content)) {
        // Convert Buffer to base64
        fileContent = `data:${mimeType};base64,${file.content.toString('base64')}`;
      } else {
        // Uint8Array to base64
        const buffer = Buffer.from(file.content);
        fileContent = `data:${mimeType};base64,${buffer.toString('base64')}`;
      }

      // Use Mistral OCR model
      const response = await this.client!.chat.complete({
        model: 'mistral-ocr-latest',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Extract all text from this document. Preserve the structure and formatting.',
              },
              {
                type: 'image_url',
                imageUrl: fileContent,
              },
            ],
          },
        ],
      });

      const extractedText = this.extractTextFromContentChunks(
        response.choices[0]?.message?.content
      );

      return {
        text: extractedText || '',
        language: undefined, // Language detection not directly available in response
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Transcribe audio using Voxtral
   * @param audio - Audio input
   * @param options - Transcription options
   * @returns Transcription result
   * @throws AIProviderError on API errors
   */
  public async transcribeAudio(
    audio: MistralAudioInput,
    options?: TranscriptionOptions
  ): Promise<MistralTranscriptionResult> {
    this.ensureConfigured();

    try {
      // Prepare audio content
      let audioContent:
        | { content: Buffer | Uint8Array | string; fileName: string }
        | { fileUrl: string };

      if (typeof audio.content === 'string') {
        if (audio.content.startsWith('http://') || audio.content.startsWith('https://')) {
          // URL
          audioContent = { fileUrl: audio.content };
        } else {
          // Base64 string
          const buffer = Buffer.from(audio.content, 'base64');
          audioContent = {
            content: buffer,
            fileName: 'audio.' + this.getAudioExtension(audio.mimeType),
          };
        }
      } else {
        // Buffer or Uint8Array
        audioContent = {
          content: audio.content,
          fileName: 'audio.' + this.getAudioExtension(audio.mimeType),
        };
      }

      // Call Voxtral transcription API
      const response = await this.client!.audio.transcriptions.complete({
        model: 'voxtral-mini-latest',
        ...(audioContent as
          | { content: Buffer | Uint8Array | string; fileName: string }
          | { fileUrl: string }),
        language: options?.language,
        timestampGranularities: options?.timestampGranularities,
      });

      // Extract transcription result
      return {
        text: response.text || '',
        language: response.language || options?.language,
        segments: response.segments
          ? response.segments.map((seg) => ({
              start: seg.start || 0,
              end: seg.end || 0,
              text: seg.text || '',
            }))
          : undefined,
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Complete code using Codestral Fill-in-the-Middle
   * @param request - Code completion request
   * @returns Code completion
   * @throws AIProviderError on API errors
   */
  public async completeCode(request: CodeCompletionRequest): Promise<CodeCompletionResponse> {
    this.ensureConfigured();

    try {
      // Call Codestral FIM endpoint
      const response = await this.client!.fim.complete({
        model: 'codestral-latest',
        prompt: request.prompt,
        suffix: request.suffix,
        maxTokens: request.maxTokens,
        temperature: request.temperature,
      });

      // Extract completion
      const completion = response.choices?.[0]?.message?.content || '';

      return {
        completion: typeof completion === 'string' ? completion : '',
        model: response.model || 'codestral-latest',
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  // Private helper methods

  /**
   * Convert AnyAI messages to Mistral format
   * @param messages - AnyAI messages
   * @returns Mistral formatted messages
   */
  private convertMessages(messages: LLMMessage[]): MistralTypes.Messages[] {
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
        // User message - can be multimodal
        const content =
          typeof msg.content === 'string' ? msg.content : this.convertContentParts(msg.content);

        return {
          role: 'user' as const,
          content,
        };
      }
    });
  }

  /**
   * Convert AnyAI content parts to Mistral format
   * @param parts - AnyAI content parts
   * @returns Mistral formatted content (string or chunks)
   */
  private convertContentParts(parts: ContentPart[]): string | MistralTypes.ContentChunk[] {
    // If only text parts, return as string
    const hasNonText = parts.some((p) => p.type !== 'text');
    if (!hasNonText) {
      return parts.map((p) => (p.type === 'text' ? p.text : '')).join('');
    }

    // Convert to content chunks
    const chunks: MistralTypes.ContentChunk[] = [];

    for (const part of parts) {
      if (part.type === 'text') {
        chunks.push({
          type: 'text' as const,
          text: part.text,
        });
      } else if (part.type === 'image') {
        // Mistral supports image URLs
        const imageUrl =
          part.source.type === 'base64'
            ? `data:${part.source.mimeType || 'image/jpeg'};base64,${part.source.data}`
            : part.source.data;

        chunks.push({
          type: 'image_url' as const,
          imageUrl,
        });
      } else if (part.type === 'audio') {
        // Mistral Voxtral supports audio input
        const _audioData =
          part.source.type === 'base64'
            ? `data:${part.source.mimeType || 'audio/wav'};base64,${part.source.data}`
            : part.source.data;

        // Note: Audio chunk structure may vary - using text representation for now
        chunks.push({
          type: 'text' as const,
          text: `[Audio: ${this.getAudioFormat(part.source.mimeType)}]`,
        });
      }
    }

    return chunks;
  }

  /**
   * Convert AnyAI tools to Mistral format
   * @param tools - AnyAI tools
   * @returns Mistral formatted tools
   */
  private convertTools(tools: Tool[]): MistralTypes.Tool[] {
    return tools.map((tool) => ({
      type: 'function' as const,
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.inputSchema,
      },
    }));
  }

  /**
   * Convert Mistral response to AnyAI format
   * @param response - Mistral response
   * @returns AnyAI formatted response
   */
  private convertResponse(response: MistralTypes.ChatCompletionResponse): LLMResponse {
    const choice = response.choices[0];
    if (!choice) {
      throw new AIProviderError('No choices in response', 'API_ERROR', undefined, this.name);
    }

    const message = choice.message;
    const textContent =
      typeof message.content === 'string'
        ? message.content
        : this.extractTextFromContentChunks(message.content);

    // Extract tool calls if present
    const toolCalls: ToolCall[] | undefined = message.toolCalls?.map((tc) => {
      const args = tc.function?.arguments;
      const argsString = typeof args === 'string' ? args : JSON.stringify(args || {});
      return {
        id: tc.id || '',
        name: tc.function?.name || '',
        input: argsString ? JSON.parse(argsString) : {},
      };
    });

    return {
      content: textContent || '',
      toolCalls: toolCalls && toolCalls.length > 0 ? toolCalls : undefined,
      usage: {
        inputTokens: response.usage?.promptTokens || 0,
        outputTokens: response.usage?.completionTokens || 0,
        totalTokens: response.usage?.totalTokens || 0,
      },
      model: response.model,
      finishReason: this.convertFinishReason(choice.finishReason),
    };
  }

  /**
   * Convert Mistral finish reason to AnyAI format
   * @param reason - Mistral finish reason
   * @returns AnyAI finish reason
   */
  private convertFinishReason(
    reason: string | null | undefined
  ): 'stop' | 'length' | 'content_filter' | 'tool_calls' {
    switch (reason) {
      case 'stop':
        return 'stop';
      case 'length':
      case 'model_length':
        return 'length';
      case 'error':
        return 'content_filter';
      case 'tool_calls':
        return 'tool_calls';
      default:
        return 'stop';
    }
  }

  /**
   * Extract text content from Mistral content chunks
   * @param content - Content chunks or string
   * @returns Extracted text
   */
  private extractTextFromContentChunks(
    content: string | MistralTypes.ContentChunk[] | null | undefined
  ): string {
    if (typeof content === 'string') {
      return content;
    }

    if (!content || !Array.isArray(content)) {
      return '';
    }

    return content
      .filter((chunk): chunk is { type: 'text'; text: string } => 'text' in chunk)
      .map((chunk) => chunk.text)
      .join('');
  }

  /**
   * Get audio format from MIME type
   * @param mimeType - MIME type
   * @returns Audio format
   */
  private getAudioFormat(mimeType?: string): string {
    if (!mimeType) return 'wav';

    if (mimeType.includes('wav')) return 'wav';
    if (mimeType.includes('mp3')) return 'mp3';
    if (mimeType.includes('opus')) return 'opus';
    if (mimeType.includes('flac')) return 'flac';

    return 'wav';
  }

  /**
   * Get audio file extension from MIME type
   * @param mimeType - MIME type
   * @returns File extension
   */
  private getAudioExtension(mimeType?: string): string {
    if (!mimeType) return 'wav';

    if (mimeType.includes('wav')) return 'wav';
    if (mimeType.includes('mp3')) return 'mp3';
    if (mimeType.includes('mpeg')) return 'mp3';
    if (mimeType.includes('opus')) return 'opus';
    if (mimeType.includes('flac')) return 'flac';
    if (mimeType.includes('ogg')) return 'ogg';
    if (mimeType.includes('aac')) return 'aac';

    return 'wav';
  }

  /**
   * Get supported modalities for a model
   * @param modelId - Model ID
   * @returns Supported modalities
   */
  private getModelModalities(modelId: string): string[] {
    // Voxtral models support audio
    if (modelId.toLowerCase().includes('voxtral')) {
      return ['text', 'audio'];
    }
    // Pixtral models support images
    if (modelId.toLowerCase().includes('pixtral')) {
      return ['text', 'image'];
    }
    return ['text'];
  }

  /**
   * Get default model list when API fails
   * @returns Default Mistral models
   */
  private getDefaultModels(): ModelInfo[] {
    return [
      {
        id: 'mistral-large-latest',
        name: 'Mistral Large',
        description: 'Top-tier reasoning for high-complexity tasks',
        contextWindow: 128000,
        maxOutputTokens: 8192,
        supportedModalities: ['text'],
      },
      {
        id: 'mistral-small-latest',
        name: 'Mistral Small',
        description: 'Cost-efficient reasoning for lightweight tasks',
        contextWindow: 32000,
        maxOutputTokens: 8192,
        supportedModalities: ['text'],
      },
      {
        id: 'codestral-latest',
        name: 'Codestral',
        description: 'Cutting-edge generative model for code',
        contextWindow: 32000,
        maxOutputTokens: 8192,
        supportedModalities: ['text'],
      },
      {
        id: 'pixtral-large-latest',
        name: 'Pixtral Large',
        description: 'Frontier-class multimodal model',
        contextWindow: 128000,
        maxOutputTokens: 8192,
        supportedModalities: ['text', 'image'],
      },
      {
        id: 'pixtral-12b-2409',
        name: 'Pixtral 12B',
        description: 'Multimodal model for vision tasks',
        contextWindow: 128000,
        maxOutputTokens: 8192,
        supportedModalities: ['text', 'image'],
      },
      {
        id: 'ministral-3b-latest',
        name: 'Ministral 3B',
        description: 'Edge model for on-device inference',
        contextWindow: 128000,
        maxOutputTokens: 8192,
        supportedModalities: ['text'],
      },
      {
        id: 'ministral-8b-latest',
        name: 'Ministral 8B',
        description: 'Edge model for low-latency workloads',
        contextWindow: 128000,
        maxOutputTokens: 8192,
        supportedModalities: ['text'],
      },
    ];
  }

  /**
   * Handle API errors
   * @param error - Error object
   * @returns AIProviderError
   */
  private handleError(error: Error | AIProviderError): AIProviderError {
    if (error instanceof AIProviderError) {
      return error;
    }

    // Check if error has statusCode property (Mistral SDK errors)
    if (error && typeof error === 'object' && 'statusCode' in error) {
      const statusCode = (error as { statusCode?: number }).statusCode;
      return new AIProviderError(error.message, 'API_ERROR', statusCode, this.name);
    }

    return new AIProviderError(error.message, 'API_ERROR', undefined, this.name);
  }

  /**
   * Ensure provider is configured before making API calls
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
}
