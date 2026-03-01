/**
 * Embeddings Provider types
 * @packageDocumentation
 */

import type { AIProviderConfig } from './common.js';

/**
 * Interface for Embeddings providers
 */
export interface IEmbeddingsProvider {
  /**
   * Provider name
   */
  readonly name: string;

  /**
   * Provider version
   */
  readonly version: string;

  /**
   * Maximum number of texts per batch request
   */
  readonly maxBatchSize: number;

  /**
   * Maximum input length in tokens per text
   */
  readonly maxInputTokens: number;

  /**
   * Supported embedding dimensions
   */
  readonly supportedDimensions: readonly number[];

  /**
   * Configure the provider with API credentials and settings
   * @param config - Provider configuration
   */
  configure(config: EmbeddingsProviderConfig): void;

  /**
   * Create embeddings for one or more texts
   * @param request - Embeddings request
   * @returns Embeddings response with vectors and usage
   */
  createEmbeddings(request: EmbeddingsRequest): Promise<EmbeddingsResponse>;

  /**
   * List available embedding models
   * @returns Array of embedding model information
   */
  listModels(): Promise<EmbeddingModelInfo[]>;

  /**
   * Calculate cosine similarity between two embedding vectors
   * @param a - First embedding vector
   * @param b - Second embedding vector
   * @returns Cosine similarity score between -1 and 1
   */
  cosineSimilarity(a: number[], b: number[]): number;

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns True if configuration is valid
   */
  validateConfig(config: EmbeddingsProviderConfig): boolean;

  /**
   * Check provider health/connectivity
   * @returns True if provider is healthy and accessible
   */
  healthCheck(): Promise<boolean>;
}

/**
 * Configuration for Embeddings providers
 */
export interface EmbeddingsProviderConfig extends AIProviderConfig {
  /**
   * Embedding model identifier
   */
  model?: string;

  /**
   * Output embedding dimensions (if model supports dimensional reduction)
   */
  dimensions?: number;

  /**
   * AWS region for Bedrock provider
   */
  region?: string;

  /**
   * AWS credentials for Bedrock provider
   */
  credentials?: {
    accessKeyId?: string;
    secretAccessKey?: string;
  };
}

/**
 * Request to create embeddings
 */
export interface EmbeddingsRequest {
  /**
   * Text or array of texts to embed
   */
  input: string | string[];

  /**
   * Model to use for embedding (overrides configured model)
   */
  model?: string;

  /**
   * Output dimensions (if model supports dimensional reduction)
   */
  dimensions?: number;

  /**
   * Input type hint for the model
   * - 'search_document': Embedding for a document to be searched
   * - 'search_query': Embedding for a search query
   * - 'classification': Embedding for classification
   * - 'clustering': Embedding for clustering
   */
  inputType?: 'search_document' | 'search_query' | 'classification' | 'clustering';

  /**
   * Encoding format for the embeddings
   */
  encodingFormat?: 'float' | 'base64';
}

/**
 * Response from embeddings creation
 */
export interface EmbeddingsResponse {
  /**
   * Array of embedding results
   */
  embeddings: EmbeddingData[];

  /**
   * Model used for embedding
   */
  model: string;

  /**
   * Token usage statistics
   */
  usage: EmbeddingsUsage;
}

/**
 * Individual embedding data
 */
export interface EmbeddingData {
  /**
   * Index of the input text this embedding corresponds to
   */
  index: number;

  /**
   * The embedding vector
   */
  embedding: number[];

  /**
   * Dimensionality of the embedding
   */
  dimensions: number;
}

/**
 * Token usage for embeddings
 */
export interface EmbeddingsUsage {
  /**
   * Total input tokens processed
   */
  totalTokens: number;
}

/**
 * Information about an available embedding model
 */
export interface EmbeddingModelInfo {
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
   * Default output dimensions
   */
  dimensions: number;

  /**
   * Maximum input tokens
   */
  maxInputTokens: number;

  /**
   * Whether the model supports dimensional reduction
   */
  supportsDimensionReduction: boolean;
}
