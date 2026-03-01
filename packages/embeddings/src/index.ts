/**
 * @anyai/embeddings - Unified embeddings provider for AnyAI
 * Supports OpenAI, Cohere, Gemini, and AWS Bedrock embedding models
 * @packageDocumentation
 */

// Provider implementations
export { OpenAIEmbeddingsProvider } from './OpenAIEmbeddingsProvider.js';
export type { OpenAIEmbeddingsConfig } from './OpenAIEmbeddingsProvider.js';

export { CohereEmbeddingsProvider } from './CohereEmbeddingsProvider.js';
export type { CohereEmbeddingsConfig } from './CohereEmbeddingsProvider.js';

export { GeminiEmbeddingsProvider } from './GeminiEmbeddingsProvider.js';
export type { GeminiEmbeddingsConfig } from './GeminiEmbeddingsProvider.js';

export { BedrockEmbeddingsProvider } from './BedrockEmbeddingsProvider.js';
export type { BedrockEmbeddingsConfig } from './BedrockEmbeddingsProvider.js';

// Re-export core types for convenience
export type {
  IEmbeddingsProvider,
  EmbeddingsProviderConfig,
  EmbeddingsRequest,
  EmbeddingsResponse,
  EmbeddingData,
  EmbeddingsUsage,
  EmbeddingModelInfo,
} from '@anyai/core';
