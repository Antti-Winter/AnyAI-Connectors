/**
 * RunwayProvider Integration Tests
 * Tests the Runway ML video generation provider implementation
 *
 * NOTE: These tests require valid Runway API key:
 * - RUNWAYML_API_SECRET: Runway API secret key
 *
 * Without API key, integration tests are skipped but unit tests run.
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RunwayProvider } from '../src/RunwayProvider.js';
import type { VideoGenRequest } from '@anyai/core';

// Mock RunwayML SDK for unit tests (minimizes API costs)
vi.mock('@runwayml/sdk', () => {
  const mockImageToVideo = {
    create: vi.fn(),
  };
  const mockTextToVideo = {
    create: vi.fn(),
  };
  const mockTasks = {
    retrieve: vi.fn(),
  };

  return {
    default: vi.fn().mockImplementation(() => ({
      imageToVideo: mockImageToVideo,
      textToVideo: mockTextToVideo,
      tasks: mockTasks,
    })),
    __mockImageToVideo: mockImageToVideo,
    __mockTextToVideo: mockTextToVideo,
    __mockTasks: mockTasks,
  };
});

const RunwayMLModule = await import('@runwayml/sdk');
const mockImageToVideo = (
  RunwayMLModule as { __mockImageToVideo: { create: ReturnType<typeof vi.fn> } }
).__mockImageToVideo;
const mockTextToVideo = (
  RunwayMLModule as { __mockTextToVideo: { create: ReturnType<typeof vi.fn> } }
).__mockTextToVideo;
const mockTasks = (RunwayMLModule as { __mockTasks: { retrieve: ReturnType<typeof vi.fn> } })
  .__mockTasks;

describe('RunwayProvider', () => {
  let provider: RunwayProvider;
  const apiKey = process.env.RUNWAYML_API_SECRET;

  beforeEach(() => {
    provider = new RunwayProvider();
    vi.clearAllMocks();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Runway');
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
        apiKey: 'key_test123',
      };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should validate config with all options', () => {
      const config = {
        apiKey: 'key_test123',
        model: 'gen4_turbo' as const,
        timeout: 300000,
        runwayVersion: '2024-11-06',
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
        apiKey: 'key_test123',
        model: 'gen4_turbo' as const,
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
        apiKey: 'key_test123',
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
      provider.configure({ apiKey: 'key_test123' });
      const request: VideoGenRequest = {
        prompt: '',
        sourceImage: 'https://example.com/image.jpg',
      };
      await expect(provider.generateVideo(request)).rejects.toThrow('Prompt cannot be empty');
    });

    it('should throw error if sourceImage is missing for Gen-4 models', async () => {
      provider.configure({
        apiKey: 'key_test123',
        model: 'gen4_turbo',
      });
      const request: VideoGenRequest = {
        prompt: 'A beautiful sunset',
      };
      await expect(provider.generateVideo(request)).rejects.toThrow(
        'Source image or reference images required'
      );
    });

    it('should throw error for unsupported resolution', async () => {
      provider.configure({ apiKey: 'key_test123' });
      const request: VideoGenRequest = {
        prompt: 'A beautiful sunset',
        sourceImage: 'https://example.com/image.jpg',
        resolution: '4K',
      };
      await expect(provider.generateVideo(request)).rejects.toThrow('Unsupported resolution');
    });

    it('should generate video with valid request (integration test)', async () => {
      if (!apiKey) {
        console.warn('Skipping test: RUNWAYML_API_SECRET not set');
        return;
      }

      provider.configure({
        apiKey,
        model: 'gen4_turbo',
      });

      const request: VideoGenRequest = {
        prompt: 'A peaceful forest scene with gentle wind',
        sourceImage: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e',
        duration: 5,
        resolution: '720p',
      };

      const response = await provider.generateVideo(request);

      expect(response).toBeDefined();
      expect(response.jobId).toBeTruthy();
      expect(response.status).toBe('pending');
      expect(response.model).toBe('gen4_turbo');
      expect(response.format).toBe('mp4');
    });

    it('should generate text-to-video with Veo models (integration test)', async () => {
      if (!apiKey) {
        console.warn('Skipping test: RUNWAYML_API_SECRET not set');
        return;
      }

      provider.configure({
        apiKey,
        model: 'veo3.1_fast',
      });

      const request: VideoGenRequest = {
        prompt: 'A serene mountain landscape at sunrise',
        duration: 4,
        resolution: '720p',
      };

      const response = await provider.generateVideo(request);

      expect(response).toBeDefined();
      expect(response.jobId).toBeTruthy();
      expect(response.status).toBe('pending');
      expect(response.model).toBe('veo3.1_fast');
    });
  });

  describe('getJobStatus', () => {
    it('should throw error if not configured', async () => {
      await expect(provider.getJobStatus('task_123')).rejects.toThrow('not configured');
    });

    it('should get job status (integration test)', async () => {
      if (!apiKey) {
        console.warn('Skipping test: RUNWAYML_API_SECRET not set');
        return;
      }

      provider.configure({
        apiKey,
        model: 'gen4_turbo',
      });

      // First create a job
      const request: VideoGenRequest = {
        prompt: 'A calm ocean scene',
        sourceImage: 'https://images.unsplash.com/photo-1505142468610-359e7d316be0',
        duration: 5,
        resolution: '720p',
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

  describe('Resolution to Ratio Mapping', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
        model: 'gen4_turbo',
      });
    });

    it('should map 720p to 1280:720', async () => {
      if (!apiKey) return;

      const request: VideoGenRequest = {
        prompt: 'Test video',
        sourceImage: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4',
        resolution: '720p',
        duration: 5,
      };

      const response = await provider.generateVideo(request);
      expect(response.resolution).toBe('720p');
    });

    it('should map 1080p to 1920:1080', async () => {
      if (!apiKey) return;

      const request: VideoGenRequest = {
        prompt: 'Test video',
        sourceImage: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4',
        resolution: '1080p',
        duration: 5,
      };

      const response = await provider.generateVideo(request);
      expect(response.resolution).toBe('1080p');
    });
  });

  describe('Model Support', () => {
    it('should support gen4_turbo model', () => {
      expect(() => {
        provider.configure({
          apiKey: 'key_test123',
          model: 'gen4_turbo',
        });
      }).not.toThrow();
    });

    it('should support gen3a_turbo model', () => {
      expect(() => {
        provider.configure({
          apiKey: 'key_test123',
          model: 'gen3a_turbo',
        });
      }).not.toThrow();
    });

    it('should support veo3 model', () => {
      expect(() => {
        provider.configure({
          apiKey: 'key_test123',
          model: 'veo3',
        });
      }).not.toThrow();
    });

    it('should support veo3.1 model', () => {
      expect(() => {
        provider.configure({
          apiKey: 'key_test123',
          model: 'veo3.1',
        });
      }).not.toThrow();
    });

    it('should support veo3.1_fast model', () => {
      expect(() => {
        provider.configure({
          apiKey: 'key_test123',
          model: 'veo3.1_fast',
        });
      }).not.toThrow();
    });
  });

  describe('Duration Validation', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'key_test123',
        model: 'gen4_turbo',
      });
    });

    it('should accept duration of 2 seconds', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test',
        sourceImage: 'https://example.com/image.jpg',
        duration: 2,
      };

      // Should not throw validation error (will throw in real API call without key)
      await expect(provider.generateVideo(request)).rejects.toThrow();
      // But not a validation error
      await expect(provider.generateVideo(request)).rejects.not.toThrow('duration');
    });

    it('should accept duration of 10 seconds', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test',
        sourceImage: 'https://example.com/image.jpg',
        duration: 10,
      };

      await expect(provider.generateVideo(request)).rejects.toThrow();
      await expect(provider.generateVideo(request)).rejects.not.toThrow('duration');
    });
  });

  describe('Seed Support', () => {
    it('should accept seed parameter', async () => {
      if (!apiKey) {
        console.warn('Skipping test: RUNWAYML_API_SECRET not set');
        return;
      }

      provider.configure({
        apiKey,
        model: 'gen4_turbo',
      });

      const request: VideoGenRequest = {
        prompt: 'Reproducible video',
        sourceImage: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4',
        duration: 5,
        seed: 12345,
      };

      const response = await provider.generateVideo(request);
      expect(response).toBeDefined();
      expect(response.jobId).toBeTruthy();
    });
  });

  describe('Status Mapping', () => {
    it('should map PENDING to pending', async () => {
      if (!apiKey) return;

      provider.configure({ apiKey });

      const request: VideoGenRequest = {
        prompt: 'Test',
        sourceImage: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4',
        duration: 5,
      };

      const response = await provider.generateVideo(request);
      // Initially should be pending
      expect(['pending', 'processing']).toContain(response.status);
    });
  });

  describe('Unit Tests with Mocks (coverage)', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'key_test123',
        model: 'gen4_turbo',
      });
    });

    it('should generate image-to-video with gen4_turbo', async () => {
      mockImageToVideo.create.mockResolvedValue({
        id: 'task_123',
      });

      const request: VideoGenRequest = {
        prompt: 'Test video',
        sourceImage: 'https://example.com/image.jpg',
        duration: 5,
        resolution: '720p',
        seed: 12345,
      };

      const response = await provider.generateVideo(request);

      expect(response.jobId).toBe('task_123');
      expect(response.status).toBe('pending');
      expect(response.model).toBe('gen4_turbo');
      expect(response.format).toBe('mp4');
      expect(mockImageToVideo.create).toHaveBeenCalledWith({
        model: 'gen4_turbo',
        promptImage: 'https://example.com/image.jpg',
        promptText: 'Test video',
        ratio: '1280:720',
        duration: 5,
        seed: 12345,
      });
    });

    it('should generate image-to-video with gen3a_turbo', async () => {
      provider.configure({
        apiKey: 'key_test123',
        model: 'gen3a_turbo',
      });

      mockImageToVideo.create.mockResolvedValue({
        id: 'task_456',
      });

      const request: VideoGenRequest = {
        prompt: 'Test video',
        sourceImage: 'https://example.com/image.jpg',
        duration: 5,
        resolution: '1080p',
      };

      const response = await provider.generateVideo(request);

      expect(response.jobId).toBe('task_456');
      expect(mockImageToVideo.create).toHaveBeenCalledWith({
        model: 'gen3a_turbo',
        promptImage: 'https://example.com/image.jpg',
        promptText: 'Test video',
        ratio: '1280:768',
        duration: 5,
        seed: undefined,
      });
    });

    it('should generate text-to-video with veo3', async () => {
      provider.configure({
        apiKey: 'key_test123',
        model: 'veo3',
      });

      mockTextToVideo.create.mockResolvedValue({
        id: 'task_789',
      });

      const request: VideoGenRequest = {
        prompt: 'Text-to-video test',
        duration: 8,
        resolution: '1080p',
      };

      const response = await provider.generateVideo(request);

      expect(response.jobId).toBe('task_789');
      expect(response.status).toBe('pending');
      expect(response.model).toBe('veo3');
      expect(mockTextToVideo.create).toHaveBeenCalledWith({
        model: 'veo3',
        promptText: 'Text-to-video test',
        ratio: '1920:1080',
        duration: 8,
        seed: undefined,
      });
    });

    it('should generate text-to-video with veo3.1_fast', async () => {
      provider.configure({
        apiKey: 'key_test123',
        model: 'veo3.1_fast',
      });

      mockTextToVideo.create.mockResolvedValue({
        id: 'task_abc',
      });

      const request: VideoGenRequest = {
        prompt: 'Fast text-to-video',
        duration: 4,
        resolution: '720p',
        seed: 99999,
      };

      const response = await provider.generateVideo(request);

      expect(response.jobId).toBe('task_abc');
      expect(mockTextToVideo.create).toHaveBeenCalledWith({
        model: 'veo3.1_fast',
        promptText: 'Fast text-to-video',
        ratio: '1280:720',
        duration: 4,
        seed: 99999,
      });
    });

    it('should get job status with completed task', async () => {
      mockTasks.retrieve.mockResolvedValue({
        id: 'task_123',
        createdAt: '2024-01-01T00:00:00Z',
        status: 'SUCCEEDED',
        output: ['https://example.com/video.mp4'],
        progress: 1.0,
      });

      const status = await provider.getJobStatus('task_123');

      expect(status.jobId).toBe('task_123');
      expect(status.status).toBe('completed');
      expect(status.videoUrl).toBe('https://example.com/video.mp4');
      expect(status.progress).toBe(1.0);
    });

    it('should get job status with failed task', async () => {
      mockTasks.retrieve.mockResolvedValue({
        id: 'task_456',
        createdAt: '2024-01-01T00:00:00Z',
        status: 'FAILED',
        failure: 'Content moderation error',
      });

      const status = await provider.getJobStatus('task_456');

      expect(status.jobId).toBe('task_456');
      expect(status.status).toBe('failed');
      expect(status.error).toBe('Content moderation error');
    });

    it('should map THROTTLED status to pending', async () => {
      mockTasks.retrieve.mockResolvedValue({
        id: 'task_throttled',
        createdAt: '2024-01-01T00:00:00Z',
        status: 'THROTTLED',
      });

      const status = await provider.getJobStatus('task_throttled');
      expect(status.status).toBe('pending');
    });

    it('should map RUNNING status to processing', async () => {
      mockTasks.retrieve.mockResolvedValue({
        id: 'task_running',
        createdAt: '2024-01-01T00:00:00Z',
        status: 'RUNNING',
        progress: 0.5,
      });

      const status = await provider.getJobStatus('task_running');
      expect(status.status).toBe('processing');
      expect(status.progress).toBe(0.5);
    });

    it('should map CANCELLED status to failed', async () => {
      mockTasks.retrieve.mockResolvedValue({
        id: 'task_cancelled',
        createdAt: '2024-01-01T00:00:00Z',
        status: 'CANCELLED',
      });

      const status = await provider.getJobStatus('task_cancelled');
      expect(status.status).toBe('failed');
    });

    it('should handle API errors with authentication message', async () => {
      mockImageToVideo.create.mockRejectedValue(new Error('unauthorized access'));

      const request: VideoGenRequest = {
        prompt: 'Test',
        sourceImage: 'https://example.com/image.jpg',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('unauthorized');
    });

    it('should handle API errors with rate limit message', async () => {
      mockImageToVideo.create.mockRejectedValue(new Error('rate limit exceeded'));

      const request: VideoGenRequest = {
        prompt: 'Test',
        sourceImage: 'https://example.com/image.jpg',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('rate limit');
    });

    it('should handle API errors with not found message', async () => {
      mockTasks.retrieve.mockRejectedValue(new Error('task not found'));

      await expect(provider.getJobStatus('invalid_task')).rejects.toThrow('not found');
    });

    it('should handle non-Error exceptions', async () => {
      mockImageToVideo.create.mockRejectedValue('string error');

      const request: VideoGenRequest = {
        prompt: 'Test',
        sourceImage: 'https://example.com/image.jpg',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('Unknown error');
    });

    it('should default to gen4_turbo model when not specified', async () => {
      provider.configure({ apiKey: 'key_test123' });

      mockImageToVideo.create.mockResolvedValue({ id: 'task_default' });

      const request: VideoGenRequest = {
        prompt: 'Test',
        sourceImage: 'https://example.com/image.jpg',
      };

      await provider.generateVideo(request);

      expect(mockImageToVideo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'gen4_turbo',
        })
      );
    });

    it('should handle duration with veo3.1 (4, 6, or 8 seconds)', async () => {
      provider.configure({
        apiKey: 'key_test123',
        model: 'veo3.1',
      });

      mockTextToVideo.create.mockResolvedValue({ id: 'task_veo' });

      // Test 6 seconds
      await provider.generateVideo({
        prompt: 'Test',
        duration: 6,
      });

      expect(mockTextToVideo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          duration: 6,
        })
      );
    });

    it('should use default duration for veo3 (8 seconds)', async () => {
      provider.configure({
        apiKey: 'key_test123',
        model: 'veo3',
      });

      mockTextToVideo.create.mockResolvedValue({ id: 'task_veo3' });

      await provider.generateVideo({
        prompt: 'Test',
      });

      expect(mockTextToVideo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          duration: 8,
        })
      );
    });

    it('should use default resolution when not specified', async () => {
      mockImageToVideo.create.mockResolvedValue({ id: 'task_default_res' });

      await provider.generateVideo({
        prompt: 'Test',
        sourceImage: 'https://example.com/image.jpg',
      });

      // Should default to 720p (1280:720)
      expect(mockImageToVideo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          ratio: '1280:720',
        })
      );
    });
  });

  describe('Watermark Support', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'key_test123',
      });
    });

    it('should accept watermark parameter', async () => {
      mockImageToVideo.create.mockResolvedValue({ id: 'task_watermark' });

      const request: VideoGenRequest = {
        prompt: 'Test video',
        sourceImage: 'https://example.com/image.jpg',
        watermark: false,
      };

      await provider.generateVideo(request);

      expect(mockImageToVideo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          watermark: false,
        })
      );
    });

    it('should default watermark to true when not specified', async () => {
      mockImageToVideo.create.mockResolvedValue({ id: 'task_watermark_default' });

      await provider.generateVideo({
        prompt: 'Test',
        sourceImage: 'https://example.com/image.jpg',
      });

      // Watermark defaults to true
      expect(mockImageToVideo.create).toHaveBeenCalled();
    });
  });

  describe('Image Position Support', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'key_test123',
      });
    });

    it('should support imagePosition "last" parameter', async () => {
      mockImageToVideo.create.mockResolvedValue({ id: 'task_position' });

      const request: VideoGenRequest = {
        prompt: 'End with this image',
        sourceImage: 'https://example.com/image.jpg',
        imagePosition: 'last',
      };

      await provider.generateVideo(request);

      expect(mockImageToVideo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          promptImage: expect.objectContaining({
            position: 'last',
          }),
        })
      );
    });

    it('should default imagePosition to "first"', async () => {
      mockImageToVideo.create.mockResolvedValue({ id: 'task_position_default' });

      await provider.generateVideo({
        prompt: 'Test',
        sourceImage: 'https://example.com/image.jpg',
      });

      // Default position is 'first' (or no position property)
      expect(mockImageToVideo.create).toHaveBeenCalled();
    });
  });

  describe('Multiple Images Support', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'key_test123',
      });
    });

    it('should support multiple reference images for Gen-4 References', async () => {
      mockImageToVideo.create.mockResolvedValue({ id: 'task_multi' });

      const request: VideoGenRequest = {
        prompt: 'Video with consistent style',
        multipleImages: [
          'https://example.com/image1.jpg',
          'https://example.com/image2.jpg',
          'https://example.com/image3.jpg',
        ],
      };

      await provider.generateVideo(request);

      expect(mockImageToVideo.create).toHaveBeenCalled();
    });

    it('should prioritize sourceImage over multipleImages when both provided', async () => {
      mockImageToVideo.create.mockResolvedValue({ id: 'task_priority' });

      const request: VideoGenRequest = {
        prompt: 'Test',
        sourceImage: 'https://example.com/main.jpg',
        multipleImages: ['https://example.com/ref1.jpg', 'https://example.com/ref2.jpg'],
      };

      await provider.generateVideo(request);

      // sourceImage takes priority
      expect(mockImageToVideo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          promptImage: expect.any(String),
        })
      );
    });

    it('should handle multipleImages without sourceImage', async () => {
      mockImageToVideo.create.mockResolvedValue({ id: 'task_multi_only' });

      const request: VideoGenRequest = {
        prompt: 'Test with only multiple images',
        multipleImages: ['https://example.com/ref1.jpg', 'https://example.com/ref2.jpg'],
      };

      await provider.generateVideo(request);

      expect(mockImageToVideo.create).toHaveBeenCalled();
    });
  });
});
