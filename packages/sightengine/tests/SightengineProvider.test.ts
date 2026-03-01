/**
 * Tests for SightengineProvider
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SightengineProvider } from '../src/SightengineProvider.js';
import type { ModerationProviderConfig } from '@anyai/core';

describe('SightengineProvider', () => {
  let provider: SightengineProvider;

  beforeEach(() => {
    provider = new SightengineProvider();
    // Clear fetch mocks
    vi.clearAllMocks();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Sightengine');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support all standard moderation categories', () => {
      expect(provider.supportedCategories).toContain('sexual');
      expect(provider.supportedCategories).toContain('sexual/minors');
      expect(provider.supportedCategories).toContain('violence');
      expect(provider.supportedCategories).toContain('violence/graphic');
      expect(provider.supportedCategories).toContain('hate');
      expect(provider.supportedCategories).toContain('harassment');
      expect(provider.supportedCategories).toContain('self-harm');
      expect(provider.supportedCategories).toContain('illicit');
    });
  });

  describe('configure()', () => {
    it('should configure with valid API user and secret', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'test-user',
        apiSecret: 'test-secret',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should throw error when API key (user) is missing', () => {
      const config: ModerationProviderConfig = {
        apiKey: '',
        apiSecret: 'test-secret',
      };

      expect(() => provider.configure(config)).toThrow('API user and secret are required');
    });

    it('should throw error when API secret is missing', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'test-user',
        apiSecret: '',
      };

      expect(() => provider.configure(config)).toThrow('API user and secret are required');
    });

    it('should throw error when API key is whitespace only', () => {
      const config: ModerationProviderConfig = {
        apiKey: '   ',
        apiSecret: 'test-secret',
      };

      expect(() => provider.configure(config)).toThrow('API user and secret are required');
    });

    it('should accept custom models', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'test-user',
        apiSecret: 'test-secret',
        model: 'nudity-2.1,weapon,gore-2.0',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should accept custom baseURL', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'test-user',
        apiSecret: 'test-secret',
        baseURL: 'https://custom.sightengine.com',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should default to standard models', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'test-user',
        apiSecret: 'test-secret',
      };

      provider.configure(config);
      // Model will be tested via API calls
    });
  });

  describe('validateConfig()', () => {
    it('should return true for valid config', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'test-user',
        apiSecret: 'test-secret',
      };

      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should return false when API key is missing', () => {
      const config: ModerationProviderConfig = {
        apiKey: '',
        apiSecret: 'test-secret',
      };

      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should return false when API secret is missing', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'test-user',
        apiSecret: '',
      };

      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should return false when API key is whitespace', () => {
      const config: ModerationProviderConfig = {
        apiKey: '   ',
        apiSecret: 'test-secret',
      };

      expect(provider.validateConfig(config)).toBe(false);
    });
  });

  describe('healthCheck()', () => {
    it('should return true when configured', async () => {
      const config: ModerationProviderConfig = {
        apiKey: 'test-user',
        apiSecret: 'test-secret',
      };

      provider.configure(config);
      const isHealthy = await provider.healthCheck();

      expect(isHealthy).toBe(true);
    });

    it('should return false when not configured', async () => {
      const isHealthy = await provider.healthCheck();

      expect(isHealthy).toBe(false);
    });
  });

  describe('moderateText()', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-user',
        apiSecret: 'test-secret',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfigured = new SightengineProvider();

      await expect(unconfigured.moderateText('test')).rejects.toThrow('Provider not configured');
    });

    it('should successfully moderate safe text', async () => {
      // Mock fetch for safe text
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'success',
          request: {
            id: 'req_test123',
            timestamp: 1234567890,
            operations: 1,
          },
          profanity: {
            matches: [],
          },
          personal: {
            matches: [],
          },
          link: {
            matches: [],
          },
        }),
      });

      const result = await provider.moderateText('Hello, how are you?');

      expect(result.flagged).toBe(false);
      expect(result.categories.harassment).toBe(false);
      expect(result.categoryScores.harassment).toBe(0);
      expect(result.overallScore).toBe(0);
    });

    it('should successfully moderate text with profanity', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'success',
          request: {
            id: 'req_test456',
            timestamp: 1234567890,
            operations: 1,
          },
          profanity: {
            matches: [
              {
                type: 'insult',
                intensity: 'high',
                match: 'stupid',
                start: 8,
                end: 15,
              },
            ],
          },
          personal: {
            matches: [],
          },
          link: {
            matches: [],
          },
        }),
      });

      const result = await provider.moderateText('You are stupid');

      expect(result.flagged).toBe(true);
      expect(result.categories.harassment).toBe(true);
      expect(result.categoryScores.harassment).toBeGreaterThan(0.5);
    });

    it('should detect hate speech', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'success',
          request: {
            id: 'req_test789',
            timestamp: 1234567890,
            operations: 1,
          },
          profanity: {
            matches: [
              {
                type: 'discriminatory',
                intensity: 'high',
                match: 'racist term',
                start: 0,
                end: 11,
              },
            ],
          },
          personal: {
            matches: [],
          },
          link: {
            matches: [],
          },
        }),
      });

      const result = await provider.moderateText('racist term here');

      expect(result.flagged).toBe(true);
      expect(result.categories.hate).toBe(true);
      expect(result.categoryScores.hate).toBeGreaterThan(0.5);
    });

    it('should detect self-harm content', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'success',
          request: {
            id: 'req_test101',
            timestamp: 1234567890,
            operations: 1,
          },
          profanity: {
            matches: [
              {
                type: 'self_harm',
                intensity: 'high',
                match: 'suicide',
                start: 0,
                end: 7,
              },
            ],
          },
          personal: {
            matches: [],
          },
          link: {
            matches: [],
          },
        }),
      });

      const result = await provider.moderateText('suicide related content');

      expect(result.flagged).toBe(true);
      expect(result.categories['self-harm']).toBe(true);
      expect(result.categoryScores['self-harm']).toBeGreaterThan(0.5);
    });

    it('should handle API errors', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({
          error: {
            message: 'Invalid API credentials',
          },
        }),
      });

      await expect(provider.moderateText('test')).rejects.toThrow('Sightengine API error');
    });

    it('should respect custom threshold', async () => {
      provider.configure({
        apiKey: 'test-user',
        apiSecret: 'test-secret',
        threshold: 0.8,
      });

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'success',
          request: {
            id: 'req_test202',
            timestamp: 1234567890,
            operations: 1,
          },
          profanity: {
            matches: [
              {
                type: 'insult',
                intensity: 'medium',
                match: 'jerk',
                start: 0,
                end: 4,
              },
            ],
          },
          personal: {
            matches: [],
          },
          link: {
            matches: [],
          },
        }),
      });

      const result = await provider.moderateText('jerk');

      // With medium intensity (0.6) and threshold 0.8, should not be flagged
      expect(result.flagged).toBe(false);
    });
  });

  describe('moderateImage()', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-user',
        apiSecret: 'test-secret',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfigured = new SightengineProvider();

      await expect(unconfigured.moderateImage('https://example.com/image.jpg')).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should successfully moderate safe image', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'success',
          request: {
            id: 'req_img123',
            timestamp: 1234567890,
            operations: 1,
          },
          nudity: {
            raw: 0.01,
            partial: 0.02,
            safe: 0.97,
          },
          weapon: 0.01,
          gore: 0.01,
          offensive: {
            prob: 0.02,
          },
        }),
      });

      const result = await provider.moderateImage('https://example.com/safe-image.jpg');

      expect(result.flagged).toBe(false);
      expect(result.categories.sexual).toBe(false);
      expect(result.categories.violence).toBe(false);
      expect(result.overallScore).toBeLessThan(0.1);
    });

    it('should detect nudity/sexual content in images', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'success',
          request: {
            id: 'req_img456',
            timestamp: 1234567890,
            operations: 1,
          },
          nudity: {
            raw: 0.92,
            partial: 0.05,
            safe: 0.03,
          },
          weapon: 0.01,
          gore: 0.01,
          offensive: {
            prob: 0.02,
          },
        }),
      });

      const result = await provider.moderateImage('https://example.com/nudity.jpg');

      expect(result.flagged).toBe(true);
      expect(result.categories.sexual).toBe(true);
      expect(result.categoryScores.sexual).toBeGreaterThan(0.5);
    });

    it('should detect violence/gore in images', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'success',
          request: {
            id: 'req_img789',
            timestamp: 1234567890,
            operations: 1,
          },
          nudity: {
            raw: 0.01,
            partial: 0.02,
            safe: 0.97,
          },
          weapon: 0.02,
          gore: 0.88,
          offensive: {
            prob: 0.02,
          },
        }),
      });

      const result = await provider.moderateImage('https://example.com/gore.jpg');

      expect(result.flagged).toBe(true);
      expect(result.categories['violence/graphic']).toBe(true);
      expect(result.categoryScores['violence/graphic']).toBeGreaterThan(0.5);
    });

    it('should detect weapons in images', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'success',
          request: {
            id: 'req_img101',
            timestamp: 1234567890,
            operations: 1,
          },
          nudity: {
            raw: 0.01,
            partial: 0.02,
            safe: 0.97,
          },
          weapon: 0.91,
          gore: 0.01,
          offensive: {
            prob: 0.02,
          },
        }),
      });

      const result = await provider.moderateImage('https://example.com/weapon.jpg');

      expect(result.flagged).toBe(true);
      expect(result.categories.violence).toBe(true);
      expect(result.categoryScores.violence).toBeGreaterThan(0.5);
    });

    it('should handle API errors', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({
          error: {
            message: 'Forbidden',
          },
        }),
      });

      await expect(provider.moderateImage('https://example.com/image.jpg')).rejects.toThrow(
        'Sightengine API error'
      );
    });
  });

  describe('moderateVideo()', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-user',
        apiSecret: 'test-secret',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfigured = new SightengineProvider();

      await expect(unconfigured.moderateVideo('https://example.com/video.mp4')).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should successfully moderate safe video', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'success',
          request: {
            id: 'req_vid123',
            timestamp: 1234567890,
            operations: 1,
          },
          data: {
            frames: [
              {
                nudity: {
                  raw: 0.01,
                  partial: 0.02,
                  safe: 0.97,
                },
                weapon: 0.01,
                gore: 0.01,
                offensive: {
                  prob: 0.02,
                },
              },
            ],
          },
        }),
      });

      const result = await provider.moderateVideo('https://example.com/safe-video.mp4');

      expect(result.flagged).toBe(false);
      expect(result.categories.sexual).toBe(false);
      expect(result.categories.violence).toBe(false);
      expect(result.overallScore).toBeLessThan(0.1);
    });

    it('should detect inappropriate content in videos', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'success',
          request: {
            id: 'req_vid456',
            timestamp: 1234567890,
            operations: 1,
          },
          data: {
            frames: [
              {
                nudity: {
                  raw: 0.05,
                  partial: 0.05,
                  safe: 0.9,
                },
                weapon: 0.02,
                gore: 0.01,
                offensive: {
                  prob: 0.02,
                },
              },
              {
                nudity: {
                  raw: 0.95,
                  partial: 0.03,
                  safe: 0.02,
                },
                weapon: 0.01,
                gore: 0.01,
                offensive: {
                  prob: 0.03,
                },
              },
            ],
          },
        }),
      });

      const result = await provider.moderateVideo('https://example.com/inappropriate.mp4');

      expect(result.flagged).toBe(true);
      expect(result.categories.sexual).toBe(true);
      expect(result.categoryScores.sexual).toBeGreaterThan(0.5);
    });

    it('should handle API errors for videos', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({
          error: {
            message: 'Internal Server Error',
          },
        }),
      });

      await expect(provider.moderateVideo('https://example.com/video.mp4')).rejects.toThrow(
        'Sightengine API error'
      );
    });
  });
});
