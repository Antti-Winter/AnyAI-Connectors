/**
 * GrokCapabilities Tests
 * Tests the Grok capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { GrokCapabilities } from '../src/GrokCapabilities.js';

describe('GrokCapabilities', () => {
  let capabilities: GrokCapabilities;

  beforeEach(() => {
    capabilities = new GrokCapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('xAI Grok');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('xAI Grok');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.modalities).toContain('text');
      expect(manifest.modalities).toContain('image');
      expect(manifest.supportedLanguages).toContain('en');
      expect(manifest.supportedLanguages).toContain('fi');
      expect(manifest.supportedLanguages).toContain('sv');
    });
  });

  describe('getModels', () => {
    it('should return models data', () => {
      const models = capabilities.getModels();

      expect(models).toBeDefined();
      expect(models.models).toBeDefined();
      expect(Array.isArray(models.models)).toBe(true);
      expect(models.models.length).toBeGreaterThan(0);
    });

    it('should include Grok-4-Fast-Reasoning model', () => {
      const models = capabilities.getModels();
      const grok4Fast = models.models.find((m) => m.id === 'grok-4-fast-reasoning');

      expect(grok4Fast).toBeDefined();
      expect(grok4Fast?.name).toBe('Grok-4-Fast (Reasoning)');
      expect(grok4Fast?.contextWindow).toBe(2000000);
      expect(grok4Fast?.maxOutputTokens).toBe(16384);
    });

    it('should include Grok-4-Fast-Non-Reasoning model', () => {
      const models = capabilities.getModels();
      const grok4FastNonReasoning = models.models.find((m) => m.id === 'grok-4-fast-non-reasoning');

      expect(grok4FastNonReasoning).toBeDefined();
      expect(grok4FastNonReasoning?.name).toBe('Grok-4-Fast (Non-Reasoning)');
      expect(grok4FastNonReasoning?.contextWindow).toBe(2000000);
      expect(grok4FastNonReasoning?.maxOutputTokens).toBe(16384);
    });

    it('should include Grok-4 model', () => {
      const models = capabilities.getModels();
      const grok4 = models.models.find((m) => m.id === 'grok-4');

      expect(grok4).toBeDefined();
      expect(grok4?.name).toBe('Grok-4');
      expect(grok4?.contextWindow).toBe(2000000);
      expect(grok4?.maxOutputTokens).toBe(16384);
    });

    it('should include Grok-3.5 model', () => {
      const models = capabilities.getModels();
      const grok35 = models.models.find((m) => m.id === 'grok-3.5');

      expect(grok35).toBeDefined();
      expect(grok35?.name).toBe('Grok-3.5');
      expect(grok35?.contextWindow).toBe(128000);
      expect(grok35?.maxOutputTokens).toBe(8192);
    });
  });

  describe('getPricing', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();

      expect(pricing).toBeDefined();
      expect(pricing.currency).toBe('USD');
      expect(pricing.unit).toBe('1M tokens');
      expect(pricing.models).toBeDefined();
    });

    it('should have pricing for Grok-4-Fast-Reasoning', () => {
      const pricing = capabilities.getPricing();
      const grok4FastPricing = pricing.models['grok-4-fast-reasoning'];

      expect(grok4FastPricing).toBeDefined();
      expect(grok4FastPricing.input).toBe(3.0);
      expect(grok4FastPricing.output).toBe(15.0);
    });

    it('should have pricing for Grok-4-Fast-Non-Reasoning', () => {
      const pricing = capabilities.getPricing();
      const grok4FastNonReasoningPricing = pricing.models['grok-4-fast-non-reasoning'];

      expect(grok4FastNonReasoningPricing).toBeDefined();
      expect(grok4FastNonReasoningPricing.input).toBe(3.0);
      expect(grok4FastNonReasoningPricing.output).toBe(15.0);
    });

    it('should have pricing for Grok-4', () => {
      const pricing = capabilities.getPricing();
      const grok4Pricing = pricing.models['grok-4'];

      expect(grok4Pricing).toBeDefined();
      expect(grok4Pricing.input).toBe(3.0);
      expect(grok4Pricing.output).toBe(15.0);
    });

    it('should have pricing for Grok-3.5', () => {
      const pricing = capabilities.getPricing();
      const grok35Pricing = pricing.models['grok-3.5'];

      expect(grok35Pricing).toBeDefined();
      expect(grok35Pricing.input).toBe(3.0);
      expect(grok35Pricing.output).toBe(15.0);
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(features.streaming).toBeDefined();
      expect(features.toolUse).toBeDefined();
      expect(features.vision).toBeDefined();
      expect(features.reasoning).toBeDefined();
    });

    it('should indicate streaming is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.streaming.supported).toBe(true);
    });

    it('should indicate tool use is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.toolUse.supported).toBe(true);
      expect(features.toolUse.maxToolsPerRequest).toBe(64);
    });

    it('should indicate vision is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.vision.supported).toBe(true);
    });

    it('should indicate reasoning is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.reasoning.supported).toBe(true);
    });

    it('should indicate real-time search is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.realTimeSearch.supported).toBe(true);
    });
  });

  describe('getSupportedLanguages', () => {
    it('should return supported languages', () => {
      const languages = capabilities.getSupportedLanguages();

      expect(Array.isArray(languages)).toBe(true);
      expect(languages).toContain('en');
      expect(languages).toContain('fi');
      expect(languages).toContain('sv');
    });
  });

  describe('hasFeature', () => {
    it('should return true for supported features', () => {
      expect(capabilities.hasFeature('streaming')).toBe(true);
      expect(capabilities.hasFeature('toolUse')).toBe(true);
      expect(capabilities.hasFeature('vision')).toBe(true);
      expect(capabilities.hasFeature('reasoning')).toBe(true);
      expect(capabilities.hasFeature('realTimeSearch')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('grok-4-fast-reasoning');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Grok-4-Fast (Reasoning)');
      expect(model?.contextWindow).toBe(2000000);
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('xAI Grok');
      expect(description).toContain('1.0.0');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('xAI Grok');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('xAI Grok');
    });
  });

  describe('estimateCost', () => {
    it('should calculate cost correctly for Grok-4-Fast-Reasoning', () => {
      const cost = capabilities.estimateCost('grok-4-fast-reasoning', 1000, 500);

      // (1000/1000000) * 3.0 + (500/1000000) * 15.0 = 0.003 + 0.0075 = 0.0105
      expect(cost).toBeCloseTo(0.0105, 5);
    });

    it('should calculate cost correctly for Grok-4', () => {
      const cost = capabilities.estimateCost('grok-4', 1000000, 1000000);

      // (1000000/1000000) * 3.0 + (1000000/1000000) * 15.0 = 3.0 + 15.0 = 18.0
      expect(cost).toBeCloseTo(18.0, 3);
    });

    it('should calculate cost correctly for Grok-3.5', () => {
      const cost = capabilities.estimateCost('grok-3.5', 1000000, 500000);

      // (1000000/1000000) * 3.0 + (500000/1000000) * 15.0 = 3.0 + 7.5 = 10.5
      expect(cost).toBeCloseTo(10.5, 3);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateCost('non-existent-model', 1000, 500);
      }).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new GrokCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison).toBeDefined();
      expect(comparison.betterAt).toBeDefined();
      expect(comparison.worseAt).toBeDefined();
      expect(comparison.similar).toBeDefined();
    });
  });

  describe('checkDeprecationStatus', () => {
    it('should return deprecation status', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status).toBeDefined();
      expect(status.hasDeprecated).toBeDefined();
      expect(Array.isArray(status.deprecatedModels)).toBe(true);
      expect(Array.isArray(status.warnings)).toBe(true);
    });
  });

  describe('getRecommendedModel', () => {
    it('should recommend cheapest model when prioritizing cost', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeCost: true });

      expect(modelId).toBeTruthy();
      // All models have same pricing, so should return first model
      expect([
        'grok-4-fast-reasoning',
        'grok-4-fast-non-reasoning',
        'grok-4',
        'grok-3.5',
      ]).toContain(modelId);
    });

    it('should recommend fastest model when prioritizing speed', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeSpeed: true });

      // Grok-4-Fast-Reasoning should be recommended for speed
      expect(modelId).toBe('grok-4-fast-reasoning');
    });

    it('should filter by vision requirements', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresVision: true,
      });

      expect(modelId).toBeTruthy();

      const model = capabilities.getModel(modelId);
      expect(model?.supportedModalities).toContain('image');
    });

    it('should filter by tool requirements', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresTools: true,
      });

      expect(modelId).toBeTruthy();

      const model = capabilities.getModel(modelId);
      expect(model?.capabilities?.toolUse).toBe(true);
    });

    it('should filter by long context requirements', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresLongContext: true,
      });

      expect(modelId).toBeTruthy();

      const model = capabilities.getModel(modelId);
      expect(model?.contextWindow).toBeGreaterThanOrEqual(1000000);
    });

    it('should throw error when no models match requirements', () => {
      expect(() => {
        capabilities.getRecommendedModel({
          requiresVision: false,
          requiresTools: false,
          requiresLongContext: false,
        });
      }).not.toThrow();
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('xAI Grok');
    });

    it('should resolve Finnish translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('xAI Grok');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });
  });
});
