import { HfInference } from '@huggingface/inference';
import type {
  ILLMProvider,
  LLMProviderConfig,
  LLMRequest,
  LLMResponse,
  LLMStreamChunk,
  ModelInfo,
  LLMMessage,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Configuration specifically for HuggingFace provider
 */
export interface HuggingFaceProviderConfig extends LLMProviderConfig {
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
 * HuggingFace API response structure
 */
interface HuggingFaceResponse {
  choices?: Array<{
    message?: { content?: string; role?: string };
    finish_reason?: string;
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

/**
 * Constants
 */
const DEFAULT_MODEL = 'mistralai/Mistral-7B-Instruct-v0.3';
const HEALTH_CHECK_MAX_TOKENS = 5;
const HEALTH_CHECK_MESSAGE = 'Hi';

/**
 * Available HuggingFace models for text generation
 */
const AVAILABLE_MODELS: ModelInfo[] = [
  {
    id: 'mistralai/Mistral-7B-Instruct-v0.3',
    name: 'Mistral 7B Instruct v0.3',
    description: 'Mistral AI 7B parameter instruction-tuned model',
    contextWindow: 32768,
    maxOutputTokens: 4096,
    supportedModalities: ['text'],
  },
  {
    id: 'meta-llama/Meta-Llama-3.1-8B-Instruct',
    name: 'Llama 3.1 8B Instruct',
    description: 'Meta Llama 3.1 8B instruction-tuned model',
    contextWindow: 128000,
    maxOutputTokens: 8192,
    supportedModalities: ['text'],
  },
  {
    id: 'meta-llama/Meta-Llama-3.1-70B-Instruct',
    name: 'Llama 3.1 70B Instruct',
    description: 'Meta Llama 3.1 70B instruction-tuned model',
    contextWindow: 128000,
    maxOutputTokens: 8192,
    supportedModalities: ['text'],
  },
  {
    id: 'google/gemma-2-9b-it',
    name: 'Gemma 2 9B IT',
    description: 'Google Gemma 2 9B instruction-tuned model',
    contextWindow: 8192,
    maxOutputTokens: 2048,
    supportedModalities: ['text'],
  },
  {
    id: 'Qwen/Qwen2.5-7B-Instruct',
    name: 'Qwen 2.5 7B Instruct',
    description: 'Alibaba Qwen 2.5 7B instruction-tuned model',
    contextWindow: 32768,
    maxOutputTokens: 4096,
    supportedModalities: ['text'],
  },
  {
    id: 'microsoft/Phi-3-mini-4k-instruct',
    name: 'Phi-3 Mini 4K Instruct',
    description: 'Microsoft Phi-3 Mini instruction-tuned model',
    contextWindow: 4096,
    maxOutputTokens: 2048,
    supportedModalities: ['text'],
  },
];

/**
 * HuggingFace LLM Provider
 * Implements ILLMProvider for HuggingFace Inference API
 * Supports 100K+ models via Text Generation Inference
 */
export class HuggingFaceProvider implements ILLMProvider {
  public readonly name = 'HuggingFace';
  public readonly version = '1.0.0';
  public readonly supportedModalities = ['text'] as const;
  public readonly supportsStreaming = true;
  public readonly supportsToolUse = true;

  private client: HfInference | null = null;
  private config: HuggingFaceProviderConfig | null = null;

  /**
   * Configure the HuggingFace provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: HuggingFaceProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for HuggingFace provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...config };
    this.client = new HfInference(config.apiKey);
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: LLMProviderConfig): boolean {
    const hfConfig = config as HuggingFaceProviderConfig;
    return typeof hfConfig.apiKey === 'string' && hfConfig.apiKey.length > 0;
  }

  /**
   * Send a message to HuggingFace
   * @param request - LLM request
   * @returns Promise that returns LLM response
   * @throws AIProviderError on API errors
   */
  public async sendMessage(request: LLMRequest): Promise<LLMResponse> {
    this.ensureConfigured();

    try {
      const messages = this.convertMessages(request.messages);
      const model = this.config!.model || DEFAULT_MODEL;

      const response = await this.client!.chatCompletion({
        model,
        messages,
        max_tokens: this.config!.maxTokens,
        temperature: this.config!.temperature,
        top_p: this.config!.topP,
        stop: this.config!.stopSequences,
      });

      return this.convertResponse(response, model);
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Send a streaming message to HuggingFace
   * @param request - LLM request
   * @returns Async iterator of stream chunks
   * @throws AIProviderError on API errors
   */
  public async *sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk> {
    this.ensureConfigured();

    try {
      const messages = this.convertMessages(request.messages);
      const model = this.config!.model || DEFAULT_MODEL;

      const stream = this.client!.chatCompletionStream({
        model,
        messages,
        max_tokens: this.config!.maxTokens,
        temperature: this.config!.temperature,
        top_p: this.config!.topP,
        stop: this.config!.stopSequences,
      });

      let totalTokens = 0;

      for await (const chunk of stream) {
        if (chunk.choices && chunk.choices.length > 0) {
          const choice = chunk.choices[0];

          if (choice && choice.delta?.content) {
            totalTokens++;
            yield {
              type: 'content',
              content: choice.delta.content,
            };
          }

          if (choice && choice.finish_reason) {
            yield {
              type: 'done',
              finishReason: this.convertFinishReason(choice.finish_reason),
              usage: {
                inputTokens: 0, // HF stream doesn't provide token counts
                outputTokens: totalTokens,
                totalTokens: totalTokens,
              },
            };
          }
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
    // HuggingFace has 100K+ models - return popular text-generation models
    return AVAILABLE_MODELS;
  }

  /**
   * Check provider health
   * @returns true if healthy
   */
  public async healthCheck(): Promise<boolean> {
    try {
      if (!this.client || !this.config) return false;

      // Simple test with a minimal request
      await this.client.chatCompletion({
        model: this.config.model || DEFAULT_MODEL,
        messages: [{ role: 'user', content: HEALTH_CHECK_MESSAGE }],
        max_tokens: HEALTH_CHECK_MAX_TOKENS,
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
   * Convert AnyAI messages to HuggingFace format
   * @param messages - AnyAI messages
   * @returns HuggingFace messages
   */
  private convertMessages(
    messages: LLMMessage[]
  ): Array<{ role: 'user' | 'assistant' | 'system'; content: string }> {
    return messages.map((msg) => {
      // Explicitly map roles to ensure type safety
      let role: 'user' | 'assistant' | 'system';
      if (msg.role === 'system') {
        role = 'system';
      } else if (msg.role === 'assistant') {
        role = 'assistant';
      } else {
        role = 'user';
      }

      return {
        role,
        content:
          typeof msg.content === 'string' ? msg.content : this.extractTextContent(msg.content),
      };
    });
  }

  /**
   * Extract text content from content parts
   * @param parts - Content parts
   * @returns Text string
   */
  private extractTextContent(parts: unknown[]): string {
    // For now, just extract text parts (HuggingFace text models don't support multimodal)
    return parts
      .filter((part: unknown): part is { type: string; text?: string } => {
        return (
          typeof part === 'object' &&
          part !== null &&
          'type' in part &&
          (part as { type: unknown }).type === 'text'
        );
      })
      .map((part) => part.text || '')
      .join('\n');
  }

  /**
   * Convert HuggingFace response to AnyAI format
   * @param response - HuggingFace response
   * @param model - Model ID
   * @returns AnyAI LLM response
   */
  private convertResponse(response: HuggingFaceResponse, model: string): LLMResponse {
    const choice = response.choices?.[0];
    const content = choice?.message?.content || '';
    const finishReason = this.convertFinishReason(choice?.finish_reason || 'stop');

    return {
      content,
      usage: {
        inputTokens: response.usage?.prompt_tokens || 0,
        outputTokens: response.usage?.completion_tokens || 0,
        totalTokens: response.usage?.total_tokens || 0,
      },
      model,
      finishReason,
    };
  }

  /**
   * Convert finish reason to AnyAI format
   * @param reason - HuggingFace finish reason
   * @returns AnyAI finish reason
   */
  private convertFinishReason(reason: string): 'stop' | 'length' | 'content_filter' | 'tool_calls' {
    switch (reason) {
      case 'stop':
        return 'stop';
      case 'length':
        return 'length';
      case 'eos_token':
        return 'stop';
      default:
        return 'stop';
    }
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
    return new AIProviderError(error.message, 'API_ERROR', undefined, this.name);
  }
}
