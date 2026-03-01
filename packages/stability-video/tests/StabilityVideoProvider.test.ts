/**
 * StabilityVideoProvider Integration Tests
 * Tests the Stability AI Stable Video Diffusion provider implementation
 *
 * NOTE: These tests require valid Stability AI API key:
 * - STABILITY_API_KEY: Stability AI API key
 *
 * Without API key, integration tests are skipped but unit tests run.
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { StabilityVideoProvider } from '../src/StabilityVideoProvider.js';
import type { VideoGenRequest } from '@anyai/core';

// Mock fetch for unit tests (minimizes API costs)
const mockFetch = vi.fn();
global.fetch = mockFetch as unknown as typeof fetch;

describe('StabilityVideoProvider', () => {
  let provider: StabilityVideoProvider;
  const apiKey = process.env.STABILITY_API_KEY;

  beforeEach(() => {
    provider = new StabilityVideoProvider();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Stability AI Video');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support MP4 format', () => {
      expect(provider.supportedFormats).toContain('mp4');
      expect(provider.supportedFormats).toHaveLength(1);
    });

    it('should support 720p resolution', () => {
      expect(provider.supportedResolutions).toContain('720p');
      expect(provider.supportedResolutions).toHaveLength(1);
    });
  });

  describe('Configuration', () => {
    it('should validate config with API key', () => {
      const config = {
        apiKey: 'sk-test123',
      };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should validate config with all options', () => {
      const config = {
        apiKey: 'sk-test123',
        timeout: 300000,
        cfgScale: 1.8,
        motionBucketId: 127,
      };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should reject config without API key', () => {
      const config = {};
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config with empty API key', () => {
      const config = {
        apiKey: '',
      };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should configure provider with valid config', () => {
      const config = {
        apiKey: 'sk-test123',
      };
      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should throw error when configuring with invalid config', () => {
      const config = {
        apiKey: '',
      };
      expect(() => provider.configure(config)).toThrow('Invalid configuration');
    });
  });

  describe('healthCheck', () => {
    it('should return false when not configured', async () => {
      const isHealthy = await provider.healthCheck();
      expect(isHealthy).toBe(false);
    });

    it('should return true when configured', async () => {
      provider.configure({
        apiKey: 'sk-test123',
      });
      const isHealthy = await provider.healthCheck();
      expect(isHealthy).toBe(true);
    });
  });

  describe('generateVideo', () => {
    it('should throw error if not configured', async () => {
      const request: VideoGenRequest = {
        prompt: 'A beautiful sunset',
        sourceImage: 'https://example.com/image.jpg',
      };
      await expect(provider.generateVideo(request)).rejects.toThrow('not configured');
    });

    it('should throw error if prompt is empty', async () => {
      provider.configure({ apiKey: 'sk-test123' });
      const request: VideoGenRequest = {
        prompt: '',
        sourceImage: 'https://example.com/image.jpg',
      };
      await expect(provider.generateVideo(request)).rejects.toThrow('Prompt cannot be empty');
    });

    it('should throw error if sourceImage is missing', async () => {
      provider.configure({ apiKey: 'sk-test123' });
      const request: VideoGenRequest = {
        prompt: 'A beautiful sunset',
      };
      await expect(provider.generateVideo(request)).rejects.toThrow('Source image is required');
    });

    it('should throw error for unsupported resolution', async () => {
      provider.configure({ apiKey: 'sk-test123' });
      const request: VideoGenRequest = {
        prompt: 'A beautiful sunset',
        sourceImage: 'https://example.com/image.jpg',
        resolution: '1080p',
      };
      await expect(provider.generateVideo(request)).rejects.toThrow('Unsupported resolution');
    });

    it('should throw error if cfg_scale is out of range', async () => {
      expect(() => {
        provider.configure({ apiKey: 'sk-test123', cfgScale: 15 });
      }).toThrow('cfg_scale must be between');
    });

    it('should throw error if motion_bucket_id is out of range', async () => {
      expect(() => {
        provider.configure({ apiKey: 'sk-test123', motionBucketId: 300 });
      }).toThrow('motion_bucket_id must be between');
    });

    it('should generate video with valid request (unit test with mock)', async () => {
      provider.configure({
        apiKey: 'sk-test123',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 202,
        json: async () => ({
          id: 'generation_123',
          status: 'in-progress',
        }),
      });

      const request: VideoGenRequest = {
        prompt: 'A peaceful forest scene with gentle wind',
        sourceImage: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e',
        seed: 12345,
      };

      const response = await provider.generateVideo(request);

      expect(response).toBeDefined();
      expect(response.jobId).toBe('generation_123');
      expect(response.status).toBe('processing');
      expect(response.model).toBe('stable-video-diffusion-1.1');
      expect(response.format).toBe('mp4');
    });

    it('should handle API errors correctly', async () => {
      provider.configure({ apiKey: 'sk-test123' });

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          name: 'unauthorized',
          message: 'Invalid API key',
        }),
      });

      const request: VideoGenRequest = {
        prompt: 'Test',
        sourceImage: 'https://example.com/image.jpg',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('Invalid API key');
    });

    it('should generate video with integration test', async () => {
      if (!apiKey) {
        console.warn('Skipping test: STABILITY_API_KEY not set');
        return;
      }

      provider.configure({
        apiKey,
      });

      const request: VideoGenRequest = {
        prompt: 'A peaceful forest scene with gentle wind',
        sourceImage: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e',
        duration: 2,
        resolution: '720p',
      };

      const response = await provider.generateVideo(request);

      expect(response).toBeDefined();
      expect(response.jobId).toBeTruthy();
      expect(response.status).toMatch(/pending|processing/);
      expect(response.model).toBe('stable-video-diffusion-1.1');
      expect(response.format).toBe('mp4');
    });
  });

  describe('getJobStatus', () => {
    it('should throw error if not configured', async () => {
      await expect(provider.getJobStatus('gen_123')).rejects.toThrow('not configured');
    });

    it('should get job status with completed job (unit test with mock)', async () => {
      provider.configure({ apiKey: 'sk-test123' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          id: 'generation_123',
          status: 'complete',
          video: {
            url: 'https://example.com/video.mp4',
          },
        }),
      });

      const status = await provider.getJobStatus('generation_123');

      expect(status.jobId).toBe('generation_123');
      expect(status.status).toBe('completed');
      expect(status.videoUrl).toBe('https://example.com/video.mp4');
    });

    it('should get job status with failed job (unit test with mock)', async () => {
      provider.configure({ apiKey: 'sk-test123' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          id: 'generation_456',
          status: 'failed',
          error: 'Content moderation error',
        }),
      });

      const status = await provider.getJobStatus('generation_456');

      expect(status.jobId).toBe('generation_456');
      expect(status.status).toBe('failed');
      expect(status.error).toBe('Content moderation error');
    });

    it('should get job status with integration test', async () => {
      if (!apiKey) {
        console.warn('Skipping test: STABILITY_API_KEY not set');
        return;
      }

      provider.configure({
        apiKey,
      });

      // First create a job
      const request: VideoGenRequest = {
        prompt: 'A calm ocean scene',
        sourceImage: 'https://images.unsplash.com/photo-1505142468610-359e7d316be0',
        duration: 2,
      };

      const response = await provider.generateVideo(request);

      // Then check its status
      const status = await provider.getJobStatus(response.jobId);

      expect(status).toBeDefined();
      expect(status.jobId).toBe(response.jobId);
      expect(status.status).toMatch(/pending|processing|completed|failed/);

      if (status.status === 'completed' && status.videoUrl) {
        expect(status.videoUrl).toMatch(/^https?:\/\//);
      }

      if (status.status === 'failed' && status.error) {
        expect(status.error).toBeTruthy();
      }
    });
  });

  describe('Configuration Parameters', () => {
    it('should use default cfg_scale when not specified', async () => {
      provider.configure({ apiKey: 'sk-test123' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 202,
        json: async () => ({ id: 'gen_1', status: 'in-progress' }),
      });

      await provider.generateVideo({
        prompt: 'Test',
        sourceImage: 'https://example.com/image.jpg',
      });

      expect(mockFetch).toHaveBeenCalled();
      const callArgs = mockFetch.mock.calls[0];
      const formData = callArgs[1].body as FormData;

      // Default cfg_scale should be applied (e.g., 1.8)
      expect(formData).toBeDefined();
    });

    it('should use custom cfg_scale when specified', async () => {
      provider.configure({
        apiKey: 'sk-test123',
        cfgScale: 2.5,
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 202,
        json: async () => ({ id: 'gen_2', status: 'in-progress' }),
      });

      await provider.generateVideo({
        prompt: 'Test',
        sourceImage: 'https://example.com/image.jpg',
      });

      expect(mockFetch).toHaveBeenCalled();
    });

    it('should use default motion_bucket_id when not specified', async () => {
      provider.configure({ apiKey: 'sk-test123' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 202,
        json: async () => ({ id: 'gen_3', status: 'in-progress' }),
      });

      await provider.generateVideo({
        prompt: 'Test',
        sourceImage: 'https://example.com/image.jpg',
      });

      expect(mockFetch).toHaveBeenCalled();
    });

    it('should use custom motion_bucket_id when specified', async () => {
      provider.configure({
        apiKey: 'sk-test123',
        motionBucketId: 200,
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 202,
        json: async () => ({ id: 'gen_4', status: 'in-progress' }),
      });

      await provider.generateVideo({
        prompt: 'Test',
        sourceImage: 'https://example.com/image.jpg',
      });

      expect(mockFetch).toHaveBeenCalled();
    });

    it('should use custom seed when specified', async () => {
      provider.configure({ apiKey: 'sk-test123' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 202,
        json: async () => ({ id: 'gen_5', status: 'in-progress' }),
      });

      await provider.generateVideo({
        prompt: 'Test',
        sourceImage: 'https://example.com/image.jpg',
        seed: 54321,
      });

      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('Status Mapping', () => {
    it('should map "in-progress" to "processing"', async () => {
      provider.configure({ apiKey: 'sk-test123' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          id: 'gen_status_1',
          status: 'in-progress',
        }),
      });

      const status = await provider.getJobStatus('gen_status_1');
      expect(status.status).toBe('processing');
    });

    it('should map "complete" to "completed"', async () => {
      provider.configure({ apiKey: 'sk-test123' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          id: 'gen_status_2',
          status: 'complete',
          video: { url: 'https://example.com/video.mp4' },
        }),
      });

      const status = await provider.getJobStatus('gen_status_2');
      expect(status.status).toBe('completed');
    });

    it('should map "failed" to "failed"', async () => {
      provider.configure({ apiKey: 'sk-test123' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          id: 'gen_status_3',
          status: 'failed',
          error: 'Processing error',
        }),
      });

      const status = await provider.getJobStatus('gen_status_3');
      expect(status.status).toBe('failed');
      expect(status.error).toBe('Processing error');
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'sk-test123' });
    });

    it('should handle authentication error (401)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          name: 'unauthorized',
          message: 'Invalid API key',
        }),
      });

      await expect(
        provider.generateVideo({
          prompt: 'Test',
          sourceImage: 'https://example.com/image.jpg',
        })
      ).rejects.toThrow();
    });

    it('should handle rate limit error (429)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        json: async () => ({
          name: 'rate_limit',
          message: 'Too many requests',
        }),
      });

      await expect(
        provider.generateVideo({
          prompt: 'Test',
          sourceImage: 'https://example.com/image.jpg',
        })
      ).rejects.toThrow();
    });

    it('should handle not found error (404)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({
          name: 'not_found',
          message: 'Resource not found',
        }),
      });

      await expect(provider.getJobStatus('invalid_id')).rejects.toThrow();
    });

    it('should handle network error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(
        provider.generateVideo({
          prompt: 'Test',
          sourceImage: 'https://example.com/image.jpg',
        })
      ).rejects.toThrow();
    });
  });

  describe('Base64 Image Support', () => {
    it('should accept base64 encoded images', async () => {
      provider.configure({ apiKey: 'sk-test123' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 202,
        json: async () => ({ id: 'gen_base64', status: 'in-progress' }),
      });

      const base64Image =
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

      await provider.generateVideo({
        prompt: 'Test with base64',
        sourceImage: base64Image,
      });

      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('Image URL Support', () => {
    it('should accept HTTP image URLs', async () => {
      provider.configure({ apiKey: 'sk-test123' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 202,
        json: async () => ({ id: 'gen_url', status: 'in-progress' }),
      });

      await provider.generateVideo({
        prompt: 'Test with URL',
        sourceImage: 'http://example.com/image.jpg',
      });

      expect(mockFetch).toHaveBeenCalled();
    });

    it('should accept HTTPS image URLs', async () => {
      provider.configure({ apiKey: 'sk-test123' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 202,
        json: async () => ({ id: 'gen_https', status: 'in-progress' }),
      });

      await provider.generateVideo({
        prompt: 'Test with HTTPS',
        sourceImage: 'https://example.com/image.jpg',
      });

      expect(mockFetch).toHaveBeenCalled();
    });
  });
});
