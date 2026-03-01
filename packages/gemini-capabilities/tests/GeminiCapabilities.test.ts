/**
 * GeminiCapabilities Tests
 * Tests the Gemini capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { GeminiCapabilities } from '../src/GeminiCapabilities.js';

describe('GeminiCapabilities', () => {
  let capabilities: GeminiCapabilities;

  beforeEach(() => {
    capabilities = new GeminiCapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Google Gemini');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('Google Gemini');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.modalities).toContain('text');
      expect(manifest.modalities).toContain('image');
      expect(manifest.modalities).toContain('video');
      expect(manifest.modalities).toContain('audio');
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

    it('should include Gemini 2.0 Flash Exp model', () => {
      const models = capabilities.getModels();
      const gemini20Flash = models.models.find((m) => m.id === 'gemini-2.0-flash-exp');

      expect(gemini20Flash).toBeDefined();
      expect(gemini20Flash?.name).toBe('Gemini 2.0 Flash Experimental');
      expect(gemini20Flash?.contextWindow).toBe(1048576);
      expect(gemini20Flash?.maxOutputTokens).toBe(8192);
    });

    it('should include Gemini 1.5 Pro model', () => {
      const models = capabilities.getModels();
      const gemini15Pro = models.models.find((m) => m.id === 'gemini-1.5-pro');

      expect(gemini15Pro).toBeDefined();
      expect(gemini15Pro?.name).toBe('Gemini 1.5 Pro');
      expect(gemini15Pro?.contextWindow).toBe(2097152); // 2M tokens
      expect(gemini15Pro?.maxOutputTokens).toBe(8192);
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

    it('should have pricing for Gemini 1.5 Pro', () => {
      const pricing = capabilities.getPricing();
      const proPricing = pricing.models['gemini-1.5-pro'];

      expect(proPricing).toBeDefined();
      expect(proPricing.input).toBe(1.25);
      expect(proPricing.output).toBe(5.0);
      expect(proPricing.cachedInput).toBe(0.3125);
    });

    it('should have free pricing for experimental models', () => {
      const pricing = capabilities.getPricing();
      const expPricing = pricing.models['gemini-2.0-flash-exp'];

      expect(expPricing).toBeDefined();
      expect(expPricing.input).toBe(0.0);
      expect(expPricing.output).toBe(0.0);
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(features.streaming).toBeDefined();
      expect(features.toolUse).toBeDefined();
      expect(features.vision).toBeDefined();
      expect(features.video).toBeDefined();
      expect(features.audio).toBeDefined();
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

    it('should indicate native multimodal is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.nativeMultimodal.supported).toBe(true);
    });

    it('should indicate video understanding is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.video.supported).toBe(true);
    });

    it('should indicate audio understanding is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.audio.supported).toBe(true);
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
      expect(capabilities.hasFeature('video')).toBe(true);
      expect(capabilities.hasFeature('audio')).toBe(true);
      expect(capabilities.hasFeature('nativeMultimodal')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('gemini-2.0-flash-exp');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Gemini 2.0 Flash Experimental');
      expect(model?.contextWindow).toBe(1048576);
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Google Gemini');
      expect(description).toContain('1.0.0');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('Google Gemini');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('Google Gemini');
    });
  });

  describe('estimateCost', () => {
    it('should calculate cost correctly for Gemini 1.5 Pro', () => {
      const cost = capabilities.estimateCost('gemini-1.5-pro', 1000, 500);

      // (1000/1000000) * 1.25 + (500/1000000) * 5.0 = 0.00125 + 0.0025 = 0.00375
      expect(cost).toBeCloseTo(0.00375, 5);
    });

    it('should calculate cost correctly for Gemini 1.5 Flash', () => {
      const cost = capabilities.estimateCost('gemini-1.5-flash', 1000000, 1000000);

      // (1000000/1000000) * 0.075 + (1000000/1000000) * 0.3 = 0.075 + 0.3 = 0.375
      expect(cost).toBeCloseTo(0.375, 3);
    });

    it('should calculate zero cost for experimental models', () => {
      const cost = capabilities.estimateCost('gemini-2.0-flash-exp', 1000000, 1000000);

      expect(cost).toBe(0);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateCost('non-existent-model', 1000, 500);
      }).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new GeminiCapabilities();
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

      expect(modelId).toBe('gemini-2.0-flash-exp'); // Free experimental model
    });

    it('should recommend fastest model when prioritizing speed', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeSpeed: true });

      // Flash 8B is fastest
      expect(modelId).toContain('flash');
    });

    it('should filter by vision requirements', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresVision: true,
      });

      expect(modelId).toBeTruthy();

      const model = capabilities.getModel(modelId);
      expect(model?.supportedModalities).toContain('image');
    });

    it('should filter by video requirements', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresVideo: true,
      });

      expect(modelId).toBeTruthy();

      const model = capabilities.getModel(modelId);
      expect(model?.supportedModalities).toContain('video');
    });

    it('should filter by audio requirements', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresAudio: true,
      });

      expect(modelId).toBeTruthy();

      const model = capabilities.getModel(modelId);
      expect(model?.supportedModalities).toContain('audio');
    });

    it('should filter by long context requirements', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresLongContext: true,
      });

      expect(modelId).toBeTruthy();

      const model = capabilities.getModel(modelId);
      expect(model?.contextWindow).toBeGreaterThanOrEqual(1000000);
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('Google Gemini');
    });

    it('should resolve Finnish translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('Google Gemini');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });
  });
});
