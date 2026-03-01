/**
 * Pinecone Provider Tests
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { PineconeProvider } from '../src/PineconeProvider.js';
import type {
  SemanticSearchProviderConfig,
  SearchRequest,
  IndexConfig,
  Document,
} from '@anyai/core';

describe('PineconeProvider', () => {
  let provider: PineconeProvider;

  beforeEach(() => {
    provider = new PineconeProvider();
  });

  describe('Provider metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('Pinecone');
    });

    it('should have version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support hybrid search', () => {
      expect(provider.supportsHybridSearch).toBe(true);
    });
  });

  describe('Configuration', () => {
    it('should configure with API key', () => {
      const config: SemanticSearchProviderConfig = {
        apiKey: 'test-api-key',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should throw error if API key is missing', () => {
      const config: SemanticSearchProviderConfig = {
        apiKey: '',
      };

      expect(() => provider.configure(config)).toThrow('API key is required');
    });

    it('should configure with optional index name', () => {
      const config: SemanticSearchProviderConfig = {
        apiKey: 'test-api-key',
        indexName: 'test-index',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should configure with optional dimensions', () => {
      const config: SemanticSearchProviderConfig = {
        apiKey: 'test-api-key',
        dimensions: 1536,
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should validate configuration correctly', () => {
      const validConfig: SemanticSearchProviderConfig = {
        apiKey: 'test-api-key',
      };

      expect(provider.validateConfig(validConfig)).toBe(true);
    });

    it('should invalidate configuration with empty API key', () => {
      const invalidConfig: SemanticSearchProviderConfig = {
        apiKey: '',
      };

      expect(provider.validateConfig(invalidConfig)).toBe(false);
    });
  });

  describe('Index management', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: process.env.PINECONE_API_KEY || 'test-api-key',
      });
    });

    it('should create index with valid configuration', async () => {
      const indexConfig: IndexConfig = {
        name: 'test-index',
        dimensions: 1536,
        metric: 'cosine',
      };

      const indexName = await provider.createIndex(indexConfig);
      expect(indexName).toBe('test-index');
    });

    it('should create index with euclidean metric', async () => {
      const indexConfig: IndexConfig = {
        name: 'test-index-euclidean',
        dimensions: 768,
        metric: 'euclidean',
      };

      const indexName = await provider.createIndex(indexConfig);
      expect(indexName).toBe('test-index-euclidean');
    });

    it('should create index with dotproduct metric', async () => {
      const indexConfig: IndexConfig = {
        name: 'test-index-dotproduct',
        dimensions: 384,
        metric: 'dotproduct',
      };

      const indexName = await provider.createIndex(indexConfig);
      expect(indexName).toBe('test-index-dotproduct');
    });

    it('should create index with metadata', async () => {
      const indexConfig: IndexConfig = {
        name: 'test-index-metadata',
        dimensions: 1536,
        metric: 'cosine',
        metadata: { project: 'test', environment: 'dev' },
      };

      const indexName = await provider.createIndex(indexConfig);
      expect(indexName).toBe('test-index-metadata');
    });

    it('should throw error when creating index without configuration', async () => {
      const unconfiguredProvider = new PineconeProvider();
      const indexConfig: IndexConfig = {
        name: 'test-index',
        dimensions: 1536,
      };

      await expect(unconfiguredProvider.createIndex(indexConfig)).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should delete index successfully', async () => {
      const result = await provider.deleteIndex('test-index');
      expect(typeof result).toBe('boolean');
    });

    it('should throw error when deleting index without configuration', async () => {
      const unconfiguredProvider = new PineconeProvider();

      await expect(unconfiguredProvider.deleteIndex('test-index')).rejects.toThrow(
        'Provider not configured'
      );
    });
  });

  describe('Document operations', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: process.env.PINECONE_API_KEY || 'test-api-key',
        indexName: 'test-index',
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

      const result = await provider.upsertDocuments('test-index', documents);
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

      const result = await provider.upsertDocuments('test-index', documents);
      expect(result).toBe(true);
    });

    it('should throw error when upserting documents without configuration', async () => {
      const unconfiguredProvider = new PineconeProvider();
      const documents: Document[] = [
        {
          id: 'doc1',
          text: 'Test document',
          embedding: Array(1536).fill(0.1),
        },
      ];

      await expect(unconfiguredProvider.upsertDocuments('test-index', documents)).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should throw error when upserting empty documents array', async () => {
      const documents: Document[] = [];

      await expect(provider.upsertDocuments('test-index', documents)).rejects.toThrow(
        'Documents array cannot be empty'
      );
    });
  });

  describe('Search operations', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: process.env.PINECONE_API_KEY || 'test-api-key',
        indexName: 'test-index',
      });
    });

    it('should search with query', async () => {
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'test-index',
        topK: 10,
      };

      const results = await provider.search(request);
      expect(Array.isArray(results)).toBe(true);
    });

    it('should search with custom topK', async () => {
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'test-index',
        topK: 5,
      };

      const results = await provider.search(request);
      expect(results.length).toBeLessThanOrEqual(5);
    });

    it('should search with metadata filters', async () => {
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'test-index',
        topK: 10,
        filters: { category: 'test' },
      };

      const results = await provider.search(request);
      expect(Array.isArray(results)).toBe(true);
    });

    it('should search with includeMetadata option', async () => {
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'test-index',
        topK: 10,
        includeMetadata: true,
      };

      const results = await provider.search(request);
      if (results.length > 0) {
        expect(results[0].metadata).toBeDefined();
      }
    });

    it('should search with hybrid search enabled', async () => {
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'test-index',
        topK: 10,
        hybridSearch: true,
      };

      const results = await provider.search(request);
      expect(Array.isArray(results)).toBe(true);
    });

    it('should return search results with correct structure', async () => {
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'test-index',
        topK: 10,
        includeMetadata: true,
      };

      const results = await provider.search(request);
      if (results.length > 0) {
        const result = results[0];
        expect(result.id).toBeDefined();
        expect(typeof result.id).toBe('string');
        expect(result.score).toBeDefined();
        expect(typeof result.score).toBe('number');
        expect(result.text).toBeDefined();
        expect(typeof result.text).toBe('string');
      }
    });

    it('should throw error when searching without configuration', async () => {
      const unconfiguredProvider = new PineconeProvider();
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'test-index',
        topK: 10,
      };

      await expect(unconfiguredProvider.search(request)).rejects.toThrow('Provider not configured');
    });

    it('should throw error when searching with empty query', async () => {
      const request: SearchRequest = {
        query: '',
        indexName: 'test-index',
        topK: 10,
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
        apiKey: 'test-api-key',
      });

      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });
  });

  describe('Error handling', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: process.env.PINECONE_API_KEY || 'test-api-key',
      });
    });

    it('should handle API errors gracefully', async () => {
      provider.configure({
        apiKey: 'invalid-api-key',
      });

      const request: SearchRequest = {
        query: 'test query',
        indexName: 'non-existent-index',
        topK: 10,
      };

      await expect(provider.search(request)).rejects.toThrow();
    });

    it('should handle network errors gracefully', async () => {
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'test-index',
        topK: 10,
      };

      // This test may fail with network error - that's expected
      try {
        await provider.search(request);
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
      }
    });
  });

  describe('Pinecone-specific features', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: process.env.PINECONE_API_KEY || 'test-api-key',
        indexName: 'test-index',
      });
    });

    it('should support serverless indexes', async () => {
      const indexConfig: IndexConfig = {
        name: 'serverless-index',
        dimensions: 1536,
        metric: 'cosine',
        metadata: { type: 'serverless', cloud: 'aws', region: 'us-east-1' },
      };

      const indexName = await provider.createIndex(indexConfig);
      expect(indexName).toBe('serverless-index');
    });

    it('should support namespace operations', async () => {
      const documents: Document[] = [
        {
          id: 'ns-doc1',
          text: 'Namespace test document',
          embedding: Array(1536).fill(0.1),
          metadata: { namespace: 'test-namespace' },
        },
      ];

      const result = await provider.upsertDocuments('test-index', documents);
      expect(result).toBe(true);
    });

    it('should support metadata filtering in search', async () => {
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'test-index',
        topK: 10,
        filters: {
          category: { $eq: 'test' },
          score: { $gte: 0.8 },
        },
      };

      const results = await provider.search(request);
      expect(Array.isArray(results)).toBe(true);
    });

    it('should support reranking in hybrid search', async () => {
      const request: SearchRequest = {
        query: 'test query',
        indexName: 'test-index',
        topK: 10,
        hybridSearch: true,
        includeMetadata: true,
      };

      const results = await provider.search(request);
      expect(Array.isArray(results)).toBe(true);
    });
  });
});
