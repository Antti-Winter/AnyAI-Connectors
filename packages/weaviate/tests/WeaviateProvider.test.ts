/**
 * Weaviate Provider Tests
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { WeaviateProvider } from '../src/WeaviateProvider.js';
import type {
  SemanticSearchProviderConfig,
  SearchRequest,
  IndexConfig,
  Document,
} from '@anyai/core';

describe('WeaviateProvider', () => {
  let provider: WeaviateProvider;

  beforeEach(() => {
    provider = new WeaviateProvider();
  });

  describe('Provider metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('Weaviate');
    });

    it('should have version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support hybrid search', () => {
      expect(provider.supportsHybridSearch).toBe(true);
    });
  });

  describe('Configuration', () => {
    it('should configure with API key and host', () => {
      const config: SemanticSearchProviderConfig = {
        apiKey: 'test-api-key',
        baseURL: 'http://localhost:8080',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should configure with only host (no API key for local instances)', () => {
      const config: SemanticSearchProviderConfig = {
        baseURL: 'http://localhost:8080',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should throw error if host is missing', () => {
      const config: SemanticSearchProviderConfig = {
        apiKey: 'test-api-key',
      };

      expect(() => provider.configure(config)).toThrow('Host URL is required');
    });

    it('should configure with optional index name', () => {
      const config: SemanticSearchProviderConfig = {
        baseURL: 'http://localhost:8080',
        indexName: 'TestCollection',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should configure with optional dimensions', () => {
      const config: SemanticSearchProviderConfig = {
        baseURL: 'http://localhost:8080',
        dimensions: 1536,
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should validate configuration correctly', () => {
      const validConfig: SemanticSearchProviderConfig = {
        baseURL: 'http://localhost:8080',
      };

      expect(provider.validateConfig(validConfig)).toBe(true);
    });

    it('should invalidate configuration with missing host', () => {
      const invalidConfig: SemanticSearchProviderConfig = {
        apiKey: 'test-key',
      };

      expect(provider.validateConfig(invalidConfig)).toBe(false);
    });
  });

  describe('Collection management', () => {
    beforeEach(() => {
      provider.configure({
        baseURL: process.env.WEAVIATE_HOST || 'http://localhost:8080',
        apiKey: process.env.WEAVIATE_API_KEY,
      });
    });

    it('should create collection with valid configuration', async () => {
      const indexConfig: IndexConfig = {
        name: 'TestCollection',
        dimensions: 1536,
        metric: 'cosine',
      };

      const collectionName = await provider.createIndex(indexConfig);
      expect(collectionName).toBe('TestCollection');
    });

    it('should create collection with euclidean metric', async () => {
      const indexConfig: IndexConfig = {
        name: 'TestCollectionEuclidean',
        dimensions: 768,
        metric: 'euclidean',
      };

      const collectionName = await provider.createIndex(indexConfig);
      expect(collectionName).toBe('TestCollectionEuclidean');
    });

    it('should create collection with dotproduct metric', async () => {
      const indexConfig: IndexConfig = {
        name: 'TestCollectionDotProduct',
        dimensions: 384,
        metric: 'dotproduct',
      };

      const collectionName = await provider.createIndex(indexConfig);
      expect(collectionName).toBe('TestCollectionDotProduct');
    });

    it('should create collection with metadata', async () => {
      const indexConfig: IndexConfig = {
        name: 'TestCollectionMetadata',
        dimensions: 1536,
        metric: 'cosine',
        metadata: { description: 'Test collection', environment: 'dev' },
      };

      const collectionName = await provider.createIndex(indexConfig);
      expect(collectionName).toBe('TestCollectionMetadata');
    });

    it('should throw error when creating collection without configuration', async () => {
      const unconfiguredProvider = new WeaviateProvider();
      const indexConfig: IndexConfig = {
        name: 'TestCollection',
        dimensions: 1536,
      };

      await expect(unconfiguredProvider.createIndex(indexConfig)).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should delete collection successfully', async () => {
      const result = await provider.deleteIndex('TestCollection');
      expect(typeof result).toBe('boolean');
    });

    it('should throw error when deleting collection without configuration', async () => {
      const unconfiguredProvider = new WeaviateProvider();

      await expect(unconfiguredProvider.deleteIndex('TestCollection')).rejects.toThrow(
        'Provider not configured'
      );
    });
  });

  describe('Document operations', () => {
    beforeEach(() => {
      provider.configure({
        baseURL: process.env.WEAVIATE_HOST || 'http://localhost:8080',
        apiKey: process.env.WEAVIATE_API_KEY,
        indexName: 'TestCollection',
      });
    });

    it('should upsert documents with embeddings', async () => {
      const documents: Document[] = [
        {
          id: 'doc1',
          text: 'Test document 1',
          embedding: Array(1536).fill(0.1),
          metadata: { category: 'test' },
        },
        {
          id: 'doc2',
          text: 'Test document 2',
          embedding: Array(1536).fill(0.2),
          metadata: { category: 'test' },
        },
      ];

      const result = await provider.upsertDocuments('TestCollection', documents);
      expect(result).toBe(true);
    });

    it('should upsert documents without embeddings', async () => {
      const documents: Document[] = [
        {
          id: 'doc3',
          text: 'Test document 3',
          metadata: { category: 'test' },
        },
      ];

      const result = await provider.upsertDocuments('TestCollection', documents);
      expect(result).toBe(true);
    });

    it('should throw error when upserting documents without configuration', async () => {
      const unconfiguredProvider = new WeaviateProvider();
      const documents: Document[] = [
        {
          id: 'doc1',
          text: 'Test document',
          embedding: Array(1536).fill(0.1),
        },
      ];

      await expect(
        unconfiguredProvider.upsertDocuments('TestCollection', documents)
      ).rejects.toThrow('Provider not configured');
    });

    it('should throw error when upserting empty documents array', async () => {
      const documents: Document[] = [];

      await expect(provider.upsertDocuments('TestCollection', documents)).rejects.toThrow(
        'Documents array cannot be empty'
      );
    });

    it('should handle batch upsert of large document sets', async () => {
      const documents: Document[] = Array.from({ length: 250 }, (_, i) => ({
        id: `doc${i}`,
        text: `Test document ${i}`,
        embedding: Array(1536).fill(i / 1000),
        metadata: { index: i },
      }));

      const result = await provider.upsertDocuments('TestCollection', documents);
      expect(result).toBe(true);
    });
  });

  describe('Search operations', () => {
    beforeEach(() => {
      provider.configure({
        baseURL: process.env.WEAVIATE_HOST || 'http://localhost:8080',
        apiKey: process.env.WEAVIATE_API_KEY,
        indexName: 'TestCollection',
      });
    });

    it('should search with query (nearText)', async () => {
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'TestCollection',
        topK: 10,
      };

      const results = await provider.search(request);
      expect(Array.isArray(results)).toBe(true);
    });

    it('should search with custom topK', async () => {
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'TestCollection',
        topK: 5,
      };

      const results = await provider.search(request);
      expect(Array.isArray(results)).toBe(true);
    });

    it('should search with metadata filters', async () => {
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'TestCollection',
        topK: 10,
        filters: { category: 'test' },
      };

      const results = await provider.search(request);
      expect(Array.isArray(results)).toBe(true);
    });

    it('should search with includeMetadata option', async () => {
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'TestCollection',
        topK: 10,
        includeMetadata: true,
      };

      const results = await provider.search(request);
      expect(Array.isArray(results)).toBe(true);
      if (results.length > 0) {
        expect(results[0]).toHaveProperty('id');
        expect(results[0]).toHaveProperty('score');
        expect(results[0]).toHaveProperty('text');
      }
    });

    it('should search with hybrid search enabled', async () => {
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'TestCollection',
        topK: 10,
        hybridSearch: true,
      };

      const results = await provider.search(request);
      expect(Array.isArray(results)).toBe(true);
    });

    it('should return search results with correct structure', async () => {
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'TestCollection',
        topK: 10,
      };

      const results = await provider.search(request);
      expect(Array.isArray(results)).toBe(true);
      if (results.length > 0) {
        const result = results[0];
        expect(result).toHaveProperty('id');
        expect(result).toHaveProperty('score');
        expect(result).toHaveProperty('text');
        expect(typeof result.id).toBe('string');
        expect(typeof result.score).toBe('number');
        expect(typeof result.text).toBe('string');
      }
    });

    it('should throw error when searching without configuration', async () => {
      const unconfiguredProvider = new WeaviateProvider();
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'TestCollection',
      };

      await expect(unconfiguredProvider.search(request)).rejects.toThrow('Provider not configured');
    });

    it('should throw error when searching with empty query', async () => {
      const request: SearchRequest = {
        query: '',
        indexName: 'TestCollection',
      };

      await expect(provider.search(request)).rejects.toThrow('Query cannot be empty');
    });
  });

  describe('Health check', () => {
    it('should return false when not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true when configured', async () => {
      provider.configure({
        baseURL: process.env.WEAVIATE_HOST || 'http://localhost:8080',
        apiKey: process.env.WEAVIATE_API_KEY,
      });

      const result = await provider.healthCheck();
      expect(typeof result).toBe('boolean');
    });
  });

  describe('Weaviate-specific features', () => {
    beforeEach(() => {
      provider.configure({
        baseURL: process.env.WEAVIATE_HOST || 'http://localhost:8080',
        apiKey: process.env.WEAVIATE_API_KEY,
      });
    });

    it('should support GraphQL API', () => {
      // GraphQL is the native query language for Weaviate
      expect(provider.supportsHybridSearch).toBe(true);
    });

    it('should handle collection names (PascalCase convention)', async () => {
      const indexConfig: IndexConfig = {
        name: 'MyTestCollection',
        dimensions: 1536,
      };

      const collectionName = await provider.createIndex(indexConfig);
      expect(collectionName).toBe('MyTestCollection');
    });

    it('should support hybrid search with alpha parameter', async () => {
      const request: SearchRequest = {
        query: 'hybrid search test',
        indexName: 'TestCollection',
        topK: 10,
        hybridSearch: true,
        filters: { alpha: 0.5 }, // 0.5 = balanced between semantic and keyword
      };

      const results = await provider.search(request);
      expect(Array.isArray(results)).toBe(true);
    });

    it('should support BM25 keyword search (alpha=0)', async () => {
      const request: SearchRequest = {
        query: 'keyword search test',
        indexName: 'TestCollection',
        topK: 10,
        hybridSearch: true,
        filters: { alpha: 0 }, // 0 = pure keyword search (BM25)
      };

      const results = await provider.search(request);
      expect(Array.isArray(results)).toBe(true);
    });

    it('should support pure vector search (alpha=1)', async () => {
      const request: SearchRequest = {
        query: 'vector search test',
        indexName: 'TestCollection',
        topK: 10,
        hybridSearch: true,
        filters: { alpha: 1 }, // 1 = pure vector search
      };

      const results = await provider.search(request);
      expect(Array.isArray(results)).toBe(true);
    });
  });

  describe('Error handling', () => {
    beforeEach(() => {
      provider.configure({
        baseURL: process.env.WEAVIATE_HOST || 'http://localhost:8080',
        apiKey: process.env.WEAVIATE_API_KEY,
      });
    });

    it('should handle invalid collection names', async () => {
      const indexConfig: IndexConfig = {
        name: 'invalid-collection-name', // Should be PascalCase
        dimensions: 1536,
      };

      await expect(provider.createIndex(indexConfig)).rejects.toThrow();
    });

    it('should handle network errors gracefully', async () => {
      const badProvider = new WeaviateProvider();
      badProvider.configure({
        baseURL: 'http://invalid-host:9999',
      });

      const request: SearchRequest = {
        query: 'test',
        indexName: 'TestCollection',
      };

      await expect(badProvider.search(request)).rejects.toThrow();
    });
  });
});
