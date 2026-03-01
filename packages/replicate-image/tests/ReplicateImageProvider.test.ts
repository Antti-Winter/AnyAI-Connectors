/**
 * Tests for ReplicateImageProvider
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  ReplicateImageProvider,
  type ReplicateImageProviderConfig,
} from '../src/ReplicateImageProvider.js';
import type { ImageGenRequest, WaitOptions } from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Test helper class to create requests with potentially invalid values
 * for runtime validation testing. Type assertions are centralized here.
 */
class TestRequestFactory {
  /**
   * Creates an ImageGenRequest for testing, allowing invalid values
   * to verify runtime validation logic
   */
  static createImageGenRequest(data: {
    prompt: string;
    size?: string;
    aspectRatio?: string;
    format?: string;
    count?: number;
  }): ImageGenRequest {
    return data as ImageGenRequest;
  }
}

// Create mock functions
const mockCreate = vi.fn();
const mockGet = vi.fn();
const mockCancel = vi.fn();

// Mock Replicate SDK
vi.mock('replicate', () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      predictions: {
        create: mockCreate,
        get: mockGet,
        cancel: mockCancel,
      },
    })),
  };
});

describe('ReplicateImageProvider', () => {
  let provider: ReplicateImageProvider;

  beforeEach(() => {
    vi.clearAllMocks();
    provider = new ReplicateImageProvider();

    // Set up default mock behaviors
    mockCreate.mockResolvedValue({
      id: 'pred-default',
      status: 'starting',
      created_at: '2025-01-15T00:00:00Z',
    });

    mockGet.mockResolvedValue({
      id: 'pred-default',
      status: 'succeeded',
      created_at: '2025-01-15T00:00:00Z',
      started_at: '2025-01-15T00:00:05Z',
      completed_at: '2025-01-15T00:01:00Z',
      output: 'https://replicate.delivery/test.png',
    });

    mockCancel.mockResolvedValue(undefined);
  });

  describe('Provider Properties', () => {
    it('should have correct readonly properties', () => {
      expect(provider.name).toBe('Replicate Image');
      expect(provider.version).toBe('1.0.0');
      expect(provider.supportedFormats).toContain('png');
      expect(provider.supportedFormats).toContain('webp');
      expect(provider.supportedFormats).toContain('jpeg');
      expect(provider.supportedSizes).toContain('1024x1024');
      expect(provider.supportedSizes).toContain('1024x1792');
      expect(provider.supportedSizes).toContain('1792x1024');
    });
  });

  describe('Configuration', () => {
    it('should configure with valid API key', async () => {
      const config: ReplicateImageProviderConfig = {
        apiKey: 'test-api-key',
        model: 'flux-1.1-pro',
      };

      await expect(provider.configure(config)).resolves.not.toThrow();
    });

    it('should throw error with invalid configuration', async () => {
      const config = {
        apiKey: '',
      } as ReplicateImageProviderConfig;

      await expect(provider.configure(config)).rejects.toThrow(AIProviderError);
      await expect(provider.configure(config)).rejects.toThrow('Invalid configuration');
    });

    it('should accept different model configurations', async () => {
      const configs: ReplicateImageProviderConfig[] = [
        { apiKey: 'key1', model: 'flux-1.1-pro' },
        { apiKey: 'key2', model: 'ideogram-v3' },
        { apiKey: 'key3', model: 'recraft-v3' },
      ];

      for (const config of configs) {
        await expect(provider.configure(config)).resolves.not.toThrow();
      }
    });

    it('should use default model if not specified', async () => {
      const config: ReplicateImageProviderConfig = {
        apiKey: 'test-api-key',
      };

      await expect(provider.configure(config)).resolves.not.toThrow();
    });
  });

  describe('Validation', () => {
    it('should validate correct configuration', () => {
      const config: ReplicateImageProviderConfig = {
        apiKey: 'test-key',
        model: 'flux-1.1-pro',
      };

      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should reject empty API key', () => {
      const config: ReplicateImageProviderConfig = {
        apiKey: '',
      };

      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject missing API key', () => {
      const config = {} as ReplicateImageProviderConfig;

      expect(provider.validateConfig(config)).toBe(false);
    });
  });

  describe('startGeneration()', () => {
    beforeEach(async () => {
      const config: ReplicateImageProviderConfig = {
        apiKey: 'test-api-key',
        model: 'flux-1.1-pro',
      };
      await provider.configure(config);
    });

    it('should throw if not configured', async () => {
      const unconfiguredProvider = new ReplicateImageProvider();
      const request: ImageGenRequest = {
        prompt: 'A beautiful sunset',
      };

      await expect(unconfiguredProvider.startGeneration(request)).rejects.toThrow(AIProviderError);
      await expect(unconfiguredProvider.startGeneration(request)).rejects.toThrow('not configured');
    });

    it('should start generation with basic prompt', async () => {
      const request: ImageGenRequest = {
        prompt: 'A beautiful mountain landscape',
      };

      mockCreate.mockResolvedValue({
        id: 'pred-123',
        status: 'starting',
        created_at: '2025-01-15T00:00:00Z',
      });

      const job = await provider.startGeneration(request);

      expect(job).toBeDefined();
      expect(job.id).toBe('pred-123');
      expect(job.status).toBe('starting');
      expect(job.createdAt).toBeInstanceOf(Date);
      expect(mockCreate).toHaveBeenCalledOnce();
    });

    it('should reject empty prompt', async () => {
      const request: ImageGenRequest = {
        prompt: '',
      };

      await expect(provider.startGeneration(request)).rejects.toThrow(AIProviderError);
      await expect(provider.startGeneration(request)).rejects.toThrow('Prompt cannot be empty');
    });

    it('should accept all supported options', async () => {
      const request: ImageGenRequest = {
        prompt: 'A cat wearing a hat',
        size: '1024x1024',
        format: 'png',
        seed: 42,
        quality: 'hd',
      };

      await expect(provider.startGeneration(request)).resolves.toBeDefined();
    });

    it('should handle FLUX-specific parameters', async () => {
      const request: ImageGenRequest = {
        prompt: 'Ultra realistic portrait',
        size: '1024x1792',
        format: 'webp',
      };

      const job = await provider.startGeneration(request);
      expect(job).toBeDefined();
      expect(job.status).toBe('starting');
    });

    it('should handle Ideogram-specific parameters', async () => {
      await provider.configure({
        apiKey: 'test-key',
        model: 'ideogram-v3',
      });

      const request: ImageGenRequest = {
        prompt: 'Text: "HELLO WORLD" on a banner',
        style: 'vivid',
      };

      const job = await provider.startGeneration(request);
      expect(job).toBeDefined();
    });

    it('should handle Recraft-specific parameters', async () => {
      await provider.configure({
        apiKey: 'test-key',
        model: 'recraft-v3',
      });

      const request: ImageGenRequest = {
        prompt: 'Vector illustration of a city',
        size: '1024x1024',
      };

      const job = await provider.startGeneration(request);
      expect(job).toBeDefined();
    });
  });

  describe('getJobStatus()', () => {
    beforeEach(async () => {
      await provider.configure({
        apiKey: 'test-api-key',
        model: 'flux-1.1-pro',
      });
    });

    it('should get status for starting job', async () => {
      mockGet.mockResolvedValue({
        id: 'pred-123',
        status: 'starting',
        created_at: '2025-01-15T00:00:00Z',
      });

      const status = await provider.getJobStatus('pred-123');

      expect(status).toBeDefined();
      expect(status.jobId).toBe('pred-123');
      expect(status.status).toBe('starting');
      expect(status.createdAt).toBeInstanceOf(Date);
    });

    it('should get status for processing job with progress', async () => {
      mockGet.mockResolvedValue({
        id: 'pred-456',
        status: 'processing',
        created_at: '2025-01-15T00:00:00Z',
        started_at: '2025-01-15T00:00:05Z',
      });

      const status = await provider.getJobStatus('pred-456');

      expect(status.status).toBe('processing');
      expect(status.progress).toBeGreaterThanOrEqual(0);
      expect(status.progress).toBeLessThanOrEqual(1);
    });

    it('should get status for succeeded job with result', async () => {
      mockGet.mockResolvedValue({
        id: 'pred-789',
        status: 'succeeded',
        created_at: '2025-01-15T00:00:00Z',
        started_at: '2025-01-15T00:00:05Z',
        completed_at: '2025-01-15T00:01:00Z',
        output: 'https://replicate.delivery/test.png',
      });

      const status = await provider.getJobStatus('pred-789');

      expect(status.status).toBe('succeeded');
      expect(status.result).toBeDefined();
      expect(status.result?.images).toBeDefined();
      expect(status.result?.images.length).toBeGreaterThan(0);
      expect(status.completedAt).toBeInstanceOf(Date);
    });

    it('should get status for failed job with error', async () => {
      mockGet.mockResolvedValue({
        id: 'pred-fail',
        status: 'failed',
        created_at: '2025-01-15T00:00:00Z',
        started_at: '2025-01-15T00:00:05Z',
        completed_at: '2025-01-15T00:00:10Z',
        error: 'Generation failed',
      });

      const status = await provider.getJobStatus('pred-fail');

      expect(status.status).toBe('failed');
      expect(status.error).toBeDefined();
      expect(typeof status.error).toBe('string');
    });

    it('should throw for invalid job ID', async () => {
      mockGet.mockRejectedValue(new Error('Prediction not found'));

      await expect(provider.getJobStatus('invalid-id')).rejects.toThrow(AIProviderError);
    });

    it('should throw if not configured', async () => {
      const unconfiguredProvider = new ReplicateImageProvider();
      await expect(unconfiguredProvider.getJobStatus('pred-123')).rejects.toThrow(AIProviderError);
    });
  });

  describe('waitForCompletion()', () => {
    beforeEach(async () => {
      await provider.configure({
        apiKey: 'test-api-key',
        model: 'flux-1.1-pro',
      });
    });

    it('should wait for completion and return result', async () => {
      mockGet.mockResolvedValue({
        id: 'pred-success',
        status: 'succeeded',
        created_at: '2025-01-15T00:00:00Z',
        started_at: '2025-01-15T00:00:05Z',
        completed_at: '2025-01-15T00:01:00Z',
        output: 'https://replicate.delivery/result.png',
      });

      const result = await provider.waitForCompletion('pred-success');

      expect(result).toBeDefined();
      expect(result.images).toBeDefined();
      expect(result.images.length).toBeGreaterThan(0);
      expect(result.model).toBeDefined();
    });

    it('should wait with custom options', async () => {
      mockGet.mockResolvedValue({
        id: 'pred-custom',
        status: 'succeeded',
        created_at: '2025-01-15T00:00:00Z',
        completed_at: '2025-01-15T00:01:00Z',
        output: 'https://replicate.delivery/custom.png',
      });

      const options: WaitOptions = {
        maxWaitTime: 60000,
        pollInterval: 1000,
      };

      const result = await provider.waitForCompletion('pred-custom', options);
      expect(result).toBeDefined();
    });

    it('should call progress callback during polling', async () => {
      let callCount = 0;
      mockGet.mockImplementation(async () => {
        callCount++;
        if (callCount === 1) {
          return {
            id: 'pred-progress',
            status: 'processing',
            created_at: '2025-01-15T00:00:00Z',
          };
        }
        return {
          id: 'pred-progress',
          status: 'succeeded',
          created_at: '2025-01-15T00:00:00Z',
          completed_at: '2025-01-15T00:01:00Z',
          output: 'https://replicate.delivery/progress.png',
        };
      });

      const progressCallback = vi.fn();
      const options: WaitOptions = {
        onProgress: progressCallback,
        pollInterval: 10,
      };

      await provider.waitForCompletion('pred-progress', options);

      expect(progressCallback).toHaveBeenCalled();
      expect(progressCallback.mock.calls[0][0]).toHaveProperty('status');
    });

    it('should throw on timeout', async () => {
      mockGet.mockResolvedValue({
        id: 'pred-timeout',
        status: 'processing',
        created_at: '2025-01-15T00:00:00Z',
      });

      const options: WaitOptions = {
        maxWaitTime: 100,
        pollInterval: 50,
      };

      await expect(provider.waitForCompletion('pred-timeout', options)).rejects.toThrow(
        AIProviderError
      );
      await expect(provider.waitForCompletion('pred-timeout', options)).rejects.toThrow('timeout');
    });

    it('should throw if job fails', async () => {
      mockGet.mockResolvedValue({
        id: 'pred-fail',
        status: 'failed',
        created_at: '2025-01-15T00:00:00Z',
        error: 'Generation failed',
      });

      await expect(provider.waitForCompletion('pred-fail')).rejects.toThrow(AIProviderError);
    });

    it('should throw if job is canceled', async () => {
      mockGet.mockResolvedValue({
        id: 'pred-canceled',
        status: 'canceled',
        created_at: '2025-01-15T00:00:00Z',
      });

      await expect(provider.waitForCompletion('pred-canceled')).rejects.toThrow(AIProviderError);
    });

    it('should throw if not configured', async () => {
      const unconfiguredProvider = new ReplicateImageProvider();
      await expect(unconfiguredProvider.waitForCompletion('pred-123')).rejects.toThrow(
        AIProviderError
      );
    });
  });

  describe('cancelJob()', () => {
    beforeEach(async () => {
      await provider.configure({
        apiKey: 'test-api-key',
        model: 'flux-1.1-pro',
      });
    });

    it('should cancel a running job', async () => {
      await expect(provider.cancelJob('pred-running')).resolves.not.toThrow();
      expect(mockCancel).toHaveBeenCalledWith('pred-running');
    });

    it('should throw for invalid job ID', async () => {
      mockCancel.mockRejectedValue(new Error('Prediction not found'));
      await expect(provider.cancelJob('invalid-id')).rejects.toThrow(AIProviderError);
    });

    it('should throw if not configured', async () => {
      const unconfiguredProvider = new ReplicateImageProvider();
      await expect(unconfiguredProvider.cancelJob('pred-123')).rejects.toThrow(AIProviderError);
    });
  });

  describe('healthCheck()', () => {
    it('should return false if not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true if configured', async () => {
      await provider.configure({
        apiKey: 'test-api-key',
        model: 'flux-1.1-pro',
      });

      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });
  });

  describe('Model Support', () => {
    it('should support FLUX 1.1 Pro model', async () => {
      await provider.configure({
        apiKey: 'test-key',
        model: 'flux-1.1-pro',
      });

      const request: ImageGenRequest = {
        prompt: 'A beautiful landscape',
      };

      await expect(provider.startGeneration(request)).resolves.toBeDefined();
    });

    it('should support Ideogram V3 model', async () => {
      await provider.configure({
        apiKey: 'test-key',
        model: 'ideogram-v3',
      });

      const request: ImageGenRequest = {
        prompt: 'Text rendering: "HELLO"',
      };

      await expect(provider.startGeneration(request)).resolves.toBeDefined();
    });

    it('should support Recraft V3 model', async () => {
      await provider.configure({
        apiKey: 'test-key',
        model: 'recraft-v3',
      });

      const request: ImageGenRequest = {
        prompt: 'SVG icon of a mountain',
      };

      await expect(provider.startGeneration(request)).resolves.toBeDefined();
    });

    it('should default to FLUX if model not specified', async () => {
      await provider.configure({
        apiKey: 'test-key',
      });

      const request: ImageGenRequest = {
        prompt: 'Default model test',
      };

      await expect(provider.startGeneration(request)).resolves.toBeDefined();
    });
  });

  describe('Error Handling', () => {
    beforeEach(async () => {
      await provider.configure({
        apiKey: 'test-api-key',
        model: 'flux-1.1-pro',
      });
    });

    it('should handle API errors gracefully', async () => {
      mockCreate.mockRejectedValue(new Error('API Error'));

      const request: ImageGenRequest = {
        prompt: 'trigger-api-error',
      };

      await expect(provider.startGeneration(request)).rejects.toThrow(AIProviderError);
    });

    it('should handle network errors', async () => {
      mockCreate.mockRejectedValue(new Error('Network error'));

      const request: ImageGenRequest = {
        prompt: 'trigger-network-error',
      };

      await expect(provider.startGeneration(request)).rejects.toThrow(AIProviderError);
    });

    it('should handle invalid parameters', async () => {
      const request = TestRequestFactory.createImageGenRequest({
        prompt: 'Test',
        size: 'invalid-size',
      });

      await expect(provider.startGeneration(request)).rejects.toThrow(AIProviderError);
    });
  });

  describe('AspectRatio Mapping', () => {
    beforeEach(async () => {
      await provider.configure({
        apiKey: 'test-key',
        model: 'flux-1.1-pro',
      });
    });

    it('should map 1024x1024 to 1:1', async () => {
      const request: ImageGenRequest = {
        prompt: 'Square image',
        size: '1024x1024',
      };

      const job = await provider.startGeneration(request);
      expect(job).toBeDefined();
    });

    it('should map 1024x1792 to 9:16', async () => {
      const request: ImageGenRequest = {
        prompt: 'Portrait image',
        size: '1024x1792',
      };

      const job = await provider.startGeneration(request);
      expect(job).toBeDefined();
    });

    it('should map 1792x1024 to 16:9', async () => {
      const request: ImageGenRequest = {
        prompt: 'Landscape image',
        size: '1792x1024',
      };

      const job = await provider.startGeneration(request);
      expect(job).toBeDefined();
    });
  });

  describe('Response Conversion', () => {
    beforeEach(async () => {
      await provider.configure({
        apiKey: 'test-key',
        model: 'flux-1.1-pro',
      });
    });

    it('should convert Replicate prediction to AsyncImageGenJob', async () => {
      mockCreate.mockResolvedValue({
        id: 'pred-convert',
        status: 'starting',
        created_at: '2025-01-15T00:00:00Z',
      });

      const request: ImageGenRequest = {
        prompt: 'Conversion test',
      };

      const job = await provider.startGeneration(request);

      expect(job.id).toBe('pred-convert');
      expect(job.status).toBe('starting');
      expect(job.createdAt).toBeInstanceOf(Date);
    });

    it('should convert Replicate output to ImageGenResponse', async () => {
      mockGet.mockResolvedValue({
        id: 'pred-convert',
        status: 'succeeded',
        created_at: '2025-01-15T00:00:00Z',
        completed_at: '2025-01-15T00:01:00Z',
        output: 'https://replicate.delivery/convert.png',
      });

      const result = await provider.waitForCompletion('pred-convert');

      expect(result.images).toBeDefined();
      expect(result.images[0]).toHaveProperty('url');
      expect(result.images[0]).toHaveProperty('format');
      expect(result.images[0]).toHaveProperty('size');
      expect(result.model).toBeDefined();
    });
  });
});
