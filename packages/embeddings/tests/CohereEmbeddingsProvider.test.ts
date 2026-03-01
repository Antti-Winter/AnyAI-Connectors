/**
 * CohereEmbeddingsProvider Tests
 * Comprehensive tests for Cohere embeddings provider
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CohereEmbeddingsProvider } from '../src/CohereEmbeddingsProvider.js';
import { AIProviderError } from '@anyai/core';

/** Mock fetch globally */
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('CohereEmbeddingsProvider', () => {
  let provider: CohereEmbeddingsProvider;

  beforeEach(() => {
    provider = new CohereEmbeddingsProvider();
    mockFetch.mockReset();
  });

  describe('Index exports', () => {
    it('should export CohereEmbeddingsProvider', async () => {
      const module = await import('../src/index.js');
      expect(module.CohereEmbeddingsProvider).toBeDefined();
      expect(typeof module.CohereEmbeddingsProvider).toBe('function');
    });
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Cohere Embeddings');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should have correct max batch size', () => {
      expect(provider.maxBatchSize).toBe(96);
    });

    it('should have correct max input tokens', () => {
      expect(provider.maxInputTokens).toBe(512);
    });

    it('should have correct supported dimensions', () => {
      expect(provider.supportedDimensions).toEqual([1024]);
    });
  });

  describe('Configuration', () => {
    it('should configure with valid API key', () => {
      expect(() => {
        provider.configure({ apiKey: 'test-cohere-key' });
      }).not.toThrow();
    });

    it('should throw on configure without API key', () => {
      expect(() => {
        provider.configure({});
      }).toThrow(AIProviderError);
    });

    it('should throw on configure with empty API key', () => {
      expect(() => {
        provider.configure({ apiKey: '' });
      }).toThrow(AIProviderError);
    });

    it('should validate config with valid API key', () => {
      expect(provider.validateConfig({ apiKey: 'test-cohere-key' })).toBe(true);
    });

    it('should reject config without API key', () => {
      expect(provider.validateConfig({})).toBe(false);
    });

    it('should reject config with empty API key', () => {
      expect(provider.validateConfig({ apiKey: '' })).toBe(false);
    });

    it('should reject config with non-string API key', () => {
      expect(provider.validateConfig({ apiKey: 42 } as never)).toBe(false);
    });
  });

  describe('createEmbeddings', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'test-cohere-key' });
    });

    it('should create embeddings for single text', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'emb-123',
          embeddings: {
            float: [[0.1, 0.2, 0.3]],
          },
          meta: { billed_units: { input_tokens: 5 } },
          response_type: 'embeddings_floats',
        }),
      });

      const result = await provider.createEmbeddings({
        input: 'Hello world',
        inputType: 'search_document',
      });

      expect(result.embeddings).toHaveLength(1);
      expect(result.embeddings[0]!.embedding).toEqual([0.1, 0.2, 0.3]);
      expect(result.embeddings[0]!.index).toBe(0);
      expect(result.embeddings[0]!.dimensions).toBe(3);
      expect(result.usage.totalTokens).toBe(5);
    });

    it('should create embeddings for batch texts', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'emb-456',
          embeddings: {
            float: [
              [0.1, 0.2],
              [0.3, 0.4],
            ],
          },
          meta: { billed_units: { input_tokens: 10 } },
          response_type: 'embeddings_floats',
        }),
      });

      const result = await provider.createEmbeddings({
        input: ['Hello', 'World'],
        inputType: 'search_document',
      });

      expect(result.embeddings).toHaveLength(2);
      expect(result.embeddings[0]!.embedding).toEqual([0.1, 0.2]);
      expect(result.embeddings[1]!.embedding).toEqual([0.3, 0.4]);
      expect(result.usage.totalTokens).toBe(10);
    });

    it('should use custom model', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'emb-789',
          embeddings: { float: [[0.1]] },
          meta: { billed_units: { input_tokens: 3 } },
          response_type: 'embeddings_floats',
        }),
      });

      await provider.createEmbeddings({
        input: 'test',
        model: 'embed-multilingual-v3.0',
        inputType: 'search_query',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body as string);
      expect(body.model).toBe('embed-multilingual-v3.0');
    });

    it('should pass inputType parameter', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'emb-abc',
          embeddings: { float: [[0.1]] },
          meta: { billed_units: { input_tokens: 3 } },
          response_type: 'embeddings_floats',
        }),
      });

      await provider.createEmbeddings({
        input: 'test query',
        inputType: 'search_query',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body as string);
      expect(body.input_type).toBe('search_query');
    });

    it('should default inputType to search_document', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'emb-def',
          embeddings: { float: [[0.1]] },
          meta: { billed_units: { input_tokens: 3 } },
          response_type: 'embeddings_floats',
        }),
      });

      await provider.createEmbeddings({
        input: 'test',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body as string);
      expect(body.input_type).toBe('search_document');
    });

    it('should throw when not configured', async () => {
      const unconfiguredProvider = new CohereEmbeddingsProvider();
      await expect(unconfiguredProvider.createEmbeddings({ input: 'test' })).rejects.toThrow(
        AIProviderError
      );
    });

    it('should handle 401 Unauthorized error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          message: 'invalid api token',
        }),
      });

      await expect(provider.createEmbeddings({ input: 'test' })).rejects.toThrow(AIProviderError);
    });

    it('should handle 429 Rate Limit error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        json: async () => ({
          message: 'Too many requests',
        }),
      });

      await expect(provider.createEmbeddings({ input: 'test' })).rejects.toThrow(AIProviderError);
    });

    it('should handle 500 Server error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({
          message: 'Internal server error',
        }),
      });

      await expect(provider.createEmbeddings({ input: 'test' })).rejects.toThrow(AIProviderError);
    });

    it('should handle network error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network failed'));

      await expect(provider.createEmbeddings({ input: 'test' })).rejects.toThrow(AIProviderError);

      try {
        mockFetch.mockRejectedValueOnce(new Error('Network failed'));
        await provider.createEmbeddings({ input: 'test' });
      } catch (error) {
        const providerError = error as AIProviderError;
        expect(providerError.code).toBe('NETWORK_ERROR');
      }
    });

    it('should use correct URL and headers', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'emb-url',
          embeddings: { float: [[0.1]] },
          meta: { billed_units: { input_tokens: 1 } },
          response_type: 'embeddings_floats',
        }),
      });

      await provider.createEmbeddings({ input: 'test' });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[0]).toBe('https://api.cohere.com/v2/embed');
      expect(fetchCall[1].headers['Authorization']).toBe('Bearer test-cohere-key');
      expect(fetchCall[1].headers['Content-Type']).toBe('application/json');
    });

    it('should always request float embedding types', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'emb-types',
          embeddings: { float: [[0.1]] },
          meta: { billed_units: { input_tokens: 1 } },
          response_type: 'embeddings_floats',
        }),
      });

      await provider.createEmbeddings({ input: 'test' });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body as string);
      expect(body.embedding_types).toEqual(['float']);
    });
  });

  describe('listModels', () => {
    it('should return available models', async () => {
      const models = await provider.listModels();

      expect(models).toHaveLength(3);
      expect(models[0]!.id).toBe('embed-english-v4.0');
      expect(models[1]!.id).toBe('embed-multilingual-v3.0');
      expect(models[2]!.id).toBe('embed-english-v3.0');
    });

    it('should include correct dimensions', async () => {
      const models = await provider.listModels();

      for (const model of models) {
        expect(model.dimensions).toBe(1024);
      }
    });

    it('should indicate no dimension reduction support', async () => {
      const models = await provider.listModels();

      for (const model of models) {
        expect(model.supportsDimensionReduction).toBe(false);
      }
    });
  });

  describe('cosineSimilarity', () => {
    it('should return 1 for identical vectors', () => {
      const result = provider.cosineSimilarity([1, 0, 0], [1, 0, 0]);
      expect(result).toBeCloseTo(1.0, 5);
    });

    it('should return 0 for orthogonal vectors', () => {
      const result = provider.cosineSimilarity([1, 0, 0], [0, 1, 0]);
      expect(result).toBeCloseTo(0.0, 5);
    });

    it('should return -1 for opposite vectors', () => {
      const result = provider.cosineSimilarity([1, 0, 0], [-1, 0, 0]);
      expect(result).toBeCloseTo(-1.0, 5);
    });

    it('should handle normal vectors', () => {
      const result = provider.cosineSimilarity([1, 2, 3], [4, 5, 6]);
      expect(result).toBeGreaterThan(0);
      expect(result).toBeLessThanOrEqual(1);
    });

    it('should throw for mismatched dimensions', () => {
      expect(() => {
        provider.cosineSimilarity([1, 2], [1, 2, 3]);
      }).toThrow(AIProviderError);
    });

    it('should return 0 for zero vectors', () => {
      const result = provider.cosineSimilarity([0, 0, 0], [1, 2, 3]);
      expect(result).toBe(0);
    });
  });

  describe('healthCheck', () => {
    it('should return true when API is healthy', async () => {
      provider.configure({ apiKey: 'test-cohere-key' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'emb-health',
          embeddings: { float: [[0.1]] },
          meta: { billed_units: { input_tokens: 2 } },
          response_type: 'embeddings_floats',
        }),
      });

      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });

    it('should return false when API fails', async () => {
      provider.configure({ apiKey: 'test-cohere-key' });

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          message: 'Invalid API key',
        }),
      });

      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return false when not configured', async () => {
      const unconfiguredProvider = new CohereEmbeddingsProvider();
      const result = await unconfiguredProvider.healthCheck();
      expect(result).toBe(false);
    });
  });
});
