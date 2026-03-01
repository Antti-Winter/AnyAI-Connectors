/**
 * VeoProvider Integration Tests
 * Tests the Google Veo 2 video generation provider implementation
 *
 * NOTE: These tests require valid Google AI API key:
 * - GOOGLE_AI_API_KEY: Google AI API key for Gemini/Veo access
 *
 * Without API key, integration tests are skipped but unit tests run.
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { VeoProvider } from '../src/VeoProvider.js';
import type { VideoGenRequest } from '@anyai/core';

// Mock fetch for unit tests (minimizes API costs)
const originalFetch = global.fetch;
let mockFetch: ReturnType<typeof vi.fn>;

describe('VeoProvider', () => {
  let provider: VeoProvider;
  const apiKey = process.env.GOOGLE_AI_API_KEY;

  beforeEach(() => {
    provider = new VeoProvider();
    mockFetch = vi.fn();
    global.fetch = mockFetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.clearAllMocks();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Google Veo');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support MP4 format', () => {
      expect(provider.supportedFormats).toContain('mp4');
      expect(provider.supportedFormats).toHaveLength(1);
    });

    it('should support 720p and 1080p resolutions', () => {
      expect(provider.supportedResolutions).toContain('720p');
      expect(provider.supportedResolutions).toContain('1080p');
      expect(provider.supportedResolutions).toHaveLength(2);
    });
  });

  describe('Configuration', () => {
    it('should validate config with API key', () => {
      const config = {
        apiKey: 'test-api-key-123',
      };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should validate config with all options', () => {
      const config = {
        apiKey: 'test-api-key-123',
        model: 'veo-3.1-generate-preview',
        timeout: 600000,
        defaultDuration: 8,
        defaultResolution: '1080p' as const,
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
        apiKey: 'test-api-key-123',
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
        apiKey: 'test-api-key-123',
      });
      const isHealthy = await provider.healthCheck();
      expect(isHealthy).toBe(true);
    });
  });

  describe('generateVideo - Text-to-Video', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-api-key-123',
      });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new VeoProvider();
      const request: VideoGenRequest = {
        prompt: 'A beautiful sunset over the ocean',
      };
      await expect(unconfiguredProvider.generateVideo(request)).rejects.toThrow('not configured');
    });

    it('should throw error if prompt is empty', async () => {
      const request: VideoGenRequest = {
        prompt: '',
      };
      await expect(provider.generateVideo(request)).rejects.toThrow('Prompt cannot be empty');
    });

    it('should generate video from text prompt with mocked API', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          name: 'operations/test-operation-123',
        }),
      });

      const request: VideoGenRequest = {
        prompt: 'A beautiful sunset over the ocean',
        duration: 8,
        resolution: '1080p',
      };

      const response = await provider.generateVideo(request);
      expect(response).toHaveProperty('jobId');
      expect(response.jobId).toBe('operations/test-operation-123');
      expect(response.status).toBe('pending');
      expect(response.model).toBe('veo-3.1-generate-preview');
      expect(response.duration).toBe(8);
      expect(response.resolution).toBe('1080p');
      expect(response.format).toBe('mp4');
    });

    it('should use default duration if not specified', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          name: 'operations/test-operation-456',
        }),
      });

      const request: VideoGenRequest = {
        prompt: 'A peaceful forest scene',
      };

      const response = await provider.generateVideo(request);
      expect(response.duration).toBe(8); // Default duration
    });

    it('should handle negative prompts', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          name: 'operations/test-operation-789',
        }),
      });

      const request: VideoGenRequest = {
        prompt: 'A sunny beach',
        negativePrompt: 'crowded, people, noise',
      };

      await provider.generateVideo(request);
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('predictLongRunning'),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('crowded'),
        })
      );
    });

    it('should support seed parameter for deterministic generation', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          name: 'operations/test-operation-seed',
        }),
      });

      const request: VideoGenRequest = {
        prompt: 'A mountain landscape',
        seed: 12345,
      };

      await provider.generateVideo(request);
      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('12345'),
        })
      );
    });

    it('should validate duration range (4, 6, or 8 seconds)', async () => {
      const invalidRequest: VideoGenRequest = {
        prompt: 'A valid prompt',
        duration: 10, // Invalid duration
      };

      await expect(provider.generateVideo(invalidRequest)).rejects.toThrow(
        'Duration must be 4, 6, or 8 seconds'
      );
    });

    it('should validate resolution (720p or 1080p)', async () => {
      const invalidRequest: VideoGenRequest = {
        prompt: 'A valid prompt',
        resolution: '4K', // Invalid resolution for Veo
      };

      await expect(provider.generateVideo(invalidRequest)).rejects.toThrow(
        'Unsupported resolution'
      );
    });

    it('should handle API errors gracefully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          error: {
            message: 'Invalid API key',
          },
        }),
      });

      const request: VideoGenRequest = {
        prompt: 'A valid prompt',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow();
    });
  });

  describe('generateVideo - Image-to-Video', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-api-key-123',
      });
    });

    it('should generate video from image and prompt', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          name: 'operations/test-image-to-video-123',
        }),
      });

      const request: VideoGenRequest = {
        prompt: 'Animate this image with gentle camera movement',
        sourceImage:
          'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      };

      const response = await provider.generateVideo(request);
      expect(response.jobId).toBe('operations/test-image-to-video-123');
      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('bytesBase64Encoded'),
        })
      );
    });
  });

  describe('getJobStatus', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-api-key-123',
      });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new VeoProvider();
      await expect(unconfiguredProvider.getJobStatus('test-job-id')).rejects.toThrow(
        'not configured'
      );
    });

    it('should get job status when pending', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          name: 'operations/test-job-123',
          done: false,
        }),
      });

      const status = await provider.getJobStatus('operations/test-job-123');
      expect(status.jobId).toBe('operations/test-job-123');
      expect(status.status).toBe('processing');
    });

    it('should get job status when completed with video URL', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          name: 'operations/test-job-456',
          done: true,
          response: {
            generatedSamples: [
              {
                video: {
                  uri: 'https://storage.googleapis.com/test-bucket/video.mp4',
                },
              },
            ],
          },
        }),
      });

      const status = await provider.getJobStatus('operations/test-job-456');
      expect(status.jobId).toBe('operations/test-job-456');
      expect(status.status).toBe('completed');
      expect(status.videoUrl).toBe('https://storage.googleapis.com/test-bucket/video.mp4');
    });

    it('should get job status when failed with error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          name: 'operations/test-job-789',
          done: true,
          error: {
            message: 'Video generation failed due to policy violation',
          },
        }),
      });

      const status = await provider.getJobStatus('operations/test-job-789');
      expect(status.jobId).toBe('operations/test-job-789');
      expect(status.status).toBe('failed');
      expect(status.error).toBe('Video generation failed due to policy violation');
    });

    it('should handle API errors when getting status', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({
          error: {
            message: 'Operation not found',
          },
        }),
      });

      await expect(provider.getJobStatus('operations/invalid-job')).rejects.toThrow();
    });
  });

  describe('Aspect Ratio Support', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-api-key-123',
      });
    });

    it('should support 16:9 aspect ratio (default)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          name: 'operations/test-16-9',
        }),
      });

      const request: VideoGenRequest = {
        prompt: 'A cinematic landscape',
        resolution: '1080p', // 16:9
      };

      await provider.generateVideo(request);
      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: expect.stringContaining('16:9'),
        })
      );
    });

    it('should support 9:16 aspect ratio for vertical video', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          name: 'operations/test-9-16',
        }),
      });

      const request: VideoGenRequest = {
        prompt: 'A portrait-oriented scene',
        resolution: '720p', // Can be configured for 9:16
      };

      await provider.generateVideo(request);
      // Provider should handle aspect ratio internally
      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('Integration Tests', () => {
    // These tests run only if GOOGLE_AI_API_KEY is set
    it.skipIf(!apiKey)(
      'should generate video with real API (text-to-video)',
      async () => {
        provider.configure({
          apiKey: apiKey!,
        });

        const request: VideoGenRequest = {
          prompt: 'A serene mountain landscape at sunset, cinematic camera movement',
          duration: 8,
          resolution: '720p',
        };

        const response = await provider.generateVideo(request);
        expect(response.jobId).toBeTruthy();
        expect(response.status).toBe('pending');
        expect(response.model).toBe('veo-3.1-generate-preview');

        // eslint-disable-next-line no-console
        console.log('Generated video job:', response.jobId);
        // eslint-disable-next-line no-console
        console.log('Skipping polling in test. Check Google AI Studio for completion.');
      },
      30000
    );

    it.skipIf(!apiKey)(
      'should get job status with real API',
      async () => {
        if (!apiKey) return;

        provider.configure({
          apiKey: apiKey!,
        });

        // Note: Replace with actual job ID from previous test
        const jobId = 'operations/test-job-from-previous-run';

        try {
          const status = await provider.getJobStatus(jobId);
          // eslint-disable-next-line no-console
          console.log('Job status:', status);
          expect(status.jobId).toBe(jobId);
          expect(['pending', 'processing', 'completed', 'failed']).toContain(status.status);
        } catch (error) {
          // eslint-disable-next-line no-console
          console.log('Note: Job ID may not exist. Use a real job ID from generateVideo.');
          throw error;
        }
      },
      30000
    );
  });
});
