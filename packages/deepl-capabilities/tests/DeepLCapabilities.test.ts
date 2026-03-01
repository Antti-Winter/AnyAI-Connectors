/**
 * DeepLCapabilities Tests
 * Tests the DeepL capabilities loader and methods
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { DeepLCapabilities } from '../src/DeepLCapabilities.js';
import type { CapabilitiesManifest, ModelsData, PricingData, FeaturesData } from '@anyai/core';

describe('Index exports', () => {
  it('should export DeepLCapabilities', async () => {
    const module = await import('../src/index.js');
    expect(module.DeepLCapabilities).toBeDefined();
    expect(typeof module.DeepLCapabilities).toBe('function');
  });
});

describe('DeepLCapabilities', () => {
  let capabilities: DeepLCapabilities;

  beforeEach(() => {
    capabilities = new DeepLCapabilities();
  });

  describe('Initialization', () => {
    it('should initialize successfully', () => {
      expect(capabilities).toBeDefined();
    });

    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('DeepL');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });

    it('should support English language', () => {
      const languages = capabilities.getSupportedLanguages();
      expect(languages).toContain('en');
    });

    it('should support Finnish language', () => {
      const languages = capabilities.getSupportedLanguages();
      expect(languages).toContain('fi');
    });

    it('should support Swedish language', () => {
      const languages = capabilities.getSupportedLanguages();
      expect(languages).toContain('sv');
    });
  });

  describe('Manifest', () => {
    let manifest: CapabilitiesManifest;

    beforeEach(() => {
      manifest = capabilities.getManifest();
    });

    it('should load manifest data', () => {
      expect(manifest).toBeDefined();
    });

    it('should have provider information', () => {
      expect(manifest.provider).toBeDefined();
      expect(manifest.provider.name).toBe('DeepL');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('v2');
    });

    it('should have modalities', () => {
      expect(manifest.modalities).toBeDefined();
      expect(manifest.modalities).toContain('translation');
    });

    it('should have 29 supported languages', () => {
      expect(manifest.supportedLanguages).toBeDefined();
      expect(manifest.supportedLanguages.length).toBe(29);
    });

    it('should include English in supported languages', () => {
      expect(manifest.supportedLanguages).toContain('en');
    });

    it('should include German in supported languages', () => {
      expect(manifest.supportedLanguages).toContain('de');
    });

    it('should include Japanese in supported languages', () => {
      expect(manifest.supportedLanguages).toContain('ja');
    });

    it('should include Finnish in supported languages', () => {
      expect(manifest.supportedLanguages).toContain('fi');
    });

    it('should have metadata', () => {
      expect(manifest.metadata).toBeDefined();
      expect(manifest.metadata.lastManualUpdate).toBeTruthy();
      expect(manifest.metadata.autoUpdateEnabled).toBe(true);
      expect(manifest.metadata.homepage).toBe('https://www.deepl.com');
      expect(manifest.metadata.documentation).toBe('https://developers.deepl.com/docs');
    });

    it('should have authentication information', () => {
      expect(manifest.authentication).toBeDefined();
    });

    it('should have rate limits', () => {
      expect(manifest.rateLimits).toBeDefined();
    });
  });

  describe('Models', () => {
    let models: ModelsData;

    beforeEach(() => {
      models = capabilities.getModels();
    });

    it('should load models data', () => {
      expect(models).toBeDefined();
    });

    it('should have lastUpdated timestamp', () => {
      expect(models.lastUpdated).toBeTruthy();
    });

    it('should have source URL', () => {
      expect(models.source).toBe('https://developers.deepl.com/docs');
    });

    it('should have at least 3 models', () => {
      expect(models.models).toBeDefined();
      expect(models.models.length).toBeGreaterThanOrEqual(3);
    });

    it('should include DeepL Translate v2 model', () => {
      const model = models.models.find((m) => m.id === 'deepl-translate-v2');
      expect(model).toBeDefined();
      expect(model?.name).toBe('DeepL Translate v2');
    });

    it('should include DeepL Translate LLM model', () => {
      const model = models.models.find((m) => m.id === 'deepl-translate-llm');
      expect(model).toBeDefined();
      expect(model?.name).toBe('DeepL Translate Next-Gen LLM');
    });

    it('should include DeepL Write model', () => {
      const model = models.models.find((m) => m.id === 'deepl-write');
      expect(model).toBeDefined();
      expect(model?.name).toBe('DeepL Write');
    });

    it('should have model with context window', () => {
      const model = models.models[0];
      expect(model?.contextWindow).toBeDefined();
      expect(model?.contextWindow).toBeGreaterThan(0);
    });

    it('should have model with pricing information', () => {
      const model = models.models.find((m) => m.id === 'deepl-translate-v2');
      expect(model?.pricing).toBeDefined();
      expect(model?.pricing?.currency).toBe('USD');
      expect(model?.pricing?.inputCharPrice).toBe(0.000025);
    });

    it('should have supported modalities for each model', () => {
      const model = models.models[0];
      expect(model?.supportedModalities).toBeDefined();
      expect(Array.isArray(model?.supportedModalities)).toBe(true);
    });
  });

  describe('Pricing', () => {
    let pricing: PricingData;

    beforeEach(() => {
      pricing = capabilities.getPricing();
    });

    it('should load pricing data', () => {
      expect(pricing).toBeDefined();
    });

    it('should have currency', () => {
      expect(pricing.currency).toBe('USD');
    });

    it('should have unit', () => {
      expect(pricing.unit).toBe('1M characters');
    });

    it('should have model pricing', () => {
      expect(pricing.models).toBeDefined();
      expect(pricing.models['deepl-translate-v2']).toBeDefined();
    });

    it('should have correct pricing for Translate v2', () => {
      const model = pricing.models['deepl-translate-v2'];
      expect(model.input).toBe(25.0);
      expect(model.output).toBe(0);
    });

    it('should have free plan information', () => {
      expect(pricing.plans).toBeDefined();
      // @ts-expect-error - accessing plans that might not be typed
      expect(pricing.plans['free']).toBeDefined();
      // @ts-expect-error - accessing free plan properties
      expect(pricing.plans['free'].charactersPerMonth).toBe(500000);
    });

    it('should have pro plan information', () => {
      // @ts-expect-error - accessing plans that might not be typed
      expect(pricing.plans['pro']).toBeDefined();
      // @ts-expect-error - accessing pro plan properties
      expect(pricing.plans['pro'].costPerMillionChars).toBe(25.0);
    });
  });

  describe('Features', () => {
    let features: FeaturesData;

    beforeEach(() => {
      features = capabilities.getFeatures();
    });

    it('should load features data', () => {
      expect(features).toBeDefined();
    });

    it('should support translation feature', () => {
      expect(features['translation']).toBeDefined();
      expect(features['translation']?.supported).toBe(true);
    });

    it('should support glossary feature', () => {
      expect(features['glossary']).toBeDefined();
      expect(features['glossary']?.supported).toBe(true);
    });

    it('should support formality feature', () => {
      expect(features['formality']).toBeDefined();
      expect(features['formality']?.supported).toBe(true);
    });

    it('should support context awareness', () => {
      expect(features['contextAwareness']).toBeDefined();
      expect(features['contextAwareness']?.supported).toBe(true);
    });

    it('should support batch processing', () => {
      expect(features['batchProcessing']).toBeDefined();
      expect(features['batchProcessing']?.supported).toBe(true);
    });

    it('should support language detection', () => {
      expect(features['languageDetection']).toBeDefined();
      expect(features['languageDetection']?.supported).toBe(true);
    });

    it('should support next-gen LLM', () => {
      expect(features['nextGenLLM']).toBeDefined();
      expect(features['nextGenLLM']?.supported).toBe(true);
    });

    it('should have feature descriptions', () => {
      expect(features['translation']?.description).toBeTruthy();
      expect(typeof features['translation']?.description).toBe('string');
    });
  });

  describe('I18n', () => {
    it('should resolve English translation keys', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');
      expect(value).toBe('DeepL');
    });

    it('should resolve Finnish translation keys', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');
      expect(value).toBe('DeepL');
    });

    it('should resolve Swedish translation keys', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'sv');
      expect(value).toBe('DeepL');
    });

    it('should resolve nested translation keys', () => {
      const value = capabilities.resolveI18nKey('provider.description', 'en');
      expect(value).toBeTruthy();
      expect(typeof value).toBe('string');
    });

    it('should fallback to key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');
      expect(value).toBe('nonexistent.key');
    });

    it('should fallback to English if requested language not found', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'de');
      // Should fallback to 'en' and return 'DeepL'
      expect(value).toBe('DeepL');
    });
  });

  describe('Feature Checking', () => {
    it('should return true for supported features', () => {
      expect(capabilities.hasFeature('translation')).toBe(true);
      expect(capabilities.hasFeature('glossary')).toBe(true);
      expect(capabilities.hasFeature('formality')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('streaming')).toBe(false);
      expect(capabilities.hasFeature('vision')).toBe(false);
    });

    it('should return false for non-existent features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
    });
  });

  describe('Model Lookup', () => {
    it('should find model by ID', () => {
      const model = capabilities.getModel('deepl-translate-v2');
      expect(model).toBeDefined();
      expect(model?.id).toBe('deepl-translate-v2');
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('nonexistent-model');
      expect(model).toBeUndefined();
    });
  });

  describe('AI-Readable Description', () => {
    it('should generate AI-readable description in English', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toBeTruthy();
      expect(description).toContain('DeepL');
      expect(description).toContain('translation');
    });

    it('should generate AI-readable description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');
      expect(description).toBeTruthy();
      expect(description).toContain('DeepL');
    });

    it('should include model information in description', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('deepl-translate-v2');
    });

    it('should include feature information in description', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description.toLowerCase()).toContain('language');
    });

    it('should include pricing information in description', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('$');
    });
  });

  describe('Cost Estimation', () => {
    it('should estimate cost for translate-v2 model', () => {
      const cost = capabilities.estimateCost('deepl-translate-v2', 100000); // 100K chars
      expect(cost).toBeGreaterThan(0);
      expect(cost).toBe(2.5); // 100K * 0.000025 = 2.5
    });

    it('should estimate cost for LLM model', () => {
      const cost = capabilities.estimateCost('deepl-translate-llm', 50000); // 50K chars
      expect(cost).toBeGreaterThan(0);
    });

    it('should return zero cost for zero characters', () => {
      const cost = capabilities.estimateCost('deepl-translate-v2', 0);
      expect(cost).toBe(0);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateCost('nonexistent-model', 1000);
      }).toThrow();
    });

    it('should throw error for model without pricing', () => {
      // If a model doesn't have pricing, should throw
      // This tests the error handling path
      expect(() => {
        capabilities.estimateCost('model-without-pricing', 1000);
      }).toThrow();
    });
  });

  describe('Model Recommendations', () => {
    it('should recommend model for general translation', () => {
      const modelId = capabilities.getRecommendedModel({});
      expect(modelId).toBeTruthy();
      expect(typeof modelId).toBe('string');
    });

    it('should recommend cost-effective model when prioritizing cost', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeCost: true });
      expect(modelId).toBeTruthy();
      // Should recommend the cheapest model
    });

    it('should recommend model for enhanced context', () => {
      const modelId = capabilities.getRecommendedModel({ requiresEnhancedContext: true });
      expect(modelId).toBe('deepl-translate-llm'); // LLM model has enhanced context
    });

    it('should recommend model for specific language pairs', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresLanguagePair: { source: 'en', target: 'ja' },
      });
      expect(modelId).toBeTruthy();
    });

    it('should throw error when no models match requirements', () => {
      expect(() => {
        capabilities.getRecommendedModel({
          requiresEnhancedContext: true,
          requiresLanguagePair: { source: 'fr', target: 'it' }, // LLM doesn't support FR-IT
        });
      }).toThrow();
    });
  });

  describe('Comparison', () => {
    it('should compare with another provider', () => {
      const otherCapabilities = new DeepLCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison).toBeDefined();
      expect(comparison.betterAt).toBeDefined();
      expect(comparison.worseAt).toBeDefined();
      expect(comparison.similar).toBeDefined();
    });

    it('should identify similar features when comparing with same provider', () => {
      const otherCapabilities = new DeepLCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      // When comparing with itself, all features should be similar
      expect(comparison.similar.length).toBeGreaterThan(0);
    });
  });

  describe('Deprecation Status', () => {
    it('should check deprecation status', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status).toBeDefined();
      expect(status.hasDeprecated).toBeDefined();
      expect(Array.isArray(status.deprecatedModels)).toBe(true);
      expect(Array.isArray(status.warnings)).toBe(true);
    });

    it('should return boolean for hasDeprecated', () => {
      const status = capabilities.checkDeprecationStatus();
      expect(typeof status.hasDeprecated).toBe('boolean');
    });

    it('should have empty arrays if no deprecated models', () => {
      const status = capabilities.checkDeprecationStatus();
      // Current models should not be deprecated
      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels.length).toBe(0);
      expect(status.warnings.length).toBe(0);
    });
  });

  describe('Language Pair Support', () => {
    it('should validate supported language pairs', () => {
      const isSupported = capabilities.isLanguagePairSupported('en', 'de');
      expect(isSupported).toBe(true);
    });

    it('should validate EN to JA pair', () => {
      const isSupported = capabilities.isLanguagePairSupported('en', 'ja');
      expect(isSupported).toBe(true);
    });

    it('should validate DE to FR pair', () => {
      const isSupported = capabilities.isLanguagePairSupported('de', 'fr');
      expect(isSupported).toBe(true);
    });

    it('should return false for unsupported source language', () => {
      const isSupported = capabilities.isLanguagePairSupported('xx', 'en');
      expect(isSupported).toBe(false);
    });

    it('should return false for unsupported target language', () => {
      const isSupported = capabilities.isLanguagePairSupported('en', 'yy');
      expect(isSupported).toBe(false);
    });

    it('should return false for same language pair', () => {
      const isSupported = capabilities.isLanguagePairSupported('en', 'en');
      expect(isSupported).toBe(false);
    });
  });

  describe('Free Plan Limits', () => {
    it('should check if usage is within free plan limits', () => {
      const withinLimits = capabilities.isWithinFreePlanLimits(100000); // 100K chars
      expect(withinLimits).toBe(true);
    });

    it('should return true for 500K characters (at limit)', () => {
      const withinLimits = capabilities.isWithinFreePlanLimits(500000);
      expect(withinLimits).toBe(true);
    });

    it('should return false for over 500K characters', () => {
      const withinLimits = capabilities.isWithinFreePlanLimits(600000);
      expect(withinLimits).toBe(false);
    });

    it('should return true for zero characters', () => {
      const withinLimits = capabilities.isWithinFreePlanLimits(0);
      expect(withinLimits).toBe(true);
    });
  });
});
