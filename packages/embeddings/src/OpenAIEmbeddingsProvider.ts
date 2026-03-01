/**
 * OpenAI Embeddings Provider
 * Implements IEmbeddingsProvider for OpenAI text-embedding models
 * Uses direct fetch() calls to the OpenAI API
 * @packageDocumentation
 */

import {
  AIProviderError,
  type IEmbeddingsProvider,
  type EmbeddingsProviderConfig,
  type EmbeddingsRequest,
  type EmbeddingsResponse,
  type EmbeddingModelInfo,
} from '@anyai/core';

/**
 * OpenAI API response type for embeddings
 */
interface OpenAIEmbeddingItem {
  object: string;
  embedding: number[];
  index: number;
}

/**
 * OpenAI API response type for usage
 */
interface OpenAIUsage {
  prompt_tokens: number;
  total_tokens: number;
}

/**
 * OpenAI API response type for the embeddings endpoint
 */
interface OpenAIEmbeddingsApiResponse {
  object: string;
  data: OpenAIEmbeddingItem[];
  model: string;
  usage: OpenAIUsage;
}

/**
 * OpenAI API error response
 */
interface OpenAIApiErrorResponse {
  error: {
    message: string;
    type: string;
    code: string;
  };
}

/**
 * Configuration for OpenAI Embeddings provider
 */
export interface OpenAIEmbeddingsConfig extends EmbeddingsProviderConfig {
  /**
   * OpenAI API key (required)
   */
  apiKey: string;
}

/**
 * OpenAI Embeddings Provider implementation
 * Supports text-embedding-3-small, text-embedding-3-large, text-embedding-ada-002
 */
export class OpenAIEmbeddingsProvider implements IEmbeddingsProvider {
  /** Provider display name */
  public readonly name = 'OpenAI Embeddings';

  /** Provider version */
  public readonly version = '1.0.0';

  /** Maximum number of texts per batch request */
  public readonly maxBatchSize = 2048;

  /** Maximum input length in tokens per text */
  public readonly maxInputTokens = 8191;

  /** Supported embedding dimensions */
  public readonly supportedDimensions: readonly number[] = [256, 512, 1024, 1536, 3072] as const;

  /** Internal configuration */
  private config: OpenAIEmbeddingsConfig | null = null;

  /**
   * Configure the OpenAI Embeddings provider
   * @param config - Provider configuration with API key
   * @throws AIProviderError if API key is missing
   */
  public configure(config: EmbeddingsProviderConfig): void {
    const openaiConfig = config as OpenAIEmbeddingsConfig;
    if (!openaiConfig.apiKey || openaiConfig.apiKey.length === 0) {
      throw new AIProviderError('API key is required', 'INVALID_CONFIG', undefined, this.name);
    }
    this.config = { ...openaiConfig };
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if configuration is valid
   */
  public validateConfig(config: EmbeddingsProviderConfig): boolean {
    const openaiConfig = config as OpenAIEmbeddingsConfig;
    return typeof openaiConfig.apiKey === 'string' && openaiConfig.apiKey.length > 0;
  }

  /**
   * Create embeddings for one or more texts
   * @param request - Embeddings request with input text(s)
   * @returns Embeddings response with vectors and usage
   * @throws AIProviderError if provider is not configured or API call fails
   */
  public async createEmbeddings(request: EmbeddingsRequest): Promise<EmbeddingsResponse> {
    this.ensureConfigured();

    const model = request.model || this.config!.model || 'text-embedding-3-small';
    const baseURL = this.config!.baseURL || 'https://api.openai.com';
    const url = baseURL + '/v1/embeddings';

    const body: Record<string, string | string[] | number> = {
      model: model,
      input: request.input,
    };

    if (request.dimensions !== undefined) {
      body['dimensions'] = request.dimensions;
    }

    if (request.encodingFormat !== undefined) {
      body['encoding_format'] = request.encodingFormat;
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + this.config!.apiKey,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.config!.timeout || 30000),
      });

      if (!response.ok) {
        const errorBody = (await response.json()) as OpenAIApiErrorResponse;
        throw new AIProviderError(
          errorBody.error?.message || 'OpenAI API error: ' + response.status,
          'API_ERROR',
          response.status,
          this.name
        );
      }

      const data = (await response.json()) as OpenAIEmbeddingsApiResponse;

      return {
        embeddings: data.data.map(function (item: OpenAIEmbeddingItem) {
          return {
            index: item.index,
            embedding: item.embedding,
            dimensions: item.embedding.length,
          };
        }),
        model: data.model,
        usage: {
          totalTokens: data.usage.total_tokens,
        },
      };
    } catch (error) {
      if (error instanceof AIProviderError) {
        throw error;
      }
      const err = error as Error;
      throw new AIProviderError(
        'Network error: ' + err.message,
        'NETWORK_ERROR',
        undefined,
        this.name
      );
    }
  }

  /**
   * List available embedding models
   * @returns Array of embedding model information
   */
  public async listModels(): Promise<EmbeddingModelInfo[]> {
    return [
      {
        id: 'text-embedding-3-small',
        name: 'Text Embedding 3 Small',
        description: 'Small, fast embedding model with 1536 dimensions',
        dimensions: 1536,
        maxInputTokens: 8191,
        supportsDimensionReduction: true,
      },
      {
        id: 'text-embedding-3-large',
        name: 'Text Embedding 3 Large',
        description: 'Large, high-quality embedding model with 3072 dimensions',
        dimensions: 3072,
        maxInputTokens: 8191,
        supportsDimensionReduction: true,
      },
      {
        id: 'text-embedding-ada-002',
        name: 'Text Embedding Ada 002',
        description: 'Legacy embedding model with 1536 dimensions',
        dimensions: 1536,
        maxInputTokens: 8191,
        supportsDimensionReduction: false,
      },
    ];
  }

  /**
   * Calculate cosine similarity between two embedding vectors
   * @param a - First embedding vector
   * @param b - Second embedding vector
   * @returns Cosine similarity score between -1 and 1
   * @throws AIProviderError if vectors have different dimensions
   */
  public cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      throw new AIProviderError(
        'Vectors must have the same dimensions. Got ' + a.length + ' and ' + b.length,
        'INVALID_INPUT',
        undefined,
        this.name
      );
    }

    let dotProduct = 0;
    let magnitudeA = 0;
    let magnitudeB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i]! * b[i]!;
      magnitudeA += a[i]! * a[i]!;
      magnitudeB += b[i]! * b[i]!;
    }

    magnitudeA = Math.sqrt(magnitudeA);
    magnitudeB = Math.sqrt(magnitudeB);

    if (magnitudeA === 0 || magnitudeB === 0) {
      return 0;
    }

    return dotProduct / (magnitudeA * magnitudeB);
  }

  /**
   * Check provider health by making a small API call
   * @returns true if provider is healthy and accessible
   */
  public async healthCheck(): Promise<boolean> {
    try {
      if (!this.config) {
        return false;
      }
      await this.createEmbeddings({ input: 'health check' });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Ensure the provider has been configured
   * @throws AIProviderError if not configured
   */
  private ensureConfigured(): void {
    if (!this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }
  }
}
