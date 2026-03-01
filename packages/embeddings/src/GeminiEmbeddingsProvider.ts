/**
 * Gemini Embeddings Provider
 * Implements IEmbeddingsProvider for Google Gemini embedding models
 * Uses direct fetch() calls to the Gemini API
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
 * Gemini single embedContent API response
 */
interface GeminiEmbedContentResponse {
  embedding: {
    values: number[];
  };
}

/**
 * Gemini batch embedContents API response
 */
interface GeminiBatchEmbedContentsResponse {
  embeddings: Array<{
    values: number[];
  }>;
}

/**
 * Gemini API error response
 */
interface GeminiApiErrorResponse {
  error: {
    code: number;
    message: string;
    status: string;
  };
}

/**
 * Gemini single embed request body
 */
interface GeminiEmbedContentRequestBody {
  model: string;
  content: {
    parts: Array<{ text: string }>;
  };
  outputDimensionality?: number;
}

/**
 * Configuration for Gemini Embeddings provider
 */
export interface GeminiEmbeddingsConfig extends EmbeddingsProviderConfig {
  /**
   * Google API key (required)
   */
  apiKey: string;
}

/**
 * Gemini Embeddings Provider implementation
 * Supports text-embedding-004 and embedding-001
 */
export class GeminiEmbeddingsProvider implements IEmbeddingsProvider {
  /** Provider display name */
  public readonly name = 'Gemini Embeddings';

  /** Provider version */
  public readonly version = '1.0.0';

  /** Maximum number of texts per batch request */
  public readonly maxBatchSize = 100;

  /** Maximum input length in tokens per text */
  public readonly maxInputTokens = 2048;

  /** Supported embedding dimensions */
  public readonly supportedDimensions: readonly number[] = [256, 512, 768] as const;

  /** Internal configuration */
  private config: GeminiEmbeddingsConfig | null = null;

  /**
   * Configure the Gemini Embeddings provider
   * @param config - Provider configuration with API key
   * @throws AIProviderError if API key is missing
   */
  public configure(config: EmbeddingsProviderConfig): void {
    const geminiConfig = config as GeminiEmbeddingsConfig;
    if (!geminiConfig.apiKey || geminiConfig.apiKey.length === 0) {
      throw new AIProviderError('API key is required', 'INVALID_CONFIG', undefined, this.name);
    }
    this.config = { ...geminiConfig };
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if configuration is valid
   */
  public validateConfig(config: EmbeddingsProviderConfig): boolean {
    const geminiConfig = config as GeminiEmbeddingsConfig;
    return typeof geminiConfig.apiKey === 'string' && geminiConfig.apiKey.length > 0;
  }

  /**
   * Create embeddings for one or more texts
   * Uses single embedContent for one text, batchEmbedContents for multiple
   * @param request - Embeddings request with input text(s)
   * @returns Embeddings response with vectors and usage
   * @throws AIProviderError if provider is not configured or API call fails
   */
  public async createEmbeddings(request: EmbeddingsRequest): Promise<EmbeddingsResponse> {
    this.ensureConfigured();

    const model = request.model || this.config!.model || 'text-embedding-004';
    const texts = Array.isArray(request.input) ? request.input : [request.input];

    if (texts.length === 1) {
      return this.createSingleEmbedding(model, texts[0]!, request.dimensions);
    }

    return this.createBatchEmbeddings(model, texts, request.dimensions);
  }

  /**
   * Create embedding for a single text
   * @param model - Model to use
   * @param text - Text to embed
   * @param dimensions - Optional output dimensionality
   * @returns Embeddings response
   */
  private async createSingleEmbedding(
    model: string,
    text: string,
    dimensions?: number
  ): Promise<EmbeddingsResponse> {
    const baseURL = this.config!.baseURL || 'https://generativelanguage.googleapis.com';
    const url = baseURL + '/v1beta/models/' + model + ':embedContent?key=' + this.config!.apiKey;

    const body: GeminiEmbedContentRequestBody = {
      model: 'models/' + model,
      content: {
        parts: [{ text: text }],
      },
    };

    if (dimensions !== undefined) {
      body.outputDimensionality = dimensions;
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.config!.timeout || 30000),
      });

      if (!response.ok) {
        const errorBody = (await response.json()) as GeminiApiErrorResponse;
        throw new AIProviderError(
          errorBody.error?.message || 'Gemini API error: ' + response.status,
          'API_ERROR',
          response.status,
          this.name
        );
      }

      const data = (await response.json()) as GeminiEmbedContentResponse;

      const estimatedTokens = Math.ceil(text.length / 4);

      return {
        embeddings: [
          {
            index: 0,
            embedding: data.embedding.values,
            dimensions: data.embedding.values.length,
          },
        ],
        model: model,
        usage: {
          totalTokens: estimatedTokens,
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
   * Create embeddings for multiple texts in a batch
   * @param model - Model to use
   * @param texts - Array of texts to embed
   * @param dimensions - Optional output dimensionality
   * @returns Embeddings response
   */
  private async createBatchEmbeddings(
    model: string,
    texts: string[],
    dimensions?: number
  ): Promise<EmbeddingsResponse> {
    const baseURL = this.config!.baseURL || 'https://generativelanguage.googleapis.com';
    const url =
      baseURL + '/v1beta/models/' + model + ':batchEmbedContents?key=' + this.config!.apiKey;

    const requests = texts.map(function (text: string) {
      const req: GeminiEmbedContentRequestBody = {
        model: 'models/' + model,
        content: {
          parts: [{ text: text }],
        },
      };
      if (dimensions !== undefined) {
        req.outputDimensionality = dimensions;
      }
      return req;
    });

    const body = { requests: requests };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.config!.timeout || 30000),
      });

      if (!response.ok) {
        const errorBody = (await response.json()) as GeminiApiErrorResponse;
        throw new AIProviderError(
          errorBody.error?.message || 'Gemini API error: ' + response.status,
          'API_ERROR',
          response.status,
          this.name
        );
      }

      const data = (await response.json()) as GeminiBatchEmbedContentsResponse;

      let totalChars = 0;
      for (let i = 0; i < texts.length; i++) {
        totalChars += texts[i]!.length;
      }
      const estimatedTokens = Math.ceil(totalChars / 4);

      return {
        embeddings: data.embeddings.map(function (item, index: number) {
          return {
            index: index,
            embedding: item.values,
            dimensions: item.values.length,
          };
        }),
        model: model,
        usage: {
          totalTokens: estimatedTokens,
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
        id: 'text-embedding-004',
        name: 'Text Embedding 004',
        description: 'Latest Gemini text embedding model with 768 dimensions',
        dimensions: 768,
        maxInputTokens: 2048,
        supportsDimensionReduction: true,
      },
      {
        id: 'embedding-001',
        name: 'Embedding 001',
        description: 'Legacy Gemini embedding model with 768 dimensions',
        dimensions: 768,
        maxInputTokens: 2048,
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
