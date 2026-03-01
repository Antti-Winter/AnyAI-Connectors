/**
 * ReplicateImageCapabilities Tests
 * Tests the Replicate Image capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ReplicateImageCapabilities } from '../src/ReplicateImageCapabilities.js';

describe('ReplicateImageCapabilities', () => {
  let capabilities: ReplicateImageCapabilities;

  beforeEach(() => {
    capabilities = new ReplicateImageCapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Replicate Image');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('Replicate Image');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.modalities).toContain('image');
      expect(manifest.modalities).not.toContain('text'); // Replicate Image is image-only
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
      expect(models.models.length).toBe(4); // flux-1.1-pro, ideogram-v3, recraft-v3, bytedance-seedream-3
    });

    it('should include FLUX 1.1 Pro model', () => {
      const models = capabilities.getModels();
      const flux = models.models.find((m) => m.id === 'flux-1.1-pro');

      expect(flux).toBeDefined();
      expect(flux?.name).toBe('FLUX 1.1 Pro');
      expect(flux?.capabilities?.textToImage).toBe(true);
      expect(flux?.capabilities?.imageToImage).toBe(true); // FLUX Redux support
      expect(flux?.capabilities?.asyncGeneration).toBe(true);
      expect(flux?.capabilities?.customDimensions).toBe(true);
      expect(flux?.pricing?.perImage).toBe(0.04);
    });

    it('should include Ideogram V3 model', () => {
      const models = capabilities.getModels();
      const ideogram = models.models.find((m) => m.id === 'ideogram-v3');

      expect(ideogram).toBeDefined();
      expect(ideogram?.name).toBe('Ideogram V3 Balanced');
      expect(ideogram?.capabilities?.textToImage).toBe(true);
      expect(ideogram?.capabilities?.textRendering).toBe(true);
      expect(ideogram?.capabilities?.asyncGeneration).toBe(true);
      expect(ideogram?.pricing?.perImage).toBe(0.08);
    });

    it('should include Recraft V3 model', () => {
      const models = capabilities.getModels();
      const recraft = models.models.find((m) => m.id === 'recraft-v3');

      expect(recraft).toBeDefined();
      expect(recraft?.name).toBe('Recraft V3');
      expect(recraft?.capabilities?.textToImage).toBe(true);
      expect(recraft?.capabilities?.vectorGeneration).toBe(true);
      expect(recraft?.capabilities?.asyncGeneration).toBe(true);
      expect(recraft?.capabilities?.customDimensions).toBe(true);
      expect(recraft?.pricing?.perImage).toBe(0.05);
    });

    it('should include Bytedance Seedream-3 model', () => {
      const models = capabilities.getModels();
      const seedream = models.models.find((m) => m.id === 'bytedance-seedream-3');

      expect(seedream).toBeDefined();
      expect(seedream?.name).toBe('Bytedance Seedream-3');
      expect(seedream?.capabilities?.textToImage).toBe(true);
      expect(seedream?.capabilities?.asyncGeneration).toBe(true);
      expect(seedream?.pricing?.perImage).toBe(0.06);
    });
  });

  describe('getPricing', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();

      expect(pricing).toBeDefined();
      expect(pricing.currency).toBe('USD');
      expect(pricing.unit).toBe('per image');
      expect(pricing.models).toBeDefined();
    });

    it('should have pricing for FLUX 1.1 Pro', () => {
      const pricing = capabilities.getPricing();
      const fluxPricing = pricing.models['flux-1.1-pro'];

      expect(fluxPricing).toBeDefined();
      expect(typeof fluxPricing).toBe('object');
      if (typeof fluxPricing === 'object' && fluxPricing !== null) {
        expect('perImage' in fluxPricing).toBe(true);
        expect(fluxPricing.perImage).toBe(0.04);
      }
    });

    it('should have pricing for Ideogram V3', () => {
      const pricing = capabilities.getPricing();
      const ideogramPricing = pricing.models['ideogram-v3'];

      expect(ideogramPricing).toBeDefined();
      expect(typeof ideogramPricing).toBe('object');
      if (typeof ideogramPricing === 'object' && ideogramPricing !== null) {
        expect('perImage' in ideogramPricing).toBe(true);
        expect(ideogramPricing.perImage).toBe(0.08);
      }
    });

    it('should have pricing for Recraft V3', () => {
      const pricing = capabilities.getPricing();
      const recraftPricing = pricing.models['recraft-v3'];

      expect(recraftPricing).toBeDefined();
      expect(typeof recraftPricing).toBe('object');
      if (typeof recraftPricing === 'object' && recraftPricing !== null) {
        expect('perImage' in recraftPricing).toBe(true);
        expect(recraftPricing.perImage).toBe(0.05);
      }
    });

    it('should have pricing for Bytedance Seedream-3', () => {
      const pricing = capabilities.getPricing();
      const seedreamPricing = pricing.models['bytedance-seedream-3'];

      expect(seedreamPricing).toBeDefined();
      expect(typeof seedreamPricing).toBe('object');
      if (typeof seedreamPricing === 'object' && seedreamPricing !== null) {
        expect('perImage' in seedreamPricing).toBe(true);
        expect(seedreamPricing.perImage).toBe(0.06);
      }
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(features.textToImage).toBeDefined();
      expect(features.asyncGeneration).toBeDefined();
      expect(features.customDimensions).toBeDefined();
      expect(features.textRendering).toBeDefined();
      expect(features.vectorGeneration).toBeDefined();
    });

    it('should indicate text-to-image is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.textToImage.supported).toBe(true);
    });

    it('should indicate async generation is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.asyncGeneration.supported).toBe(true);
    });

    it('should indicate custom dimensions are supported', () => {
      const features = capabilities.getFeatures();

      expect(features.customDimensions.supported).toBe(true);
    });

    it('should indicate text rendering is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.textRendering.supported).toBe(true);
    });

    it('should indicate vector generation is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.vectorGeneration.supported).toBe(true);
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
      expect(capabilities.hasFeature('textToImage')).toBe(true);
      expect(capabilities.hasFeature('asyncGeneration')).toBe(true);
      expect(capabilities.hasFeature('customDimensions')).toBe(true);
      expect(capabilities.hasFeature('textRendering')).toBe(true);
      expect(capabilities.hasFeature('vectorGeneration')).toBe(true);
    });

    it('should return false for unsupported or non-existent features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
      expect(capabilities.hasFeature('imageEditing')).toBe(false); // Not supported by Replicate Image
    });
  });

  describe('getModel', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('flux-1.1-pro');

      expect(model).toBeDefined();
      expect(model?.name).toBe('FLUX 1.1 Pro');
      expect(model?.capabilities?.textToImage).toBe(true);
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Replicate Image');
      expect(description).toContain('1.0.0');
      expect(description).toContain('flux-1.1-pro');
      expect(description).toContain('ideogram-v3');
      expect(description).toContain('recraft-v3');
      expect(description).toContain('bytedance-seedream-3');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('Replicate Image');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('Replicate Image');
    });
  });

  describe('estimateCost', () => {
    it('should calculate cost correctly for FLUX 1.1 Pro', () => {
      const cost = capabilities.estimateCost('flux-1.1-pro', 5);

      // 5 images at $0.04 each = $0.20
      expect(cost).toBeCloseTo(0.2, 2);
    });

    it('should calculate cost correctly for Ideogram V3', () => {
      const cost = capabilities.estimateCost('ideogram-v3', 3);

      // 3 images at $0.08 each = $0.24
      expect(cost).toBeCloseTo(0.24, 2);
    });

    it('should calculate cost correctly for Recraft V3', () => {
      const cost = capabilities.estimateCost('recraft-v3', 10);

      // 10 images at $0.05 each = $0.50
      expect(cost).toBeCloseTo(0.5, 2);
    });

    it('should calculate cost correctly for Bytedance Seedream-3', () => {
      const cost = capabilities.estimateCost('bytedance-seedream-3', 2);

      // 2 images at $0.06 each = $0.12
      expect(cost).toBeCloseTo(0.12, 2);
    });

    it('should calculate cost correctly for single image', () => {
      const cost = capabilities.estimateCost('flux-1.1-pro', 1);

      expect(cost).toBeCloseTo(0.04, 2);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateCost('non-existent-model', 1);
      }).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new ReplicateImageCapabilities();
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

    it('should have no deprecated models', () => {
      const status = capabilities.checkDeprecationStatus();

      // All models are current (FLUX 1.1 Pro, Ideogram V3, Recraft V3, Seedream-3)
      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels.length).toBe(0);
    });
  });

  describe('getRecommendedModel', () => {
    it('should recommend flux-1.1-pro when prioritizing cost', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeCost: true });

      expect(modelId).toBe('flux-1.1-pro'); // $0.04/image - cheapest
    });

    it('should recommend flux-1.1-pro when prioritizing quality', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeQuality: true });

      expect(modelId).toBe('flux-1.1-pro');
    });

    it('should recommend ideogram-v3 when requiring text rendering', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresTextRendering: true,
      });

      expect(modelId).toBe('ideogram-v3');
    });

    it('should recommend recraft-v3 when requiring vector generation', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresVectorGeneration: true,
      });

      expect(modelId).toBe('recraft-v3');
    });

    it('should recommend flux-1.1-pro when requiring image-to-image', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresImageToImage: true,
      });

      expect(modelId).toBe('flux-1.1-pro'); // FLUX Redux support
    });

    it('should recommend flux-1.1-pro when requiring custom dimensions', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresCustomDimensions: true,
      });

      // FLUX and Recraft support custom dimensions; FLUX is preferred
      expect(modelId).toBe('flux-1.1-pro');
    });

    it('should recommend ideogram-v3 when requiring style presets', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresStylePresets: true,
      });

      expect(modelId).toBe('ideogram-v3'); // 60+ style presets
    });

    it('should recommend a model when no specific requirements', () => {
      const modelId = capabilities.getRecommendedModel({});

      // Should default to FLUX 1.1 Pro
      expect(modelId).toBe('flux-1.1-pro');
    });

    it('should recommend flux-1.1-pro when only requiring async generation', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresAsync: true,
      });

      // All models support async; should default to FLUX
      expect(modelId).toBe('flux-1.1-pro');
    });

    it('should throw error when no models match requirements', () => {
      expect(() => {
        capabilities.getRecommendedModel({
          requiresTextRendering: true,
          requiresVectorGeneration: true, // No model supports both
        });
      }).toThrow('No models match the specified requirements');
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('Replicate Image');
    });

    it('should resolve Finnish translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('Replicate Image');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });
  });

  describe('Index exports', () => {
    it('should export ReplicateImageCapabilities class', async () => {
      const module = await import('../src/index.js');

      expect(module.ReplicateImageCapabilities).toBeDefined();
      expect(typeof module.ReplicateImageCapabilities).toBe('function');
    });
  });
});
