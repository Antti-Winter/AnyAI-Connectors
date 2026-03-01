/**
 * Semantic Search Provider types
 * @packageDocumentation
 */

import type { AIProviderConfig } from './common.js';

/**
 * Interface for Semantic Search providers
 */
export interface ISemanticSearchProvider {
  readonly name: string;
  readonly version: string;
  readonly supportsHybridSearch: boolean;

  configure(config: SemanticSearchProviderConfig): void;
  search(request: SearchRequest): Promise<SearchResult[]>;
  createIndex(config: IndexConfig): Promise<string>;
  deleteIndex(indexName: string): Promise<boolean>;
  upsertDocuments(indexName: string, documents: Document[]): Promise<boolean>;
  validateConfig(config: SemanticSearchProviderConfig): boolean;
  healthCheck(): Promise<boolean>;
}

export interface SemanticSearchProviderConfig extends AIProviderConfig {
  indexName?: string;
  embeddingModel?: string;
  dimensions?: number;
}

export interface SearchRequest {
  query: string;
  indexName: string;
  topK?: number;
  filters?: Record<string, unknown>;
  includeMetadata?: boolean;
  hybridSearch?: boolean;
}

export interface SearchResult {
  id: string;
  score: number;
  text: string;
  metadata?: Record<string, unknown>;
}

export interface IndexConfig {
  name: string;
  dimensions: number;
  metric?: 'cosine' | 'euclidean' | 'dotproduct';
  metadata?: Record<string, unknown>;
}

export interface Document {
  id: string;
  text: string;
  embedding?: number[];
  metadata?: Record<string, unknown>;
}
