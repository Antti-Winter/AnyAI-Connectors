/**
 * GeminiEmbeddingsProvider Tests
 * Comprehensive tests for Gemini embeddings provider
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GeminiEmbeddingsProvider } from '../src/GeminiEmbeddingsProvider.js';
import { AIProviderError } from '@anyai/core';

/** Mock fetch globally */
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('GeminiEmbeddingsProvider', () => {
  let provider: GeminiEmbeddingsProvider;

  beforeEach(() => {
    provider = new GeminiEmbeddingsProvider();
    mockFetch.mockReset();
  });

  describe('Index exports', () => {
    it('should export GeminiEmbeddingsProvider', async () => {
      const module = await import('../src/index.js');
      expect(module.GeminiEmbeddingsProvider).toBeDefined();
      expect(typeof module.GeminiEmbeddingsProvider).toBe('function');
    });
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Gemini Embeddings');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should have correct max batch size', () => {
      expect(provider.maxBatchSize).toBe(100);
    });

    it('should have correct max input tokens', () => {
      expect(provider.maxInputTokens).toBe(2048);
    });

    it('should have correct supported dimensions', () => {
      expect(provider.supportedDimensions).toEqual([256, 512, 768]);
    });
  });

  describe('Configuration', () => {
    it('should configure with valid API key', () => {
      expect(() => {
        provider.configure({ apiKey: 'test-gemini-key' });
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
      expect(provider.validateConfig({ apiKey: 'test-gemini-key' })).toBe(true);
    });

    it('should reject config without API key', () => {
      expect(provider.validateConfig({})).toBe(false);
    });

    it('should reject config with empty API key', () => {
      expect(provider.validateConfig({ apiKey: '' })).toBe(false);
    });

    it('should reject config with non-string API key', () => {
      expect(provider.validateConfig({ apiKey: 100 } as never)).toBe(false);
    });
  });

  describe('createEmbeddings - single text', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'test-gemini-key' });
    });

    it('should create embedding for single text', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: {
            values: [0.1, 0.2, 0.3, 0.4],
          },
        }),
      });

      const result = await provider.createEmbeddings({
        input: 'Hello world',
      });

      expect(result.embeddings).toHaveLength(1);
      expect(result.embeddings[0]!.embedding).toEqual([0.1, 0.2, 0.3, 0.4]);
      expect(result.embeddings[0]!.index).toBe(0);
      expect(result.embeddings[0]!.dimensions).toBe(4);
      expect(result.model).toBe('text-embedding-004');
      expect(result.usage.totalTokens).toBeGreaterThan(0);
    });

    it('should use single embedContent endpoint for one text', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: { values: [0.1] },
        }),
      });

      await provider.createEmbeddings({ input: 'test' });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[0]).toContain(':embedContent');
      expect(fetchCall[0]).not.toContain(':batchEmbedContents');
    });

    it('should pass dimensions as outputDimensionality', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: { values: [0.1, 0.2] },
        }),
      });

      await provider.createEmbeddings({
        input: 'test',
        dimensions: 256,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body as string);
      expect(body.outputDimensionality).toBe(256);
    });

    it('should include API key in URL', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: { values: [0.1] },
        }),
      });

      await provider.createEmbeddings({ input: 'test' });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[0]).toContain('key=test-gemini-key');
    });

    it('should use custom model', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: { values: [0.1] },
        }),
      });

      await provider.createEmbeddings({
        input: 'test',
        model: 'embedding-001',
      });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[0]).toContain('/embedding-001:');
      const body = JSON.parse(fetchCall[1].body as string);
      expect(body.model).toBe('models/embedding-001');
    });
  });

  describe('createEmbeddings - batch texts', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'test-gemini-key' });
    });

    it('should create embeddings for batch texts', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embeddings: [{ values: [0.1, 0.2] }, { values: [0.3, 0.4] }],
        }),
      });

      const result = await provider.createEmbeddings({
        input: ['Hello', 'World'],
      });

      expect(result.embeddings).toHaveLength(2);
      expect(result.embeddings[0]!.embedding).toEqual([0.1, 0.2]);
      expect(result.embeddings[1]!.embedding).toEqual([0.3, 0.4]);
    });

    it('should use batchEmbedContents endpoint for multiple texts', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embeddings: [{ values: [0.1] }, { values: [0.2] }],
        }),
      });

      await provider.createEmbeddings({
        input: ['test1', 'test2'],
      });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[0]).toContain(':batchEmbedContents');
    });

    it('should pass dimensions to each batch request', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embeddings: [{ values: [0.1, 0.2] }, { values: [0.3, 0.4] }],
        }),
      });

      await provider.createEmbeddings({
        input: ['test1', 'test2'],
        dimensions: 512,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body as string);
      expect(body.requests[0].outputDimensionality).toBe(512);
      expect(body.requests[1].outputDimensionality).toBe(512);
    });
  });

  describe('createEmbeddings - error handling', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'test-gemini-key' });
    });

    it('should throw when not configured', async () => {
      const unconfiguredProvider = new GeminiEmbeddingsProvider();
      await expect(unconfiguredProvider.createEmbeddings({ input: 'test' })).rejects.toThrow(
        AIProviderError
      );
    });

    it('should handle 401 Unauthorized error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          error: {
            code: 401,
            message: 'API key not valid',
            status: 'UNAUTHENTICATED',
          },
        }),
      });

      await expect(provider.createEmbeddings({ input: 'test' })).rejects.toThrow(AIProviderError);
    });

    it('should handle 429 Rate Limit error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        json: async () => ({
          error: {
            code: 429,
            message: 'Resource has been exhausted',
            status: 'RESOURCE_EXHAUSTED',
          },
        }),
      });

      await expect(provider.createEmbeddings({ input: 'test' })).rejects.toThrow(AIProviderError);
    });

    it('should handle 500 Server error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({
          error: {
            code: 500,
            message: 'Internal error',
            status: 'INTERNAL',
          },
        }),
      });

      await expect(provider.createEmbeddings({ input: 'test' })).rejects.toThrow(AIProviderError);
    });

    it('should handle network error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('DNS resolution failed'));

      await expect(provider.createEmbeddings({ input: 'test' })).rejects.toThrow(AIProviderError);

      try {
        mockFetch.mockRejectedValueOnce(new Error('DNS resolution failed'));
        await provider.createEmbeddings({ input: 'test' });
      } catch (error) {
        const providerError = error as AIProviderError;
        expect(providerError.code).toBe('NETWORK_ERROR');
      }
    });

    it('should handle batch API error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            code: 400,
            message: 'Invalid request',
            status: 'INVALID_ARGUMENT',
          },
        }),
      });

      await expect(provider.createEmbeddings({ input: ['test1', 'test2'] })).rejects.toThrow(
        AIProviderError
      );
    });
  });

  describe('listModels', () => {
    it('should return available models', async () => {
      const models = await provider.listModels();

      expect(models).toHaveLength(2);
      expect(models[0]!.id).toBe('text-embedding-004');
      expect(models[1]!.id).toBe('embedding-001');
    });

    it('should include correct dimensions', async () => {
      const models = await provider.listModels();

      expect(models[0]!.dimensions).toBe(768);
      expect(models[1]!.dimensions).toBe(768);
    });

    it('should indicate dimension reduction support', async () => {
      const models = await provider.listModels();

      expect(models[0]!.supportsDimensionReduction).toBe(true);
      expect(models[1]!.supportsDimensionReduction).toBe(false);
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
      provider.configure({ apiKey: 'test-gemini-key' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: { values: [0.1] },
        }),
      });

      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });

    it('should return false when API fails', async () => {
      provider.configure({ apiKey: 'test-gemini-key' });

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          error: { code: 401, message: 'API key not valid', status: 'UNAUTHENTICATED' },
        }),
      });

      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return false when not configured', async () => {
      const unconfiguredProvider = new GeminiEmbeddingsProvider();
      const result = await unconfiguredProvider.healthCheck();
      expect(result).toBe(false);
    });
  });
});
