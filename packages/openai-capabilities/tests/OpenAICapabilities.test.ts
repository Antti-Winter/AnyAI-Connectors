/**
 * OpenAICapabilities Tests
 * Tests the OpenAI capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { OpenAICapabilities } from '../src/OpenAICapabilities.js';

describe('OpenAICapabilities', () => {
  let capabilities: OpenAICapabilities;

  beforeEach(() => {
    capabilities = new OpenAICapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('OpenAI');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('OpenAI');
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

    it('should include GPT-4o model', () => {
      const models = capabilities.getModels();
      const gpt4o = models.models.find((m) => m.id === 'gpt-4o');

      expect(gpt4o).toBeDefined();
      expect(gpt4o?.name).toBe('GPT-4o');
      expect(gpt4o?.contextWindow).toBe(128000);
      expect(gpt4o?.maxOutputTokens).toBe(16384);
    });

    it('should include GPT-4o-mini model', () => {
      const models = capabilities.getModels();
      const gpt4oMini = models.models.find((m) => m.id === 'gpt-4o-mini');

      expect(gpt4oMini).toBeDefined();
      expect(gpt4oMini?.name).toBe('GPT-4o Mini');
      expect(gpt4oMini?.contextWindow).toBe(128000);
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

    it('should have pricing for GPT-4o', () => {
      const pricing = capabilities.getPricing();
      const gpt4oPricing = pricing.models['gpt-4o'];

      expect(gpt4oPricing).toBeDefined();
      expect(gpt4oPricing.input).toBe(2.5);
      expect(gpt4oPricing.output).toBe(10.0);
    });

    it('should have pricing for GPT-4o-mini', () => {
      const pricing = capabilities.getPricing();
      const gpt4oMiniPricing = pricing.models['gpt-4o-mini'];

      expect(gpt4oMiniPricing).toBeDefined();
      expect(gpt4oMiniPricing.input).toBe(0.15);
      expect(gpt4oMiniPricing.output).toBe(0.6);
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(features.streaming).toBeDefined();
      expect(features.toolUse).toBeDefined();
      expect(features.vision).toBeDefined();
      expect(features.jsonMode).toBeDefined();
      expect(features.structuredOutputs).toBeDefined();
    });

    it('should indicate streaming is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.streaming.supported).toBe(true);
    });

    it('should indicate tool use is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.toolUse.supported).toBe(true);
      expect(features.toolUse.maxToolsPerRequest).toBe(128);
    });

    it('should indicate JSON mode is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.jsonMode.supported).toBe(true);
    });

    it('should indicate structured outputs is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.structuredOutputs.supported).toBe(true);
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
      expect(capabilities.hasFeature('jsonMode')).toBe(true);
      expect(capabilities.hasFeature('structuredOutputs')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('gpt-4o');

      expect(model).toBeDefined();
      expect(model?.name).toBe('GPT-4o');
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

      expect(description).toContain('OpenAI');
      expect(description).toContain('1.0.0');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('OpenAI');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('OpenAI');
    });
  });

  describe('estimateCost', () => {
    it('should calculate cost correctly for GPT-4o', () => {
      const cost = capabilities.estimateCost('gpt-4o', 1000, 500);

      // (1000/1000000) * 2.5 + (500/1000000) * 10.0 = 0.0025 + 0.005 = 0.0075
      expect(cost).toBeCloseTo(0.0075, 4);
    });

    it('should calculate cost correctly for GPT-4o-mini', () => {
      const cost = capabilities.estimateCost('gpt-4o-mini', 1000000, 1000000);

      // (1000000/1000000) * 0.15 + (1000000/1000000) * 0.6 = 0.15 + 0.6 = 0.75
      expect(cost).toBeCloseTo(0.75, 2);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateCost('non-existent-model', 1000, 500);
      }).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new OpenAICapabilities();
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

      expect(modelId).toBe('gpt-4o-mini'); // Cheapest model
    });

    it('should recommend fastest model when prioritizing speed', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeSpeed: true });

      // gpt-4o-mini is fastest
      expect(modelId).toContain('gpt-4o-mini');
    });

    it('should filter by requirements', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresVision: true,
        requiresTools: true,
      });

      expect(modelId).toBeTruthy();

      const model = capabilities.getModel(modelId);
      expect(model?.supportedModalities).toContain('image');
    });

    it('should filter by JSON mode requirement', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresJsonMode: true,
      });

      expect(modelId).toBeTruthy();

      const model = capabilities.getModel(modelId);
      expect(model?.capabilities?.jsonMode).toBe(true);
    });

    it('should filter by structured outputs requirement', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresStructuredOutputs: true,
      });

      expect(modelId).toBeTruthy();

      const model = capabilities.getModel(modelId);
      expect(model?.capabilities?.structuredOutputs).toBe(true);
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('OpenAI');
    });

    it('should resolve Finnish translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('OpenAI');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });
  });
});
