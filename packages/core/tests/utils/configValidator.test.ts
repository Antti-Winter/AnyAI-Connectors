/**
 * Tests for configValidator utility
 */

import { describe, it, expect } from 'vitest';
import {
  validateProviderConfig,
  validateApiKey,
  validateTimeout,
  validateRetryConfig,
} from '../../src/utils/configValidator.js';
import type { AIProviderConfig, RetryConfig } from '../../src/types/common.js';

describe('configValidator', () => {
  describe('validateApiKey', () => {
    it('should accept valid API key', () => {
      const result = validateApiKey('sk-1234567890abcdef');
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject undefined API key', () => {
      const result = validateApiKey(undefined);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('API key is required');
    });

    it('should reject empty API key', () => {
      const result = validateApiKey('');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('API key cannot be empty');
    });

    it('should reject API key that is only whitespace', () => {
      const result = validateApiKey('   ');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('API key cannot be empty');
    });

    it('should accept API keys of various formats', () => {
      const validKeys = [
        'sk-1234567890',
        'API_KEY_123456',
        'Bearer token123',
        'ak-long-api-key-with-many-characters-1234567890',
      ];

      validKeys.forEach((key) => {
        const result = validateApiKey(key);
        expect(result.valid).toBe(true);
      });
    });
  });

  describe('validateTimeout', () => {
    it('should accept valid timeout', () => {
      const result = validateTimeout(30000);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should accept undefined timeout (optional)', () => {
      const result = validateTimeout(undefined);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject negative timeout', () => {
      const result = validateTimeout(-100);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Timeout must be positive');
    });

    it('should reject zero timeout', () => {
      const result = validateTimeout(0);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Timeout must be positive');
    });

    it('should reject timeout that is too large', () => {
      const result = validateTimeout(600000); // 10 minutes
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Timeout cannot exceed 5 minutes (300000ms)');
    });

    it('should accept timeout at the upper limit', () => {
      const result = validateTimeout(300000); // 5 minutes exactly
      expect(result.valid).toBe(true);
    });

    it('should accept common timeout values', () => {
      const commonTimeouts = [1000, 5000, 10000, 30000, 60000, 120000];

      commonTimeouts.forEach((timeout) => {
        const result = validateTimeout(timeout);
        expect(result.valid).toBe(true);
      });
    });
  });

  describe('validateRetryConfig', () => {
    it('should accept valid retry config', () => {
      const config: RetryConfig = {
        maxRetries: 3,
        initialDelay: 1000,
        maxDelay: 10000,
        backoffMultiplier: 2,
      };

      const result = validateRetryConfig(config);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should accept undefined retry config (optional)', () => {
      const result = validateRetryConfig(undefined);
      expect(result.valid).toBe(true);
    });

    it('should reject negative maxRetries', () => {
      const config: RetryConfig = {
        maxRetries: -1,
        initialDelay: 1000,
      };

      const result = validateRetryConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('maxRetries must be non-negative');
    });

    it('should reject maxRetries that is too large', () => {
      const config: RetryConfig = {
        maxRetries: 20,
        initialDelay: 1000,
      };

      const result = validateRetryConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('maxRetries cannot exceed 10');
    });

    it('should reject negative initialDelay', () => {
      const config: RetryConfig = {
        maxRetries: 3,
        initialDelay: -500,
      };

      const result = validateRetryConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('initialDelay must be positive');
    });

    it('should reject negative maxDelay', () => {
      const config: RetryConfig = {
        maxRetries: 3,
        initialDelay: 1000,
        maxDelay: -5000,
      };

      const result = validateRetryConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('maxDelay must be positive');
    });

    it('should reject maxDelay smaller than initialDelay', () => {
      const config: RetryConfig = {
        maxRetries: 3,
        initialDelay: 5000,
        maxDelay: 1000,
      };

      const result = validateRetryConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('maxDelay must be greater than initialDelay');
    });

    it('should reject backoffMultiplier less than 1', () => {
      const config: RetryConfig = {
        maxRetries: 3,
        initialDelay: 1000,
        backoffMultiplier: 0.5,
      };

      const result = validateRetryConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('backoffMultiplier must be at least 1');
    });

    it('should accept backoffMultiplier of 1', () => {
      const config: RetryConfig = {
        maxRetries: 3,
        initialDelay: 1000,
        backoffMultiplier: 1,
      };

      const result = validateRetryConfig(config);
      expect(result.valid).toBe(true);
    });

    it('should accept common backoff multipliers', () => {
      const multipliers = [1, 1.5, 2, 3];

      multipliers.forEach((multiplier) => {
        const config: RetryConfig = {
          maxRetries: 3,
          initialDelay: 1000,
          backoffMultiplier: multiplier,
        };

        const result = validateRetryConfig(config);
        expect(result.valid).toBe(true);
      });
    });
  });

  describe('validateProviderConfig', () => {
    it('should accept valid minimal config', () => {
      const config: AIProviderConfig = {
        apiKey: 'sk-test123',
      };

      const result = validateProviderConfig(config);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should accept valid full config', () => {
      const config: AIProviderConfig = {
        apiKey: 'sk-test123',
        baseURL: 'https://api.example.com',
        timeout: 30000,
        maxRetries: 3,
        retryConfig: {
          maxRetries: 3,
          initialDelay: 1000,
          maxDelay: 10000,
          backoffMultiplier: 2,
        },
      };

      const result = validateProviderConfig(config);
      expect(result.valid).toBe(true);
    });

    it('should reject config without API key', () => {
      const config = {} as AIProviderConfig;

      const result = validateProviderConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('API key'))).toBe(true);
    });

    it('should reject config with empty API key', () => {
      const config: AIProviderConfig = {
        apiKey: '',
      };

      const result = validateProviderConfig(config);
      expect(result.valid).toBe(false);
    });

    it('should reject config with invalid timeout', () => {
      const config: AIProviderConfig = {
        apiKey: 'sk-test123',
        timeout: -1000,
      };

      const result = validateProviderConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('Timeout'))).toBe(true);
    });

    it('should reject config with invalid retry config', () => {
      const config: AIProviderConfig = {
        apiKey: 'sk-test123',
        retryConfig: {
          maxRetries: -1,
          initialDelay: 1000,
        },
      };

      const result = validateProviderConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('maxRetries'))).toBe(true);
    });

    it('should accumulate multiple validation errors', () => {
      const config: AIProviderConfig = {
        apiKey: '',
        timeout: -500,
        retryConfig: {
          maxRetries: -1,
          initialDelay: -100,
        },
      };

      const result = validateProviderConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(2);
    });

    it('should validate baseURL format', () => {
      const validConfig: AIProviderConfig = {
        apiKey: 'sk-test123',
        baseURL: 'https://api.example.com',
      };

      const result = validateProviderConfig(validConfig);
      expect(result.valid).toBe(true);
    });

    it('should reject invalid baseURL', () => {
      const config: AIProviderConfig = {
        apiKey: 'sk-test123',
        baseURL: 'not-a-url',
      };

      const result = validateProviderConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('baseURL'))).toBe(true);
    });
  });

  describe('Real-world scenarios', () => {
    it('should validate OpenAI-style config', () => {
      const config: AIProviderConfig = {
        apiKey: 'sk-proj-1234567890abcdefghijklmnopqrstuvwxyz',
        baseURL: 'https://api.openai.com/v1',
        timeout: 60000,
      };

      const result = validateProviderConfig(config);
      expect(result.valid).toBe(true);
    });

    it('should validate Anthropic-style config', () => {
      const config: AIProviderConfig = {
        apiKey: 'sk-ant-api03-1234567890abcdef',
        baseURL: 'https://api.anthropic.com',
        timeout: 120000,
        retryConfig: {
          maxRetries: 3,
          initialDelay: 2000,
          maxDelay: 10000,
          backoffMultiplier: 2,
        },
      };

      const result = validateProviderConfig(config);
      expect(result.valid).toBe(true);
    });

    it('should validate config with no retries', () => {
      const config: AIProviderConfig = {
        apiKey: 'sk-test123',
        maxRetries: 0,
        retryConfig: {
          maxRetries: 0,
          initialDelay: 1000,
        },
      };

      const result = validateProviderConfig(config);
      expect(result.valid).toBe(true);
    });

    it('should validate config with aggressive retries', () => {
      const config: AIProviderConfig = {
        apiKey: 'sk-test123',
        retryConfig: {
          maxRetries: 5,
          initialDelay: 500,
          maxDelay: 30000,
          backoffMultiplier: 3,
        },
      };

      const result = validateProviderConfig(config);
      expect(result.valid).toBe(true);
    });
  });

  describe('ValidationResult structure', () => {
    it('should return valid result with no errors', () => {
      const result = validateApiKey('valid-key');

      expect(result).toHaveProperty('valid');
      expect(result).toHaveProperty('errors');
      expect(result.valid).toBe(true);
      expect(Array.isArray(result.errors)).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should return invalid result with error messages', () => {
      const result = validateApiKey('');

      expect(result.valid).toBe(false);
      expect(Array.isArray(result.errors)).toBe(true);
      expect(result.errors.length).toBeGreaterThan(0);
      result.errors.forEach((error) => {
        expect(typeof error).toBe('string');
      });
    });
  });
});
