/**
 * Tests for Async Image Generation types
 * @packageDocumentation
 */

import { describe, it, expect } from 'vitest';
import type {
  IAsyncImageGenProvider,
  AsyncImageGenJob,
  AsyncImageGenStatus,
  AsyncImageGenJobStatus,
  WaitOptions,
  ImageGenResponse,
  ImageFormat,
  ImageSize,
} from '../../src/types/imagegen.js';

describe('AsyncImageGenJob', () => {
  it('should create job with required fields', () => {
    const job: AsyncImageGenJob = {
      id: 'job-123',
      status: 'starting',
      createdAt: new Date('2025-01-15T00:00:00Z'),
    };

    expect(job.id).toBe('job-123');
    expect(job.status).toBe('starting');
    expect(job.createdAt).toBeInstanceOf(Date);
  });

  it('should create job with all optional fields', () => {
    const job: AsyncImageGenJob = {
      id: 'job-456',
      status: 'processing',
      createdAt: new Date('2025-01-15T00:00:00Z'),
      startedAt: new Date('2025-01-15T00:00:05Z'),
      completedAt: new Date('2025-01-15T00:01:00Z'),
      estimatedTimeRemaining: 45,
      progress: 0.75,
      webhookUrl: 'https://example.com/webhook',
    };

    expect(job.id).toBe('job-456');
    expect(job.status).toBe('processing');
    expect(job.estimatedTimeRemaining).toBe(45);
    expect(job.progress).toBe(0.75);
    expect(job.webhookUrl).toBe('https://example.com/webhook');
  });
});

describe('AsyncImageGenJobStatus', () => {
  it('should accept all valid status values', () => {
    const statuses: AsyncImageGenJobStatus[] = [
      'starting',
      'processing',
      'succeeded',
      'failed',
      'canceled',
    ];

    statuses.forEach((status) => {
      const s: AsyncImageGenJobStatus = status;
      expect(s).toBe(status);
    });
  });
});

describe('AsyncImageGenStatus', () => {
  it('should create status for starting job', () => {
    const status: AsyncImageGenStatus = {
      jobId: 'job-789',
      status: 'starting',
      createdAt: new Date('2025-01-15T00:00:00Z'),
    };

    expect(status.jobId).toBe('job-789');
    expect(status.status).toBe('starting');
    expect(status.result).toBeUndefined();
    expect(status.error).toBeUndefined();
  });

  it('should create status for processing job with progress', () => {
    const status: AsyncImageGenStatus = {
      jobId: 'job-101',
      status: 'processing',
      createdAt: new Date('2025-01-15T00:00:00Z'),
      startedAt: new Date('2025-01-15T00:00:05Z'),
      progress: 0.65,
      estimatedTimeRemaining: 30,
    };

    expect(status.status).toBe('processing');
    expect(status.progress).toBe(0.65);
    expect(status.estimatedTimeRemaining).toBe(30);
  });

  it('should create status for succeeded job with result', () => {
    const result: ImageGenResponse = {
      images: [
        {
          url: 'https://example.com/result.png',
          format: 'png' as ImageFormat,
          size: '1024x1024' as ImageSize,
        },
      ],
      model: 'flux-pro',
    };

    const status: AsyncImageGenStatus = {
      jobId: 'job-202',
      status: 'succeeded',
      createdAt: new Date('2025-01-15T00:00:00Z'),
      startedAt: new Date('2025-01-15T00:00:05Z'),
      completedAt: new Date('2025-01-15T00:01:30Z'),
      result,
    };

    expect(status.status).toBe('succeeded');
    expect(status.result).toBeDefined();
    expect(status.result?.images).toHaveLength(1);
    expect(status.error).toBeUndefined();
  });

  it('should create status for failed job with error', () => {
    const status: AsyncImageGenStatus = {
      jobId: 'job-303',
      status: 'failed',
      createdAt: new Date('2025-01-15T00:00:00Z'),
      startedAt: new Date('2025-01-15T00:00:05Z'),
      completedAt: new Date('2025-01-15T00:00:10Z'),
      error: 'Invalid prompt: prompt contains forbidden content',
    };

    expect(status.status).toBe('failed');
    expect(status.error).toBe('Invalid prompt: prompt contains forbidden content');
    expect(status.result).toBeUndefined();
  });

  it('should create status for canceled job', () => {
    const status: AsyncImageGenStatus = {
      jobId: 'job-404',
      status: 'canceled',
      createdAt: new Date('2025-01-15T00:00:00Z'),
      startedAt: new Date('2025-01-15T00:00:05Z'),
      completedAt: new Date('2025-01-15T00:00:08Z'),
    };

    expect(status.status).toBe('canceled');
    expect(status.result).toBeUndefined();
    expect(status.error).toBeUndefined();
  });

  it('should include timing information', () => {
    const createdAt = new Date('2025-01-15T00:00:00Z');
    const startedAt = new Date('2025-01-15T00:00:05Z');
    const completedAt = new Date('2025-01-15T00:01:30Z');

    const status: AsyncImageGenStatus = {
      jobId: 'job-505',
      status: 'succeeded',
      createdAt,
      startedAt,
      completedAt,
      result: {
        images: [],
        model: 'test-model',
      },
    };

    expect(status.createdAt).toEqual(createdAt);
    expect(status.startedAt).toEqual(startedAt);
    expect(status.completedAt).toEqual(completedAt);
  });
});

describe('WaitOptions', () => {
  it('should create options with all fields', () => {
    const options: WaitOptions = {
      maxWaitTime: 300000,
      pollInterval: 2000,
      onProgress: (status) => {
        // Test progress callback - no console output in tests
        void status.progress;
      },
    };

    expect(options.maxWaitTime).toBe(300000);
    expect(options.pollInterval).toBe(2000);
    expect(options.onProgress).toBeDefined();
    expect(typeof options.onProgress).toBe('function');
  });

  it('should create options with only maxWaitTime', () => {
    const options: WaitOptions = {
      maxWaitTime: 60000,
    };

    expect(options.maxWaitTime).toBe(60000);
    expect(options.pollInterval).toBeUndefined();
    expect(options.onProgress).toBeUndefined();
  });

  it('should create options with custom poll interval', () => {
    const options: WaitOptions = {
      pollInterval: 5000,
    };

    expect(options.pollInterval).toBe(5000);
    expect(options.maxWaitTime).toBeUndefined();
  });

  it('should create empty options object', () => {
    const options: WaitOptions = {};

    expect(options.maxWaitTime).toBeUndefined();
    expect(options.pollInterval).toBeUndefined();
    expect(options.onProgress).toBeUndefined();
  });
});

describe('IAsyncImageGenProvider interface', () => {
  it('should define provider with all required readonly properties', () => {
    // This test verifies that the interface structure is correct
    // We create a mock provider that implements the interface

    const mockProvider: IAsyncImageGenProvider = {
      name: 'Test Async Provider',
      version: '1.0.0',
      supportedFormats: ['png', 'jpeg'] as const,
      supportedSizes: ['1024x1024', '1024x1792'] as const,

      configure: async () => {},
      startGeneration: async () => ({
        id: 'test-job',
        status: 'starting',
        createdAt: new Date(),
      }),
      getJobStatus: async () => ({
        jobId: 'test-job',
        status: 'processing',
        createdAt: new Date(),
      }),
      waitForCompletion: async () => ({
        images: [],
        model: 'test-model',
      }),
      cancelJob: async () => {},
      validateConfig: () => true,
      healthCheck: async () => true,
    };

    expect(mockProvider.name).toBe('Test Async Provider');
    expect(mockProvider.version).toBe('1.0.0');
    expect(mockProvider.supportedFormats).toContain('png');
    expect(mockProvider.supportedSizes).toContain('1024x1024');
    expect(typeof mockProvider.configure).toBe('function');
    expect(typeof mockProvider.startGeneration).toBe('function');
    expect(typeof mockProvider.getJobStatus).toBe('function');
    expect(typeof mockProvider.waitForCompletion).toBe('function');
    expect(typeof mockProvider.cancelJob).toBe('function');
    expect(typeof mockProvider.validateConfig).toBe('function');
    expect(typeof mockProvider.healthCheck).toBe('function');
  });

  it('should support optional startEdit method', () => {
    const mockProviderWithEdit: IAsyncImageGenProvider = {
      name: 'Test Async Provider with Edit',
      version: '1.0.0',
      supportedFormats: ['png'] as const,
      supportedSizes: ['1024x1024'] as const,

      configure: async () => {},
      startGeneration: async () => ({
        id: 'test-job',
        status: 'starting',
        createdAt: new Date(),
      }),
      startEdit: async () => ({
        id: 'edit-job',
        status: 'starting',
        createdAt: new Date(),
      }),
      getJobStatus: async () => ({
        jobId: 'test-job',
        status: 'succeeded',
        createdAt: new Date(),
        completedAt: new Date(),
        result: {
          images: [],
          model: 'test-model',
        },
      }),
      waitForCompletion: async () => ({
        images: [],
        model: 'test-model',
      }),
      cancelJob: async () => {},
      validateConfig: () => true,
      healthCheck: async () => true,
    };

    expect(mockProviderWithEdit.startEdit).toBeDefined();
    expect(typeof mockProviderWithEdit.startEdit).toBe('function');
  });

  it('should work without optional startEdit method', () => {
    const mockProviderWithoutEdit: IAsyncImageGenProvider = {
      name: 'Test Async Provider without Edit',
      version: '1.0.0',
      supportedFormats: ['png'] as const,
      supportedSizes: ['1024x1024'] as const,

      configure: async () => {},
      startGeneration: async () => ({
        id: 'test-job',
        status: 'starting',
        createdAt: new Date(),
      }),
      getJobStatus: async () => ({
        jobId: 'test-job',
        status: 'succeeded',
        createdAt: new Date(),
        completedAt: new Date(),
        result: {
          images: [],
          model: 'test-model',
        },
      }),
      waitForCompletion: async () => ({
        images: [],
        model: 'test-model',
      }),
      cancelJob: async () => {},
      validateConfig: () => true,
      healthCheck: async () => true,
    };

    expect(mockProviderWithoutEdit.startEdit).toBeUndefined();
  });
});
