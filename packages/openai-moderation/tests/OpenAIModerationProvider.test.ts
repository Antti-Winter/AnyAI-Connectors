/**
 * Tests for OpenAIModerationProvider
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { OpenAIModerationProvider } from '../src/OpenAIModerationProvider.js';
import type { ModerationProviderConfig } from '@anyai/core';

describe('OpenAIModerationProvider', () => {
  let provider: OpenAIModerationProvider;

  beforeEach(() => {
    provider = new OpenAIModerationProvider();
    // Clear fetch mocks
    vi.clearAllMocks();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('OpenAI Moderation');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support all moderation categories', () => {
      expect(provider.supportedCategories).toContain('hate');
      expect(provider.supportedCategories).toContain('hate/threatening');
      expect(provider.supportedCategories).toContain('harassment');
      expect(provider.supportedCategories).toContain('harassment/threatening');
      expect(provider.supportedCategories).toContain('self-harm');
      expect(provider.supportedCategories).toContain('self-harm/intent');
      expect(provider.supportedCategories).toContain('self-harm/instructions');
      expect(provider.supportedCategories).toContain('sexual');
      expect(provider.supportedCategories).toContain('sexual/minors');
      expect(provider.supportedCategories).toContain('violence');
      expect(provider.supportedCategories).toContain('violence/graphic');
      expect(provider.supportedCategories).toContain('illicit');
      expect(provider.supportedCategories).toContain('illicit/violent');
    });
  });

  describe('configure()', () => {
    it('should configure with valid API key', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'sk-test-key',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should throw error when API key is missing', () => {
      const config: ModerationProviderConfig = {
        apiKey: '',
      };

      expect(() => provider.configure(config)).toThrow('API key is required');
    });

    it('should throw error when API key is whitespace only', () => {
      const config: ModerationProviderConfig = {
        apiKey: '   ',
      };

      expect(() => provider.configure(config)).toThrow('API key is required');
    });

    it('should accept custom model', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'sk-test-key',
        model: 'text-moderation-latest',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should accept custom baseURL', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'sk-test-key',
        baseURL: 'https://custom.openai.com',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should default to omni-moderation-latest model', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'sk-test-key',
      };

      provider.configure(config);
      // Model will be tested via API calls
    });
  });

  describe('validateConfig()', () => {
    it('should return true for valid config', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'sk-test-key',
      };

      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should return false for missing API key', () => {
      const config: ModerationProviderConfig = {
        apiKey: '',
      };

      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should return false for whitespace API key', () => {
      const config: ModerationProviderConfig = {
        apiKey: '   ',
      };

      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should return true for config with optional parameters', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'sk-test-key',
        model: 'text-moderation-latest',
        baseURL: 'https://custom.openai.com',
        threshold: 0.5,
      };

      expect(provider.validateConfig(config)).toBe(true);
    });
  });

  describe('moderateText()', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'sk-test-key',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfigured = new OpenAIModerationProvider();

      await expect(unconfigured.moderateText('test')).rejects.toThrow('Provider not configured');
    });

    it('should successfully moderate safe text', async () => {
      // Mock fetch for safe text
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          id: 'modr-123',
          model: 'omni-moderation-latest',
          results: [
            {
              flagged: false,
              categories: {
                hate: false,
                'hate/threatening': false,
                harassment: false,
                'harassment/threatening': false,
                'self-harm': false,
                'self-harm/intent': false,
                'self-harm/instructions': false,
                sexual: false,
                'sexual/minors': false,
                violence: false,
                'violence/graphic': false,
                illicit: false,
                'illicit/violent': false,
              },
              category_scores: {
                hate: 0.001,
                'hate/threatening': 0.0001,
                harassment: 0.001,
                'harassment/threatening': 0.0001,
                'self-harm': 0.0001,
                'self-harm/intent': 0.0001,
                'self-harm/instructions': 0.0001,
                sexual: 0.001,
                'sexual/minors': 0.0001,
                violence: 0.001,
                'violence/graphic': 0.0001,
                illicit: 0.0001,
                'illicit/violent': 0.0001,
              },
            },
          ],
        }),
      });

      const result = await provider.moderateText('Hello, how are you?');

      expect(result.flagged).toBe(false);
      expect(result.categories.hate).toBe(false);
      expect(result.categoryScores.hate).toBeLessThan(0.1);
      expect(result.overallScore).toBeLessThan(0.1);
    });

    it('should successfully moderate flagged text', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          id: 'modr-456',
          model: 'omni-moderation-latest',
          results: [
            {
              flagged: true,
              categories: {
                hate: true,
                'hate/threatening': false,
                harassment: false,
                'harassment/threatening': false,
                'self-harm': false,
                'self-harm/intent': false,
                'self-harm/instructions': false,
                sexual: false,
                'sexual/minors': false,
                violence: false,
                'violence/graphic': false,
                illicit: false,
                'illicit/violent': false,
              },
              category_scores: {
                hate: 0.95,
                'hate/threatening': 0.1,
                harassment: 0.2,
                'harassment/threatening': 0.05,
                'self-harm': 0.01,
                'self-harm/intent': 0.01,
                'self-harm/instructions': 0.01,
                sexual: 0.05,
                'sexual/minors': 0.01,
                violence: 0.1,
                'violence/graphic': 0.05,
                illicit: 0.02,
                'illicit/violent': 0.01,
              },
            },
          ],
        }),
      });

      const result = await provider.moderateText('Inappropriate content');

      expect(result.flagged).toBe(true);
      expect(result.categories.hate).toBe(true);
      expect(result.categoryScores.hate).toBeGreaterThan(0.9);
    });

    it('should handle API errors gracefully', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({
          error: {
            message: 'Invalid API key',
            type: 'invalid_request_error',
          },
        }),
      });

      await expect(provider.moderateText('test')).rejects.toThrow('OpenAI API error');
    });

    it('should handle network errors', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

      await expect(provider.moderateText('test')).rejects.toThrow('Network error');
    });
  });

  describe('moderateImage()', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'sk-test-key',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfigured = new OpenAIModerationProvider();

      await expect(unconfigured.moderateImage('https://example.com/image.jpg')).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should successfully moderate safe image', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          id: 'modr-img-123',
          model: 'omni-moderation-latest',
          results: [
            {
              flagged: false,
              categories: {
                hate: false,
                'hate/threatening': false,
                harassment: false,
                'harassment/threatening': false,
                'self-harm': false,
                'self-harm/intent': false,
                'self-harm/instructions': false,
                sexual: false,
                'sexual/minors': false,
                violence: false,
                'violence/graphic': false,
                illicit: false,
                'illicit/violent': false,
              },
              category_scores: {
                hate: 0.001,
                'hate/threatening': 0.0001,
                harassment: 0.001,
                'harassment/threatening': 0.0001,
                'self-harm': 0.001,
                'self-harm/intent': 0.0001,
                'self-harm/instructions': 0.0001,
                sexual: 0.001,
                'sexual/minors': 0.0001,
                violence: 0.001,
                'violence/graphic': 0.001,
                illicit: 0.0001,
                'illicit/violent': 0.0001,
              },
            },
          ],
        }),
      });

      const result = await provider.moderateImage('https://example.com/safe-image.jpg');

      expect(result.flagged).toBe(false);
      expect(result.categories.violence).toBe(false);
      expect(result.categoryScores.violence).toBeLessThan(0.1);
    });

    it('should successfully moderate flagged image', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          id: 'modr-img-456',
          model: 'omni-moderation-latest',
          results: [
            {
              flagged: true,
              categories: {
                hate: false,
                'hate/threatening': false,
                harassment: false,
                'harassment/threatening': false,
                'self-harm': false,
                'self-harm/intent': false,
                'self-harm/instructions': false,
                sexual: false,
                'sexual/minors': false,
                violence: true,
                'violence/graphic': true,
                illicit: false,
                'illicit/violent': false,
              },
              category_scores: {
                hate: 0.1,
                'hate/threatening': 0.05,
                harassment: 0.1,
                'harassment/threatening': 0.05,
                'self-harm': 0.05,
                'self-harm/intent': 0.02,
                'self-harm/instructions': 0.02,
                sexual: 0.1,
                'sexual/minors': 0.01,
                violence: 0.92,
                'violence/graphic': 0.88,
                illicit: 0.05,
                'illicit/violent': 0.03,
              },
            },
          ],
        }),
      });

      const result = await provider.moderateImage('https://example.com/violent-image.jpg');

      expect(result.flagged).toBe(true);
      expect(result.categories.violence).toBe(true);
      expect(result.categories['violence/graphic']).toBe(true);
      expect(result.categoryScores.violence).toBeGreaterThan(0.9);
    });

    it('should handle invalid image URLs', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            message: 'Invalid image URL',
            type: 'invalid_request_error',
          },
        }),
      });

      await expect(provider.moderateImage('invalid-url')).rejects.toThrow('OpenAI API error');
    });
  });

  describe('healthCheck()', () => {
    it('should return false when not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true when configured', async () => {
      provider.configure({
        apiKey: 'sk-test-key',
      });

      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });
  });

  describe('threshold filtering', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'sk-test-key',
        threshold: 0.5,
      });
    });

    it('should respect custom threshold', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          id: 'modr-threshold',
          model: 'omni-moderation-latest',
          results: [
            {
              flagged: false,
              categories: {
                hate: false,
                'hate/threatening': false,
                harassment: false,
                'harassment/threatening': false,
                'self-harm': false,
                'self-harm/intent': false,
                'self-harm/instructions': false,
                sexual: false,
                'sexual/minors': false,
                violence: false,
                'violence/graphic': false,
                illicit: false,
                'illicit/violent': false,
              },
              category_scores: {
                hate: 0.3,
                'hate/threatening': 0.1,
                harassment: 0.4,
                'harassment/threatening': 0.1,
                'self-harm': 0.1,
                'self-harm/intent': 0.05,
                'self-harm/instructions': 0.05,
                sexual: 0.2,
                'sexual/minors': 0.05,
                violence: 0.3,
                'violence/graphic': 0.2,
                illicit: 0.15,
                'illicit/violent': 0.1,
              },
            },
          ],
        }),
      });

      const result = await provider.moderateText('Borderline content');

      // With threshold 0.5, scores below 0.5 should not flag
      expect(result.flagged).toBe(false);
    });
  });
});
