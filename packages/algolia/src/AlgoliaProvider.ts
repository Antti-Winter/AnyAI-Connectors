/**
 * Algolia Provider
 * @packageDocumentation
 */

import { algoliasearch, type SearchClient } from 'algoliasearch';
import type {
  ISemanticSearchProvider,
  SemanticSearchProviderConfig,
  SearchRequest,
  SearchResult,
  IndexConfig,
  Document,
} from '@anyai/core';

/**
 * Algolia Provider Configuration
 */
export interface AlgoliaConfig extends SemanticSearchProviderConfig {
  appId?: string;
  adminApiKey?: string;
  searchApiKey?: string;
}

/**
 * Algolia Provider
 * Provides AI-powered search with NeuralSearch (hybrid vector + keyword search)
 * Features: <1ms latency, typo tolerance, faceting, multilingual, personalization
 */
export class AlgoliaProvider implements ISemanticSearchProvider {
  public readonly name = 'Algolia';
  public readonly version = '1.0.0';
  public readonly supportsHybridSearch = true;

  private client?: SearchClient;
  private config?: AlgoliaConfig;

  /**
   * Configure the provider with Algolia App ID and API keys
   * @param config - Provider configuration
   * @throws Error if configuration is invalid
   */
  public configure(config: SemanticSearchProviderConfig): void {
    const algoliaConfig = config as AlgoliaConfig;

    if (!this.validateConfig(algoliaConfig)) {
      throw new Error('Invalid configuration for Algolia provider');
    }

    this.config = algoliaConfig;

    // Extract appId from baseURL (format: https://APP-ID.algolia.net or APP-ID)
    const appId = this.extractAppId(algoliaConfig.baseURL || '');

    // Use adminApiKey or apiKey for operations
    const apiKey = algoliaConfig.adminApiKey || algoliaConfig.apiKey || '';

    this.client = algoliasearch(appId, apiKey);
  }

  /**
   * Validate configuration
   * @param config - Configuration to validate
   * @returns True if configuration is valid
   */
  public validateConfig(config: SemanticSearchProviderConfig): boolean {
    const algoliaConfig = config as AlgoliaConfig;

    // baseURL must contain app ID
    if (!algoliaConfig.baseURL || algoliaConfig.baseURL.trim() === '') {
      return false;
    }

    // Must have apiKey or adminApiKey
    if (
      (!algoliaConfig.apiKey || algoliaConfig.apiKey.trim() === '') &&
      (!algoliaConfig.adminApiKey || algoliaConfig.adminApiKey.trim() === '')
    ) {
      return false;
    }

    return true;
  }

  /**
   * Extract App ID from baseURL
   * @param baseURL - Base URL (https://APP-ID.algolia.net or APP-ID)
   * @returns App ID
   */
  private extractAppId(baseURL: string): string {
    // If it's already just the app ID, return it
    if (!baseURL.includes('://') && !baseURL.includes('.')) {
      return baseURL;
    }

    // Extract from URL: https://APP-ID.algolia.net
    const match = baseURL.match(/https?:\/\/([^.]+)\.algolia\.net/);
    if (match && match[1]) {
      return match[1];
    }

    // If no match, assume it's the app ID
    return baseURL.replace(/^https?:\/\//, '').split('.')[0] || baseURL;
  }

  /**
   * Create a new index
   * @param config - Index configuration
   * @returns Index name
   * @throws Error if provider is not configured or API request fails
   */
  public async createIndex(config: IndexConfig): Promise<string> {
    if (!this.client) {
      throw new Error('Provider not configured. Call configure() first.');
    }

    try {
      // In Algolia, indexes are created automatically when you add objects
      // We can set index settings here if needed
      const settings: Record<string, unknown> = {
        // searchableAttributes: ['text'],
        // attributesForFaceting: [],
      };

      // Apply settings from metadata if provided
      if (config.metadata) {
        if (config.metadata['searchableAttributes']) {
          settings['searchableAttributes'] = config.metadata['searchableAttributes'];
        }
        if (config.metadata['attributesForFaceting']) {
          settings['attributesForFaceting'] = config.metadata['attributesForFaceting'];
        }
      }

      // Set index settings
      await this.client.setSettings({
        indexName: config.name,
        indexSettings: settings,
      });

      return config.name;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Algolia error: ${error.message}`);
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
    if (!this.client) {
      throw new Error('Provider not configured. Call configure() first.');
    }

    try {
      await this.client.deleteIndex({ indexName });
      return true;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Algolia error: ${error.message}`);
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
    if (!this.client) {
      throw new Error('Provider not configured. Call configure() first.');
    }

    if (!documents || documents.length === 0) {
      throw new Error('Documents array cannot be empty');
    }

    try {
      // Prepare records for Algolia
      const records = documents.map((doc) => {
        const record: Record<string, unknown> = {
          objectID: doc.id || undefined, // Algolia will auto-generate if not provided
          text: doc.text,
        };

        // Add metadata as attributes
        if (doc.metadata) {
          Object.assign(record, doc.metadata);
        }

        // Add embeddings if provided (for NeuralSearch)
        if (doc.embedding && doc.embedding.length > 0) {
          record['_vectors'] = {
            default: doc.embedding,
          };
        }

        return record;
      });

      // Batch save records (Algolia automatically batches internally)
      await this.client.saveObjects({
        indexName,
        objects: records,
      });

      return true;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Algolia error: ${error.message}`);
      }
      throw new Error('Unknown error occurred during document upsert');
    }
  }

  /**
   * Search for similar documents
   * @param request - Search request
   * @returns Array of search results
   * @throws Error if provider is not configured or API request fails
   */
  public async search(request: SearchRequest): Promise<SearchResult[]> {
    if (!this.client) {
      throw new Error('Provider not configured. Call configure() first.');
    }

    if (!request.query || request.query.trim() === '') {
      throw new Error('Query cannot be empty');
    }

    try {
      const searchParams: Record<string, unknown> = {
        hitsPerPage: request.topK || 10,
      };

      // Apply filters if provided
      if (request.filters) {
        const filters = this.buildFilters(request.filters);
        if (filters) {
          searchParams['filters'] = filters;
        }

        // Handle facets
        if (request.filters['facets']) {
          searchParams['facets'] = request.filters['facets'];
        }

        // Handle geo-search
        if (request.filters['aroundLatLng']) {
          searchParams['aroundLatLng'] = request.filters['aroundLatLng'];
        }
        if (request.filters['aroundRadius']) {
          searchParams['aroundRadius'] = request.filters['aroundRadius'];
        }

        // Handle personalization
        if (request.filters['userToken']) {
          searchParams['userToken'] = request.filters['userToken'];
        }
      }

      // Hybrid search (NeuralSearch) if requested
      if (request.hybridSearch) {
        searchParams['mode'] = 'neuralSearch'; // Use NeuralSearch mode
      }

      // Perform search
      const response = await this.client.search({
        requests: [
          {
            indexName: request.indexName,
            query: request.query,
            ...searchParams,
          },
        ],
      });

      // Transform results
      const results: SearchResult[] = [];

      if (response.results && response.results.length > 0) {
        const firstResult = response.results[0];
        if (!firstResult || !('hits' in firstResult)) {
          return results;
        }

        const hits = firstResult.hits || [];

        for (const hit of hits) {
          const record = hit as Record<string, unknown>;

          // Calculate score from Algolia ranking
          // Algolia doesn't return a similarity score, so we use position-based score
          const score = record['_rankingInfo']
            ? 1 - ((record['_rankingInfo'] as { nbTypos?: number }).nbTypos || 0) / 10
            : 1;

          const result: SearchResult = {
            id: (record['objectID'] as string) || '',
            score: Math.max(0, Math.min(1, score)),
            text: (record['text'] as string) || '',
          };

          // Include metadata if requested
          if (request.includeMetadata !== false) {
            const metadata: Record<string, unknown> = {};
            for (const [key, value] of Object.entries(record)) {
              if (key !== 'objectID' && key !== 'text' && !key.startsWith('_')) {
                metadata[key] = value;
              }
            }
            if (Object.keys(metadata).length > 0) {
              result.metadata = metadata;
            }
          }

          results.push(result);
        }
      }

      return results;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Algolia error: ${error.message}`);
      }
      throw new Error('Unknown error occurred during search');
    }
  }

  /**
   * Build Algolia filter string from filters object
   * @param filters - Filters object
   * @returns Algolia filter string
   */
  private buildFilters(filters: Record<string, unknown>): string {
    const filterParts: string[] = [];

    for (const [key, value] of Object.entries(filters)) {
      // Skip special filter keys
      if (
        key === 'facets' ||
        key === 'aroundLatLng' ||
        key === 'aroundRadius' ||
        key === 'userToken'
      ) {
        continue;
      }

      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        // Simple equality filter
        if (typeof value === 'string') {
          filterParts.push(`${key}:"${value}"`);
        } else {
          filterParts.push(`${key}:${value}`);
        }
      } else if (typeof value === 'object' && value !== null) {
        // Numeric range filters
        const rangeFilter = value as Record<string, unknown>;
        if (rangeFilter['$gte'] !== undefined && rangeFilter['$lte'] !== undefined) {
          filterParts.push(`${key}:${rangeFilter['$gte']} TO ${rangeFilter['$lte']}`);
        } else if (rangeFilter['$gte'] !== undefined) {
          filterParts.push(`${key} >= ${rangeFilter['$gte']}`);
        } else if (rangeFilter['$lte'] !== undefined) {
          filterParts.push(`${key} <= ${rangeFilter['$lte']}`);
        } else if (rangeFilter['$gt'] !== undefined) {
          filterParts.push(`${key} > ${rangeFilter['$gt']}`);
        } else if (rangeFilter['$lt'] !== undefined) {
          filterParts.push(`${key} < ${rangeFilter['$lt']}`);
        }
      }
    }

    return filterParts.join(' AND ');
  }

  /**
   * Check if the provider is healthy and configured
   * @returns True if provider is ready and Algolia API is accessible
   */
  public async healthCheck(): Promise<boolean> {
    if (!this.client) {
      return false;
    }

    try {
      // Try to list indexes to verify connection
      await this.client.listIndices();
      return true;
    } catch {
      return false;
    }
  }
}
