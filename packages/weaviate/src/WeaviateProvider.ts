/**
 * Weaviate Provider
 * @packageDocumentation
 */

import weaviate, { type WeaviateClient, vectorizer, dataType } from 'weaviate-client';
import type {
  ISemanticSearchProvider,
  SemanticSearchProviderConfig,
  SearchRequest,
  SearchResult,
  IndexConfig,
  Document,
} from '@anyai/core';

/**
 * Weaviate Provider Configuration
 */
export interface WeaviateConfig extends SemanticSearchProviderConfig {
  scheme?: 'http' | 'https';
  grpcPort?: number;
}

/**
 * Weaviate Provider
 * Provides vector database and semantic search capabilities using Weaviate
 * Supports hybrid search (semantic + keyword BM25) and GraphQL API
 */
export class WeaviateProvider implements ISemanticSearchProvider {
  public readonly name = 'Weaviate';
  public readonly version = '1.0.0';
  public readonly supportsHybridSearch = true;

  private client?: WeaviateClient;
  private config?: WeaviateConfig;
  private isConnected = false;

  /**
   * Configure the provider with Weaviate host and optional API key
   * @param config - Provider configuration
   * @throws Error if host URL is missing
   */
  public configure(config: SemanticSearchProviderConfig): void {
    const weaviateConfig = config as WeaviateConfig;

    if (!weaviateConfig.baseURL || weaviateConfig.baseURL.trim() === '') {
      throw new Error('Host URL is required');
    }

    this.config = weaviateConfig;
    this.isConnected = false;
  }

  /**
   * Validate configuration
   * @param config - Configuration to validate
   * @returns True if configuration is valid
   */
  public validateConfig(config: SemanticSearchProviderConfig): boolean {
    return !!config.baseURL && config.baseURL.trim() !== '';
  }

  /**
   * Ensure client is connected
   */
  private async ensureConnected(): Promise<void> {
    if (this.isConnected && this.client) {
      return;
    }

    if (!this.config) {
      throw new Error('Provider not configured. Call configure() first.');
    }

    const cleanHost = this.config.baseURL?.replace(/^https?:\/\//, '') || 'localhost:8080';
    const isLocal = cleanHost.includes('localhost') || cleanHost.startsWith('127.0.0.1');

    try {
      if (isLocal) {
        // Connect to local instance
        const port = cleanHost.includes(':')
          ? parseInt(cleanHost.split(':')[1] || '8080', 10)
          : 8080;
        const host = cleanHost.split(':')[0] || 'localhost';

        this.client = await weaviate.connectToLocal({
          host,
          port,
          grpcPort: this.config.grpcPort || 50051,
          ...(this.config.apiKey && {
            headers: { Authorization: `Bearer ${this.config.apiKey}` },
          }),
        });
      } else if (this.config.apiKey) {
        // Connect to cloud instance
        this.client = await weaviate.connectToWeaviateCloud(cleanHost, {
          authCredentials: new weaviate.ApiKey(this.config.apiKey as string),
        });
      } else {
        // Connect to custom instance
        const isSecure = this.config.scheme === 'https';
        const httpPort = cleanHost.includes(':')
          ? parseInt(cleanHost.split(':')[1] || '80', 10)
          : isSecure
            ? 443
            : 80;
        const host = cleanHost.split(':')[0] || cleanHost;

        this.client = await weaviate.connectToCustom({
          httpHost: host,
          httpPort,
          httpSecure: isSecure,
          grpcHost: host,
          grpcPort: this.config.grpcPort || 50051,
          grpcSecure: isSecure,
        });
      }

      this.isConnected = true;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Failed to connect to Weaviate: ${error.message}`);
      }
      throw new Error('Failed to connect to Weaviate');
    }
  }

  /**
   * Create a new collection (index)
   * @param config - Index configuration
   * @returns Collection name
   * @throws Error if provider is not configured or API request fails
   */
  public async createIndex(config: IndexConfig): Promise<string> {
    await this.ensureConnected();

    if (!this.client) {
      throw new Error('Client not initialized');
    }

    try {
      // Create collection using v3 API
      // Note: In v3, vectorizers.none() is used for manual vector provision
      await this.client.collections.create({
        name: config.name,
        description: (config.metadata?.['description'] as string) || `Collection ${config.name}`,
        vectorizers: vectorizer.none(),
        properties: [
          {
            name: 'text',
            dataType: dataType.TEXT,
            description: 'The document text content',
          },
          {
            name: 'metadata',
            dataType: dataType.TEXT,
            description: 'Additional metadata as JSON string',
          },
        ],
      });

      return config.name;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Weaviate error: ${error.message}`);
      }
      throw new Error('Unknown error occurred during collection creation');
    }
  }

  /**
   * Delete a collection (index)
   * @param indexName - Name of the collection to delete
   * @returns True if deletion was successful
   * @throws Error if provider is not configured or API request fails
   */
  public async deleteIndex(indexName: string): Promise<boolean> {
    await this.ensureConnected();

    if (!this.client) {
      throw new Error('Client not initialized');
    }

    try {
      await this.client.collections.delete(indexName);
      return true;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Weaviate error: ${error.message}`);
      }
      throw new Error('Unknown error occurred during collection deletion');
    }
  }

  /**
   * Upsert documents into a collection
   * @param indexName - Name of the collection
   * @param documents - Documents to upsert
   * @returns True if upsert was successful
   * @throws Error if provider is not configured or API request fails
   */
  public async upsertDocuments(indexName: string, documents: Document[]): Promise<boolean> {
    await this.ensureConnected();

    if (!this.client) {
      throw new Error('Client not initialized');
    }

    if (!documents || documents.length === 0) {
      throw new Error('Documents array cannot be empty');
    }

    try {
      const collection = this.client.collections.get(indexName);

      // Prepare objects for batch insert
      const objects = documents.map((doc) => ({
        properties: {
          text: doc.text,
          metadata: doc.metadata ? JSON.stringify(doc.metadata) : '',
        },
        ...(doc.id && { id: doc.id }),
        ...(doc.embedding && doc.embedding.length > 0 && { vector: doc.embedding }),
      }));

      // Insert in batches (Weaviate handles batching internally in v3)
      await collection.data.insertMany(objects);

      return true;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Weaviate error: ${error.message}`);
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
    await this.ensureConnected();

    if (!this.client) {
      throw new Error('Client not initialized');
    }

    if (!request.query || request.query.trim() === '') {
      throw new Error('Query cannot be empty');
    }

    try {
      const collection = this.client.collections.get(request.indexName);
      const limit = request.topK || 10;

      let queryResult;

      if (request.hybridSearch) {
        // Hybrid search: semantic + keyword (BM25)
        const alpha = (request.filters?.['alpha'] as number) ?? 0.5;

        queryResult = await collection.query.hybrid(request.query, {
          limit,
          alpha, // 0 = pure keyword (BM25), 1 = pure vector, 0.5 = balanced
          returnMetadata: ['distance'],
        });
      } else {
        // Pure semantic search using nearText
        queryResult = await collection.query.nearText(request.query, {
          limit,
          returnMetadata: ['distance'],
        });
      }

      // Transform results
      const results: SearchResult[] = [];

      if (queryResult && queryResult.objects) {
        for (const item of queryResult.objects) {
          const distance = item.metadata?.distance ?? 1;
          // Convert distance to similarity score (0-1, where 1 is most similar)
          const score = Math.max(0, 1 - distance);

          const result: SearchResult = {
            id: item.uuid || '',
            score,
            text: (item.properties?.['text'] as string) || '',
          };

          // Include metadata if requested
          if (request.includeMetadata !== false && item.properties?.['metadata']) {
            try {
              result.metadata = JSON.parse(item.properties['metadata'] as string);
            } catch {
              result.metadata = { raw: item.properties['metadata'] };
            }
          }

          results.push(result);
        }
      }

      return results;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Weaviate error: ${error.message}`);
      }
      throw new Error('Unknown error occurred during search');
    }
  }

  /**
   * Check if the provider is healthy and configured
   * @returns True if provider is ready and Weaviate instance is accessible
   */
  public async healthCheck(): Promise<boolean> {
    if (!this.config) {
      return false;
    }

    try {
      await this.ensureConnected();
      if (!this.client) {
        return false;
      }

      // Try to list collections to verify connection
      await this.client.collections.listAll();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Map similarity metric to Weaviate distance metric
   * @param metric - Similarity metric (cosine, euclidean, dotproduct)
   * @returns Weaviate distance metric
   */
  private mapMetricToWeaviate(metric: string): 'cosine' | 'l2-squared' | 'dot' {
    switch (metric.toLowerCase()) {
      case 'cosine':
        return 'cosine';
      case 'euclidean':
        return 'l2-squared';
      case 'dotproduct':
        return 'dot';
      default:
        return 'cosine';
    }
  }
}
