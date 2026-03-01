/**
 * Tests for SoundverseCapabilities
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { SoundverseCapabilities } from '../src/SoundverseCapabilities.js';

describe('SoundverseCapabilities', () => {
  let capabilities: SoundverseCapabilities;

  beforeEach(() => {
    capabilities = new SoundverseCapabilities();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Soundverse AI');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest()', () => {
    it('should return manifest with provider info', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.provider.name).toBe('Soundverse AI');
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

    it('should include soundverse-v1 model', () => {
      const models = capabilities.getModels();
      const v1 = models.models.find((m) => m.id === 'soundverse-v1');

      expect(v1).toBeDefined();
      expect(v1?.name).toBe('Soundverse V1');
    });

    it('should include pricing information for each model', () => {
      const models = capabilities.getModels();

      models.models.forEach((model) => {
        expect(model.pricing).toBeDefined();
        expect(model.pricing?.currency).toBe('USD');
      });
    });

    it('should include capabilities for each model', () => {
      const models = capabilities.getModels();

      models.models.forEach((model) => {
        expect(model.capabilities).toBeDefined();
        expect(model.capabilities).toHaveProperty('textToMusic');
        expect(model.capabilities).toHaveProperty('tempoControl');
      });
    });
  });

  describe('getPricing()', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.currency).toBe('USD');
      expect(pricing.unit).toBe('subscription');
    });

    it('should include pricing tiers', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.tiers).toBeDefined();
      expect(pricing.tiers?.starter).toBeDefined();
      expect(pricing.tiers?.growth).toBeDefined();
      expect(pricing.tiers?.scale).toBeDefined();
    });

    it('should have correct starter tier pricing', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.tiers?.starter.monthly).toBe(99);
    });

    it('should have correct growth tier pricing', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.tiers?.growth.monthly).toBe(599);
    });

    it('should have correct scale tier pricing', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.tiers?.scale.monthly).toBe(5999);
    });
  });

  describe('getFeatures()', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(Object.keys(features).length).toBeGreaterThan(0);
    });

    it('should include text-to-music feature', () => {
      const features = capabilities.getFeatures();

      expect(features['textToMusic']).toBeDefined();
      expect(features['textToMusic']?.supported).toBe(true);
    });

    it('should include tempo control feature', () => {
      const features = capabilities.getFeatures();

      expect(features['tempoControl']).toBeDefined();
      expect(features['tempoControl']?.supported).toBe(true);
    });

    it('should include duration control feature', () => {
      const features = capabilities.getFeatures();

      expect(features['durationControl']).toBeDefined();
      expect(features['durationControl']?.supported).toBe(true);
    });

    it('should include genre selection feature', () => {
      const features = capabilities.getFeatures();

      expect(features['genreSelection']).toBeDefined();
      expect(features['genreSelection']?.supported).toBe(true);
    });

    it('should include licensing options feature', () => {
      const features = capabilities.getFeatures();

      expect(features['licensingOptions']).toBeDefined();
      expect(features['licensingOptions']?.supported).toBe(true);
    });

    it('should not include async generation feature', () => {
      const features = capabilities.getFeatures();

      // Soundverse returns audio directly, not async
      expect(features['asyncGeneration']?.supported).toBe(false);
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
      expect(capabilities.hasFeature('textToMusic')).toBe(true);
      expect(capabilities.hasFeature('tempoControl')).toBe(true);
      expect(capabilities.hasFeature('durationControl')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonExistentFeature')).toBe(false);
    });
  });

  describe('getModel()', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('soundverse-v1');

      expect(model).toBeDefined();
      expect(model?.id).toBe('soundverse-v1');
      expect(model?.name).toBe('Soundverse V1');
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription()', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Soundverse AI');
      expect(description).toContain('1.0.0');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('Soundverse AI');
      expect(description).toContain('1.0.0');
    });

    it('should return description in Swedish', () => {
      const description = capabilities.getAIReadableDescription('sv');

      expect(description).toContain('Soundverse AI');
      expect(description).toContain('1.0.0');
    });

    it('should default to English for unsupported language', () => {
      const description = capabilities.getAIReadableDescription('xx');

      expect(description).toContain('Soundverse AI');
      expect(description).toContain('1.0.0');
    });

    it('should include key features', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Feature');
    });

    it('should include available models', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Model');
    });
  });

  describe('estimateCost()', () => {
    it('should estimate monthly cost for starter tier', () => {
      const cost = capabilities.estimateCost('starter', 1);

      expect(cost).toBe(99);
    });

    it('should estimate monthly cost for growth tier', () => {
      const cost = capabilities.estimateCost('growth', 1);

      expect(cost).toBe(599);
    });

    it('should estimate monthly cost for scale tier', () => {
      const cost = capabilities.estimateCost('scale', 1);

      expect(cost).toBe(5999);
    });

    it('should estimate cost for multiple months', () => {
      const cost = capabilities.estimateCost('starter', 12);

      expect(cost).toBe(1188);
    });

    it('should throw error for non-existent tier', () => {
      expect(() => capabilities.estimateCost('non-existent-tier', 1)).toThrow();
    });
  });

  describe('getRecommendedTier()', () => {
    it('should recommend starter for individual creators', () => {
      const tier = capabilities.getRecommendedTier({
        userType: 'individual',
      });

      expect(tier).toBe('starter');
    });

    it('should recommend growth for small teams', () => {
      const tier = capabilities.getRecommendedTier({
        userType: 'team',
      });

      expect(tier).toBe('growth');
    });

    it('should recommend scale for enterprise', () => {
      const tier = capabilities.getRecommendedTier({
        userType: 'enterprise',
      });

      expect(tier).toBe('scale');
    });
  });

  describe('getSupportedGenres()', () => {
    it('should return array of supported genres', () => {
      const genres = capabilities.getSupportedGenres();

      expect(genres).toBeInstanceOf(Array);
      expect(genres.length).toBeGreaterThan(0);
    });

    it('should include common genres', () => {
      const genres = capabilities.getSupportedGenres();

      expect(genres).toContain('Pop');
      expect(genres).toContain('Rock');
      expect(genres).toContain('Electronic');
    });
  });

  describe('getSupportedLicenseTypes()', () => {
    it('should return array of supported license types', () => {
      const licenses = capabilities.getSupportedLicenseTypes();

      expect(licenses).toBeInstanceOf(Array);
      expect(licenses.length).toBeGreaterThan(0);
    });

    it('should include all license types', () => {
      const licenses = capabilities.getSupportedLicenseTypes();

      expect(licenses).toContain('royalty-free');
      expect(licenses).toContain('sample');
      expect(licenses).toContain('distribution');
      expect(licenses).toContain('sync');
      expect(licenses).toContain('full-ownership');
    });
  });

  describe('compareTo()', () => {
    it('should compare two capabilities', () => {
      const otherCapabilities = new SoundverseCapabilities();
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

      expect(value).toBe('Soundverse AI');
    });

    it('should resolve i18n key in Finnish', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('Soundverse AI');
    });

    it('should return key itself if not found', () => {
      const value = capabilities.resolveI18nKey('non.existent.key', 'en');

      expect(value).toBe('non.existent.key');
    });
  });
});
