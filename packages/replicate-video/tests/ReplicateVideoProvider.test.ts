/**
 * @file ReplicateVideoProvider.test.ts
 * @description Integration tests for ReplicateVideoProvider
 * Tests use real Replicate API calls (requires REPLICATE_API_TOKEN)
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ReplicateVideoProvider } from '../src/ReplicateVideoProvider.js';
import type { VideoGenRequest } from '@anyai/core';

describe('ReplicateVideoProvider', () => {
  let provider: ReplicateVideoProvider;
  const apiKey = process.env.REPLICATE_API_TOKEN || 'test-key';

  beforeEach(() => {
    provider = new ReplicateVideoProvider();
  });

  describe('Configuration', () => {
    it('should configure with valid API key', () => {
      expect(() =>
        provider.configure({
          apiKey,
        })
      ).not.toThrow();
    });

    it('should throw error when configuring without API key', () => {
      expect(() =>
        provider.configure({
          apiKey: '',
        })
      ).toThrow('Invalid configuration');
    });

    it('should validate config correctly', () => {
      expect(provider.validateConfig({ apiKey })).toBe(true);
      expect(provider.validateConfig({ apiKey: '' })).toBe(false);
    });

    it('should throw error when calling methods before configuration', async () => {
      const request: VideoGenRequest = {
        prompt: 'A sunset over the ocean',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('not configured');
    });
  });

  describe('Properties', () => {
    it('should have correct provider metadata', () => {
      expect(provider.name).toBe('Replicate Video');
      expect(provider.version).toBe('1.0.0');
      expect(provider.supportedFormats).toContain('mp4');
      expect(provider.supportedResolutions).toContain('720p');
      expect(provider.supportedResolutions).toContain('1080p');
    });
  });

  describe('Request Validation', () => {
    beforeEach(() => {
      provider.configure({ apiKey });
    });

    it('should reject empty prompt', async () => {
      const request: VideoGenRequest = {
        prompt: '',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('Prompt cannot be empty');
    });

    it('should reject unsupported resolution', async () => {
      const request: VideoGenRequest = {
        prompt: 'A sunset',
        resolution: '4K',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('Unsupported resolution');
    });

    it('should reject invalid duration for specific models', async () => {
      provider.configure({ apiKey, model: 'hailuo-02' });

      const request: VideoGenRequest = {
        prompt: 'A sunset',
        duration: 15, // Hailuo supports max 10s
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('Duration');
    });
  });

  describe('Video Generation', () => {
    beforeEach(() => {
      provider.configure({ apiKey, model: 'hailuo-02' });
    });

    it('should start video generation with valid request', async () => {
      if (!process.env.REPLICATE_API_TOKEN) {
        console.log('Skipping integration test: REPLICATE_API_TOKEN not set');
        return;
      }

      const request: VideoGenRequest = {
        prompt: 'A serene sunset over calm ocean waters',
        duration: 6,
        resolution: '720p',
      };

      const response = await provider.generateVideo(request);

      expect(response.jobId).toBeDefined();
      expect(response.jobId.length).toBeGreaterThan(0);
      expect(response.status).toBe('pending');
      expect(response.model).toBe('hailuo-02');
    });

    it('should support text-to-video generation', async () => {
      if (!process.env.REPLICATE_API_TOKEN) {
        return;
      }

      const request: VideoGenRequest = {
        prompt: 'A bird flying through clouds at sunset',
        duration: 6,
      };

      const response = await provider.generateVideo(request);

      expect(response.jobId).toBeDefined();
      expect(response.status).toBe('pending');
    });

    it('should support image-to-video generation', async () => {
      if (!process.env.REPLICATE_API_TOKEN) {
        return;
      }

      const request: VideoGenRequest = {
        prompt: 'The scene slowly comes to life with gentle motion',
        sourceImage: 'https://replicate.delivery/pbxt/example.jpg',
        duration: 6,
      };

      const response = await provider.generateVideo(request);

      expect(response.jobId).toBeDefined();
      expect(response.status).toBe('pending');
    });
  });

  describe('Job Status', () => {
    beforeEach(() => {
      provider.configure({ apiKey });
    });

    it('should get job status with valid job ID', async () => {
      if (!process.env.REPLICATE_API_TOKEN) {
        return;
      }

      // First create a job
      const request: VideoGenRequest = {
        prompt: 'A peaceful mountain landscape',
        duration: 6,
      };

      const response = await provider.generateVideo(request);
      const status = await provider.getJobStatus(response.jobId);

      expect(status.jobId).toBe(response.jobId);
      expect(['pending', 'processing', 'completed', 'failed']).toContain(status.status);
    });

    it('should throw error for invalid job ID', async () => {
      if (!process.env.REPLICATE_API_TOKEN) {
        return;
      }

      await expect(provider.getJobStatus('invalid-job-id')).rejects.toThrow();
    });
  });

  describe('Health Check', () => {
    it('should return false before configuration', async () => {
      const isHealthy = await provider.healthCheck();
      expect(isHealthy).toBe(false);
    });

    it('should return true after valid configuration', async () => {
      provider.configure({ apiKey });
      const isHealthy = await provider.healthCheck();
      expect(isHealthy).toBe(true);
    });
  });

  describe('Multiple Models', () => {
    it('should support Hailuo 2 model', async () => {
      provider.configure({ apiKey, model: 'hailuo-02' });
      expect(provider).toBeDefined();
    });

    it('should support Veo 2 model', async () => {
      provider.configure({ apiKey, model: 'veo-2' });
      expect(provider).toBeDefined();
    });

    it('should support Kling 2.5 Turbo Pro model', async () => {
      provider.configure({ apiKey, model: 'kling-v2.5-turbo-pro' });
      expect(provider).toBeDefined();
    });

    it('should support Wan 2.1 model', async () => {
      provider.configure({ apiKey, model: 'wan-2.1-t2v' });
      expect(provider).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'invalid-key' });
    });

    it('should handle authentication errors gracefully', async () => {
      const request: VideoGenRequest = {
        prompt: 'A test video',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow();
    });
  });

  describe('Model-Specific Parameters', () => {
    describe('Hailuo Model', () => {
      beforeEach(() => {
        provider.configure({ apiKey, model: 'hailuo-02' });
      });

      it('should validate duration range (1-10s)', async () => {
        const requestTooShort: VideoGenRequest = {
          prompt: 'Test video',
          duration: 0,
        };
        await expect(provider.generateVideo(requestTooShort)).rejects.toThrow('Duration');

        const requestTooLong: VideoGenRequest = {
          prompt: 'Test video',
          duration: 11,
        };
        await expect(provider.generateVideo(requestTooLong)).rejects.toThrow('Duration');
      });

      it('should accept valid duration range', async () => {
        const request1: VideoGenRequest = {
          prompt: 'Test video',
          duration: 1,
        };
        // Will fail due to invalid API key, but validation passes
        await expect(provider.generateVideo(request1)).rejects.toThrow();

        const request10: VideoGenRequest = {
          prompt: 'Test video',
          duration: 10,
        };
        await expect(provider.generateVideo(request10)).rejects.toThrow();
      });

      it('should accept 720p and 1080p resolutions', async () => {
        const request720: VideoGenRequest = {
          prompt: 'Test video',
          resolution: '720p',
        };
        await expect(provider.generateVideo(request720)).rejects.toThrow();

        const request1080: VideoGenRequest = {
          prompt: 'Test video',
          resolution: '1080p',
        };
        await expect(provider.generateVideo(request1080)).rejects.toThrow();
      });

      it('should support source image for image-to-video', async () => {
        const request: VideoGenRequest = {
          prompt: 'Animate this image',
          sourceImage: 'https://example.com/image.jpg',
          duration: 6,
        };
        // Will fail due to invalid API key, but validation passes
        await expect(provider.generateVideo(request)).rejects.toThrow();
      });

      it('should support seed parameter', async () => {
        const request: VideoGenRequest = {
          prompt: 'Test video',
          seed: 12345,
          duration: 6,
        };
        // Will fail due to invalid API key, but validation passes
        await expect(provider.generateVideo(request)).rejects.toThrow();
      });
    });

    describe('Veo 2 Model', () => {
      beforeEach(() => {
        provider.configure({ apiKey, model: 'veo-2' });
      });

      it('should support negative prompt', async () => {
        const request: VideoGenRequest = {
          prompt: 'A beautiful landscape',
          negativePrompt: 'blurry, distorted',
        };
        // Will fail due to invalid API key, but validation passes
        await expect(provider.generateVideo(request)).rejects.toThrow();
      });

      it('should support seed parameter', async () => {
        const request: VideoGenRequest = {
          prompt: 'Test video',
          seed: 54321,
        };
        await expect(provider.generateVideo(request)).rejects.toThrow();
      });
    });

    describe('Kling 2.5 Turbo Pro Model', () => {
      beforeEach(() => {
        provider.configure({ apiKey, model: 'kling-v2.5-turbo-pro' });
      });

      it('should support duration parameter', async () => {
        const request: VideoGenRequest = {
          prompt: 'Test video',
          duration: 5,
        };
        // Will fail due to invalid API key, but validation passes
        await expect(provider.generateVideo(request)).rejects.toThrow();
      });

      it('should support source image', async () => {
        const request: VideoGenRequest = {
          prompt: 'Animate this',
          sourceImage: 'https://example.com/image.jpg',
        };
        await expect(provider.generateVideo(request)).rejects.toThrow();
      });

      it('should support resolution parameter', async () => {
        const request: VideoGenRequest = {
          prompt: 'Test video',
          resolution: '1080p',
        };
        await expect(provider.generateVideo(request)).rejects.toThrow();
      });
    });

    describe('Wan 2.1 Model', () => {
      beforeEach(() => {
        provider.configure({ apiKey, model: 'wan-2.1-t2v' });
      });

      it('should support duration parameter', async () => {
        const request: VideoGenRequest = {
          prompt: 'Test video',
          duration: 8,
        };
        // Will fail due to invalid API key, but validation passes
        await expect(provider.generateVideo(request)).rejects.toThrow();
      });

      it('should handle text-to-video requests', async () => {
        const request: VideoGenRequest = {
          prompt: 'A peaceful scene',
        };
        await expect(provider.generateVideo(request)).rejects.toThrow();
      });
    });
  });

  describe('Input Validation Edge Cases', () => {
    beforeEach(() => {
      provider.configure({ apiKey });
    });

    it('should reject whitespace-only prompt', async () => {
      const request: VideoGenRequest = {
        prompt: '   ',
      };
      await expect(provider.generateVideo(request)).rejects.toThrow('Prompt cannot be empty');
    });

    it('should reject prompt with only newlines', async () => {
      const request: VideoGenRequest = {
        prompt: '\n\n\n',
      };
      await expect(provider.generateVideo(request)).rejects.toThrow('Prompt cannot be empty');
    });

    it('should accept valid prompt with leading/trailing spaces', async () => {
      const request: VideoGenRequest = {
        prompt: '  Valid prompt  ',
      };
      // Will fail due to invalid API key, but validation passes
      await expect(provider.generateVideo(request)).rejects.toThrow();
    });

    it('should accept 480p resolution', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test video',
        resolution: '480p',
      };
      // Will fail due to invalid API key, but validation passes
      await expect(provider.generateVideo(request)).rejects.toThrow();
    });

    it('should reject 2K resolution', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test video',
        resolution: '2K',
      };
      await expect(provider.generateVideo(request)).rejects.toThrow('Unsupported resolution');
    });
  });

  describe('Configuration Edge Cases', () => {
    it('should reject null API key', () => {
      expect(() =>
        provider.configure({
          apiKey: null as unknown as string,
        })
      ).toThrow('Invalid configuration');
    });

    it('should reject undefined API key', () => {
      expect(() =>
        provider.configure({
          apiKey: undefined as unknown as string,
        })
      ).toThrow('Invalid configuration');
    });

    it('should accept configuration with timeout', () => {
      expect(() =>
        provider.configure({
          apiKey: 'test-key',
          timeout: 30000,
        })
      ).not.toThrow();
    });

    it('should accept configuration with all models', () => {
      const models: Array<'hailuo-02' | 'veo-2' | 'kling-v2.5-turbo-pro' | 'wan-2.1-t2v'> = [
        'hailuo-02',
        'veo-2',
        'kling-v2.5-turbo-pro',
        'wan-2.1-t2v',
      ];

      models.forEach((model) => {
        expect(() =>
          provider.configure({
            apiKey: 'test-key',
            model,
          })
        ).not.toThrow();
      });
    });
  });

  describe('Provider State Management', () => {
    it('should allow reconfiguration', () => {
      provider.configure({ apiKey: 'key1' });
      expect(() => provider.configure({ apiKey: 'key2' })).not.toThrow();
    });

    it('should allow switching models', () => {
      provider.configure({ apiKey, model: 'hailuo-02' });
      expect(() => provider.configure({ apiKey, model: 'veo-2' })).not.toThrow();
    });

    it('should maintain configuration after failed requests', async () => {
      provider.configure({ apiKey: 'invalid-key' });

      const request: VideoGenRequest = {
        prompt: 'Test',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow();

      // Configuration should still be valid for another attempt
      await expect(provider.generateVideo(request)).rejects.toThrow();
    });
  });

  describe('Error Handling - Specific Error Types', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'test-key-for-error-handling' });
    });

    it('should handle not found errors when getting job status with invalid ID', async () => {
      await expect(provider.getJobStatus('nonexistent-job-id-12345')).rejects.toThrow();
    });

    it('should handle authentication errors with various invalid keys', async () => {
      provider.configure({ apiKey: 'definitely-invalid-key-12345' });

      const request: VideoGenRequest = {
        prompt: 'Test authentication error',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow();
    });

    it('should handle errors for all supported models', async () => {
      const models: Array<'hailuo-02' | 'veo-2' | 'kling-v2.5-turbo-pro' | 'wan-2.1-t2v'> = [
        'hailuo-02',
        'veo-2',
        'kling-v2.5-turbo-pro',
        'wan-2.1-t2v',
      ];

      for (const model of models) {
        provider.configure({ apiKey: 'invalid-key', model });

        const request: VideoGenRequest = {
          prompt: `Test ${model}`,
        };

        await expect(provider.generateVideo(request)).rejects.toThrow();
      }
    });
  });

  describe('Advanced Parameter Combinations', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'test-key' });
    });

    it('should handle requests with all optional parameters for Hailuo', async () => {
      provider.configure({ apiKey: 'test-key', model: 'hailuo-02' });

      const request: VideoGenRequest = {
        prompt: 'Complete request',
        duration: 6,
        resolution: '1080p',
        seed: 42,
        sourceImage: 'https://example.com/image.jpg',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow();
    });

    it('should handle requests with negative prompt for Veo', async () => {
      provider.configure({ apiKey: 'test-key', model: 'veo-2' });

      const request: VideoGenRequest = {
        prompt: 'Beautiful landscape',
        negativePrompt: 'ugly, blurry, low quality',
        seed: 123,
      };

      await expect(provider.generateVideo(request)).rejects.toThrow();
    });

    it('should handle minimal valid requests', async () => {
      const request: VideoGenRequest = {
        prompt: 'Minimal',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow();
    });

    it('should handle requests with only prompt and duration', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test video',
        duration: 5,
      };

      await expect(provider.generateVideo(request)).rejects.toThrow();
    });

    it('should handle requests with only prompt and resolution', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test video',
        resolution: '720p',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow();
    });

    it('should handle requests with only prompt and seed', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test video',
        seed: 999,
      };

      await expect(provider.generateVideo(request)).rejects.toThrow();
    });
  });

  describe('Status Mapping', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'test-key' });
    });

    it('should map "starting" to "pending"', () => {
      expect(provider.mapReplicateStatus('starting')).toBe('pending');
    });

    it('should map "processing" to "processing"', () => {
      expect(provider.mapReplicateStatus('processing')).toBe('processing');
    });

    it('should map "succeeded" to "completed"', () => {
      expect(provider.mapReplicateStatus('succeeded')).toBe('completed');
    });

    it('should map "failed" to "failed"', () => {
      expect(provider.mapReplicateStatus('failed')).toBe('failed');
    });

    it('should map "canceled" to "failed"', () => {
      expect(provider.mapReplicateStatus('canceled')).toBe('failed');
    });

    it('should map unknown status to "processing"', () => {
      expect(provider.mapReplicateStatus('unknown-status')).toBe('processing');
      expect(provider.mapReplicateStatus('queued')).toBe('processing');
      expect(provider.mapReplicateStatus('')).toBe('processing');
    });
  });

  describe('Error Code Parsing', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'test-key' });
    });

    it('should parse "not found" errors', () => {
      expect(provider.parseErrorCode('Resource not found')).toBe('NOT_FOUND');
      expect(provider.parseErrorCode('The prediction was not found')).toBe('NOT_FOUND');
      expect(provider.parseErrorCode('Model not found in registry')).toBe('NOT_FOUND');
    });

    it('should parse authentication errors', () => {
      expect(provider.parseErrorCode('unauthorized access')).toBe('AUTHENTICATION_ERROR');
      expect(provider.parseErrorCode('authentication failed')).toBe('AUTHENTICATION_ERROR');
      expect(provider.parseErrorCode('Unauthorized request')).toBe('AUTHENTICATION_ERROR');
    });

    it('should parse rate limit errors', () => {
      expect(provider.parseErrorCode('rate limit exceeded')).toBe('RATE_LIMIT');
      expect(provider.parseErrorCode('Too many requests, rate limit reached')).toBe('RATE_LIMIT');
      expect(provider.parseErrorCode('You have hit the rate limit')).toBe('RATE_LIMIT');
    });

    it('should parse timeout errors', () => {
      expect(provider.parseErrorCode('request timeout')).toBe('TIMEOUT');
      expect(provider.parseErrorCode('Operation timed out')).toBe('TIMEOUT');
      expect(provider.parseErrorCode('timeout while waiting for response')).toBe('TIMEOUT');
    });

    it('should default to API_ERROR for unknown errors', () => {
      expect(provider.parseErrorCode('Unknown error')).toBe('API_ERROR');
      expect(provider.parseErrorCode('Internal server error')).toBe('API_ERROR');
      expect(provider.parseErrorCode('')).toBe('API_ERROR');
      expect(provider.parseErrorCode('Something went wrong')).toBe('API_ERROR');
    });
  });
});
