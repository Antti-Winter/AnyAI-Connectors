/**
 * DeepSeekCapabilities Tests
 * Tests the DeepSeek capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { DeepSeekCapabilities } from '../src/DeepSeekCapabilities.js';

describe('DeepSeekCapabilities', () => {
  let capabilities: DeepSeekCapabilities;

  beforeEach(() => {
    capabilities = new DeepSeekCapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('DeepSeek');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('DeepSeek');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.modalities).toContain('text');
      expect(manifest.modalities).not.toContain('image'); // DeepSeek is text-only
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
      expect(models.models.length).toBe(2); // deepseek-chat and deepseek-reasoner
    });

    it('should include DeepSeek Chat model', () => {
      const models = capabilities.getModels();
      const chat = models.models.find((m) => m.id === 'deepseek-chat');

      expect(chat).toBeDefined();
      expect(chat?.name).toBe('DeepSeek Chat');
      expect(chat?.contextWindow).toBe(128000);
      expect(chat?.maxOutputTokens).toBe(8192);
      expect(chat?.capabilities?.reasoning).toBe(false);
    });

    it('should include DeepSeek Reasoner model', () => {
      const models = capabilities.getModels();
      const reasoner = models.models.find((m) => m.id === 'deepseek-reasoner');

      expect(reasoner).toBeDefined();
      expect(reasoner?.name).toBe('DeepSeek Reasoner');
      expect(reasoner?.contextWindow).toBe(128000);
      expect(reasoner?.maxOutputTokens).toBe(8192);
      expect(reasoner?.capabilities?.reasoning).toBe(true);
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

    it('should have pricing for DeepSeek Chat', () => {
      const pricing = capabilities.getPricing();
      const chatPricing = pricing.models['deepseek-chat'];

      expect(chatPricing).toBeDefined();
      expect(chatPricing.cachedInput).toBe(0.028);
      expect(chatPricing.input).toBe(0.28);
      expect(chatPricing.output).toBe(0.42);
    });

    it('should have pricing for DeepSeek Reasoner', () => {
      const pricing = capabilities.getPricing();
      const reasonerPricing = pricing.models['deepseek-reasoner'];

      expect(reasonerPricing).toBeDefined();
      expect(reasonerPricing.cachedInput).toBe(0.028);
      expect(reasonerPricing.input).toBe(0.28);
      expect(reasonerPricing.output).toBe(0.42);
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
      expect(features.contextCaching).toBeDefined();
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

    it('should indicate vision is NOT supported', () => {
      const features = capabilities.getFeatures();

      expect(features.vision.supported).toBe(false);
    });

    it('should indicate reasoning is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.reasoning.supported).toBe(true);
      expect(features.reasoning.dualMode).toBe(true);
      expect(features.reasoning.exposedReasoning).toBe(true);
    });

    it('should indicate context caching is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.contextCaching.supported).toBe(true);
      expect(features.contextCaching.automatic).toBe(true);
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
      expect(capabilities.hasFeature('reasoning')).toBe(true);
      expect(capabilities.hasFeature('contextCaching')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('vision')).toBe(false);
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('deepseek-chat');

      expect(model).toBeDefined();
      expect(model?.name).toBe('DeepSeek Chat');
      expect(model?.contextWindow).toBe(128000);
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('DeepSeek');
      expect(description).toContain('1.0.0');
      expect(description).toContain('deepseek-chat');
      expect(description).toContain('deepseek-reasoner');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('DeepSeek');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('DeepSeek');
    });
  });

  describe('estimateCost', () => {
    it('should calculate cost correctly for DeepSeek Chat with 50% cache hit rate', () => {
      const cost = capabilities.estimateCost('deepseek-chat', 1000000, 500000);

      // 50% cache hits (default):
      // Cache hits: (500000/1000000) * 0.028 = 0.014
      // Cache misses: (500000/1000000) * 0.28 = 0.14
      // Output: (500000/1000000) * 0.42 = 0.21
      // Total: 0.014 + 0.14 + 0.21 = 0.364
      expect(cost).toBeCloseTo(0.364, 3);
    });

    it('should calculate cost correctly with 100% cache hit rate', () => {
      const cost = capabilities.estimateCost('deepseek-chat', 1000000, 500000, 1.0);

      // 100% cache hits:
      // Cache hits: (1000000/1000000) * 0.028 = 0.028
      // Cache misses: 0
      // Output: (500000/1000000) * 0.42 = 0.21
      // Total: 0.028 + 0.21 = 0.238
      expect(cost).toBeCloseTo(0.238, 3);
    });

    it('should calculate cost correctly with 0% cache hit rate', () => {
      const cost = capabilities.estimateCost('deepseek-chat', 1000000, 500000, 0.0);

      // 0% cache hits:
      // Cache hits: 0
      // Cache misses: (1000000/1000000) * 0.28 = 0.28
      // Output: (500000/1000000) * 0.42 = 0.21
      // Total: 0.28 + 0.21 = 0.49
      expect(cost).toBeCloseTo(0.49, 3);
    });

    it('should calculate cost correctly for DeepSeek Reasoner', () => {
      const cost = capabilities.estimateCost('deepseek-reasoner', 1000000, 1000000, 0.5);

      // 50% cache hits:
      // Cache hits: (500000/1000000) * 0.028 = 0.014
      // Cache misses: (500000/1000000) * 0.28 = 0.14
      // Output: (1000000/1000000) * 0.42 = 0.42
      // Total: 0.014 + 0.14 + 0.42 = 0.574
      expect(cost).toBeCloseTo(0.574, 3);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateCost('non-existent-model', 1000, 500);
      }).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new DeepSeekCapabilities();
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

    it('should not have deprecated models (training data cutoff is recent)', () => {
      const status = capabilities.checkDeprecationStatus();

      // DeepSeek models have 2024-12 cutoff, which is recent
      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels.length).toBe(0);
    });
  });

  describe('getRecommendedModel', () => {
    it('should recommend deepseek-chat when prioritizing speed', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeSpeed: true });

      expect(modelId).toBe('deepseek-chat');
    });

    it('should recommend deepseek-chat when prioritizing cost', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeCost: true });

      expect(modelId).toBe('deepseek-chat');
    });

    it('should recommend deepseek-reasoner when requiring reasoning', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresReasoning: true,
      });

      expect(modelId).toBe('deepseek-reasoner');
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
      expect(model?.contextWindow).toBeGreaterThanOrEqual(64000);
    });

    it('should throw error when requiring vision (not supported)', () => {
      expect(() => {
        capabilities.getRecommendedModel({
          requiresVision: true,
        });
      }).toThrow('No models match the specified requirements');
    });

    it('should recommend a model when no specific requirements', () => {
      const modelId = capabilities.getRecommendedModel({});

      expect(modelId).toBeTruthy();
      expect(['deepseek-chat', 'deepseek-reasoner']).toContain(modelId);
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('DeepSeek');
    });

    it('should resolve Finnish translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('DeepSeek');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });
  });

  describe('Index exports', () => {
    it('should export DeepSeekCapabilities class', async () => {
      const module = await import('../src/index.js');

      expect(module.DeepSeekCapabilities).toBeDefined();
      expect(typeof module.DeepSeekCapabilities).toBe('function');
    });
  });
});
