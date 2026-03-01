/**
 * Cohere Embeddings Provider
 * Implements IEmbeddingsProvider for Cohere embed models
 * Uses direct fetch() calls to the Cohere API v2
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
 * Cohere API response meta type
 */
interface CohereMeta {
  billed_units: {
    input_tokens: number;
  };
}

/**
 * Cohere API embeddings response type
 */
interface CohereEmbeddingsApiResponse {
  id: string;
  embeddings: {
    float: number[][];
  };
  meta: CohereMeta;
  response_type: string;
}

/**
 * Cohere API error response type
 */
interface CohereApiErrorResponse {
  message: string;
}

/**
 * Configuration for Cohere Embeddings provider
 */
export interface CohereEmbeddingsConfig extends EmbeddingsProviderConfig {
  /**
   * Cohere API key (required)
   */
  apiKey: string;
}

/**
 * Cohere Embeddings Provider implementation
 * Supports embed-english-v4.0, embed-multilingual-v3.0, embed-english-v3.0
 */
export class CohereEmbeddingsProvider implements IEmbeddingsProvider {
  /** Provider display name */
  public readonly name = 'Cohere Embeddings';

  /** Provider version */
  public readonly version = '1.0.0';

  /** Maximum number of texts per batch request */
  public readonly maxBatchSize = 96;

  /** Maximum input length in tokens per text */
  public readonly maxInputTokens = 512;

  /** Supported embedding dimensions */
  public readonly supportedDimensions: readonly number[] = [1024] as const;

  /** Internal configuration */
  private config: CohereEmbeddingsConfig | null = null;

  /**
   * Configure the Cohere Embeddings provider
   * @param config - Provider configuration with API key
   * @throws AIProviderError if API key is missing
   */
  public configure(config: EmbeddingsProviderConfig): void {
    const cohereConfig = config as CohereEmbeddingsConfig;
    if (!cohereConfig.apiKey || cohereConfig.apiKey.length === 0) {
      throw new AIProviderError('API key is required', 'INVALID_CONFIG', undefined, this.name);
    }
    this.config = { ...cohereConfig };
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if configuration is valid
   */
  public validateConfig(config: EmbeddingsProviderConfig): boolean {
    const cohereConfig = config as CohereEmbeddingsConfig;
    return typeof cohereConfig.apiKey === 'string' && cohereConfig.apiKey.length > 0;
  }

  /**
   * Create embeddings for one or more texts
   * @param request - Embeddings request with input text(s)
   * @returns Embeddings response with vectors and usage
   * @throws AIProviderError if provider is not configured or API call fails
   */
  public async createEmbeddings(request: EmbeddingsRequest): Promise<EmbeddingsResponse> {
    this.ensureConfigured();

    const model = request.model || this.config!.model || 'embed-english-v4.0';
    const baseURL = this.config!.baseURL || 'https://api.cohere.com';
    const url = baseURL + '/v2/embed';

    const texts = Array.isArray(request.input) ? request.input : [request.input];
    const inputType = request.inputType || 'search_document';

    const body: Record<string, string | string[] | string[][]> = {
      model: model,
      texts: texts,
      input_type: inputType,
      embedding_types: ['float'],
    };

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
        const errorBody = (await response.json()) as CohereApiErrorResponse;
        throw new AIProviderError(
          errorBody.message || 'Cohere API error: ' + response.status,
          'API_ERROR',
          response.status,
          this.name
        );
      }

      const data = (await response.json()) as CohereEmbeddingsApiResponse;

      return {
        embeddings: data.embeddings.float.map(function (embedding: number[], index: number) {
          return {
            index: index,
            embedding: embedding,
            dimensions: embedding.length,
          };
        }),
        model: model,
        usage: {
          totalTokens: data.meta.billed_units.input_tokens,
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
        id: 'embed-english-v4.0',
        name: 'Embed English v4.0',
        description: 'Latest English embedding model with 1024 dimensions',
        dimensions: 1024,
        maxInputTokens: 512,
        supportsDimensionReduction: false,
      },
      {
        id: 'embed-multilingual-v3.0',
        name: 'Embed Multilingual v3.0',
        description: 'Multilingual embedding model supporting 100+ languages with 1024 dimensions',
        dimensions: 1024,
        maxInputTokens: 512,
        supportsDimensionReduction: false,
      },
      {
        id: 'embed-english-v3.0',
        name: 'Embed English v3.0',
        description: 'English embedding model with 1024 dimensions',
        dimensions: 1024,
        maxInputTokens: 512,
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
      await this.createEmbeddings({
        input: 'health check',
        inputType: 'search_document',
      });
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
