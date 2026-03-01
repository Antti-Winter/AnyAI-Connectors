/**
 * PikaProvider Integration Tests
 * Tests the Pika Labs video generation provider implementation
 *
 * NOTE: These tests require valid Pika API key:
 * - PIKA_API_KEY: Pika API Glue Bearer token
 *
 * Without API key, integration tests are skipped but unit tests run.
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PikaProvider } from '../src/PikaProvider.js';
import type { VideoGenRequest } from '@anyai/core';

// Mock axios for unit tests (minimizes API costs)
const mockPost = vi.fn();
const mockGet = vi.fn();

vi.mock('axios', () => {
  return {
    default: {
      create: vi.fn(() => ({
        post: mockPost,
        get: mockGet,
      })),
    },
  };
});

describe('PikaProvider', () => {
  let provider: PikaProvider;
  const apiKey = process.env.PIKA_API_KEY;

  beforeEach(() => {
    provider = new PikaProvider();
    vi.clearAllMocks();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Pika');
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
        apiKey: 'pk_test123',
      };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should validate config with all options', () => {
      const config = {
        apiKey: 'pk_test123',
        timeout: 300000,
        webhookUrl: 'https://example.com/webhook',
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
        apiKey: 'pk_test123',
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
        apiKey: 'pk_test123',
      });
      const isHealthy = await provider.healthCheck();
      expect(isHealthy).toBe(true);
    });
  });

  describe('generateVideo', () => {
    it('should throw error if not configured', async () => {
      const request: VideoGenRequest = {
        prompt: 'A beautiful sunset',
      };
      await expect(provider.generateVideo(request)).rejects.toThrow('not configured');
    });

    it('should throw error if prompt is empty', async () => {
      provider.configure({ apiKey: 'pk_test123' });
      const request: VideoGenRequest = {
        prompt: '',
      };
      await expect(provider.generateVideo(request)).rejects.toThrow('Prompt cannot be empty');
    });

    // REMOVED: 1080p is now supported in Pika 2.1+

    it('should throw error for duration > 10 seconds', async () => {
      provider.configure({ apiKey: 'pk_test123' });
      const request: VideoGenRequest = {
        prompt: 'A beautiful sunset',
        duration: 15,
      };
      await expect(provider.generateVideo(request)).rejects.toThrow('Duration must be');
    });

    it('should generate text-to-video with valid request (integration test)', async () => {
      if (!apiKey) {
        console.warn('Skipping test: PIKA_API_KEY not set');
        return;
      }

      provider.configure({
        apiKey,
      });

      const request: VideoGenRequest = {
        prompt: 'A peaceful forest scene with gentle wind',
        duration: 5,
        resolution: '720p',
      };

      const response = await provider.generateVideo(request);

      expect(response).toBeDefined();
      expect(response.jobId).toBeTruthy();
      expect(response.status).toBe('pending');
      expect(response.model).toBe('pika-2.2');
      expect(response.format).toBe('mp4');
    });

    it('should generate image-to-video with valid request (integration test)', async () => {
      if (!apiKey) {
        console.warn('Skipping test: PIKA_API_KEY not set');
        return;
      }

      provider.configure({
        apiKey,
      });

      const request: VideoGenRequest = {
        prompt: 'Camera slowly zooms into the mountain',
        sourceImage: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4',
        duration: 5,
        resolution: '720p',
      };

      const response = await provider.generateVideo(request);

      expect(response).toBeDefined();
      expect(response.jobId).toBeTruthy();
      expect(response.status).toBe('pending');
    });
  });

  describe('getJobStatus', () => {
    it('should throw error if not configured', async () => {
      await expect(provider.getJobStatus('job_123')).rejects.toThrow('not configured');
    });

    it('should get job status (integration test)', async () => {
      if (!apiKey) {
        console.warn('Skipping test: PIKA_API_KEY not set');
        return;
      }

      provider.configure({
        apiKey,
      });

      // First create a job
      const request: VideoGenRequest = {
        prompt: 'A calm ocean scene',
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

  describe('Camera Controls', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
      });
    });

    it('should support camera zoom', async () => {
      if (!apiKey) return;

      const request: VideoGenRequest = {
        prompt: 'Zoom into the city skyline',
        duration: 5,
      };

      const response = await provider.generateVideo(request);
      expect(response.jobId).toBeTruthy();
    });

    it('should support camera pan', async () => {
      if (!apiKey) return;

      const request: VideoGenRequest = {
        prompt: 'Pan across the mountain range',
        duration: 5,
      };

      const response = await provider.generateVideo(request);
      expect(response.jobId).toBeTruthy();
    });
  });

  describe('Seed Support', () => {
    it('should accept seed parameter', async () => {
      if (!apiKey) {
        console.warn('Skipping test: PIKA_API_KEY not set');
        return;
      }

      provider.configure({
        apiKey,
      });

      const request: VideoGenRequest = {
        prompt: 'Reproducible video',
        duration: 5,
        seed: 12345,
      };

      const response = await provider.generateVideo(request);
      expect(response).toBeDefined();
      expect(response.jobId).toBeTruthy();
    });
  });

  describe('Negative Prompt Support', () => {
    it('should accept negative prompt parameter', async () => {
      if (!apiKey) {
        console.warn('Skipping test: PIKA_API_KEY not set');
        return;
      }

      provider.configure({
        apiKey,
      });

      const request: VideoGenRequest = {
        prompt: 'A sunny beach',
        negativePrompt: 'people, crowds',
        duration: 5,
      };

      const response = await provider.generateVideo(request);
      expect(response).toBeDefined();
      expect(response.jobId).toBeTruthy();
    });
  });

  describe('Pikaframes Support', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'pk_test123',
      });
    });

    it('should generate video with multiple keyframes', async () => {
      mockPost.mockResolvedValue({
        data: {
          id: 'job_pikaframes',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'Smooth transition between frames',
        frames: ['https://example.com/frame1.jpg', 'https://example.com/frame2.jpg'],
        frameDurations: [5, 5],
      };

      const response = await provider.generateVideo(request);
      expect(response.jobId).toBe('job_pikaframes');
      expect(response.status).toBe('pending');
    });

    it('should validate frame count matches duration count', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test',
        frames: ['https://example.com/frame1.jpg'],
        frameDurations: [5, 5],
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('Frame count must match');
    });

    it('should validate maximum 2 frames', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test',
        frames: [
          'https://example.com/frame1.jpg',
          'https://example.com/frame2.jpg',
          'https://example.com/frame3.jpg',
        ],
        frameDurations: [5, 5, 5],
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('Maximum 2 frames');
    });

    it('should validate frame duration range (1-10s)', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test',
        frames: ['https://example.com/frame1.jpg', 'https://example.com/frame2.jpg'],
        frameDurations: [15, 5],
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('Frame duration must be');
    });

    it('should generate pikaframes with loop option', async () => {
      mockPost.mockResolvedValue({
        data: {
          id: 'job_loop',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'Looping animation',
        frames: ['https://example.com/frame1.jpg', 'https://example.com/frame2.jpg'],
        frameDurations: [5, 5],
        loop: true,
      };

      const response = await provider.generateVideo(request);
      expect(response.jobId).toBe('job_loop');
    });
  });

  describe('Pikaswaps Support', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'pk_test123',
      });
    });

    it('should generate video with object replacement (pikaswap)', async () => {
      mockPost.mockResolvedValue({
        data: {
          id: 'job_swap',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'Replace the car with a bicycle',
        sourceImage: 'https://example.com/video.mp4',
        swapPrompt: 'car',
      };

      const response = await provider.generateVideo(request);
      expect(response.jobId).toBe('job_swap');
    });

    it('should validate swapPrompt requires sourceImage', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test',
        swapPrompt: 'car',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('swapPrompt requires');
    });
  });

  describe('Pikaffects Support', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'pk_test123',
      });
    });

    it('should generate video with Inflate effect', async () => {
      mockPost.mockResolvedValue({
        data: {
          id: 'job_inflate',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'Balloon inflating',
        sourceImage: 'https://example.com/image.jpg',
        pikaffect: 'Inflate It',
      };

      const response = await provider.generateVideo(request);
      expect(response.jobId).toBe('job_inflate');
    });

    it('should generate video with Melt effect', async () => {
      mockPost.mockResolvedValue({
        data: {
          id: 'job_melt',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'Ice cream melting',
        sourceImage: 'https://example.com/image.jpg',
        pikaffect: 'Melt It',
      };

      const response = await provider.generateVideo(request);
      expect(response.jobId).toBe('job_melt');
    });

    it('should generate video with Explode effect', async () => {
      mockPost.mockResolvedValue({
        data: {
          id: 'job_explode',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'Fireworks exploding',
        sourceImage: 'https://example.com/image.jpg',
        pikaffect: 'Explode It',
      };

      const response = await provider.generateVideo(request);
      expect(response.jobId).toBe('job_explode');
    });

    it('should validate pikaffect requires sourceImage', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test',
        pikaffect: 'Inflate It',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('pikaffect requires');
    });
  });

  describe('1080p Resolution Support', () => {
    it('should support 1080p resolution', () => {
      expect(provider.supportedResolutions).toContain('1080p');
    });

    it('should accept 1080p in video generation', async () => {
      provider.configure({ apiKey: 'pk_test123' });

      mockPost.mockResolvedValue({
        data: {
          id: 'job_1080p',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'High quality video',
        resolution: '1080p',
      };

      const response = await provider.generateVideo(request);
      expect(response.jobId).toBe('job_1080p');
      expect(response.resolution).toBe('1080p');
    });
  });

  describe('Advanced Parameters', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'pk_test123',
      });
    });

    it('should accept guidanceScale parameter (5-25)', async () => {
      mockPost.mockResolvedValue({
        data: { id: 'job_guidance', status: 'pending' },
      });

      const request: VideoGenRequest = {
        prompt: 'Test',
        guidanceScale: 15,
      };

      const response = await provider.generateVideo(request);
      expect(response.jobId).toBe('job_guidance');
    });

    it('should validate guidanceScale range', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test',
        guidanceScale: 30,
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('guidanceScale must be');
    });

    it('should accept motion parameter (1-4)', async () => {
      mockPost.mockResolvedValue({
        data: { id: 'job_motion', status: 'pending' },
      });

      const request: VideoGenRequest = {
        prompt: 'Test',
        motion: 3,
      };

      const response = await provider.generateVideo(request);
      expect(response.jobId).toBe('job_motion');
    });

    it('should validate motion range', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test',
        motion: 5,
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('motion must be');
    });

    it('should accept ingredientsMode parameter', async () => {
      mockPost.mockResolvedValue({
        data: { id: 'job_ingredients', status: 'pending' },
      });

      const request: VideoGenRequest = {
        prompt: 'Test',
        ingredientsMode: 'precise',
      };

      const response = await provider.generateVideo(request);
      expect(response.jobId).toBe('job_ingredients');
    });

    it('should validate ingredientsMode values', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test',
        ingredientsMode: 'invalid',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('ingredientsMode must be');
    });
  });

  describe('Unit Tests with Mocks (coverage)', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'pk_test123',
      });
    });

    it('should generate text-to-video with mocked API', async () => {
      mockPost.mockResolvedValue({
        data: {
          id: 'job_123',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'Test video',
        duration: 5,
        resolution: '720p',
      };

      const response = await provider.generateVideo(request);

      expect(response.jobId).toBe('job_123');
      expect(response.status).toBe('pending');
      expect(response.model).toBe('pika-2.2');
      expect(response.format).toBe('mp4');
    });

    it('should generate image-to-video with mocked API', async () => {
      mockPost.mockResolvedValue({
        data: {
          id: 'job_456',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'Animate this image',
        sourceImage: 'https://example.com/image.jpg',
        duration: 5,
      };

      const response = await provider.generateVideo(request);

      expect(response.jobId).toBe('job_456');
      expect(response.status).toBe('pending');
    });

    it('should get job status with completed video', async () => {
      mockGet.mockResolvedValue({
        data: {
          id: 'job_123',
          status: 'completed',
          videoUrl: 'https://example.com/video.mp4',
          progress: 100,
        },
      });

      const status = await provider.getJobStatus('job_123');

      expect(status.jobId).toBe('job_123');
      expect(status.status).toBe('completed');
      expect(status.videoUrl).toBe('https://example.com/video.mp4');
      expect(status.progress).toBe(100);
    });

    it('should get job status with failed job', async () => {
      mockGet.mockResolvedValue({
        data: {
          id: 'job_456',
          status: 'failed',
          error: 'Content moderation error',
        },
      });

      const status = await provider.getJobStatus('job_456');

      expect(status.jobId).toBe('job_456');
      expect(status.status).toBe('failed');
      expect(status.error).toBe('Content moderation error');
    });

    it('should map processing status correctly', async () => {
      mockGet.mockResolvedValue({
        data: {
          id: 'job_processing',
          status: 'processing',
          progress: 50,
        },
      });

      const status = await provider.getJobStatus('job_processing');
      expect(status.status).toBe('processing');
      expect(status.progress).toBe(50);
    });

    it('should handle API errors with authentication message', async () => {
      mockPost.mockRejectedValue(new Error('unauthorized access'));

      const request: VideoGenRequest = {
        prompt: 'Test',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('unauthorized');
    });

    it('should handle API errors with rate limit message', async () => {
      mockPost.mockRejectedValue(new Error('rate limit exceeded'));

      const request: VideoGenRequest = {
        prompt: 'Test',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('rate limit');
    });

    it('should handle non-Error exceptions', async () => {
      mockPost.mockRejectedValue('string error');

      const request: VideoGenRequest = {
        prompt: 'Test',
      };

      await expect(provider.generateVideo(request)).rejects.toThrow('Unknown error');
    });

    it('should use default duration when not specified', async () => {
      mockPost.mockResolvedValue({
        data: {
          id: 'job_default',
          status: 'pending',
        },
      });

      await provider.generateVideo({
        prompt: 'Test',
      });

      expect(mockPost).toHaveBeenCalled();
    });

    it('should use default resolution when not specified', async () => {
      mockPost.mockResolvedValue({
        data: {
          id: 'job_default_res',
          status: 'pending',
        },
      });

      await provider.generateVideo({
        prompt: 'Test',
      });

      expect(mockPost).toHaveBeenCalled();
    });
  });

  describe('Camera Controls Support', () => {
    it('should generate video with camera zoom in', async () => {
      provider.configure({ apiKey: 'pk_test123' });

      mockPost.mockResolvedValue({
        data: {
          id: 'job_camera_zoom_in',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'A beautiful landscape',
        cameraControls: { zoom: 'in' },
      };

      const response = await provider.generateVideo(request);

      expect(response.jobId).toBe('job_camera_zoom_in');
      expect(mockPost).toHaveBeenCalledWith(
        '/generate',
        expect.objectContaining({
          promptText: 'A beautiful landscape',
          camera: { zoom: 'in' },
        })
      );
    });

    it('should generate video with camera zoom out', async () => {
      provider.configure({ apiKey: 'pk_test123' });

      mockPost.mockResolvedValue({
        data: {
          id: 'job_camera_zoom_out',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'A cityscape',
        cameraControls: { zoom: 'out' },
      };

      await provider.generateVideo(request);

      expect(mockPost).toHaveBeenCalledWith(
        '/generate',
        expect.objectContaining({
          camera: { zoom: 'out' },
        })
      );
    });

    it('should generate video with camera pan left', async () => {
      provider.configure({ apiKey: 'pk_test123' });

      mockPost.mockResolvedValue({
        data: {
          id: 'job_camera_pan_left',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'A panoramic view',
        cameraControls: { pan: 'left' },
      };

      await provider.generateVideo(request);

      expect(mockPost).toHaveBeenCalledWith(
        '/generate',
        expect.objectContaining({
          camera: { pan: 'left' },
        })
      );
    });

    it('should generate video with camera pan right', async () => {
      provider.configure({ apiKey: 'pk_test123' });

      mockPost.mockResolvedValue({
        data: {
          id: 'job_camera_pan_right',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'A panoramic view',
        cameraControls: { pan: 'right' },
      };

      await provider.generateVideo(request);

      expect(mockPost).toHaveBeenCalledWith(
        '/generate',
        expect.objectContaining({
          camera: { pan: 'right' },
        })
      );
    });

    it('should generate video with camera pan up', async () => {
      provider.configure({ apiKey: 'pk_test123' });

      mockPost.mockResolvedValue({
        data: {
          id: 'job_camera_pan_up',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'A vertical movement',
        cameraControls: { pan: 'up' },
      };

      await provider.generateVideo(request);

      expect(mockPost).toHaveBeenCalledWith(
        '/generate',
        expect.objectContaining({
          camera: { pan: 'up' },
        })
      );
    });

    it('should generate video with camera pan down', async () => {
      provider.configure({ apiKey: 'pk_test123' });

      mockPost.mockResolvedValue({
        data: {
          id: 'job_camera_pan_down',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'A vertical movement',
        cameraControls: { pan: 'down' },
      };

      await provider.generateVideo(request);

      expect(mockPost).toHaveBeenCalledWith(
        '/generate',
        expect.objectContaining({
          camera: { pan: 'down' },
        })
      );
    });

    it('should generate video with camera rotate clockwise', async () => {
      provider.configure({ apiKey: 'pk_test123' });

      mockPost.mockResolvedValue({
        data: {
          id: 'job_camera_rotate_cw',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'A rotating view',
        cameraControls: { rotate: 'cw' },
      };

      await provider.generateVideo(request);

      expect(mockPost).toHaveBeenCalledWith(
        '/generate',
        expect.objectContaining({
          camera: { rotate: 'cw' },
        })
      );
    });

    it('should generate video with camera rotate counterclockwise', async () => {
      provider.configure({ apiKey: 'pk_test123' });

      mockPost.mockResolvedValue({
        data: {
          id: 'job_camera_rotate_ccw',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'A rotating view',
        cameraControls: { rotate: 'ccw' },
      };

      await provider.generateVideo(request);

      expect(mockPost).toHaveBeenCalledWith(
        '/generate',
        expect.objectContaining({
          camera: { rotate: 'ccw' },
        })
      );
    });

    it('should generate video with camera tilt up', async () => {
      provider.configure({ apiKey: 'pk_test123' });

      mockPost.mockResolvedValue({
        data: {
          id: 'job_camera_tilt_up',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'A tilting view',
        cameraControls: { tilt: 'up' },
      };

      await provider.generateVideo(request);

      expect(mockPost).toHaveBeenCalledWith(
        '/generate',
        expect.objectContaining({
          camera: { tilt: 'up' },
        })
      );
    });

    it('should generate video with camera tilt down', async () => {
      provider.configure({ apiKey: 'pk_test123' });

      mockPost.mockResolvedValue({
        data: {
          id: 'job_camera_tilt_down',
          status: 'pending',
        },
      });

      const request: VideoGenRequest = {
        prompt: 'A tilting view',
        cameraControls: { tilt: 'down' },
      };

      await provider.generateVideo(request);

      expect(mockPost).toHaveBeenCalledWith(
        '/generate',
        expect.objectContaining({
          camera: { tilt: 'down' },
        })
      );
    });
  });
});
