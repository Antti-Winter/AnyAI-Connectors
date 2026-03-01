/**
 * Pinecone Provider
 * @packageDocumentation
 */

import { Pinecone } from '@pinecone-database/pinecone';
import type {
  ISemanticSearchProvider,
  SemanticSearchProviderConfig,
  SearchRequest,
  SearchResult,
  IndexConfig,
  Document,
} from '@anyai/core';

/**
 * Pinecone Provider Configuration
 */
export interface PineconeConfig extends SemanticSearchProviderConfig {
  environment?: string;
  namespace?: string;
}

/**
 * Pinecone Provider
 * Provides vector database and semantic search capabilities using Pinecone
 */
export class PineconeProvider implements ISemanticSearchProvider {
  public readonly name = 'Pinecone';
  public readonly version = '1.0.0';
  public readonly supportsHybridSearch = true;

  private client?: Pinecone;
  private config?: PineconeConfig;

  /**
   * Configure the provider with Pinecone API key
   * @param config - Provider configuration
   * @throws Error if API key is missing
   */
  public configure(config: SemanticSearchProviderConfig): void {
    const pineconeConfig = config as PineconeConfig;

    if (!pineconeConfig.apiKey || pineconeConfig.apiKey.trim() === '') {
      throw new Error('API key is required');
    }

    this.config = pineconeConfig;

    // Initialize Pinecone client
    this.client = new Pinecone({
      apiKey: this.config.apiKey as string,
    });
  }

  /**
   * Validate configuration
   * @param config - Configuration to validate
   * @returns True if configuration is valid
   */
  public validateConfig(config: SemanticSearchProviderConfig): boolean {
    return !!config.apiKey && config.apiKey.trim() !== '';
  }

  /**
   * Create a new index
   * @param config - Index configuration
   * @returns Index name
   * @throws Error if provider is not configured or API request fails
   */
  public async createIndex(config: IndexConfig): Promise<string> {
    if (!this.client || !this.config) {
      throw new Error('Provider not configured. Call configure() first.');
    }

    try {
      // Determine cloud and region from metadata or use defaults
      const cloud = (config.metadata?.['cloud'] as 'aws' | 'gcp' | 'azure') || 'aws';
      const region = (config.metadata?.['region'] as string) || 'us-east-1';
      const spec =
        config.metadata?.['type'] === 'serverless' || !config.metadata?.['type']
          ? {
              serverless: {
                cloud,
                region,
              },
            }
          : {
              pod: {
                environment: (config.metadata?.['environment'] as string) || 'us-east-1',
                podType: (config.metadata?.['podType'] as string) || 'p1.x1',
              },
            };

      await this.client.createIndex({
        name: config.name,
        dimension: config.dimensions,
        metric: config.metric || 'cosine',
        spec,
      });

      return config.name;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Pinecone error: ${error.message}`);
      }
      throw new Error('Unknown error occurred during index creation');
    }
  }

  /**
   * Delete an index
   * @param indexName - Name of the index to delete
   * @returns True if deletion was successful
   * @throws Error if provider is not configured or API request fails
   */
  public async deleteIndex(indexName: string): Promise<boolean> {
    if (!this.client || !this.config) {
      throw new Error('Provider not configured. Call configure() first.');
    }

    try {
      await this.client.deleteIndex(indexName);
      return true;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Pinecone error: ${error.message}`);
      }
      throw new Error('Unknown error occurred during index deletion');
    }
  }

  /**
   * Upsert documents into an index
   * @param indexName - Name of the index
   * @param documents - Documents to upsert
   * @returns True if upsert was successful
   * @throws Error if provider is not configured or API request fails
   */
  public async upsertDocuments(indexName: string, documents: Document[]): Promise<boolean> {
    if (!this.client || !this.config) {
      throw new Error('Provider not configured. Call configure() first.');
    }

    if (!documents || documents.length === 0) {
      throw new Error('Documents array cannot be empty');
    }

    try {
      const index = this.client.index(indexName);
      const namespace = this.config.namespace || '';

      // Convert documents to Pinecone vectors
      const vectors = documents.map((doc) => {
        const metadata = {
          ...doc.metadata,
          text: doc.text,
        };

        const vector = {
          id: doc.id,
          values: doc.embedding || [],
          metadata: metadata as Record<string, string | number | boolean | string[]>,
        };

        return vector;
      });

      // Upsert in batches of 100
      const batchSize = 100;
      for (let i = 0; i < vectors.length; i += batchSize) {
        const batch = vectors.slice(i, i + batchSize);
        await index.namespace(namespace).upsert(batch);
      }

      return true;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Pinecone error: ${error.message}`);
      }
      throw new Error('Unknown error occurred during document upsert');
    }
  }

  /**
   * Search for similar vectors
   * @param request - Search request
   * @returns Array of search results
   * @throws Error if provider is not configured or API request fails
   */
  public async search(request: SearchRequest): Promise<SearchResult[]> {
    if (!this.client || !this.config) {
      throw new Error('Provider not configured. Call configure() first.');
    }

    if (!request.query || request.query.trim() === '') {
      throw new Error('Query cannot be empty');
    }

    try {
      const index = this.client.index(request.indexName);
      const namespace = this.config.namespace || '';

      // For now, we'll create a simple embedding from the query
      // In production, you would use an actual embedding model
      const queryEmbedding = this.createSimpleEmbedding(request.query);

      // Prepare query options
      const queryOptions: {
        topK: number;
        includeMetadata: boolean;
        filter?: Record<string, unknown>;
      } = {
        topK: request.topK || 10,
        includeMetadata: request.includeMetadata !== false,
      };

      if (request.filters) {
        queryOptions.filter = request.filters;
      }

      // Execute query
      const queryResponse = await index.namespace(namespace).query({
        vector: queryEmbedding,
        ...queryOptions,
      });

      // Transform results
      const results: SearchResult[] = (queryResponse.matches || []).map((match) => ({
        id: match.id,
        score: match.score || 0,
        text: (match.metadata?.['text'] as string) || '',
        metadata: match.metadata as Record<string, unknown> | undefined,
      }));

      return results;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Pinecone error: ${error.message}`);
      }
      throw new Error('Unknown error occurred during search');
    }
  }

  /**
   * Check if the provider is healthy and configured
   * @returns True if provider is configured
   */
  public async healthCheck(): Promise<boolean> {
    return !!this.client && !!this.config;
  }

  /**
   * Create a simple embedding from text
   * This is a placeholder - in production, use a real embedding model
   * @param text - Text to embed
   * @returns Embedding vector
   */
  private createSimpleEmbedding(text: string): number[] {
    // This is a very simple placeholder embedding
    // In production, you would use OpenAI, Cohere, or another embedding model
    const dimensions = this.config?.dimensions || 1536;
    const embedding = new Array(dimensions).fill(0);

    // Simple hash-based embedding (not for production use)
    for (let i = 0; i < text.length; i++) {
      const charCode = text.charCodeAt(i);
      const index = charCode % dimensions;
      embedding[index] += charCode / 1000;
    }

    // Normalize
    const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
    return embedding.map((val) => (magnitude > 0 ? val / magnitude : 0));
  }
}
