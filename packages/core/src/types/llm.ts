/**
 * LLM (Large Language Model) Provider types
 * @packageDocumentation
 */

import type { AIProviderConfig, SupportedLanguage, LanguagePreference } from './common.js';

/**
 * Interface for LLM providers
 */
export interface ILLMProvider {
  /**
   * Provider name
   */
  readonly name: string;

  /**
   * Provider version
   */
  readonly version: string;

  /**
   * Supported input modalities
   */
  readonly supportedModalities: readonly ('text' | 'image' | 'video' | 'audio')[];

  /**
   * Whether the provider supports streaming responses
   */
  readonly supportsStreaming: boolean;

  /**
   * Whether the provider supports tool use (function calling)
   */
  readonly supportsToolUse: boolean;

  /**
   * Configure the provider with API credentials and settings
   * @param config - Provider configuration
   */
  configure(config: LLMProviderConfig): void;

  /**
   * Send a message and receive a complete response
   * @param request - LLM request with messages and optional tools
   * @returns Complete LLM response
   */
  sendMessage(request: LLMRequest): Promise<LLMResponse>;

  /**
   * Send a message and receive a streaming response
   * @param request - LLM request with messages and optional tools
   * @returns Async iterator of response chunks
   */
  sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk>;

  /**
   * List available models
   * @returns Array of model information
   */
  listModels(): Promise<ModelInfo[]>;

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns True if configuration is valid
   */
  validateConfig(config: LLMProviderConfig): boolean;

  /**
   * Check provider health/connectivity
   * @returns True if provider is healthy and accessible
   */
  healthCheck(): Promise<boolean>;
}

/**
 * Configuration for LLM providers
 * Extends base AIProviderConfig with LLM-specific options
 */
export interface LLMProviderConfig extends AIProviderConfig {
  /**
   * Model identifier (e.g., 'gpt-4', 'claude-3-opus')
   */
  model?: string;

  /**
   * Maximum number of tokens to generate
   */
  maxTokens?: number;

  /**
   * Sampling temperature (0.0 to 2.0)
   * Lower values make output more deterministic
   */
  temperature?: number;

  /**
   * Top-p (nucleus) sampling parameter (0.0 to 1.0)
   */
  topP?: number;

  /**
   * Top-k sampling parameter
   */
  topK?: number;

  /**
   * Sequences where the model should stop generating
   */
  stopSequences?: string[];
}

/**
 * A message in a conversation
 */
export interface LLMMessage {
  /**
   * Message role
   */
  role: 'system' | 'user' | 'assistant';

  /**
   * Message content (text or multimodal content parts)
   */
  content: string | ContentPart[];
}

/**
 * Content part in a message (text, image, video, or audio)
 */
export type ContentPart = TextContentPart | ImageContentPart | VideoContentPart | AudioContentPart;

/**
 * Text content part
 */
export interface TextContentPart {
  type: 'text';
  text: string;
}

/**
 * Image content part
 */
export interface ImageContentPart {
  type: 'image';
  source: {
    /**
     * Image source type
     */
    type: 'base64' | 'url';

    /**
     * Image data (base64 string or URL)
     */
    data: string;

    /**
     * MIME type (e.g., 'image/png')
     */
    mimeType?: string;
  };
}

/**
 * Video content part
 */
export interface VideoContentPart {
  type: 'video';
  source: {
    /**
     * Video source type
     */
    type: 'base64' | 'url';

    /**
     * Video data (base64 string or URL)
     */
    data: string;

    /**
     * MIME type (e.g., 'video/mp4', 'video/webm')
     */
    mimeType?: string;
  };
}

/**
 * Audio content part
 */
export interface AudioContentPart {
  type: 'audio';
  source: {
    /**
     * Audio source type
     */
    type: 'base64' | 'url';

    /**
     * Audio data (base64 string or URL)
     */
    data: string;

    /**
     * MIME type (e.g., 'audio/mp3', 'audio/wav')
     */
    mimeType?: string;
  };
}

/**
 * Request to LLM provider
 */
export interface LLMRequest {
  /**
   * Conversation messages
   */
  messages: LLMMessage[];

  /**
   * Available tools for the model to use
   */
  tools?: Tool[];

  /**
   * Enable streaming response
   */
  stream?: boolean;

  /**
   * Language preference for the response
   */
  language?: LanguagePreference;

  /**
   * Response format specification (provider-specific)
   *
   * Different providers support different formats:
   *
   * **OpenAI:**
   * - JSON mode: `{ type: 'json_object' }`
   * - Structured outputs: `{ type: 'json_schema', json_schema: { name: '...', schema: {...} } }`
   * - Text mode: `{ type: 'text' }` (default)
   *
   * **Gemini:**
   * - JSON mode: Configure via `responseMimeType: 'application/json'` in generation config
   * - Can be implemented as: `'json'` or `{ mimeType: 'application/json' }`
   *
   * **Claude:**
   * - Not currently supported (field will be ignored)
   *
   * @example
   * ```typescript
   * // OpenAI JSON mode
   * const request: LLMRequest = {
   *   messages: [...],
   *   responseFormat: { type: 'json_object' }
   * };
   *
   * // OpenAI structured output
   * const request: LLMRequest = {
   *   messages: [...],
   *   responseFormat: {
   *     type: 'json_schema',
   *     json_schema: {
   *       name: 'user_info',
   *       schema: {
   *         type: 'object',
   *         properties: {
   *           name: { type: 'string' },
   *           age: { type: 'number' }
   *         }
   *       }
   *     }
   *   }
   * };
   * ```
   *
   * @see https://platform.openai.com/docs/guides/structured-outputs
   * @see https://ai.google.dev/gemini-api/docs/json-mode
   */
  responseFormat?: unknown;

  /**
   * Cache control configuration (provider-specific)
   *
   * Enables prompt caching to reduce latency and costs for repeated content.
   *
   * **Claude:**
   * - Cache system prompts: `{ system: true }`
   * - Cache tool definitions: `{ tools: true }`
   * - Cache conversation history: `{ lastNMessages: number }`
   *
   * **Gemini:**
   * - Uses separate CacheManager API (access via provider.getCacheManager())
   *
   * **OpenAI:**
   * - Not currently supported
   *
   * @example
   * ```typescript
   * // Claude: Cache system prompt and tools
   * const request: LLMRequest = {
   *   messages: [
   *     { role: 'system', content: 'Long system prompt...' },
   *     { role: 'user', content: 'Hello' }
   *   ],
   *   tools: [...],
   *   cacheControl: {
   *     system: true,
   *     tools: true
   *   }
   * };
   *
   * // Claude: Cache last 50 messages in conversation
   * const request: LLMRequest = {
   *   messages: [...100 messages...],
   *   cacheControl: {
   *     lastNMessages: 50
   *   }
   * };
   * ```
   */
  cacheControl?: {
    /**
     * Enable caching for system prompt (Claude)
     */
    system?: boolean;
    /**
     * Enable caching for tool definitions (Claude)
     */
    tools?: boolean;
    /**
     * Cache last N messages in conversation (Claude)
     */
    lastNMessages?: number;
  };
}

/**
 * Tool (function) that the model can call
 */
export interface Tool {
  /**
   * Tool name
   */
  name: string;

  /**
   * Tool description
   */
  description: string;

  /**
   * JSON Schema for tool input parameters
   */
  inputSchema: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
}

/**
 * Complete response from LLM
 */
export interface LLMResponse {
  /**
   * Response content (text)
   */
  content: string;

  /**
   * Tool calls made by the model
   */
  toolCalls?: ToolCall[];

  /**
   * Token usage statistics
   */
  usage: TokenUsage;

  /**
   * Model that generated the response
   */
  model: string;

  /**
   * Reason why generation finished
   */
  finishReason: 'stop' | 'length' | 'content_filter' | 'tool_calls';

  /**
   * Language of the response
   */
  responseLanguage?: SupportedLanguage;

  /**
   * Detected language of input content
   */
  detectedContentLanguage?: SupportedLanguage;
}

/**
 * Tool call made by the model
 */
export interface ToolCall {
  /**
   * Unique identifier for this tool call
   */
  id: string;

  /**
   * Name of the tool being called
   */
  name: string;

  /**
   * Input parameters for the tool
   */
  input: Record<string, unknown>;
}

/**
 * Token usage statistics
 */
export interface TokenUsage {
  /**
   * Number of input tokens
   */
  inputTokens: number;

  /**
   * Number of output tokens
   */
  outputTokens: number;

  /**
   * Total tokens (input + output)
   */
  totalTokens: number;

  /**
   * Number of input tokens used to create cache (Claude prompt caching)
   * @optional
   */
  cacheCreationInputTokens?: number;

  /**
   * Number of input tokens read from cache (Claude prompt caching)
   * @optional
   */
  cacheReadInputTokens?: number;
}

/**
 * Streaming response chunk from LLM
 */
export interface LLMStreamChunk {
  /**
   * Chunk type
   */
  type: 'content' | 'tool_call' | 'done';

  /**
   * Text content (for content chunks)
   */
  content?: string;

  /**
   * Tool call (for tool_call chunks)
   */
  toolCall?: ToolCall;

  /**
   * Token usage (for done chunks)
   */
  usage?: TokenUsage;

  /**
   * Finish reason (for done chunks)
   */
  finishReason?: 'stop' | 'length' | 'content_filter' | 'tool_calls';
}

/**
 * Information about an available model
 */
export interface ModelInfo {
  /**
   * Model identifier
   */
  id: string;

  /**
   * Human-readable model name
   */
  name: string;

  /**
   * Model description
   */
  description?: string;

  /**
   * Context window size in tokens
   */
  contextWindow: number;

  /**
   * Maximum output tokens
   */
  maxOutputTokens: number;

  /**
   * Supported input modalities
   */
  supportedModalities: string[];
}
