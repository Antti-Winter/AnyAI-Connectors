/**
 * BedrockEmbeddingsProvider Tests
 * Comprehensive tests for AWS Bedrock embeddings provider
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BedrockEmbeddingsProvider } from '../src/BedrockEmbeddingsProvider.js';
import { AIProviderError } from '@anyai/core';

/** Mock fetch globally */
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('BedrockEmbeddingsProvider', () => {
  let provider: BedrockEmbeddingsProvider;

  const validCredentials = {
    credentials: {
      accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
      secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    },
  };

  beforeEach(() => {
    provider = new BedrockEmbeddingsProvider();
    mockFetch.mockReset();
  });

  describe('Index exports', () => {
    it('should export BedrockEmbeddingsProvider', async () => {
      const module = await import('../src/index.js');
      expect(module.BedrockEmbeddingsProvider).toBeDefined();
      expect(typeof module.BedrockEmbeddingsProvider).toBe('function');
    });
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Bedrock Embeddings');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should have correct max batch size', () => {
      expect(provider.maxBatchSize).toBe(1);
    });

    it('should have correct max input tokens', () => {
      expect(provider.maxInputTokens).toBe(8192);
    });

    it('should have correct supported dimensions', () => {
      expect(provider.supportedDimensions).toEqual([256, 512, 1024, 1536]);
    });
  });

  describe('Configuration', () => {
    it('should configure with valid credentials', () => {
      expect(() => {
        provider.configure(validCredentials);
      }).not.toThrow();
    });

    it('should throw on configure without credentials', () => {
      expect(() => {
        provider.configure({});
      }).toThrow(AIProviderError);
    });

    it('should throw on configure without accessKeyId', () => {
      expect(() => {
        provider.configure({
          credentials: {
            secretAccessKey: 'secret',
          },
        });
      }).toThrow(AIProviderError);
    });

    it('should throw on configure without secretAccessKey', () => {
      expect(() => {
        provider.configure({
          credentials: {
            accessKeyId: 'AKID',
          },
        });
      }).toThrow(AIProviderError);
    });

    it('should validate config with valid credentials', () => {
      expect(provider.validateConfig(validCredentials)).toBe(true);
    });

    it('should reject config without credentials', () => {
      expect(provider.validateConfig({})).toBe(false);
    });

    it('should reject config with empty accessKeyId', () => {
      expect(
        provider.validateConfig({
          credentials: {
            accessKeyId: '',
            secretAccessKey: 'secret',
          },
        })
      ).toBe(false);
    });

    it('should reject config with empty secretAccessKey', () => {
      expect(
        provider.validateConfig({
          credentials: {
            accessKeyId: 'AKID',
            secretAccessKey: '',
          },
        })
      ).toBe(false);
    });
  });

  describe('createEmbeddings', () => {
    beforeEach(() => {
      provider.configure(validCredentials);
    });

    it('should create embedding for single text', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: [0.1, 0.2, 0.3, 0.4],
          inputTextTokenCount: 5,
        }),
      });

      const result = await provider.createEmbeddings({
        input: 'Hello world',
      });

      expect(result.embeddings).toHaveLength(1);
      expect(result.embeddings[0]!.embedding).toEqual([0.1, 0.2, 0.3, 0.4]);
      expect(result.embeddings[0]!.index).toBe(0);
      expect(result.embeddings[0]!.dimensions).toBe(4);
      expect(result.model).toBe('amazon.titan-embed-text-v2:0');
      expect(result.usage.totalTokens).toBe(5);
    });

    it('should create embeddings for batch texts via parallel requests', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: [0.1, 0.2],
          inputTextTokenCount: 3,
        }),
      });
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: [0.3, 0.4],
          inputTextTokenCount: 4,
        }),
      });

      const result = await provider.createEmbeddings({
        input: ['Hello', 'World'],
      });

      expect(result.embeddings).toHaveLength(2);
      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(result.usage.totalTokens).toBe(7);
    });

    it('should use custom model', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: [0.1],
          inputTextTokenCount: 3,
        }),
      });

      await provider.createEmbeddings({
        input: 'test',
        model: 'amazon.titan-embed-text-v1',
      });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[0]).toContain('amazon.titan-embed-text-v1');
    });

    it('should pass dimensions parameter', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: [0.1, 0.2],
          inputTextTokenCount: 3,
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

    it('should use default region us-east-1', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: [0.1],
          inputTextTokenCount: 1,
        }),
      });

      await provider.createEmbeddings({ input: 'test' });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[0]).toContain('bedrock-runtime.us-east-1.amazonaws.com');
    });

    it('should use custom region', async () => {
      const customProvider = new BedrockEmbeddingsProvider();
      customProvider.configure({
        ...validCredentials,
        region: 'eu-west-1',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: [0.1],
          inputTextTokenCount: 1,
        }),
      });

      await customProvider.createEmbeddings({ input: 'test' });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[0]).toContain('bedrock-runtime.eu-west-1.amazonaws.com');
    });

    it('should include AWS Signature V4 headers', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: [0.1],
          inputTextTokenCount: 1,
        }),
      });

      await provider.createEmbeddings({ input: 'test' });

      const fetchCall = mockFetch.mock.calls[0];
      const headers = fetchCall[1].headers as Record<string, string>;
      expect(headers['Authorization']).toContain('AWS4-HMAC-SHA256');
      expect(headers['Authorization']).toContain('Credential=AKIAIOSFODNN7EXAMPLE');
      expect(headers['X-Amz-Date']).toBeDefined();
      expect(headers['X-Amz-Content-Sha256']).toBeDefined();
      expect(headers['Content-Type']).toBe('application/json');
    });

    it('should throw when not configured', async () => {
      const unconfiguredProvider = new BedrockEmbeddingsProvider();
      await expect(unconfiguredProvider.createEmbeddings({ input: 'test' })).rejects.toThrow(
        AIProviderError
      );
    });

    it('should handle 401 Unauthorized error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          message: 'The security token included in the request is invalid',
        }),
      });

      await expect(provider.createEmbeddings({ input: 'test' })).rejects.toThrow(AIProviderError);
    });

    it('should handle 429 Throttling error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        json: async () => ({
          message: 'Rate exceeded',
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
      mockFetch.mockRejectedValueOnce(new Error('Connection refused'));

      await expect(provider.createEmbeddings({ input: 'test' })).rejects.toThrow(AIProviderError);

      try {
        mockFetch.mockRejectedValueOnce(new Error('Connection refused'));
        await provider.createEmbeddings({ input: 'test' });
      } catch (error) {
        const providerError = error as AIProviderError;
        expect(providerError.code).toBe('NETWORK_ERROR');
      }
    });

    it('should send inputText in request body', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: [0.1],
          inputTextTokenCount: 1,
        }),
      });

      await provider.createEmbeddings({ input: 'Hello' });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body as string);
      expect(body.inputText).toBe('Hello');
    });
  });

  describe('listModels', () => {
    it('should return available models', async () => {
      const models = await provider.listModels();

      expect(models).toHaveLength(2);
      expect(models[0]!.id).toBe('amazon.titan-embed-text-v2:0');
      expect(models[1]!.id).toBe('amazon.titan-embed-text-v1');
    });

    it('should include correct dimensions', async () => {
      const models = await provider.listModels();

      expect(models[0]!.dimensions).toBe(1024);
      expect(models[1]!.dimensions).toBe(1536);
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
      provider.configure(validCredentials);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: [0.1],
          inputTextTokenCount: 2,
        }),
      });

      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });

    it('should return false when API fails', async () => {
      provider.configure(validCredentials);

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => ({
          message: 'Access denied',
        }),
      });

      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return false when not configured', async () => {
      const unconfiguredProvider = new BedrockEmbeddingsProvider();
      const result = await unconfiguredProvider.healthCheck();
      expect(result).toBe(false);
    });
  });
});
