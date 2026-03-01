/**
 * Tests for SightengineCapabilities
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { SightengineCapabilities } from '../src/SightengineCapabilities.js';

describe('SightengineCapabilities', () => {
  let capabilities: SightengineCapabilities;

  beforeEach(() => {
    capabilities = new SightengineCapabilities();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Sightengine');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest()', () => {
    it('should return manifest with provider info', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.provider.name).toBe('Sightengine');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('1.0');
    });

    it('should include supported modalities', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.modalities).toContain('text');
      expect(manifest.modalities).toContain('image');
      expect(manifest.modalities).toContain('video');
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
      expect(manifest.authentication?.type).toBe('api_user_secret');
      expect(manifest.authentication?.required).toBe(true);
    });

    it('should include rate limits', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.rateLimits).toBeDefined();
      expect(manifest.rateLimits?.requestsPerSecond).toBe(10);
    });
  });

  describe('getModels()', () => {
    it('should return all available models', () => {
      const models = capabilities.getModels();

      expect(models.models).toBeInstanceOf(Array);
      expect(models.models.length).toBe(6);
    });

    it('should include nudity-2.1 model', () => {
      const models = capabilities.getModels();
      const nudity = models.models.find((m) => m.id === 'nudity-2.1');

      expect(nudity).toBeDefined();
      expect(nudity?.name).toBe('Nudity Detection 2.1');
      expect(nudity?.supportedModalities).toContain('image');
      expect(nudity?.supportedModalities).toContain('video');
    });

    it('should include text-content model', () => {
      const models = capabilities.getModels();
      const textContent = models.models.find((m) => m.id === 'text-content');

      expect(textContent).toBeDefined();
      expect(textContent?.name).toBe('Text Moderation ML');
      expect(textContent?.supportedModalities).toContain('text');
    });

    it('should include weapon model', () => {
      const models = capabilities.getModels();
      const weapon = models.models.find((m) => m.id === 'weapon');

      expect(weapon).toBeDefined();
      expect(weapon?.name).toBe('Weapon Detection');
    });

    it('should include gore-2.0 model', () => {
      const models = capabilities.getModels();
      const gore = models.models.find((m) => m.id === 'gore-2.0');

      expect(gore).toBeDefined();
      expect(gore?.name).toBe('Gore Detection 2.0');
    });

    it('should include offensive model', () => {
      const models = capabilities.getModels();
      const offensive = models.models.find((m) => m.id === 'offensive');

      expect(offensive).toBeDefined();
      expect(offensive?.name).toBe('Offensive Content Detection');
    });

    it('should include self-harm model', () => {
      const models = capabilities.getModels();
      const selfHarm = models.models.find((m) => m.id === 'self-harm');

      expect(selfHarm).toBeDefined();
      expect(selfHarm?.name).toBe('Self-Harm Detection');
    });
  });

  describe('getFeatures()', () => {
    it('should return features object', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(typeof features).toBe('object');
    });

    it('should support custom rules', () => {
      const features = capabilities.getFeatures();

      expect(features.customRules).toBeDefined();
      expect(features.customRules?.supported).toBe(true);
    });

    it('should support multi-model selection', () => {
      const features = capabilities.getFeatures();

      expect(features.multiModelSelection).toBeDefined();
      expect(features.multiModelSelection?.supported).toBe(true);
    });

    it('should support real-time moderation', () => {
      const features = capabilities.getFeatures();

      expect(features.realTimeModeration).toBeDefined();
      expect(features.realTimeModeration?.supported).toBe(true);
    });
  });

  describe('getPricing()', () => {
    it('should return pricing information', () => {
      const pricing = capabilities.getPricing();

      expect(pricing).toBeDefined();
      expect(pricing.currency).toBe('USD');
      expect(pricing.unit).toBe('per request');
    });

    it('should include model pricing', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.models).toBeDefined();
      expect(pricing.models['nudity-2.1']).toBeDefined();
      expect(pricing.models['text-content']).toBeDefined();
    });

    it('should have correct text-content pricing', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.models['text-content'].perRequest).toBe(0.001);
    });

    it('should have correct nudity-2.1 pricing', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.models['nudity-2.1'].perRequest).toBe(0.0035);
    });
  });

  describe('getAIReadableDescription()', () => {
    it('should return description in English by default', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('Provider: Sightengine');
      expect(description).toContain('Version: 1.0.0');
    });

    it('should return description in Finnish when requested', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('Provider: Sightengine');
      expect(description).toContain('Version: 1.0.0');
    });

    it('should include features in description', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('Key Features:');
    });

    it('should include models in description', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('Available Models:');
      expect(description).toContain('nudity-2.1');
      expect(description).toContain('text-content');
    });
  });

  describe('estimateCost()', () => {
    it('should estimate cost for text-content model', () => {
      const cost = capabilities.estimateCost('text-content', 1000);

      expect(cost).toBe(1.0); // 1000 * 0.001
    });

    it('should estimate cost for nudity-2.1 model', () => {
      const cost = capabilities.estimateCost('nudity-2.1', 1000);

      expect(cost).toBe(3.5); // 1000 * 0.0035
    });

    it('should throw error for unknown model', () => {
      expect(() => capabilities.estimateCost('unknown-model', 100)).toThrow(
        'Model unknown-model not found'
      );
    });
  });

  describe('getRecommendedModel()', () => {
    it('should recommend text-content for text modality', () => {
      const model = capabilities.getRecommendedModel({ modality: 'text' });

      expect(model).toBe('text-content');
    });

    it('should recommend text-content when prioritizing cost', () => {
      const model = capabilities.getRecommendedModel({ prioritizeCost: true });

      expect(model).toBe('text-content');
    });

    it('should recommend text-content when prioritizing speed', () => {
      const model = capabilities.getRecommendedModel({ prioritizeSpeed: true });

      expect(model).toBe('text-content');
    });

    it('should recommend nudity-2.1 by default (quality)', () => {
      const model = capabilities.getRecommendedModel({});

      expect(model).toBe('nudity-2.1');
    });

    it('should throw error for unsupported modality', () => {
      expect(() => capabilities.getRecommendedModel({ modality: 'audio' as 'text' })).toThrow();
    });
  });

  describe('compareTo()', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new SightengineCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison).toHaveProperty('betterAt');
      expect(comparison).toHaveProperty('worseAt');
      expect(comparison).toHaveProperty('similar');
    });

    it('should find similar features when comparing to itself', () => {
      const otherCapabilities = new SightengineCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison.similar.length).toBeGreaterThan(0);
    });
  });

  describe('checkDeprecationStatus()', () => {
    it('should return no deprecated models currently', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels).toHaveLength(0);
      expect(status.warnings).toHaveLength(0);
    });
  });
});
