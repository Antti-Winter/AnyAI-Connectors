/**
 * OpenAIEmbeddingsProvider Tests
 * Comprehensive tests for OpenAI embeddings provider
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { OpenAIEmbeddingsProvider } from '../src/OpenAIEmbeddingsProvider.js';
import { AIProviderError } from '@anyai/core';

/** Mock fetch globally */
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('OpenAIEmbeddingsProvider', () => {
  let provider: OpenAIEmbeddingsProvider;

  beforeEach(() => {
    provider = new OpenAIEmbeddingsProvider();
    mockFetch.mockReset();
  });

  describe('Index exports', () => {
    it('should export OpenAIEmbeddingsProvider', async () => {
      const module = await import('../src/index.js');
      expect(module.OpenAIEmbeddingsProvider).toBeDefined();
      expect(typeof module.OpenAIEmbeddingsProvider).toBe('function');
    });
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('OpenAI Embeddings');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should have correct max batch size', () => {
      expect(provider.maxBatchSize).toBe(2048);
    });

    it('should have correct max input tokens', () => {
      expect(provider.maxInputTokens).toBe(8191);
    });

    it('should have correct supported dimensions', () => {
      expect(provider.supportedDimensions).toEqual([256, 512, 1024, 1536, 3072]);
    });
  });

  describe('Configuration', () => {
    it('should configure with valid API key', () => {
      expect(() => {
        provider.configure({ apiKey: 'test-key-123' });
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
      expect(provider.validateConfig({ apiKey: 'test-key-123' })).toBe(true);
    });

    it('should reject config without API key', () => {
      expect(provider.validateConfig({})).toBe(false);
    });

    it('should reject config with empty API key', () => {
      expect(provider.validateConfig({ apiKey: '' })).toBe(false);
    });

    it('should reject config with non-string API key', () => {
      expect(provider.validateConfig({ apiKey: 12345 } as never)).toBe(false);
    });
  });

  describe('createEmbeddings', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'test-key-123' });
    });

    it('should create embeddings for single text', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          object: 'list',
          data: [
            {
              object: 'embedding',
              embedding: [0.1, 0.2, 0.3],
              index: 0,
            },
          ],
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 5, total_tokens: 5 },
        }),
      });

      const result = await provider.createEmbeddings({
        input: 'Hello world',
      });

      expect(result.embeddings).toHaveLength(1);
      expect(result.embeddings[0]!.embedding).toEqual([0.1, 0.2, 0.3]);
      expect(result.embeddings[0]!.index).toBe(0);
      expect(result.embeddings[0]!.dimensions).toBe(3);
      expect(result.model).toBe('text-embedding-3-small');
      expect(result.usage.totalTokens).toBe(5);
    });

    it('should create embeddings for batch texts', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          object: 'list',
          data: [
            { object: 'embedding', embedding: [0.1, 0.2], index: 0 },
            { object: 'embedding', embedding: [0.3, 0.4], index: 1 },
          ],
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 10, total_tokens: 10 },
        }),
      });

      const result = await provider.createEmbeddings({
        input: ['Hello', 'World'],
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
          object: 'list',
          data: [{ object: 'embedding', embedding: [0.1], index: 0 }],
          model: 'text-embedding-3-large',
          usage: { prompt_tokens: 3, total_tokens: 3 },
        }),
      });

      await provider.createEmbeddings({
        input: 'test',
        model: 'text-embedding-3-large',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body as string);
      expect(body.model).toBe('text-embedding-3-large');
    });

    it('should pass dimensions parameter', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          object: 'list',
          data: [{ object: 'embedding', embedding: [0.1, 0.2], index: 0 }],
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 3, total_tokens: 3 },
        }),
      });

      await provider.createEmbeddings({
        input: 'test',
        dimensions: 256,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body as string);
      expect(body.dimensions).toBe(256);
    });

    it('should pass encoding format parameter', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          object: 'list',
          data: [{ object: 'embedding', embedding: [0.1], index: 0 }],
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 3, total_tokens: 3 },
        }),
      });

      await provider.createEmbeddings({
        input: 'test',
        encodingFormat: 'float',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body as string);
      expect(body.encoding_format).toBe('float');
    });

    it('should throw when not configured', async () => {
      const unconfiguredProvider = new OpenAIEmbeddingsProvider();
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
            message: 'Incorrect API key',
            type: 'authentication_error',
            code: 'invalid_api_key',
          },
        }),
      });

      try {
        await provider.createEmbeddings({ input: 'test' });
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        const providerError = error as AIProviderError;
        expect(providerError.statusCode).toBe(401);
      }
    });

    it('should handle 429 Rate Limit error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        json: async () => ({
          error: {
            message: 'Rate limit exceeded',
            type: 'rate_limit_error',
            code: 'rate_limit_exceeded',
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
            message: 'Internal server error',
            type: 'server_error',
            code: 'server_error',
          },
        }),
      });

      await expect(provider.createEmbeddings({ input: 'test' })).rejects.toThrow(AIProviderError);
    });

    it('should handle network error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('fetch failed'));

      await expect(provider.createEmbeddings({ input: 'test' })).rejects.toThrow(AIProviderError);

      try {
        mockFetch.mockRejectedValueOnce(new Error('fetch failed'));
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
          object: 'list',
          data: [{ object: 'embedding', embedding: [0.1], index: 0 }],
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 1, total_tokens: 1 },
        }),
      });

      await provider.createEmbeddings({ input: 'test' });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[0]).toBe('https://api.openai.com/v1/embeddings');
      expect(fetchCall[1].headers['Authorization']).toBe('Bearer test-key-123');
      expect(fetchCall[1].headers['Content-Type']).toBe('application/json');
    });

    it('should use custom baseURL', async () => {
      const customProvider = new OpenAIEmbeddingsProvider();
      customProvider.configure({
        apiKey: 'test-key',
        baseURL: 'https://custom-api.example.com',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          object: 'list',
          data: [{ object: 'embedding', embedding: [0.1], index: 0 }],
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 1, total_tokens: 1 },
        }),
      });

      await customProvider.createEmbeddings({ input: 'test' });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[0]).toBe('https://custom-api.example.com/v1/embeddings');
    });
  });

  describe('listModels', () => {
    it('should return available models', async () => {
      const models = await provider.listModels();

      expect(models).toHaveLength(3);
      expect(models[0]!.id).toBe('text-embedding-3-small');
      expect(models[1]!.id).toBe('text-embedding-3-large');
      expect(models[2]!.id).toBe('text-embedding-ada-002');
    });

    it('should include dimension information in models', async () => {
      const models = await provider.listModels();

      expect(models[0]!.dimensions).toBe(1536);
      expect(models[1]!.dimensions).toBe(3072);
      expect(models[2]!.dimensions).toBe(1536);
    });

    it('should indicate dimension reduction support', async () => {
      const models = await provider.listModels();

      expect(models[0]!.supportsDimensionReduction).toBe(true);
      expect(models[1]!.supportsDimensionReduction).toBe(true);
      expect(models[2]!.supportsDimensionReduction).toBe(false);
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
      provider.configure({ apiKey: 'test-key-123' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          object: 'list',
          data: [{ object: 'embedding', embedding: [0.1], index: 0 }],
          model: 'text-embedding-3-small',
          usage: { prompt_tokens: 2, total_tokens: 2 },
        }),
      });

      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });

    it('should return false when API fails', async () => {
      provider.configure({ apiKey: 'test-key-123' });

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          error: { message: 'Unauthorized', type: 'auth_error', code: 'unauthorized' },
        }),
      });

      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return false when not configured', async () => {
      const unconfiguredProvider = new OpenAIEmbeddingsProvider();
      const result = await unconfiguredProvider.healthCheck();
      expect(result).toBe(false);
    });
  });
});
