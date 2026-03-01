/**
 * Tests for OpenAIModerationCapabilities
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { OpenAIModerationCapabilities } from '../src/OpenAIModerationCapabilities.js';

describe('OpenAIModerationCapabilities', () => {
  let capabilities: OpenAIModerationCapabilities;

  beforeEach(() => {
    capabilities = new OpenAIModerationCapabilities();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('OpenAI Moderation');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest()', () => {
    it('should return manifest with provider info', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.provider.name).toBe('OpenAI Moderation');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('v1');
    });

    it('should include supported modalities', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.modalities).toContain('text');
      expect(manifest.modalities).toContain('image');
    });

    it('should include supported languages', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.supportedLanguages).toBeInstanceOf(Array);
      expect(manifest.supportedLanguages.length).toBeGreaterThan(0);
      expect(manifest.supportedLanguages).toContain('en');
      expect(manifest.supportedLanguages).toContain('fi');
      expect(manifest.supportedLanguages).toContain('sv');
    });

    it('should include authentication info', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.authentication).toBeDefined();
      expect(manifest.authentication?.type).toBe('bearer');
      expect(manifest.authentication?.required).toBe(true);
    });

    it('should include rate limits', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.rateLimits).toBeDefined();
      expect(manifest.rateLimits?.requestsPerMinute).toBe(60);
      expect(manifest.rateLimits?.requestsPerDay).toBe(10000);
    });
  });

  describe('getModels()', () => {
    it('should return all available models', () => {
      const models = capabilities.getModels();

      expect(models.models).toBeInstanceOf(Array);
      expect(models.models.length).toBeGreaterThan(0);
    });

    it('should include omni-moderation-latest model', () => {
      const models = capabilities.getModels();
      const omni = models.models.find((m) => m.id === 'omni-moderation-latest');

      expect(omni).toBeDefined();
      expect(omni?.name).toBe('Omni Moderation Latest');
      expect(omni?.supportedModalities).toContain('text');
      expect(omni?.supportedModalities).toContain('image');
    });

    it('should include text-moderation-latest model', () => {
      const models = capabilities.getModels();
      const textLatest = models.models.find((m) => m.id === 'text-moderation-latest');

      expect(textLatest).toBeDefined();
      expect(textLatest?.name).toBe('Text Moderation Latest');
      expect(textLatest?.supportedModalities).toContain('text');
    });

    it('should include text-moderation-stable model', () => {
      const models = capabilities.getModels();
      const textStable = models.models.find((m) => m.id === 'text-moderation-stable');

      expect(textStable).toBeDefined();
      expect(textStable?.name).toBe('Text Moderation Stable');
    });

    it('should include pricing information', () => {
      const models = capabilities.getModels();
      const omni = models.models.find((m) => m.id === 'omni-moderation-latest');

      expect(omni?.pricing).toBeDefined();
      expect(omni?.pricing?.perRequest).toBe(0.0);
    });

    it('should include categories for each model', () => {
      const models = capabilities.getModels();
      const omni = models.models.find((m) => m.id === 'omni-moderation-latest');

      expect(omni?.categories).toBeDefined();
      expect(omni?.categories).toContain('hate');
      expect(omni?.categories).toContain('violence');
      expect(omni?.categories).toContain('sexual');
    });
  });

  describe('getPricing()', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.currency).toBe('USD');
      expect(pricing.unit).toBe('per request');
      expect(pricing.models).toBeDefined();
    });

    it('should indicate models are free', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.models['omni-moderation-latest']).toBeDefined();
      expect(pricing.models['omni-moderation-latest'].perRequest).toBe(0.0);
      expect(pricing.models['text-moderation-latest'].perRequest).toBe(0.0);
      expect(pricing.models['text-moderation-stable'].perRequest).toBe(0.0);
    });

    it('should include notes about free tier', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.notes).toBeDefined();
      expect(pricing.notes).toBeInstanceOf(Array);
      expect(pricing.notes?.some((note) => note.includes('free'))).toBe(true);
    });
  });

  describe('getFeatures()', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(typeof features).toBe('object');
    });

    it('should include multimodal feature', () => {
      const features = capabilities.getFeatures();

      expect(features['multimodal']).toBeDefined();
      expect(features['multimodal'].supported).toBe(true);
    });

    it('should include text moderation feature', () => {
      const features = capabilities.getFeatures();

      expect(features['textModeration']).toBeDefined();
      expect(features['textModeration'].supported).toBe(true);
    });

    it('should include image moderation feature', () => {
      const features = capabilities.getFeatures();

      expect(features['imageModeration']).toBeDefined();
      expect(features['imageModeration'].supported).toBe(true);
    });

    it('should include multilingual feature', () => {
      const features = capabilities.getFeatures();

      expect(features['multilingual']).toBeDefined();
      expect(features['multilingual'].supported).toBe(true);
    });

    it('should include categories feature with details', () => {
      const features = capabilities.getFeatures();

      expect(features['categories']).toBeDefined();
      expect(features['categories'].supported).toBe(true);
      expect(features['categories'].categories).toBeDefined();
      expect(features['categories'].categories).toBeInstanceOf(Array);
    });

    it('should include free tier feature', () => {
      const features = capabilities.getFeatures();

      expect(features['freeTier']).toBeDefined();
      expect(features['freeTier'].supported).toBe(true);
    });
  });

  describe('hasFeature()', () => {
    it('should return true for supported features', () => {
      expect(capabilities.hasFeature('multimodal')).toBe(true);
      expect(capabilities.hasFeature('textModeration')).toBe(true);
      expect(capabilities.hasFeature('imageModeration')).toBe(true);
      expect(capabilities.hasFeature('multilingual')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonExistentFeature')).toBe(false);
      expect(capabilities.hasFeature('videoModeration')).toBe(false);
    });
  });

  describe('getModel()', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('omni-moderation-latest');

      expect(model).toBeDefined();
      expect(model?.id).toBe('omni-moderation-latest');
      expect(model?.name).toBe('Omni Moderation Latest');
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getSupportedLanguages()', () => {
    it('should return array of supported languages', () => {
      const languages = capabilities.getSupportedLanguages();

      expect(languages).toBeInstanceOf(Array);
      expect(languages).toContain('en');
      expect(languages).toContain('fi');
      expect(languages).toContain('sv');
    });
  });

  describe('getAIReadableDescription()', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Provider: OpenAI Moderation');
      expect(description).toContain('Version: 1.0.0');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('Provider: OpenAI Moderation');
      expect(description).toContain('Version: 1.0.0');
    });

    it('should return description in Swedish', () => {
      const description = capabilities.getAIReadableDescription('sv');

      expect(description).toContain('Provider: OpenAI Moderation');
      expect(description).toContain('Version: 1.0.0');
    });

    it('should include models information', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Omni Moderation Latest');
      expect(description).toContain('omni-moderation-latest');
    });

    it('should include pricing information', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description.toLowerCase()).toContain('free');
    });
  });

  describe('estimateCost()', () => {
    it('should return 0 for omni-moderation-latest', () => {
      const cost = capabilities.estimateCost('omni-moderation-latest', 100);

      expect(cost).toBe(0);
    });

    it('should return 0 for text-moderation-latest', () => {
      const cost = capabilities.estimateCost('text-moderation-latest', 50);

      expect(cost).toBe(0);
    });

    it('should return 0 for any number of requests', () => {
      const cost = capabilities.estimateCost('omni-moderation-latest', 10000);

      expect(cost).toBe(0);
    });

    it('should throw error for invalid model', () => {
      expect(() => {
        capabilities.estimateCost('invalid-model', 1);
      }).toThrow('Model invalid-model not found');
    });
  });

  describe('getRecommendedModel()', () => {
    it('should recommend omni-moderation-latest for quality priority', () => {
      const model = capabilities.getRecommendedModel({
        prioritizeQuality: true,
      });

      expect(model).toBe('omni-moderation-latest');
    });

    it('should recommend omni-moderation-latest for cost priority', () => {
      const model = capabilities.getRecommendedModel({
        prioritizeCost: true,
      });

      expect(model).toBe('omni-moderation-latest');
    });

    it('should recommend omni-moderation-latest for speed priority', () => {
      const model = capabilities.getRecommendedModel({
        prioritizeSpeed: true,
      });

      expect(model).toBe('omni-moderation-latest');
    });

    it('should recommend omni-moderation-latest by default', () => {
      const model = capabilities.getRecommendedModel({});

      expect(model).toBe('omni-moderation-latest');
    });
  });

  describe('compareTo()', () => {
    it('should compare features with another provider', () => {
      const otherCapabilities = new OpenAIModerationCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison).toHaveProperty('betterAt');
      expect(comparison).toHaveProperty('worseAt');
      expect(comparison).toHaveProperty('similar');
      expect(Array.isArray(comparison.betterAt)).toBe(true);
      expect(Array.isArray(comparison.worseAt)).toBe(true);
      expect(Array.isArray(comparison.similar)).toBe(true);
    });
  });

  describe('checkDeprecationStatus()', () => {
    it('should return deprecation status', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status).toHaveProperty('hasDeprecated');
      expect(status).toHaveProperty('deprecatedModels');
      expect(status).toHaveProperty('warnings');
      expect(typeof status.hasDeprecated).toBe('boolean');
      expect(Array.isArray(status.deprecatedModels)).toBe(true);
      expect(Array.isArray(status.warnings)).toBe(true);
    });

    it('should indicate no deprecated models currently', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels.length).toBe(0);
    });
  });
});
