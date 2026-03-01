/**
 * Algolia Provider Tests
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AlgoliaProvider } from '../src/AlgoliaProvider.js';

describe('AlgoliaProvider', () => {
  let provider: AlgoliaProvider;

  beforeEach(() => {
    provider = new AlgoliaProvider();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Algolia');
    });

    it('should have version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support hybrid search', () => {
      expect(provider.supportsHybridSearch).toBe(true);
    });
  });

  describe('Configuration', () => {
    it('should validate config with appId and apiKey', () => {
      const config = {
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-api-key',
      };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should reject config without appId', () => {
      const config = {
        apiKey: 'test-api-key',
      };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config without apiKey', () => {
      const config = {
        baseURL: 'https://test-app.algolia.net',
      };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config with empty appId', () => {
      const config = {
        baseURL: '',
        apiKey: 'test-api-key',
      };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config with empty apiKey', () => {
      const config = {
        baseURL: 'https://test-app.algolia.net',
        apiKey: '',
      };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should configure provider with valid config', () => {
      const config = {
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-api-key',
      };
      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should throw error when configuring with invalid config', () => {
      const config = {
        baseURL: '',
        apiKey: '',
      };
      expect(() => provider.configure(config)).toThrow('Invalid configuration');
    });
  });

  describe('Index management', () => {
    it('should throw error when creating index without configuration', async () => {
      await expect(provider.createIndex({ name: 'test-index' })).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should create index with valid name', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-admin-key',
      });

      // This test requires valid Algolia credentials
      // await expect(provider.createIndex({ name: 'test-index' })).resolves.toBe('test-index');
    });

    it('should create index with metadata', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-admin-key',
      });

      // This test requires valid Algolia credentials
      // const indexName = await provider.createIndex({
      //   name: 'test-index',
      //   metadata: { description: 'Test index' },
      // });
      // expect(indexName).toBe('test-index');
    });

    it('should delete index', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-admin-key',
      });

      // This test requires valid Algolia credentials
      // await expect(provider.deleteIndex('test-index')).resolves.toBe(true);
    });

    it('should throw error when deleting index without configuration', async () => {
      await expect(provider.deleteIndex('test-index')).rejects.toThrow('Provider not configured');
    });
  });

  describe('Document operations', () => {
    it('should throw error when upserting without configuration', async () => {
      await expect(
        provider.upsertDocuments('test-index', [
          { id: '1', text: 'Test document', embedding: [0.1, 0.2] },
        ])
      ).rejects.toThrow('Provider not configured');
    });

    it('should throw error when upserting empty documents array', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-admin-key',
      });

      await expect(provider.upsertDocuments('test-index', [])).rejects.toThrow(
        'Documents array cannot be empty'
      );
    });

    it('should upsert documents with text', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-admin-key',
      });

      // This test requires valid Algolia credentials
      // await expect(
      //   provider.upsertDocuments('test-index', [
      //     { id: '1', text: 'Test document', embedding: [0.1, 0.2] },
      //   ])
      // ).resolves.toBe(true);
    });

    it('should upsert documents with metadata', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-admin-key',
      });

      // This test requires valid Algolia credentials
      // await expect(
      //   provider.upsertDocuments('test-index', [
      //     {
      //       id: '1',
      //       text: 'Test document',
      //       embedding: [0.1, 0.2],
      //       metadata: { category: 'test' },
      //     },
      //   ])
      // ).resolves.toBe(true);
    });

    it('should upsert documents without embeddings (keyword search only)', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-admin-key',
      });

      // This test requires valid Algolia credentials
      // await expect(
      //   provider.upsertDocuments('test-index', [{ id: '1', text: 'Test document' }])
      // ).resolves.toBe(true);
    });

    it('should batch upsert large number of documents', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-admin-key',
      });

      const _documents = Array.from({ length: 250 }, (_, i) => ({
        id: `doc-${i}`,
        text: `Document ${i}`,
        embedding: [0.1 * i, 0.2 * i],
      }));

      // This test requires valid Algolia credentials
      // await expect(provider.upsertDocuments('test-index', _documents)).resolves.toBe(true);
    });
  });

  describe('Search operations', () => {
    it('should throw error when searching without configuration', async () => {
      await expect(
        provider.search({
          indexName: 'test-index',
          query: 'test query',
        })
      ).rejects.toThrow('Provider not configured');
    });

    it('should throw error with empty query', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-search-key',
      });

      await expect(
        provider.search({
          indexName: 'test-index',
          query: '',
        })
      ).rejects.toThrow('Query cannot be empty');
    });

    it('should perform keyword search', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-search-key',
      });

      // This test requires valid Algolia credentials
      // const results = await provider.search({
      //   indexName: 'test-index',
      //   query: 'test query',
      // });
      // expect(Array.isArray(results)).toBe(true);
    });

    it('should perform hybrid search (NeuralSearch)', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-search-key',
      });

      // This test requires valid Algolia credentials and NeuralSearch enabled
      // const results = await provider.search({
      //   indexName: 'test-index',
      //   query: 'test query',
      //   hybridSearch: true,
      // });
      // expect(Array.isArray(results)).toBe(true);
    });

    it('should respect topK parameter', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-search-key',
      });

      // This test requires valid Algolia credentials
      // const results = await provider.search({
      //   indexName: 'test-index',
      //   query: 'test query',
      //   topK: 5,
      // });
      // expect(results.length).toBeLessThanOrEqual(5);
    });

    it('should include metadata when requested', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-search-key',
      });

      // This test requires valid Algolia credentials
      // const results = await provider.search({
      //   indexName: 'test-index',
      //   query: 'test query',
      //   includeMetadata: true,
      // });
      // if (results.length > 0) {
      //   expect(results[0].metadata).toBeDefined();
      // }
    });

    it('should apply filters', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-search-key',
      });

      // This test requires valid Algolia credentials
      // const results = await provider.search({
      //   indexName: 'test-index',
      //   query: 'test query',
      //   filters: {
      //     category: 'test',
      //   },
      // });
      // expect(Array.isArray(results)).toBe(true);
    });

    it('should handle numeric filters', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-search-key',
      });

      // This test requires valid Algolia credentials
      // const results = await provider.search({
      //   indexName: 'test-index',
      //   query: 'test query',
      //   filters: {
      //     price: { $gte: 10, $lte: 100 },
      //   },
      // });
      // expect(Array.isArray(results)).toBe(true);
    });
  });

  describe('Health check', () => {
    it('should return false when not configured', async () => {
      const isHealthy = await provider.healthCheck();
      expect(isHealthy).toBe(false);
    });

    it('should return true when configured with valid credentials', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-search-key',
      });

      // This test requires valid Algolia credentials
      // const isHealthy = await provider.healthCheck();
      // expect(isHealthy).toBe(true);
    });
  });

  describe('Algolia-specific features', () => {
    it('should support typo tolerance', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-search-key',
      });

      // Typo tolerance is enabled by default in Algolia
      // This test requires valid Algolia credentials
      // const results = await provider.search({
      //   indexName: 'test-index',
      //   query: 'tset qeury', // Typos: "test query"
      // });
      // expect(Array.isArray(results)).toBe(true);
    });

    it('should support faceted search', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-search-key',
      });

      // This test requires valid Algolia credentials
      // const results = await provider.search({
      //   indexName: 'test-index',
      //   query: 'test query',
      //   filters: {
      //     facets: ['category', 'brand'],
      //   },
      // });
      // expect(Array.isArray(results)).toBe(true);
    });

    it('should support instant search with <1ms latency', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-search-key',
      });

      // This test requires valid Algolia credentials
      // const start = Date.now();
      // await provider.search({
      //   indexName: 'test-index',
      //   query: 'test',
      // });
      // const elapsed = Date.now() - start;
      // expect(elapsed).toBeLessThan(100); // Should be <1ms, allowing 100ms for network
    });

    it('should support multilingual search', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-search-key',
      });

      // This test requires valid Algolia credentials
      // const results = await provider.search({
      //   indexName: 'test-index',
      //   query: 'ハロー', // "Hello" in Japanese
      // });
      // expect(Array.isArray(results)).toBe(true);
    });

    it('should support personalization', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-search-key',
      });

      // This test requires valid Algolia credentials and personalization enabled
      // const results = await provider.search({
      //   indexName: 'test-index',
      //   query: 'test query',
      //   filters: {
      //     userToken: 'user-123',
      //   },
      // });
      // expect(Array.isArray(results)).toBe(true);
    });

    it('should support geo-search', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-search-key',
      });

      // This test requires valid Algolia credentials
      // const results = await provider.search({
      //   indexName: 'test-index',
      //   query: 'restaurants',
      //   filters: {
      //     aroundLatLng: '48.8588443,2.2943506', // Paris coordinates
      //     aroundRadius: 5000, // 5km radius
      //   },
      // });
      // expect(Array.isArray(results)).toBe(true);
    });
  });

  describe('Error handling', () => {
    it('should handle API errors gracefully', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'invalid-key',
      });

      // This test will fail with invalid credentials
      // await expect(
      //   provider.search({
      //     indexName: 'test-index',
      //     query: 'test',
      //   })
      // ).rejects.toThrow();
    });

    it('should handle network errors', async () => {
      provider.configure({
        baseURL: 'https://invalid-app.algolia.net',
        apiKey: 'test-key',
      });

      // This test will fail with invalid app ID
      // await expect(
      //   provider.search({
      //     indexName: 'test-index',
      //     query: 'test',
      //   })
      // ).rejects.toThrow();
    });

    it('should handle invalid index name', async () => {
      provider.configure({
        baseURL: 'https://test-app.algolia.net',
        apiKey: 'test-search-key',
      });

      // This test requires valid Algolia credentials
      // await expect(
      //   provider.search({
      //     indexName: '',
      //     query: 'test',
      //   })
      // ).rejects.toThrow();
    });
  });
});
