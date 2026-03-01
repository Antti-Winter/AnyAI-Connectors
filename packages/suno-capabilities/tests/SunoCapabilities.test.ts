/**
 * Tests for SunoCapabilities
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { SunoCapabilities } from '../src/SunoCapabilities.js';

describe('SunoCapabilities', () => {
  let capabilities: SunoCapabilities;

  beforeEach(() => {
    capabilities = new SunoCapabilities();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Suno AI');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest()', () => {
    it('should return manifest with provider info', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.provider.name).toBe('Suno AI');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('v1');
    });

    it('should include supported modalities', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.modalities).toContain('music');
      expect(manifest.modalities).toContain('audio');
    });

    it('should include supported languages', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.supportedLanguages).toBeInstanceOf(Array);
      expect(manifest.supportedLanguages.length).toBeGreaterThan(0);
      expect(manifest.supportedLanguages).toContain('en');
      expect(manifest.supportedLanguages).toContain('fi');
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
    });
  });

  describe('getModels()', () => {
    it('should return all available models', () => {
      const models = capabilities.getModels();

      expect(models.models).toBeInstanceOf(Array);
      expect(models.models.length).toBeGreaterThan(0);
    });

    it('should include chirp-v5 model', () => {
      const models = capabilities.getModels();
      const v5 = models.models.find((m) => m.id === 'chirp-v5');

      expect(v5).toBeDefined();
      expect(v5?.name).toBe('Suno V5');
      expect(v5?.maxDuration).toBe(480);
    });

    it('should include chirp-v4-5-plus model', () => {
      const models = capabilities.getModels();
      const v45plus = models.models.find((m) => m.id === 'chirp-v4-5-plus');

      expect(v45plus).toBeDefined();
      expect(v45plus?.name).toBe('Suno V4.5 Plus');
    });

    it('should include chirp-v4-5 model', () => {
      const models = capabilities.getModels();
      const v45 = models.models.find((m) => m.id === 'chirp-v4-5');

      expect(v45).toBeDefined();
      expect(v45?.name).toBe('Suno V4.5');
    });

    it('should include chirp-v4 model', () => {
      const models = capabilities.getModels();
      const v4 = models.models.find((m) => m.id === 'chirp-v4');

      expect(v4).toBeDefined();
      expect(v4?.name).toBe('Suno V4');
    });

    it('should include chirp-v3-5 model', () => {
      const models = capabilities.getModels();
      const v35 = models.models.find((m) => m.id === 'chirp-v3-5');

      expect(v35).toBeDefined();
      expect(v35?.name).toBe('Suno V3.5');
    });

    it('should include pricing information for each model', () => {
      const models = capabilities.getModels();

      models.models.forEach((model) => {
        expect(model.pricing).toBeDefined();
        expect(model.pricing?.currency).toBe('USD');
        expect(model.pricing?.perGeneration).toBeGreaterThan(0);
      });
    });

    it('should include capabilities for each model', () => {
      const models = capabilities.getModels();

      models.models.forEach((model) => {
        expect(model.capabilities).toBeDefined();
        expect(model.capabilities).toHaveProperty('vocals');
        expect(model.capabilities).toHaveProperty('instrumental');
      });
    });
  });

  describe('getPricing()', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.currency).toBe('USD');
      expect(pricing.unit).toBe('per generation');
    });

    it('should include pricing for all models', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.models['chirp-v5']).toBeDefined();
      expect(pricing.models['chirp-v4-5-plus']).toBeDefined();
      expect(pricing.models['chirp-v4-5']).toBeDefined();
      expect(pricing.models['chirp-v4']).toBeDefined();
      expect(pricing.models['chirp-v3-5']).toBeDefined();
    });

    it('should include feature pricing', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.features).toBeDefined();
      expect(pricing.features?.lyricsGeneration).toBeDefined();
      expect(pricing.features?.videoGeneration).toBeDefined();
    });
  });

  describe('getFeatures()', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(Object.keys(features).length).toBeGreaterThan(0);
    });

    it('should include async generation feature', () => {
      const features = capabilities.getFeatures();

      expect(features['asyncGeneration']).toBeDefined();
      expect(features['asyncGeneration']?.supported).toBe(true);
    });

    it('should include vocal generation feature', () => {
      const features = capabilities.getFeatures();

      expect(features['vocalGeneration']).toBeDefined();
      expect(features['vocalGeneration']?.supported).toBe(true);
    });

    it('should include instrumental mode feature', () => {
      const features = capabilities.getFeatures();

      expect(features['instrumentalMode']).toBeDefined();
      expect(features['instrumentalMode']?.supported).toBe(true);
    });

    it('should include custom mode feature', () => {
      const features = capabilities.getFeatures();

      expect(features['customMode']).toBeDefined();
      expect(features['customMode']?.supported).toBe(true);
    });

    it('should include lyrics generation feature', () => {
      const features = capabilities.getFeatures();

      expect(features['lyricsGeneration']).toBeDefined();
      expect(features['lyricsGeneration']?.supported).toBe(true);
    });

    it('should include video generation feature', () => {
      const features = capabilities.getFeatures();

      expect(features['videoGeneration']).toBeDefined();
      expect(features['videoGeneration']?.supported).toBe(true);
    });

    it('should include stem export feature', () => {
      const features = capabilities.getFeatures();

      expect(features['stemExport']).toBeDefined();
      expect(features['stemExport']?.supported).toBe(true);
    });
  });

  describe('getSupportedLanguages()', () => {
    it('should return array of supported languages', () => {
      const languages = capabilities.getSupportedLanguages();

      expect(languages).toBeInstanceOf(Array);
      expect(languages.length).toBeGreaterThan(0);
    });

    it('should include common languages', () => {
      const languages = capabilities.getSupportedLanguages();

      expect(languages).toContain('en');
      expect(languages).toContain('fi');
      expect(languages).toContain('sv');
    });
  });

  describe('hasFeature()', () => {
    it('should return true for supported features', () => {
      expect(capabilities.hasFeature('asyncGeneration')).toBe(true);
      expect(capabilities.hasFeature('vocalGeneration')).toBe(true);
      expect(capabilities.hasFeature('instrumentalMode')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonExistentFeature')).toBe(false);
    });
  });

  describe('getModel()', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('chirp-v5');

      expect(model).toBeDefined();
      expect(model?.id).toBe('chirp-v5');
      expect(model?.name).toBe('Suno V5');
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription()', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Suno AI');
      expect(description).toContain('1.0.0');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('Suno AI');
      expect(description).toContain('1.0.0');
    });

    it('should return description in Swedish', () => {
      const description = capabilities.getAIReadableDescription('sv');

      expect(description).toContain('Suno AI');
      expect(description).toContain('1.0.0');
    });

    it('should default to English for unsupported language', () => {
      const description = capabilities.getAIReadableDescription('xx');

      expect(description).toContain('Suno AI');
      expect(description).toContain('1.0.0');
    });

    it('should include key features', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Feature');
      expect(description.toLowerCase()).toContain('vocal');
    });

    it('should include available models', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Model');
      expect(description).toContain('V5');
    });
  });

  describe('estimateCost()', () => {
    it('should estimate cost for chirp-v5', () => {
      const cost = capabilities.estimateCost('chirp-v5', 1);

      expect(cost).toBe(0.02);
    });

    it('should estimate cost for chirp-v4-5-plus', () => {
      const cost = capabilities.estimateCost('chirp-v4-5-plus', 1);

      expect(cost).toBe(0.02);
    });

    it('should estimate cost for chirp-v4-5', () => {
      const cost = capabilities.estimateCost('chirp-v4-5', 1);

      expect(cost).toBe(0.015);
    });

    it('should estimate cost for multiple generations', () => {
      const cost = capabilities.estimateCost('chirp-v5', 5);

      expect(cost).toBe(0.1);
    });

    it('should throw error for non-existent model', () => {
      expect(() => capabilities.estimateCost('non-existent-model', 1)).toThrow();
    });
  });

  describe('getRecommendedModel()', () => {
    it('should recommend chirp-v5 for highest quality', () => {
      const model = capabilities.getRecommendedModel({
        prioritizeQuality: true,
      });

      expect(model).toBe('chirp-v5');
    });

    it('should recommend chirp-v3-5 for lowest cost', () => {
      const model = capabilities.getRecommendedModel({
        prioritizeCost: true,
      });

      expect(model).toBe('chirp-v3-5');
    });

    it('should recommend chirp-v4-5 for balanced performance', () => {
      const model = capabilities.getRecommendedModel({
        prioritizeSpeed: true,
      });

      expect(model).toBe('chirp-v4-5');
    });

    it('should recommend model with stem export when required', () => {
      const model = capabilities.getRecommendedModel({
        requiresStemExport: true,
      });

      expect(model).toBe('chirp-v5');
    });
  });

  describe('compareTo()', () => {
    it('should compare two capabilities', () => {
      const otherCapabilities = new SunoCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison).toBeDefined();
      expect(comparison.betterAt).toBeInstanceOf(Array);
      expect(comparison.worseAt).toBeInstanceOf(Array);
      expect(comparison.similar).toBeInstanceOf(Array);
    });
  });

  describe('checkDeprecationStatus()', () => {
    it('should return deprecation status', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status).toBeDefined();
      expect(status.hasDeprecated).toBeDefined();
      expect(status.deprecatedModels).toBeInstanceOf(Array);
      expect(status.warnings).toBeInstanceOf(Array);
    });

    it('should not have deprecated models for current release', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels.length).toBe(0);
    });
  });

  describe('resolveI18nKey()', () => {
    it('should resolve i18n key in English', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('Suno AI');
    });

    it('should resolve i18n key in Finnish', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('Suno AI');
    });

    it('should return key itself if not found', () => {
      const value = capabilities.resolveI18nKey('non.existent.key', 'en');

      expect(value).toBe('non.existent.key');
    });
  });
});
