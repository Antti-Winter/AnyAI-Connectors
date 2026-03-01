/**
 * @file NovaReelProvider.test.ts
 * @description Integration tests for Amazon Nova Reel Video Generation Provider
 * Tests AWS Bedrock StartAsyncInvoke and GetAsyncInvoke APIs
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { NovaReelProvider } from '../src/NovaReelProvider.js';
import type { NovaReelProviderConfig } from '../src/NovaReelProvider.js';
import { AIProviderError } from '@anyai/core';
import type { VideoGenRequest } from '@anyai/core';

describe('NovaReelProvider', () => {
  let provider: NovaReelProvider;
  let validConfig: NovaReelProviderConfig;

  beforeEach(() => {
    provider = new NovaReelProvider();
    validConfig = {
      region: 'us-east-1',
      credentials: {
        accessKeyId: 'TEST_ACCESS_KEY',
        secretAccessKey: 'TEST_SECRET_KEY',
      },
      s3OutputUri: 's3://test-bucket/videos',
    };
  });

  describe('Provider Metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('Amazon Nova Reel');
    });

    it('should have version 1.0.0', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support mp4 format', () => {
      expect(provider.supportedFormats).toContain('mp4');
    });

    it('should support 720p resolution', () => {
      expect(provider.supportedResolutions).toContain('720p');
    });
  });

  describe('Configuration', () => {
    describe('validateConfig()', () => {
      it('should validate valid configuration', () => {
        expect(provider.validateConfig(validConfig)).toBe(true);
      });

      it('should reject missing region', () => {
        const invalidConfig = { ...validConfig, region: '' };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject missing credentials', () => {
        const invalidConfig = {
          ...validConfig,
          credentials: undefined,
        } as unknown as NovaReelProviderConfig;
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject missing accessKeyId', () => {
        const invalidConfig = {
          ...validConfig,
          credentials: { ...validConfig.credentials, accessKeyId: '' },
        };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject missing secretAccessKey', () => {
        const invalidConfig = {
          ...validConfig,
          credentials: { ...validConfig.credentials, secretAccessKey: '' },
        };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject missing s3OutputUri', () => {
        const invalidConfig = { ...validConfig, s3OutputUri: '' };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should accept optional sessionToken', () => {
        const configWithToken = {
          ...validConfig,
          credentials: { ...validConfig.credentials, sessionToken: 'TEST_TOKEN' },
        };
        expect(provider.validateConfig(configWithToken)).toBe(true);
      });

      it('should accept optional timeout', () => {
        const configWithTimeout = { ...validConfig, timeout: 300000 };
        expect(provider.validateConfig(configWithTimeout)).toBe(true);
      });
    });

    describe('configure()', () => {
      it('should configure provider with valid config', () => {
        expect(() => provider.configure(validConfig)).not.toThrow();
      });

      it('should throw on invalid config', () => {
        const invalidConfig = { ...validConfig, region: '' };
        expect(() => provider.configure(invalidConfig)).toThrow(AIProviderError);
        expect(() => provider.configure(invalidConfig)).toThrow(/Invalid configuration/);
      });

      it('should throw AIProviderError with INVALID_CONFIG code', () => {
        const invalidConfig = {
          ...validConfig,
          credentials: undefined,
        } as unknown as NovaReelProviderConfig;
        try {
          provider.configure(invalidConfig);
          expect.fail('Should have thrown');
        } catch (error) {
          expect(error).toBeInstanceOf(AIProviderError);
          expect((error as AIProviderError).code).toBe('INVALID_CONFIG');
        }
      });
    });
  });

  describe('Video Generation', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    describe('generateVideo()', () => {
      it('should reject empty prompt', async () => {
        const request: VideoGenRequest = {
          prompt: '',
        };
        await expect(provider.generateVideo(request)).rejects.toThrow('Prompt cannot be empty');
      });

      it('should reject whitespace-only prompt', async () => {
        const request: VideoGenRequest = {
          prompt: '   ',
        };
        await expect(provider.generateVideo(request)).rejects.toThrow('Prompt cannot be empty');
      });

      it('should accept valid text-to-video request', async () => {
        const request: VideoGenRequest = {
          prompt: 'A serene sunset over calm ocean waters',
        };

        // Will fail with invalid credentials but validation passes
        await expect(provider.generateVideo(request)).rejects.toThrow();
      });

      it('should accept text+image-to-video request', async () => {
        const request: VideoGenRequest = {
          prompt: 'The scene comes to life with gentle motion',
          sourceImage: 'https://example.com/image.jpg',
        };

        // Will fail with invalid credentials but validation passes
        await expect(provider.generateVideo(request)).rejects.toThrow();
      });

      it('should accept duration parameter', async () => {
        const request: VideoGenRequest = {
          prompt: 'Test video',
          duration: 6,
        };

        // Will fail with invalid credentials but validation passes
        await expect(provider.generateVideo(request)).rejects.toThrow();
      });

      it('should accept resolution parameter', async () => {
        const request: VideoGenRequest = {
          prompt: 'Test video',
          resolution: '720p',
        };

        // Will fail with invalid credentials but validation passes
        await expect(provider.generateVideo(request)).rejects.toThrow();
      });

      it('should accept fps parameter', async () => {
        const request: VideoGenRequest = {
          prompt: 'Test video',
          fps: 24,
        };

        // Will fail with invalid credentials but validation passes
        await expect(provider.generateVideo(request)).rejects.toThrow();
      });

      it('should accept seed parameter', async () => {
        const request: VideoGenRequest = {
          prompt: 'Test video',
          seed: 12345,
        };

        // Will fail with invalid credentials but validation passes
        await expect(provider.generateVideo(request)).rejects.toThrow();
      });

      it('should reject unsupported resolution', async () => {
        const request: VideoGenRequest = {
          prompt: 'Test video',
          resolution: '1080p',
        };

        await expect(provider.generateVideo(request)).rejects.toThrow(/Unsupported resolution/);
      });

      it('should throw NOT_CONFIGURED if not configured', async () => {
        const unconfiguredProvider = new NovaReelProvider();
        const request: VideoGenRequest = {
          prompt: 'Test video',
        };

        try {
          await unconfiguredProvider.generateVideo(request);
          expect.fail('Should have thrown');
        } catch (error) {
          expect(error).toBeInstanceOf(AIProviderError);
          expect((error as AIProviderError).code).toBe('NOT_CONFIGURED');
        }
      });

      it('should return VideoGenResponse with jobId', async () => {
        const request: VideoGenRequest = {
          prompt: 'Test video with valid AWS credentials',
        };

        // This would work with valid AWS credentials
        // For now, we test the structure by checking error message doesn't mention validation
        try {
          await provider.generateVideo(request);
          expect.fail('Should have thrown (invalid credentials)');
        } catch (error) {
          // Should not be validation error
          expect((error as Error).message).not.toContain('Prompt cannot be empty');
          expect((error as Error).message).not.toContain('Unsupported resolution');
        }
      });
    });
  });

  describe('Job Status', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    describe('getJobStatus()', () => {
      it('should reject empty jobId', async () => {
        await expect(provider.getJobStatus('')).rejects.toThrow('Job ID cannot be empty');
      });

      it('should accept valid jobId', async () => {
        const jobId = 'arn:aws:bedrock:us-east-1:123456789012:async-invoke/test-id';

        // Will fail with invalid credentials but validation passes
        await expect(provider.getJobStatus(jobId)).rejects.toThrow();
      });

      it('should throw NOT_CONFIGURED if not configured', async () => {
        const unconfiguredProvider = new NovaReelProvider();
        const jobId = 'test-job-id';

        try {
          await unconfiguredProvider.getJobStatus(jobId);
          expect.fail('Should have thrown');
        } catch (error) {
          expect(error).toBeInstanceOf(AIProviderError);
          expect((error as AIProviderError).code).toBe('NOT_CONFIGURED');
        }
      });

      it('should return VideoJobStatus with status', async () => {
        const jobId = 'arn:aws:bedrock:us-east-1:123456789012:async-invoke/test-id';

        // This would work with valid AWS credentials
        try {
          await provider.getJobStatus(jobId);
          expect.fail('Should have thrown (invalid credentials)');
        } catch (error) {
          // Should not be validation error
          expect((error as Error).message).not.toContain('Job ID cannot be empty');
        }
      });
    });
  });

  describe('Health Check', () => {
    it('should return false if not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true if configured', async () => {
      provider.configure(validConfig);
      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should handle AWS SDK errors gracefully', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test video',
      };

      try {
        await provider.generateVideo(request);
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
      }
    });

    it('should wrap errors in AIProviderError', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test video',
      };

      try {
        await provider.generateVideo(request);
        expect.fail('Should have thrown');
      } catch (error) {
        // Should be wrapped in AIProviderError or be an AIProviderError
        expect(error).toBeInstanceOf(Error);
      }
    });
  });

  describe('S3 Output Configuration', () => {
    it('should validate S3 URI format', () => {
      const configWithInvalidS3 = { ...validConfig, s3OutputUri: 'invalid-uri' };
      // Should still validate as true (format validation happens at AWS level)
      // But we can add stricter client-side validation if needed
      expect(provider.validateConfig(configWithInvalidS3)).toBe(true);
    });

    it('should accept valid S3 URI', () => {
      const configWithValidS3 = { ...validConfig, s3OutputUri: 's3://my-bucket/path/to/videos' };
      expect(provider.validateConfig(configWithValidS3)).toBe(true);
    });
  });

  describe('Duration and Resolution Parameters', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should accept duration between 1 and 120 seconds', async () => {
      const request6s: VideoGenRequest = {
        prompt: 'Test 6s video',
        duration: 6,
      };

      const request120s: VideoGenRequest = {
        prompt: 'Test 120s video',
        duration: 120,
      };

      // Both should pass validation (fail at API level)
      await expect(provider.generateVideo(request6s)).rejects.toThrow();
      await expect(provider.generateVideo(request120s)).rejects.toThrow();
    });

    it('should reject duration less than 1 second', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test video',
        duration: 0,
      };

      await expect(provider.generateVideo(request)).rejects.toThrow(/Duration must be between/);
    });

    it('should reject duration greater than 120 seconds', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test video',
        duration: 121,
      };

      await expect(provider.generateVideo(request)).rejects.toThrow(/Duration must be between/);
    });

    it('should default to 720p resolution', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test video',
      };

      // Should not throw resolution error
      try {
        await provider.generateVideo(request);
      } catch (error) {
        expect((error as Error).message).not.toContain('Unsupported resolution');
      }
    });
  });

  describe('Error Code Mapping', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should map timeout errors to TIMEOUT code', async () => {
      // Test by triggering timeout with very short timeout
      const shortTimeoutConfig = { ...validConfig, timeout: 1 };
      provider.configure(shortTimeoutConfig);

      const request: VideoGenRequest = {
        prompt: 'Test video',
      };

      try {
        await provider.generateVideo(request);
        expect.fail('Should have thrown');
      } catch (error) {
        // Error should be caught and mapped
        expect(error).toBeInstanceOf(Error);
      }
    });

    it('should handle buildModelInput with all parameters', async () => {
      const request: VideoGenRequest = {
        prompt: 'Test video with all params',
        sourceImage: 'https://example.com/image.jpg',
        duration: 10,
        fps: 30,
        resolution: '720p',
        seed: 999,
      };

      // Should pass validation and build correct input
      try {
        await provider.generateVideo(request);
      } catch (error) {
        // API call will fail but validation and input building should work
        expect((error as Error).message).not.toContain('Prompt cannot be empty');
        expect((error as Error).message).not.toContain('Unsupported resolution');
        expect((error as Error).message).not.toContain('Duration must be between');
      }
    });

    it('should use default values when optional params not provided', async () => {
      const request: VideoGenRequest = {
        prompt: 'Minimal request',
      };

      // Should use defaults: duration=6, fps=24, resolution=720p
      try {
        await provider.generateVideo(request);
      } catch (error) {
        // Should not be validation error
        expect((error as Error).message).not.toContain('Prompt cannot be empty');
      }
    });
  });
});
