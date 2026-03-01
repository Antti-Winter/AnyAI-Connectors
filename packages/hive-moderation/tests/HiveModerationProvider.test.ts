/**
 * Tests for HiveModerationProvider
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { HiveModerationProvider } from '../src/HiveModerationProvider.js';
import type { ModerationProviderConfig } from '@anyai/core';

describe('HiveModerationProvider', () => {
  let provider: HiveModerationProvider;

  beforeEach(() => {
    provider = new HiveModerationProvider();
    vi.clearAllMocks();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Hive Moderation');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support all moderation categories', () => {
      expect(provider.supportedCategories).toContain('sexual');
      expect(provider.supportedCategories).toContain('violence');
      expect(provider.supportedCategories).toContain('hate');
      expect(provider.supportedCategories).toContain('harassment');
      expect(provider.supportedCategories).toContain('self-harm');
      expect(provider.supportedCategories).toContain('illicit');
    });
  });

  describe('configure()', () => {
    it('should configure with valid API key', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'test-hive-token',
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

    it('should accept custom baseURL', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'test-hive-token',
        baseURL: 'https://custom.thehive.ai',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should accept custom threshold', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'test-hive-token',
        threshold: 0.9,
      };

      expect(() => provider.configure(config)).not.toThrow();
    });
  });

  describe('validateConfig()', () => {
    it('should return true for valid config', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'test-hive-token',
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
        apiKey: 'test-hive-token',
        baseURL: 'https://custom.thehive.ai',
        threshold: 0.9,
      };

      expect(provider.validateConfig(config)).toBe(true);
    });
  });

  describe('moderateText()', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-hive-token',
      });
    });

    it('should throw error indicating text moderation is not supported', async () => {
      await expect(provider.moderateText('test text')).rejects.toThrow(
        'Text moderation is not supported by Hive. Use moderateImage() instead.'
      );
    });
  });

  describe('moderateImage()', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-hive-token',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfigured = new HiveModerationProvider();

      await expect(unconfigured.moderateImage('https://example.com/image.jpg')).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should successfully moderate safe image', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: [
            {
              response: {
                output: [
                  {
                    time: 0,
                    classes: [
                      {
                        class: 'yes_sexual_content',
                        score: 0.01,
                      },
                      {
                        class: 'no_sexual_content',
                        score: 0.99,
                      },
                      {
                        class: 'yes_violence_gore',
                        score: 0.01,
                      },
                      {
                        class: 'no_violence_gore',
                        score: 0.99,
                      },
                      {
                        class: 'yes_hate_symbol',
                        score: 0.001,
                      },
                      {
                        class: 'no_hate_symbol',
                        score: 0.999,
                      },
                    ],
                  },
                ],
              },
            },
          ],
        }),
      });

      const result = await provider.moderateImage('https://example.com/safe-image.jpg');

      expect(result.flagged).toBe(false);
      expect(result.categories.sexual).toBe(false);
      expect(result.categories.violence).toBe(false);
      expect(result.categoryScores.sexual).toBeLessThan(0.1);
      expect(result.overallScore).toBeLessThan(0.1);
    });

    it('should successfully moderate flagged image with sexual content', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: [
            {
              response: {
                output: [
                  {
                    time: 0,
                    classes: [
                      {
                        class: 'yes_sexual_content',
                        score: 0.95,
                      },
                      {
                        class: 'no_sexual_content',
                        score: 0.05,
                      },
                      {
                        class: 'yes_violence_gore',
                        score: 0.02,
                      },
                      {
                        class: 'no_violence_gore',
                        score: 0.98,
                      },
                    ],
                  },
                ],
              },
            },
          ],
        }),
      });

      const result = await provider.moderateImage('https://example.com/nsfw-image.jpg');

      expect(result.flagged).toBe(true);
      expect(result.categories.sexual).toBe(true);
      expect(result.categoryScores.sexual).toBeGreaterThan(0.9);
    });

    it('should successfully moderate flagged image with violence', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: [
            {
              response: {
                output: [
                  {
                    time: 0,
                    classes: [
                      {
                        class: 'yes_sexual_content',
                        score: 0.05,
                      },
                      {
                        class: 'no_sexual_content',
                        score: 0.95,
                      },
                      {
                        class: 'yes_violence_gore',
                        score: 0.92,
                      },
                      {
                        class: 'no_violence_gore',
                        score: 0.08,
                      },
                      {
                        class: 'yes_weapon',
                        score: 0.88,
                      },
                    ],
                  },
                ],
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

    it('should handle API errors gracefully', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({
          error: {
            message: 'Invalid API token',
          },
        }),
      });

      await expect(provider.moderateImage('https://example.com/image.jpg')).rejects.toThrow(
        'Hive API error'
      );
    });

    it('should handle network errors', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

      await expect(provider.moderateImage('https://example.com/image.jpg')).rejects.toThrow(
        'Network error'
      );
    });

    it('should handle missing response data', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: [],
        }),
      });

      await expect(provider.moderateImage('https://example.com/image.jpg')).rejects.toThrow(
        'Invalid response from Hive API'
      );
    });

    it('should correctly use Token authentication header', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: [
            {
              response: {
                output: [
                  {
                    time: 0,
                    classes: [
                      {
                        class: 'yes_sexual_content',
                        score: 0.01,
                      },
                      {
                        class: 'no_sexual_content',
                        score: 0.99,
                      },
                    ],
                  },
                ],
              },
            },
          ],
        }),
      });

      global.fetch = mockFetch;

      await provider.moderateImage('https://example.com/image.jpg');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.thehive.ai/api/v2/task/sync',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: 'Token test-hive-token',
          }),
        })
      );
    });
  });

  describe('healthCheck()', () => {
    it('should return false when not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true when configured', async () => {
      provider.configure({
        apiKey: 'test-hive-token',
      });

      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });
  });

  describe('threshold filtering', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-hive-token',
        threshold: 0.9,
      });
    });

    it('should respect custom threshold', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: [
            {
              response: {
                output: [
                  {
                    time: 0,
                    classes: [
                      {
                        class: 'yes_sexual_content',
                        score: 0.85,
                      },
                      {
                        class: 'no_sexual_content',
                        score: 0.15,
                      },
                      {
                        class: 'yes_violence_gore',
                        score: 0.1,
                      },
                      {
                        class: 'no_violence_gore',
                        score: 0.9,
                      },
                    ],
                  },
                ],
              },
            },
          ],
        }),
      });

      const result = await provider.moderateImage('https://example.com/borderline-image.jpg');

      // With threshold 0.9, score 0.85 should not flag
      expect(result.flagged).toBe(false);
      expect(result.categories.sexual).toBe(false);
    });

    it('should flag when score exceeds threshold', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: [
            {
              response: {
                output: [
                  {
                    time: 0,
                    classes: [
                      {
                        class: 'yes_sexual_content',
                        score: 0.95,
                      },
                      {
                        class: 'no_sexual_content',
                        score: 0.05,
                      },
                    ],
                  },
                ],
              },
            },
          ],
        }),
      });

      const result = await provider.moderateImage('https://example.com/flagged-image.jpg');

      // Score 0.95 exceeds threshold 0.9
      expect(result.flagged).toBe(true);
      expect(result.categories.sexual).toBe(true);
    });
  });

  describe('category mapping', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-hive-token',
      });
    });

    it('should map hate symbols to hate category', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: [
            {
              response: {
                output: [
                  {
                    time: 0,
                    classes: [
                      {
                        class: 'yes_hate_symbol',
                        score: 0.92,
                      },
                      {
                        class: 'no_hate_symbol',
                        score: 0.08,
                      },
                    ],
                  },
                ],
              },
            },
          ],
        }),
      });

      const result = await provider.moderateImage('https://example.com/hate-symbol.jpg');

      expect(result.categories.hate).toBe(true);
      expect(result.categoryScores.hate).toBeGreaterThan(0.9);
    });

    it('should map drug content to illicit category', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: [
            {
              response: {
                output: [
                  {
                    time: 0,
                    classes: [
                      {
                        class: 'yes_drug',
                        score: 0.92,
                      },
                      {
                        class: 'no_drug',
                        score: 0.08,
                      },
                    ],
                  },
                ],
              },
            },
          ],
        }),
      });

      const result = await provider.moderateImage('https://example.com/drug-image.jpg');

      expect(result.categories.illicit).toBe(true);
      expect(result.categoryScores.illicit).toBeGreaterThan(0.8);
    });
  });
});
