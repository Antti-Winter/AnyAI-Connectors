import Replicate from 'replicate';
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
 * Constants for Replicate provider
 */
const DEFAULT_MODEL = 'meta/meta-llama-3.1-405b-instruct';
const HEALTH_CHECK_MESSAGE = 'Hi';
const HEALTH_CHECK_MAX_TOKENS = 5;

/**
 * Available Replicate LLM models
 */
const AVAILABLE_MODELS = [
  {
    id: 'deepseek-ai/deepseek-r1',
    name: 'DeepSeek R1',
    description: 'A reasoning model trained with reinforcement learning',
    contextWindow: 128000,
    maxOutputTokens: 8192,
    supportedModalities: ['text'],
  },
  {
    id: 'meta/meta-llama-3.1-405b-instruct',
    name: 'Meta Llama 3.1 405B Instruct',
    description: "Meta's flagship 405 billion parameter language model, fine-tuned for chat",
    contextWindow: 128000,
    maxOutputTokens: 4096,
    supportedModalities: ['text'],
  },
  {
    id: 'openai/gpt-5',
    name: 'GPT-5',
    description: "OpenAI's new model excelling at coding, writing, and reasoning",
    contextWindow: 128000,
    maxOutputTokens: 16384,
    supportedModalities: ['text'],
  },
  {
    id: 'anthropic/claude-4-sonnet',
    name: 'Claude 4 Sonnet',
    description: 'Delivers superior coding and reasoning while responding precisely',
    contextWindow: 200000,
    maxOutputTokens: 8192,
    supportedModalities: ['text'],
  },
  {
    id: 'ibm-granite/granite-3.3-8b-instruct',
    name: 'Granite 3.3 8B Instruct',
    description: '8-billion parameter model with 128K context length',
    contextWindow: 128000,
    maxOutputTokens: 4096,
    supportedModalities: ['text'],
  },
  {
    id: 'moonshotai/kimi-k2-instruct',
    name: 'Kimi K2 Instruct',
    description: 'Achieves exceptional performance across knowledge, reasoning, and coding',
    contextWindow: 128000,
    maxOutputTokens: 4096,
    supportedModalities: ['text'],
  },
  {
    id: 'anthropic/claude-3.7-sonnet',
    name: 'Claude 3.7 Sonnet',
    description: 'First hybrid reasoning model on the market',
    contextWindow: 200000,
    maxOutputTokens: 8192,
    supportedModalities: ['text'],
  },
  {
    id: 'openai/gpt-5-mini',
    name: 'GPT-5 Mini',
    description: "Faster version of OpenAI's flagship GPT-5 model",
    contextWindow: 128000,
    maxOutputTokens: 16384,
    supportedModalities: ['text'],
  },
  {
    id: 'openai/gpt-5-nano',
    name: 'GPT-5 Nano',
    description: 'Fastest, most cost-effective GPT-5 model',
    contextWindow: 128000,
    maxOutputTokens: 8192,
    supportedModalities: ['text'],
  },
  {
    id: 'openai/gpt-4.1',
    name: 'GPT-4.1',
    description: "OpenAI's Flagship GPT model for complex tasks",
    contextWindow: 128000,
    maxOutputTokens: 16384,
    supportedModalities: ['text'],
  },
] as const;

/**
 * Configuration specifically for Replicate provider
 */
export interface ReplicateProviderConfig extends LLMProviderConfig {
  /**
   * Replicate API token (starts with r8_)
   */
  apiKey: string;

  /**
   * Model to use (e.g., 'meta/meta-llama-3.1-405b-instruct')
   */
  model?: string;

  /**
   * Maximum number of tokens to generate
   */
  maxTokens?: number;

  /**
   * Sampling temperature (0.0 to 1.0)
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
   */
  timeout?: number;
}

/**
 * Replicate LLM Provider
 * Implements ILLMProvider for Replicate API
 * Run open-source models in the cloud
 */
export class ReplicateProvider implements ILLMProvider {
  public readonly name = 'Replicate';
  public readonly version = '1.0.0';
  public readonly supportedModalities = ['text', 'image'] as const;
  public readonly supportsStreaming = true;
  public readonly supportsToolUse = true;

  private client: Replicate | null = null;
  private config: ReplicateProviderConfig | null = null;

  /**
   * Configure the Replicate provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: ReplicateProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Replicate provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...config };
    this.client = new Replicate({
      auth: config.apiKey,
    });
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: LLMProviderConfig): boolean {
    const replicateConfig = config as ReplicateProviderConfig;
    return typeof replicateConfig.apiKey === 'string' && replicateConfig.apiKey.length > 0;
  }

  /**
   * Send a message to Replicate
   * @param request - LLM request
   * @returns Promise that returns LLM response
   * @throws AIProviderError on API errors
   */
  public async sendMessage(request: LLMRequest): Promise<LLMResponse> {
    this.ensureConfigured();

    try {
      // Convert messages to Replicate prompt format
      const prompt = this.convertMessagesToPrompt(request.messages);

      // Build input
      const input: Record<string, unknown> = {
        prompt,
      };

      if (this.config!.maxTokens) {
        input['max_tokens'] = this.config!.maxTokens;
      }
      if (this.config!.temperature !== undefined) {
        input['temperature'] = this.config!.temperature;
      }
      if (this.config!.topP !== undefined) {
        input['top_p'] = this.config!.topP;
      }
      if (this.config!.topK !== undefined) {
        input['top_k'] = this.config!.topK;
      }
      if (this.config!.stopSequences) {
        input['stop_sequences'] = this.config!.stopSequences;
      }

      // Run the model
      const output = await this.client!.run(
        (this.config!.model || DEFAULT_MODEL) as `${string}/${string}`,
        { input }
      );

      return this.convertResponse(output);
    } catch (error) {
      throw this.handleError(error as Error);
    }
  }

  /**
   * Send a streaming message to Replicate
   * @param request - LLM request
   * @returns Async iterator of stream chunks
   * @throws AIProviderError on API errors
   */
  public async *sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk> {
    this.ensureConfigured();

    try {
      // Convert messages to Replicate prompt format
      const prompt = this.convertMessagesToPrompt(request.messages);

      // Build input
      const input: Record<string, unknown> = {
        prompt,
      };

      if (this.config!.maxTokens) {
        input['max_tokens'] = this.config!.maxTokens;
      }
      if (this.config!.temperature !== undefined) {
        input['temperature'] = this.config!.temperature;
      }
      if (this.config!.topP !== undefined) {
        input['top_p'] = this.config!.topP;
      }
      if (this.config!.topK !== undefined) {
        input['top_k'] = this.config!.topK;
      }
      if (this.config!.stopSequences) {
        input['stop_sequences'] = this.config!.stopSequences;
      }

      // Stream the model
      const stream = await this.client!.stream(
        (this.config!.model || DEFAULT_MODEL) as `${string}/${string}`,
        { input }
      );

      let totalOutputTokens = 0;

      for await (const event of stream) {
        if (typeof event === 'string') {
          // Content chunk
          totalOutputTokens += this.estimateTokens(event);
          yield {
            type: 'content',
            content: event,
          };
        }
      }

      // Send done event
      yield {
        type: 'done',
        usage: {
          inputTokens: 0, // Replicate doesn't provide token counts
          outputTokens: totalOutputTokens,
          totalTokens: totalOutputTokens,
        },
        finishReason: 'stop',
      };
    } catch (error) {
      throw this.handleError(error as Error);
    }
  }

  /**
   * List available models
   * @returns Array of model information
   */
  public async listModels(): Promise<ModelInfo[]> {
    return AVAILABLE_MODELS.map((model) => ({
      ...model,
      supportedModalities: [...model.supportedModalities],
    }));
  }

  /**
   * Check provider health
   * @returns true if healthy
   */
  public async healthCheck(): Promise<boolean> {
    try {
      if (!this.client || !this.config) return false;

      // Simple test with a minimal request
      await this.client.run((this.config.model || DEFAULT_MODEL) as `${string}/${string}`, {
        input: {
          prompt: HEALTH_CHECK_MESSAGE,
          max_tokens: HEALTH_CHECK_MAX_TOKENS,
        },
      });

      return true;
    } catch {
      return false;
    }
  }

  // Private helper methods

  /**
   * Ensure provider is configured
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

  /**
   * Convert AnyAI messages to Replicate prompt format
   * @param messages - Array of LLM messages
   * @returns Prompt string
   */
  private convertMessagesToPrompt(messages: LLMMessage[]): string {
    const parts: string[] = [];

    for (const message of messages) {
      let content: string;

      if (typeof message.content === 'string') {
        content = message.content;
      } else {
        // Extract text from multimodal content
        content = this.extractTextContent(message.content);
      }

      // Format based on role
      if (message.role === 'system') {
        parts.push(`System: ${content}`);
      } else if (message.role === 'user') {
        parts.push(`User: ${content}`);
      } else if (message.role === 'assistant') {
        parts.push(`Assistant: ${content}`);
      }
    }

    // Add assistant prompt at the end
    parts.push('Assistant:');

    return parts.join('\n\n');
  }

  /**
   * Extract text content from multimodal content parts
   * @param parts - Array of content parts
   * @returns Extracted text
   */
  private extractTextContent(parts: ContentPart[]): string {
    return parts
      .filter((part): part is { type: 'text'; text: string } => part.type === 'text')
      .map((part) => part.text)
      .join(' ');
  }

  /**
   * Convert Replicate output to LLM response
   * @param output - Replicate API output
   * @returns LLM response
   */
  private convertResponse(output: unknown): LLMResponse {
    // Replicate can return string, array, or object
    let content: string;

    if (typeof output === 'string') {
      content = output;
    } else if (Array.isArray(output)) {
      content = output.join('');
    } else if (typeof output === 'object' && output !== null) {
      content = JSON.stringify(output);
    } else {
      content = String(output);
    }

    return {
      content,
      usage: {
        inputTokens: 0, // Replicate doesn't provide token counts
        outputTokens: this.estimateTokens(content),
        totalTokens: this.estimateTokens(content),
      },
      model: this.config!.model || DEFAULT_MODEL,
      finishReason: 'stop',
    };
  }

  /**
   * Estimate token count from text
   * @param text - Text to estimate
   * @returns Estimated token count
   */
  private estimateTokens(text: string): number {
    // Simple estimation: ~4 characters per token
    return Math.ceil(text.length / 4);
  }

  /**
   * Handle errors from Replicate API
   * @param error - Error object
   * @returns AIProviderError
   */
  private handleError(error: Error | AIProviderError): AIProviderError {
    if (error instanceof AIProviderError) {
      return error;
    }
    return new AIProviderError(error.message, 'API_ERROR', undefined, this.name);
  }
}
