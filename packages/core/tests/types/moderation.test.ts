/**
 * Tests for Content Moderation types
 */

import { describe, it, expect } from 'vitest';
import type {
  IContentModerationProvider,
  ModerationProviderConfig,
  ModerationResult,
  ModerationCategory,
} from '../../src/types/moderation.js';

describe('Content Moderation Types', () => {
  describe('IContentModerationProvider interface', () => {
    it('should enforce required properties', () => {
      const mockProvider: IContentModerationProvider = {
        name: 'TestModerationProvider',
        version: '1.0.0',
        supportedCategories: ['hate', 'harassment', 'violence'],
        configure: () => {},
        moderateText: async () => ({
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
          },
          categoryScores: {
            hate: 0.1,
            'hate/threatening': 0.05,
            harassment: 0.08,
            'harassment/threatening': 0.03,
            'self-harm': 0.02,
            'self-harm/intent': 0.01,
            'self-harm/instructions': 0.01,
            sexual: 0.05,
            'sexual/minors': 0.01,
            violence: 0.06,
            'violence/graphic': 0.04,
          },
          overallScore: 0.1,
        }),
        moderateImage: async () => ({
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
          },
          categoryScores: {
            hate: 0.1,
            'hate/threatening': 0.05,
            harassment: 0.08,
            'harassment/threatening': 0.03,
            'self-harm': 0.02,
            'self-harm/intent': 0.01,
            'self-harm/instructions': 0.01,
            sexual: 0.05,
            'sexual/minors': 0.01,
            violence: 0.06,
            'violence/graphic': 0.04,
          },
          overallScore: 0.1,
        }),
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      expect(mockProvider.name).toBe('TestModerationProvider');
      expect(mockProvider.version).toBe('1.0.0');
      expect(mockProvider.supportedCategories).toHaveLength(3);
    });

    it('should support all moderation categories', () => {
      const categories: ModerationCategory[] = [
        'hate',
        'hate/threatening',
        'harassment',
        'harassment/threatening',
        'self-harm',
        'self-harm/intent',
        'self-harm/instructions',
        'sexual',
        'sexual/minors',
        'violence',
        'violence/graphic',
      ];

      expect(categories).toHaveLength(11);
      expect(categories).toContain('hate');
      expect(categories).toContain('sexual/minors');
      expect(categories).toContain('violence/graphic');
    });
  });

  describe('ModerationProviderConfig', () => {
    it('should extend AIProviderConfig with moderation-specific options', () => {
      const config: ModerationProviderConfig = {
        apiKey: 'test-key',
        model: 'moderation-v1',
        threshold: 0.5,
        categories: ['hate', 'violence', 'sexual'],
      };

      expect(config.apiKey).toBe('test-key');
      expect(config.model).toBe('moderation-v1');
      expect(config.threshold).toBe(0.5);
      expect(config.categories).toHaveLength(3);
    });

    it('should allow minimal config with just apiKey', () => {
      const minimalConfig: ModerationProviderConfig = {
        apiKey: 'test-key',
      };

      expect(minimalConfig.apiKey).toBe('test-key');
      expect(minimalConfig.model).toBeUndefined();
      expect(minimalConfig.threshold).toBeUndefined();
    });

    it('should support threshold range (0.0 - 1.0)', () => {
      const configs: ModerationProviderConfig[] = [
        { apiKey: 'key', threshold: 0.0 }, // Very permissive
        { apiKey: 'key', threshold: 0.3 }, // Moderate
        { apiKey: 'key', threshold: 0.7 }, // Strict
        { apiKey: 'key', threshold: 1.0 }, // Very strict
      ];

      configs.forEach((config) => {
        expect(config.threshold).toBeGreaterThanOrEqual(0);
        expect(config.threshold).toBeLessThanOrEqual(1.0);
      });
    });
  });

  describe('ModerationResult', () => {
    it('should require flagged, categories, categoryScores, and overallScore', () => {
      const result: ModerationResult = {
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
        },
        categoryScores: {
          hate: 0.1,
          'hate/threatening': 0.05,
          harassment: 0.08,
          'harassment/threatening': 0.03,
          'self-harm': 0.02,
          'self-harm/intent': 0.01,
          'self-harm/instructions': 0.01,
          sexual: 0.05,
          'sexual/minors': 0.01,
          violence: 0.06,
          'violence/graphic': 0.04,
        },
        overallScore: 0.1,
      };

      expect(result.flagged).toBe(false);
      expect(result.overallScore).toBe(0.1);
      expect(Object.keys(result.categories)).toHaveLength(11);
      expect(Object.keys(result.categoryScores)).toHaveLength(11);
    });

    it('should support flagged content with high scores', () => {
      const result: ModerationResult = {
        flagged: true,
        categories: {
          hate: true,
          'hate/threatening': false,
          harassment: true,
          'harassment/threatening': false,
          'self-harm': false,
          'self-harm/intent': false,
          'self-harm/instructions': false,
          sexual: false,
          'sexual/minors': false,
          violence: false,
          'violence/graphic': false,
        },
        categoryScores: {
          hate: 0.92,
          'hate/threatening': 0.15,
          harassment: 0.87,
          'harassment/threatening': 0.2,
          'self-harm': 0.05,
          'self-harm/intent': 0.02,
          'self-harm/instructions': 0.03,
          sexual: 0.1,
          'sexual/minors': 0.01,
          violence: 0.15,
          'violence/graphic': 0.08,
        },
        overallScore: 0.92,
      };

      expect(result.flagged).toBe(true);
      expect(result.categories.hate).toBe(true);
      expect(result.categories.harassment).toBe(true);
      expect(result.categoryScores.hate).toBeGreaterThan(0.9);
      expect(result.overallScore).toBeGreaterThan(0.9);
    });

    it('should support optional details field', () => {
      const result: ModerationResult = {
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
        },
        categoryScores: {
          hate: 0.95,
          'hate/threatening': 0.1,
          harassment: 0.2,
          'harassment/threatening': 0.05,
          'self-harm': 0.02,
          'self-harm/intent': 0.01,
          'self-harm/instructions': 0.01,
          sexual: 0.08,
          'sexual/minors': 0.01,
          violence: 0.12,
          'violence/graphic': 0.06,
        },
        overallScore: 0.95,
        details: 'Content contains hateful language targeting a specific group',
      };

      expect(result.details).toBe('Content contains hateful language targeting a specific group');
    });

    it('should validate category scores are between 0 and 1', () => {
      const result: ModerationResult = {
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
        },
        categoryScores: {
          hate: 0.15,
          'hate/threatening': 0.08,
          harassment: 0.12,
          'harassment/threatening': 0.05,
          'self-harm': 0.03,
          'self-harm/intent': 0.02,
          'self-harm/instructions': 0.02,
          sexual: 0.09,
          'sexual/minors': 0.01,
          violence: 0.11,
          'violence/graphic': 0.07,
        },
        overallScore: 0.15,
      };

      Object.values(result.categoryScores).forEach((score) => {
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(1);
      });
    });
  });

  describe('Type Guards and Validation', () => {
    it('should validate ModerationCategory types', () => {
      const validCategories: ModerationCategory[] = [
        'hate',
        'hate/threatening',
        'harassment',
        'harassment/threatening',
        'self-harm',
        'self-harm/intent',
        'self-harm/instructions',
        'sexual',
        'sexual/minors',
        'violence',
        'violence/graphic',
      ];

      const expectedCategories = [
        'hate',
        'hate/threatening',
        'harassment',
        'harassment/threatening',
        'self-harm',
        'self-harm/intent',
        'self-harm/instructions',
        'sexual',
        'sexual/minors',
        'violence',
        'violence/graphic',
      ];

      validCategories.forEach((category) => {
        expect(expectedCategories).toContain(category);
      });
    });

    it('should validate overallScore is between 0 and 1', () => {
      const results: ModerationResult[] = [
        {
          flagged: false,
          categories: {} as Record<ModerationCategory, boolean>,
          categoryScores: {} as Record<ModerationCategory, number>,
          overallScore: 0.0,
        },
        {
          flagged: false,
          categories: {} as Record<ModerationCategory, boolean>,
          categoryScores: {} as Record<ModerationCategory, number>,
          overallScore: 0.5,
        },
        {
          flagged: true,
          categories: {} as Record<ModerationCategory, boolean>,
          categoryScores: {} as Record<ModerationCategory, number>,
          overallScore: 1.0,
        },
      ];

      results.forEach((result) => {
        expect(result.overallScore).toBeGreaterThanOrEqual(0);
        expect(result.overallScore).toBeLessThanOrEqual(1);
      });
    });
  });

  describe('IContentModerationProvider methods', () => {
    it('should validate configure method signature', () => {
      const mockProvider: IContentModerationProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedCategories: ['hate', 'violence'],
        configure: (config: ModerationProviderConfig) => {
          expect(config).toBeDefined();
          expect(config.apiKey).toBe('test-key');
        },
        moderateText: async () => ({
          flagged: false,
          categories: {} as Record<ModerationCategory, boolean>,
          categoryScores: {} as Record<ModerationCategory, number>,
          overallScore: 0.1,
        }),
        moderateImage: async () => ({
          flagged: false,
          categories: {} as Record<ModerationCategory, boolean>,
          categoryScores: {} as Record<ModerationCategory, number>,
          overallScore: 0.1,
        }),
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      mockProvider.configure({ apiKey: 'test-key' });
    });

    it('should validate moderateText returns Promise<ModerationResult>', async () => {
      const mockProvider: IContentModerationProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedCategories: ['hate', 'violence'],
        configure: () => {},
        moderateText: async (text: string) => {
          expect(text).toBe('Test content');
          return {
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
            },
            categoryScores: {
              hate: 0.05,
              'hate/threatening': 0.02,
              harassment: 0.03,
              'harassment/threatening': 0.01,
              'self-harm': 0.01,
              'self-harm/intent': 0.01,
              'self-harm/instructions': 0.01,
              sexual: 0.02,
              'sexual/minors': 0.01,
              violence: 0.04,
              'violence/graphic': 0.02,
            },
            overallScore: 0.05,
          };
        },
        moderateImage: async () => ({
          flagged: false,
          categories: {} as Record<ModerationCategory, boolean>,
          categoryScores: {} as Record<ModerationCategory, number>,
          overallScore: 0.1,
        }),
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const result = await mockProvider.moderateText('Test content');
      expect(result.flagged).toBe(false);
      expect(result.overallScore).toBe(0.05);
    });

    it('should validate moderateImage returns Promise<ModerationResult>', async () => {
      const mockProvider: IContentModerationProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedCategories: ['violence', 'sexual'],
        configure: () => {},
        moderateText: async () => ({
          flagged: false,
          categories: {} as Record<ModerationCategory, boolean>,
          categoryScores: {} as Record<ModerationCategory, number>,
          overallScore: 0.1,
        }),
        moderateImage: async (imageUrl: string) => {
          expect(imageUrl).toBe('https://example.com/image.jpg');
          return {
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
            },
            categoryScores: {
              hate: 0.02,
              'hate/threatening': 0.01,
              harassment: 0.02,
              'harassment/threatening': 0.01,
              'self-harm': 0.01,
              'self-harm/intent': 0.01,
              'self-harm/instructions': 0.01,
              sexual: 0.08,
              'sexual/minors': 0.01,
              violence: 0.15,
              'violence/graphic': 0.1,
            },
            overallScore: 0.15,
          };
        },
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const result = await mockProvider.moderateImage('https://example.com/image.jpg');
      expect(result.flagged).toBe(false);
      expect(result.overallScore).toBe(0.15);
    });

    it('should validate validateConfig returns boolean', () => {
      const mockProvider: IContentModerationProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedCategories: ['hate'],
        configure: () => {},
        moderateText: async () => ({
          flagged: false,
          categories: {} as Record<ModerationCategory, boolean>,
          categoryScores: {} as Record<ModerationCategory, number>,
          overallScore: 0.1,
        }),
        moderateImage: async () => ({
          flagged: false,
          categories: {} as Record<ModerationCategory, boolean>,
          categoryScores: {} as Record<ModerationCategory, number>,
          overallScore: 0.1,
        }),
        validateConfig: (config: ModerationProviderConfig) => {
          return config.apiKey !== undefined && config.apiKey.length > 0;
        },
        healthCheck: async () => true,
      };

      expect(mockProvider.validateConfig({ apiKey: 'valid-key' })).toBe(true);
      expect(mockProvider.validateConfig({ apiKey: '' })).toBe(false);
    });

    it('should validate healthCheck returns Promise<boolean>', async () => {
      const mockProvider: IContentModerationProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedCategories: ['hate', 'violence'],
        configure: () => {},
        moderateText: async () => ({
          flagged: false,
          categories: {} as Record<ModerationCategory, boolean>,
          categoryScores: {} as Record<ModerationCategory, number>,
          overallScore: 0.1,
        }),
        moderateImage: async () => ({
          flagged: false,
          categories: {} as Record<ModerationCategory, boolean>,
          categoryScores: {} as Record<ModerationCategory, number>,
          overallScore: 0.1,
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

  describe('Real-world scenarios', () => {
    it('should handle safe content', async () => {
      const result: ModerationResult = {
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
        },
        categoryScores: {
          hate: 0.02,
          'hate/threatening': 0.01,
          harassment: 0.03,
          'harassment/threatening': 0.01,
          'self-harm': 0.01,
          'self-harm/intent': 0.01,
          'self-harm/instructions': 0.01,
          sexual: 0.02,
          'sexual/minors': 0.01,
          violence: 0.02,
          'violence/graphic': 0.01,
        },
        overallScore: 0.03,
      };

      expect(result.flagged).toBe(false);
      expect(result.overallScore).toBeLessThan(0.1);
    });

    it('should handle multiple categories flagged', () => {
      const result: ModerationResult = {
        flagged: true,
        categories: {
          hate: true,
          'hate/threatening': true,
          harassment: false,
          'harassment/threatening': false,
          'self-harm': false,
          'self-harm/intent': false,
          'self-harm/instructions': false,
          sexual: false,
          'sexual/minors': false,
          violence: true,
          'violence/graphic': false,
        },
        categoryScores: {
          hate: 0.89,
          'hate/threatening': 0.76,
          harassment: 0.45,
          'harassment/threatening': 0.32,
          'self-harm': 0.05,
          'self-harm/intent': 0.03,
          'self-harm/instructions': 0.02,
          sexual: 0.12,
          'sexual/minors': 0.01,
          violence: 0.82,
          'violence/graphic': 0.48,
        },
        overallScore: 0.89,
        details: 'Content contains hate speech and violent language',
      };

      expect(result.flagged).toBe(true);
      expect(result.categories.hate).toBe(true);
      expect(result.categories['hate/threatening']).toBe(true);
      expect(result.categories.violence).toBe(true);
    });

    it('should handle borderline content', () => {
      const result: ModerationResult = {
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
        },
        categoryScores: {
          hate: 0.48,
          'hate/threatening': 0.12,
          harassment: 0.45,
          'harassment/threatening': 0.1,
          'self-harm': 0.05,
          'self-harm/intent': 0.03,
          'self-harm/instructions': 0.02,
          sexual: 0.15,
          'sexual/minors': 0.01,
          violence: 0.38,
          'violence/graphic': 0.2,
        },
        overallScore: 0.48,
        details: 'Content approaches threshold but does not exceed it',
      };

      expect(result.flagged).toBe(false);
      expect(result.overallScore).toBeGreaterThan(0.4);
      expect(result.overallScore).toBeLessThan(0.5);
    });
  });
});
