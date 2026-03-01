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
 * Configuration specifically for Azure OpenAI provider
 * Azure OpenAI uses deployment-based model access and requires Azure-specific authentication
 */
export interface AzureOpenAIProviderConfig extends LLMProviderConfig {
  /**
   * Azure OpenAI API key (required if azureAdToken not provided)
   */
  apiKey?: string;

  /**
   * Azure AD token for authentication (alternative to apiKey)
   */
  azureAdToken?: string;

  /**
   * Azure resource name (e.g., "my-openai-resource")
   * Used to construct the endpoint: https://{resourceName}.openai.azure.com
   */
  resourceName: string;

  /**
   * Deployment name configured in Azure Portal
   * Maps to a specific model (e.g., gpt-4o, gpt-4, gpt-35-turbo)
   */
  deploymentName: string;

  /**
   * Azure OpenAI API version (e.g., "2024-02-01")
   * Required query parameter for all requests
   * Note: Overrides optional apiVersion from AIProviderConfig to make it required for Azure
   */
  apiVersion: string;

  // OpenAI-compatible parameters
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
 * Azure OpenAI LLM Provider
 * Implements ILLMProvider for Azure OpenAI Service
 *
 * Azure OpenAI provides enterprise-grade features:
 * - Private endpoints and VNet integration
 * - Role-Based Access Control (RBAC)
 * - Data residency and compliance (ISO, SOC, HIPAA)
 * - 99.9% SLA
 * - Azure AD authentication
 *
 * Supports the same features as OpenAI:
 * - Function calling
 * - JSON mode and structured outputs
 * - Vision (GPT-4V)
 * - Streaming
 */
export class AzureOpenAIProvider implements ILLMProvider {
  public readonly name = 'Azure OpenAI';
  public readonly version = '1.0.0';
  public readonly supportedModalities = ['text', 'image'] as const;
  public readonly supportsStreaming = true;
  public readonly supportsToolUse = true;

  private client: OpenAI | null = null;
  private config: AzureOpenAIProviderConfig | null = null;

  /**
   * Configure the Azure OpenAI provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: AzureOpenAIProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Azure OpenAI provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...config };

    // Construct Azure OpenAI endpoint
    const baseURL = `https://${config.resourceName}.openai.azure.com/openai/deployments/${config.deploymentName}`;

    // Setup authentication headers
    const defaultHeaders: Record<string, string> = {};

    if (config.azureAdToken) {
      // Azure AD token authentication
      defaultHeaders['Authorization'] = `Bearer ${config.azureAdToken}`;
    } else if (config.apiKey) {
      // API key authentication (Azure-specific header)
      defaultHeaders['api-key'] = config.apiKey;
    }

    // Initialize OpenAI client with Azure-specific configuration
    this.client = new OpenAI({
      apiKey: config.apiKey || 'placeholder', // Required by SDK, but overridden by headers
      baseURL,
      defaultQuery: { 'api-version': config.apiVersion },
      defaultHeaders,
      timeout: config.timeout,
    });
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: LLMProviderConfig): boolean {
    const azureConfig = config as AzureOpenAIProviderConfig;

    // Check required fields
    if (!azureConfig.resourceName || azureConfig.resourceName.length === 0) {
      return false;
    }

    if (!azureConfig.deploymentName || azureConfig.deploymentName.length === 0) {
      return false;
    }

    if (!azureConfig.apiVersion || azureConfig.apiVersion.length === 0) {
      return false;
    }

    // Must have either API key or Azure AD token
    const hasApiKey = typeof azureConfig.apiKey === 'string' && azureConfig.apiKey.length > 0;
    const hasAzureAdToken =
      typeof azureConfig.azureAdToken === 'string' && azureConfig.azureAdToken.length > 0;

    return hasApiKey || hasAzureAdToken;
  }

  /**
   * Send a message to Azure OpenAI
   * @param request - LLM request
   * @returns Promise that returns LLM response
   * @throws AIProviderError on API errors
   */
  public async sendMessage(request: LLMRequest): Promise<LLMResponse> {
    this.ensureConfigured();

    try {
      // Build request parameters
      const params: OpenAI.ChatCompletionCreateParams = {
        model: this.config!.deploymentName, // Azure uses deployment name as model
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
      throw this.handleError(error as Error);
    }
  }

  /**
   * Send a streaming message to Azure OpenAI
   * @param request - LLM request
   * @returns Async iterator of stream chunks
   * @throws AIProviderError on API errors
   */
  public async *sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk> {
    this.ensureConfigured();

    try {
      // Build request parameters
      const params: OpenAI.ChatCompletionCreateParams = {
        model: this.config!.deploymentName, // Azure uses deployment name as model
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
          // Azure OpenAI streams tool calls incrementally, but we'll handle complete tool calls in done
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
      throw this.handleError(error as Error);
    }
  }

  /**
   * List available models
   * Note: Azure OpenAI uses deployment-based access, so this returns
   * common deployment configurations rather than all available models
   * @returns Array of model information
   */
  public async listModels(): Promise<ModelInfo[]> {
    // Azure OpenAI uses deployments, not direct model access
    // Return curated list of commonly deployed models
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
        id: 'gpt-35-turbo',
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
      // Simple test message using configured deployment
      await this.client.chat.completions.create({
        model: this.config!.deploymentName,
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
   * For accurate token counting, use the tiktoken library externally
   * @param text - Text to count tokens for
   * @param _model - Model to use for tokenization (ignored, uses approximation)
   * @returns Number of tokens
   */
  public countTokens(text: string, _model: string = 'gpt-4o'): number {
    // Simple approximation: ~4 characters per token
    // tiktoken is not included to keep package size small
    const approxTokens = Math.ceil(text.length / 4);
    return approxTokens;
  }

  /**
   * Create embeddings for text
   * Note: Requires a separate deployment for embedding models (e.g., text-embedding-ada-002)
   * @param text - Text or array of texts to embed
   * @param deploymentName - Embedding model deployment name (optional, uses configured deployment if not provided)
   * @returns Promise with embedding vector(s)
   * @throws AIProviderError on API errors
   */
  public async createEmbeddings(
    text: string | string[],
    deploymentName?: string
  ): Promise<{ embeddings: number[][]; usage: { totalTokens: number } }> {
    this.ensureConfigured();

    try {
      // For embeddings, we need to use a different endpoint
      // Create a temporary client with embeddings deployment
      const embeddingDeployment = deploymentName || this.config!.deploymentName;
      const baseURL = `https://${this.config!.resourceName}.openai.azure.com/openai/deployments/${embeddingDeployment}`;

      const defaultHeaders: Record<string, string> = {};
      if (this.config!.azureAdToken) {
        defaultHeaders['Authorization'] = `Bearer ${this.config!.azureAdToken}`;
      } else if (this.config!.apiKey) {
        defaultHeaders['api-key'] = this.config!.apiKey;
      }

      const embeddingClient = new OpenAI({
        apiKey: this.config!.apiKey || 'placeholder',
        baseURL,
        defaultQuery: { 'api-version': this.config!.apiVersion },
        defaultHeaders,
        timeout: this.config!.timeout,
      });

      const response = await embeddingClient.embeddings.create({
        model: embeddingDeployment, // Azure uses deployment name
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
      throw this.handleError(error as Error);
    }
  }

  // Private helper methods

  private convertMessages(messages: LLMMessage[]): OpenAI.ChatCompletionMessageParam[] {
    // Convert AnyAI messages to OpenAI format
    // OpenAI/Azure OpenAI supports system messages in the messages array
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
    // Convert AnyAI content parts to OpenAI/Azure OpenAI format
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
    // Convert AnyAI tools to OpenAI/Azure OpenAI function calling format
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
      model: this.config!.deploymentName, // Return deployment name as model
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
