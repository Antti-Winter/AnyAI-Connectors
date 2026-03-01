import {
  BedrockRuntimeClient,
  InvokeModelCommand,
  InvokeModelWithResponseStreamCommand,
} from '@aws-sdk/client-bedrock-runtime';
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
 * AWS credentials configuration
 */
export interface AWSCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
}

/**
 * Configuration specifically for AWS Bedrock provider
 */
export interface BedrockProviderConfig extends LLMProviderConfig {
  /**
   * AWS region (e.g., "us-east-1", "us-west-2")
   */
  region: string;

  /**
   * AWS credentials (accessKeyId, secretAccessKey, optional sessionToken)
   * Required for authentication
   */
  credentials: AWSCredentials;

  /**
   * Model ID (e.g., "anthropic.claude-3-sonnet-20240229-v1:0")
   */
  model?: string;

  /**
   * Maximum tokens to generate
   */
  maxTokens?: number;

  /**
   * Temperature for sampling (0.0 - 1.0)
   */
  temperature?: number;

  /**
   * Top P for nucleus sampling (0.0 - 1.0)
   */
  topP?: number;

  /**
   * Top K for sampling
   */
  topK?: number;

  /**
   * Stop sequences
   */
  stopSequences?: string[];

  /**
   * Guardrail identifier (optional)
   */
  guardrailIdentifier?: string;

  /**
   * Guardrail version (optional)
   */
  guardrailVersion?: string;

  /**
   * Request timeout in milliseconds
   */
  timeout?: number;
}

/**
 * AWS Bedrock LLM Provider
 * Implements ILLMProvider for AWS Bedrock API
 *
 * AWS Bedrock provides access to multiple foundation models:
 * - Anthropic Claude (3 Opus, 3 Sonnet, 3 Haiku, 3.5 Sonnet)
 * - Amazon Titan (Text, Embeddings)
 * - Amazon Nova (Micro, Lite, Pro)
 * - Meta Llama
 * - Mistral AI
 *
 * Supports enterprise features:
 * - VPC integration and private endpoints
 * - IAM-based access control
 * - AWS CloudWatch integration
 * - Guardrails for content filtering
 * - Batch inference (50% cost reduction)
 */
export class BedrockProvider implements ILLMProvider {
  public readonly name = 'AWS Bedrock';
  public readonly version = '1.0.0';
  public readonly supportedModalities = ['text', 'image', 'video', 'audio'] as const;
  public readonly supportsStreaming = true;
  public readonly supportsToolUse = true;

  private client: BedrockRuntimeClient | null = null;
  private config: BedrockProviderConfig | null = null;

  /**
   * Configure the Bedrock provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: BedrockProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Bedrock provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...config };

    // Initialize Bedrock client
    const clientConfig: {
      region: string;
      credentials: AWSCredentials;
      requestHandler?: { requestTimeout: number };
    } = {
      region: config.region,
      credentials: config.credentials,
    };

    // Set timeout if provided
    if (config.timeout) {
      clientConfig.requestHandler = { requestTimeout: config.timeout };
    }

    this.client = new BedrockRuntimeClient(clientConfig);
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: LLMProviderConfig): boolean {
    const bedrockConfig = config as BedrockProviderConfig;

    // Region is required
    if (!bedrockConfig.region || bedrockConfig.region.length === 0) {
      return false;
    }

    // Credentials are required
    if (!bedrockConfig.credentials) {
      return false;
    }

    // Validate credentials
    const { accessKeyId, secretAccessKey } = bedrockConfig.credentials;
    if (
      !accessKeyId ||
      accessKeyId.length === 0 ||
      !secretAccessKey ||
      secretAccessKey.length === 0
    ) {
      return false;
    }

    return true;
  }

  /**
   * Send a message to Bedrock
   * @param request - LLM request
   * @returns Promise that returns LLM response
   * @throws AIProviderError on API errors
   */
  public async sendMessage(request: LLMRequest): Promise<LLMResponse> {
    this.ensureConfigured();

    try {
      const modelId = this.config!.model || 'anthropic.claude-3-haiku-20240307-v1:0';

      // Build request body based on model family
      const requestBody = this.buildRequestBody(request, modelId);

      // Build invoke command
      const command = new InvokeModelCommand({
        modelId,
        body: JSON.stringify(requestBody),
        contentType: 'application/json',
        accept: 'application/json',
        ...(this.config!.guardrailIdentifier
          ? {
              guardrailIdentifier: this.config!.guardrailIdentifier,
              guardrailVersion: this.config!.guardrailVersion,
            }
          : {}),
      });

      const response = await this.client!.send(command);

      // Parse response based on model family
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      return this.convertResponse(responseBody, modelId);
    } catch (error) {
      throw this.handleError(error as Error);
    }
  }

  /**
   * Send a streaming message to Bedrock
   * @param request - LLM request
   * @returns Async iterator of stream chunks
   * @throws AIProviderError on API errors
   */
  public async *sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk> {
    this.ensureConfigured();

    try {
      const modelId = this.config!.model || 'anthropic.claude-3-haiku-20240307-v1:0';

      // Build request body based on model family
      const requestBody = this.buildRequestBody(request, modelId);

      // Build invoke command for streaming
      const command = new InvokeModelWithResponseStreamCommand({
        modelId,
        body: JSON.stringify(requestBody),
        contentType: 'application/json',
        accept: 'application/json',
        ...(this.config!.guardrailIdentifier
          ? {
              guardrailIdentifier: this.config!.guardrailIdentifier,
              guardrailVersion: this.config!.guardrailVersion,
            }
          : {}),
      });

      const response = await this.client!.send(command);

      if (!response.body) {
        throw new AIProviderError('No response body in stream', 'API_ERROR', undefined, this.name);
      }

      let totalInputTokens = 0;
      let totalOutputTokens = 0;
      let finishReason: 'stop' | 'length' | 'content_filter' | 'tool_calls' = 'stop';

      // Process streaming response
      for await (const event of response.body) {
        if (event.chunk) {
          const chunk = JSON.parse(new TextDecoder().decode(event.chunk.bytes));

          // Handle different model response formats
          if (this.isClaudeModel(modelId)) {
            // Claude model streaming format
            if (chunk.type === 'content_block_delta' && chunk.delta?.type === 'text_delta') {
              yield {
                type: 'content',
                content: chunk.delta.text,
              };
            } else if (chunk.type === 'message_delta') {
              // Update usage and finish reason
              if (chunk.usage) {
                totalOutputTokens = chunk.usage.output_tokens || 0;
              }
              if (chunk.delta?.stop_reason) {
                finishReason = this.convertStopReason(chunk.delta.stop_reason);
              }
            } else if (chunk.type === 'message_start') {
              // Get input tokens from message start
              if (chunk.message?.usage) {
                totalInputTokens = chunk.message.usage.input_tokens || 0;
              }
            }
          }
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
   * @returns Array of model information
   */
  public async listModels(): Promise<ModelInfo[]> {
    // Return curated list of commonly used Bedrock models
    return [
      // Claude models
      {
        id: 'anthropic.claude-3-5-sonnet-20240620-v1:0',
        name: 'Claude 3.5 Sonnet',
        description: 'Most intelligent model, best for complex tasks',
        contextWindow: 200000,
        maxOutputTokens: 8192,
        supportedModalities: ['text', 'image'],
      },
      {
        id: 'anthropic.claude-3-opus-20240229-v1:0',
        name: 'Claude 3 Opus',
        description: 'Powerful model for highly complex tasks',
        contextWindow: 200000,
        maxOutputTokens: 4096,
        supportedModalities: ['text', 'image'],
      },
      {
        id: 'anthropic.claude-3-sonnet-20240229-v1:0',
        name: 'Claude 3 Sonnet',
        description: 'Balanced performance and speed',
        contextWindow: 200000,
        maxOutputTokens: 4096,
        supportedModalities: ['text', 'image'],
      },
      {
        id: 'anthropic.claude-3-haiku-20240307-v1:0',
        name: 'Claude 3 Haiku',
        description: 'Fast and cost-effective',
        contextWindow: 200000,
        maxOutputTokens: 4096,
        supportedModalities: ['text', 'image'],
      },
      // Amazon Nova models
      {
        id: 'amazon.nova-micro-v1:0',
        name: 'Amazon Nova Micro',
        description: 'Text-only model, lowest cost',
        contextWindow: 128000,
        maxOutputTokens: 5000,
        supportedModalities: ['text'],
      },
      {
        id: 'amazon.nova-lite-v1:0',
        name: 'Amazon Nova Lite',
        description: 'Multimodal model, low cost',
        contextWindow: 300000,
        maxOutputTokens: 5000,
        supportedModalities: ['text', 'image', 'video'],
      },
      {
        id: 'amazon.nova-pro-v1:0',
        name: 'Amazon Nova Pro',
        description: 'Multimodal model, balanced capability and cost',
        contextWindow: 300000,
        maxOutputTokens: 5000,
        supportedModalities: ['text', 'image', 'video'],
      },
      // Amazon Titan models
      {
        id: 'amazon.titan-text-express-v1',
        name: 'Amazon Titan Text Express',
        description: 'Fast and cost-effective text model',
        contextWindow: 8000,
        maxOutputTokens: 8000,
        supportedModalities: ['text'],
      },
      {
        id: 'amazon.titan-text-lite-v1',
        name: 'Amazon Titan Text Lite',
        description: 'Lightweight text model',
        contextWindow: 4000,
        maxOutputTokens: 4000,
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
      const modelId = 'anthropic.claude-3-haiku-20240307-v1:0';
      const requestBody = {
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: 10,
        messages: [{ role: 'user', content: 'Hello' }],
      };

      const command = new InvokeModelCommand({
        modelId,
        body: JSON.stringify(requestBody),
        contentType: 'application/json',
        accept: 'application/json',
      });

      await this.client.send(command);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Count tokens in text
   * Uses a simple approximation: ~4 characters per token
   * @param text - Text to count tokens for
   * @param _model - Model to use for tokenization (ignored, uses approximation)
   * @returns Number of tokens
   */
  public countTokens(text: string, _model?: string): number {
    // Simple approximation: ~4 characters per token
    // For accurate token counting, use the model-specific tokenizer
    const approxTokens = Math.ceil(text.length / 4);
    return approxTokens;
  }

  // Private helper methods

  /**
   * Build request body based on model family
   */
  private buildRequestBody(request: LLMRequest, modelId: string): Record<string, unknown> {
    if (this.isClaudeModel(modelId)) {
      return this.buildClaudeRequestBody(request);
    } else if (this.isTitanModel(modelId)) {
      return this.buildTitanRequestBody(request);
    } else if (this.isNovaModel(modelId)) {
      return this.buildNovaRequestBody(request);
    }

    // Default to Claude format (most common)
    return this.buildClaudeRequestBody(request);
  }

  /**
   * Build request body for Claude models
   */
  private buildClaudeRequestBody(request: LLMRequest): Record<string, unknown> {
    // Extract system message
    const systemMessage = request.messages.find((m) => m.role === 'system');
    const systemContent = systemMessage
      ? typeof systemMessage.content === 'string'
        ? systemMessage.content
        : ''
      : undefined;

    // Convert messages
    const messages = this.convertMessages(request.messages);

    const body: Record<string, unknown> = {
      anthropic_version: 'bedrock-2023-05-31',
      max_tokens: this.config!.maxTokens || 4096,
      messages,
    };

    if (systemContent) {
      body['system'] = systemContent;
    }

    if (this.config!.temperature !== undefined) {
      body['temperature'] = this.config!.temperature;
    }

    if (this.config!.topP !== undefined) {
      body['top_p'] = this.config!.topP;
    }

    if (this.config!.topK !== undefined) {
      body['top_k'] = this.config!.topK;
    }

    if (this.config!.stopSequences && this.config!.stopSequences.length > 0) {
      body['stop_sequences'] = this.config!.stopSequences;
    }

    // Add tools if provided
    if (request.tools && request.tools.length > 0) {
      body['tools'] = this.convertTools(request.tools);
    }

    return body;
  }

  /**
   * Build request body for Titan models
   */
  private buildTitanRequestBody(request: LLMRequest): Record<string, unknown> {
    // Get the last user message
    const lastMessage = request.messages[request.messages.length - 1];
    const inputText =
      lastMessage && typeof lastMessage.content === 'string' ? lastMessage.content : '';

    return {
      inputText,
      textGenerationConfig: {
        maxTokenCount: this.config!.maxTokens || 4096,
        temperature: this.config!.temperature || 0.7,
        topP: this.config!.topP || 0.9,
        stopSequences: this.config!.stopSequences || [],
      },
    };
  }

  /**
   * Build request body for Nova models
   */
  private buildNovaRequestBody(request: LLMRequest): Record<string, unknown> {
    // Nova uses a similar format to Claude but with some differences
    const systemMessage = request.messages.find((m) => m.role === 'system');
    const systemContent = systemMessage
      ? typeof systemMessage.content === 'string'
        ? systemMessage.content
        : ''
      : undefined;

    const messages = this.convertMessages(request.messages);

    const body: Record<string, unknown> = {
      messages,
      inferenceConfig: {
        max_new_tokens: this.config!.maxTokens || 4096,
        temperature: this.config!.temperature || 0.7,
        top_p: this.config!.topP || 0.9,
        ...(this.config!.stopSequences && this.config!.stopSequences.length > 0
          ? { stopSequences: this.config!.stopSequences }
          : {}),
      },
    };

    if (systemContent) {
      body['system'] = [{ text: systemContent }];
    }

    return body;
  }

  /**
   * Check if model is a Claude model
   */
  private isClaudeModel(modelId: string): boolean {
    return modelId.includes('anthropic.claude');
  }

  /**
   * Check if model is a Titan model
   */
  private isTitanModel(modelId: string): boolean {
    return modelId.includes('amazon.titan');
  }

  /**
   * Check if model is a Nova model
   */
  private isNovaModel(modelId: string): boolean {
    return modelId.includes('amazon.nova');
  }

  /**
   * Convert AnyAI messages to Bedrock format
   */
  private convertMessages(
    messages: LLMMessage[]
  ): Array<{ role: string; content: string | Array<Record<string, unknown>> }> {
    // Filter out system messages (handled separately)
    return messages
      .filter((m) => m.role !== 'system')
      .map((msg) => {
        const role = msg.role === 'assistant' ? 'assistant' : 'user';

        // Handle string content
        if (typeof msg.content === 'string') {
          return { role, content: msg.content };
        }

        // Handle multimodal content
        const content = this.convertContentParts(msg.content);
        return { role, content };
      });
  }

  /**
   * Convert content parts to Bedrock format
   */
  private convertContentParts(parts: ContentPart[]): Array<Record<string, unknown>> {
    return parts.map((part) => {
      if (part.type === 'text') {
        return { type: 'text', text: part.text };
      } else if (part.type === 'image') {
        // Image part
        if (part.source.type === 'base64') {
          return {
            type: 'image',
            source: {
              type: 'base64',
              media_type: part.source.mimeType || 'image/jpeg',
              data: part.source.data,
            },
          };
        } else {
          // URL not directly supported by Bedrock, would need to fetch and convert
          throw new AIProviderError(
            'Image URLs not directly supported by Bedrock. Please provide base64 encoded images.',
            'INVALID_REQUEST',
            undefined,
            this.name
          );
        }
      }
      return { type: 'text', text: '' };
    });
  }

  /**
   * Convert tools to Bedrock format
   */
  private convertTools(tools: Tool[]): Array<Record<string, unknown>> {
    return tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      input_schema: tool.inputSchema,
    }));
  }

  /**
   * Convert response from Bedrock to AnyAI format
   */
  private convertResponse(responseBody: Record<string, unknown>, modelId: string): LLMResponse {
    // Handle Claude response format
    if (this.isClaudeModel(modelId)) {
      const content = (
        responseBody['content'] as Array<{
          type: string;
          text?: string;
          id?: string;
          name?: string;
          input?: Record<string, unknown>;
        }>
      )
        .filter((c) => c.type === 'text')
        .map((c) => c.text)
        .join('');

      // Extract tool calls if present
      const toolCalls: ToolCall[] = (
        responseBody['content'] as Array<{
          type: string;
          id?: string;
          name?: string;
          input?: Record<string, unknown>;
        }>
      )
        .filter((c) => c.type === 'tool_use')
        .map((c) => ({
          id: c.id || '',
          name: c.name || '',
          input: (c.input as Record<string, unknown>) || {},
        }));

      const usage = responseBody['usage'] as { input_tokens: number; output_tokens: number };

      return {
        content,
        toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
        usage: {
          inputTokens: usage?.input_tokens || 0,
          outputTokens: usage?.output_tokens || 0,
          totalTokens: (usage?.input_tokens || 0) + (usage?.output_tokens || 0),
        },
        model: modelId,
        finishReason: this.convertStopReason(responseBody['stop_reason'] as string),
      };
    }

    // Handle Titan response format
    if (this.isTitanModel(modelId)) {
      const results = responseBody['results'] as Array<{ outputText: string; tokenCount: number }>;
      const content = results?.[0]?.outputText || '';
      const outputTokens = results?.[0]?.tokenCount || 0;
      const inputTokens = (responseBody['inputTextTokenCount'] as number) || 0;

      return {
        content,
        usage: {
          inputTokens,
          outputTokens,
          totalTokens: inputTokens + outputTokens,
        },
        model: modelId,
        finishReason: 'stop',
      };
    }

    // Handle Nova response format
    if (this.isNovaModel(modelId)) {
      const output = responseBody['output'] as { message: { content: Array<{ text: string }> } };
      const content = output?.message?.content?.[0]?.text || '';
      const usage = responseBody['usage'] as { inputTokens: number; outputTokens: number };

      return {
        content,
        usage: {
          inputTokens: usage?.inputTokens || 0,
          outputTokens: usage?.outputTokens || 0,
          totalTokens: (usage?.inputTokens || 0) + (usage?.outputTokens || 0),
        },
        model: modelId,
        finishReason: this.convertStopReason((responseBody['stopReason'] as string) || 'stop'),
      };
    }

    // Default fallback
    throw new AIProviderError(
      `Unsupported model family for modelId: ${modelId}`,
      'UNSUPPORTED_MODEL',
      undefined,
      this.name
    );
  }

  /**
   * Convert stop reason to standard format
   */
  private convertStopReason(
    reason: string | null
  ): 'stop' | 'length' | 'content_filter' | 'tool_calls' {
    switch (reason) {
      case 'end_turn':
      case 'stop_sequence':
        return 'stop';
      case 'max_tokens':
        return 'length';
      case 'content_filtered':
      case 'guardrail_intervened':
        return 'content_filter';
      case 'tool_use':
        return 'tool_calls';
      default:
        return 'stop';
    }
  }

  /**
   * Handle errors and convert to AIProviderError
   */
  private handleError(error: Error | AIProviderError): AIProviderError {
    if (error instanceof AIProviderError) {
      return error;
    }
    return new AIProviderError(error.message, 'API_ERROR', undefined, this.name);
  }

  /**
   * Ensure provider is configured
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
