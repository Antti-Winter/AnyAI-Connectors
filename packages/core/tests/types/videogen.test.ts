/**
 * Tests for VideoGen types
 */

import { describe, it, expect } from 'vitest';
import type {
  IVideoGenProvider,
  VideoGenProviderConfig,
  VideoGenRequest,
  VideoGenResponse,
  VideoJobStatus,
  VideoFormat,
  VideoResolution,
} from '../../src/types/videogen.js';

describe('VideoGen Types', () => {
  describe('IVideoGenProvider interface', () => {
    it('should enforce required properties', () => {
      const mockProvider: IVideoGenProvider = {
        name: 'TestVideoProvider',
        version: '1.0.0',
        supportedFormats: ['mp4', 'webm'],
        supportedResolutions: ['720p', '1080p'],
        configure: () => {},
        generateVideo: async () => ({
          jobId: 'test-job-123',
          status: 'pending',
          model: 'test-model',
        }),
        getJobStatus: async () => ({
          jobId: 'test-job-123',
          status: 'processing',
          progress: 50,
        }),
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      expect(mockProvider.name).toBe('TestVideoProvider');
      expect(mockProvider.version).toBe('1.0.0');
      expect(mockProvider.supportedFormats).toHaveLength(2);
      expect(mockProvider.supportedResolutions).toHaveLength(2);
    });

    it('should support mp4, webm, and gif formats', () => {
      const formats: VideoFormat[] = ['mp4', 'webm', 'gif'];
      expect(formats).toHaveLength(3);
    });

    it('should support 480p, 720p, 1080p, and 4K resolutions', () => {
      const resolutions: VideoResolution[] = ['480p', '720p', '1080p', '4K'];
      expect(resolutions).toHaveLength(4);
    });
  });

  describe('VideoGenProviderConfig', () => {
    it('should extend AIProviderConfig with video-specific options', () => {
      const config: VideoGenProviderConfig = {
        apiKey: 'test-key',
        model: 'test-model-v1',
        defaultDuration: 5,
        defaultResolution: '1080p',
        defaultFormat: 'mp4',
      };

      expect(config.apiKey).toBe('test-key');
      expect(config.model).toBe('test-model-v1');
      expect(config.defaultDuration).toBe(5);
      expect(config.defaultResolution).toBe('1080p');
      expect(config.defaultFormat).toBe('mp4');
    });

    it('should allow minimal config with just apiKey', () => {
      const minimalConfig: VideoGenProviderConfig = {
        apiKey: 'test-key',
      };

      expect(minimalConfig.apiKey).toBe('test-key');
      expect(minimalConfig.model).toBeUndefined();
    });
  });

  describe('VideoGenRequest', () => {
    it('should require only prompt', () => {
      const request: VideoGenRequest = {
        prompt: 'A beautiful sunset over mountains',
      };

      expect(request.prompt).toBe('A beautiful sunset over mountains');
      expect(request.negativePrompt).toBeUndefined();
    });

    it('should support all optional parameters', () => {
      const request: VideoGenRequest = {
        prompt: 'A cat playing piano',
        negativePrompt: 'blurry, low quality',
        duration: 10,
        resolution: '1080p',
        format: 'mp4',
        fps: 30,
        seed: 42,
        sourceImage: 'https://example.com/image.jpg',
      };

      expect(request.prompt).toBe('A cat playing piano');
      expect(request.negativePrompt).toBe('blurry, low quality');
      expect(request.duration).toBe(10);
      expect(request.resolution).toBe('1080p');
      expect(request.format).toBe('mp4');
      expect(request.fps).toBe(30);
      expect(request.seed).toBe(42);
      expect(request.sourceImage).toBe('https://example.com/image.jpg');
    });
  });

  describe('VideoGenResponse', () => {
    it('should include jobId, status, and model', () => {
      const response: VideoGenResponse = {
        jobId: 'job-123',
        status: 'pending',
        model: 'test-model',
      };

      expect(response.jobId).toBe('job-123');
      expect(response.status).toBe('pending');
      expect(response.model).toBe('test-model');
    });

    it('should support all status types', () => {
      const statuses: Array<VideoGenResponse['status']> = [
        'pending',
        'processing',
        'completed',
        'failed',
      ];

      expect(statuses).toHaveLength(4);
      expect(statuses).toContain('pending');
      expect(statuses).toContain('processing');
      expect(statuses).toContain('completed');
      expect(statuses).toContain('failed');
    });

    it('should support completed response with video data', () => {
      const response: VideoGenResponse = {
        jobId: 'job-123',
        status: 'completed',
        videoUrl: 'https://example.com/video.mp4',
        videoData: 'base64-encoded-data',
        duration: 10,
        resolution: '1080p',
        format: 'mp4',
        model: 'test-model',
      };

      expect(response.status).toBe('completed');
      expect(response.videoUrl).toBe('https://example.com/video.mp4');
      expect(response.videoData).toBe('base64-encoded-data');
      expect(response.duration).toBe(10);
      expect(response.resolution).toBe('1080p');
      expect(response.format).toBe('mp4');
    });

    it('should support failed response with error', () => {
      const response: VideoGenResponse = {
        jobId: 'job-123',
        status: 'failed',
        model: 'test-model',
        error: 'Generation failed due to timeout',
      };

      expect(response.status).toBe('failed');
      expect(response.error).toBe('Generation failed due to timeout');
    });
  });

  describe('VideoJobStatus', () => {
    it('should track job progress', () => {
      const status: VideoJobStatus = {
        jobId: 'job-123',
        status: 'processing',
        progress: 75,
        estimatedTimeRemaining: 30,
      };

      expect(status.jobId).toBe('job-123');
      expect(status.status).toBe('processing');
      expect(status.progress).toBe(75);
      expect(status.estimatedTimeRemaining).toBe(30);
    });

    it('should support completed status with videoUrl', () => {
      const status: VideoJobStatus = {
        jobId: 'job-123',
        status: 'completed',
        videoUrl: 'https://example.com/completed-video.mp4',
      };

      expect(status.status).toBe('completed');
      expect(status.videoUrl).toBe('https://example.com/completed-video.mp4');
    });

    it('should support failed status with error', () => {
      const status: VideoJobStatus = {
        jobId: 'job-123',
        status: 'failed',
        error: 'Invalid prompt',
      };

      expect(status.status).toBe('failed');
      expect(status.error).toBe('Invalid prompt');
    });

    it('should allow progress between 0-100', () => {
      const statuses: VideoJobStatus[] = [
        { jobId: 'job-1', status: 'processing', progress: 0 },
        { jobId: 'job-2', status: 'processing', progress: 25 },
        { jobId: 'job-3', status: 'processing', progress: 50 },
        { jobId: 'job-4', status: 'processing', progress: 75 },
        { jobId: 'job-5', status: 'processing', progress: 100 },
      ];

      statuses.forEach((status) => {
        expect(status.progress).toBeGreaterThanOrEqual(0);
        expect(status.progress).toBeLessThanOrEqual(100);
      });
    });
  });

  describe('Type Guards and Validation', () => {
    it('should validate VideoFormat types', () => {
      const validFormats: VideoFormat[] = ['mp4', 'webm', 'gif'];
      validFormats.forEach((format) => {
        expect(['mp4', 'webm', 'gif']).toContain(format);
      });
    });

    it('should validate VideoResolution types', () => {
      const validResolutions: VideoResolution[] = ['480p', '720p', '1080p', '4K'];
      validResolutions.forEach((resolution) => {
        expect(['480p', '720p', '1080p', '4K']).toContain(resolution);
      });
    });

    it('should ensure status consistency between VideoGenResponse and VideoJobStatus', () => {
      type ResponseStatus = VideoGenResponse['status'];
      type JobStatus = VideoJobStatus['status'];

      const responseStatus: ResponseStatus = 'completed';
      const jobStatus: JobStatus = responseStatus; // Should be assignable

      expect(jobStatus).toBe('completed');
    });
  });

  describe('IVideoGenProvider methods', () => {
    it('should validate configure method signature', async () => {
      const mockProvider: IVideoGenProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedFormats: ['mp4'],
        supportedResolutions: ['1080p'],
        configure: (config: VideoGenProviderConfig) => {
          expect(config).toBeDefined();
        },
        generateVideo: async () => ({
          jobId: 'test',
          status: 'pending',
          model: 'test',
        }),
        getJobStatus: async () => ({
          jobId: 'test',
          status: 'pending',
        }),
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      mockProvider.configure({ apiKey: 'test-key' });
    });

    it('should validate generateVideo returns Promise<VideoGenResponse>', async () => {
      const mockProvider: IVideoGenProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedFormats: ['mp4'],
        supportedResolutions: ['1080p'],
        configure: () => {},
        generateVideo: async (request: VideoGenRequest) => {
          expect(request.prompt).toBe('test prompt');
          return {
            jobId: 'generated-job-id',
            status: 'pending',
            model: 'test-model',
          };
        },
        getJobStatus: async () => ({
          jobId: 'test',
          status: 'pending',
        }),
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const response = await mockProvider.generateVideo({ prompt: 'test prompt' });
      expect(response.jobId).toBe('generated-job-id');
      expect(response.status).toBe('pending');
    });

    it('should validate getJobStatus returns Promise<VideoJobStatus>', async () => {
      const mockProvider: IVideoGenProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedFormats: ['mp4'],
        supportedResolutions: ['1080p'],
        configure: () => {},
        generateVideo: async () => ({
          jobId: 'test',
          status: 'pending',
          model: 'test',
        }),
        getJobStatus: async (jobId: string) => {
          expect(jobId).toBe('job-123');
          return {
            jobId: 'job-123',
            status: 'processing',
            progress: 60,
          };
        },
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const status = await mockProvider.getJobStatus('job-123');
      expect(status.jobId).toBe('job-123');
      expect(status.status).toBe('processing');
      expect(status.progress).toBe(60);
    });

    it('should validate validateConfig returns boolean', () => {
      const mockProvider: IVideoGenProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedFormats: ['mp4'],
        supportedResolutions: ['1080p'],
        configure: () => {},
        generateVideo: async () => ({
          jobId: 'test',
          status: 'pending',
          model: 'test',
        }),
        getJobStatus: async () => ({
          jobId: 'test',
          status: 'pending',
        }),
        validateConfig: (config: VideoGenProviderConfig) => {
          return config.apiKey !== undefined;
        },
        healthCheck: async () => true,
      };

      expect(mockProvider.validateConfig({ apiKey: 'test' })).toBe(true);
      expect(mockProvider.validateConfig({} as VideoGenProviderConfig)).toBe(false);
    });

    it('should validate healthCheck returns Promise<boolean>', async () => {
      const mockProvider: IVideoGenProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedFormats: ['mp4'],
        supportedResolutions: ['1080p'],
        configure: () => {},
        generateVideo: async () => ({
          jobId: 'test',
          status: 'pending',
          model: 'test',
        }),
        getJobStatus: async () => ({
          jobId: 'test',
          status: 'pending',
        }),
        validateConfig: () => true,
        healthCheck: async () => {
          // Simulate health check
          return true;
        },
      };

      const isHealthy = await mockProvider.healthCheck();
      expect(isHealthy).toBe(true);
    });
  });
});
