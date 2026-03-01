/**
 * StabilityAICapabilities Tests
 * Tests the Stability AI capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { StabilityAICapabilities } from '../src/StabilityAICapabilities.js';

describe('StabilityAICapabilities', () => {
  let capabilities: StabilityAICapabilities;

  beforeEach(() => {
    capabilities = new StabilityAICapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Stability AI');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('Stability AI');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.modalities).toContain('image');
      expect(manifest.modalities).not.toContain('text'); // Stability AI is image-only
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
      expect(models.models.length).toBe(5); // core, ultra, sd3-medium, sd3-large, sd3-large-turbo
    });

    it('should include stable-image-core model', () => {
      const models = capabilities.getModels();
      const core = models.models.find((m) => m.id === 'stable-image-core');

      expect(core).toBeDefined();
      expect(core?.name).toBe('Stable Image Core');
      expect(core?.capabilities?.textToImage).toBe(true);
      expect(core?.capabilities?.stylePresets).toBe(true);
      expect(core?.supportedSizes).toContain('1024x1024');
      expect(core?.supportedSizes).toContain('1024x1792');
      expect(core?.supportedSizes).toContain('1792x1024');
    });

    it('should include stable-image-ultra model', () => {
      const models = capabilities.getModels();
      const ultra = models.models.find((m) => m.id === 'stable-image-ultra');

      expect(ultra).toBeDefined();
      expect(ultra?.name).toBe('Stable Image Ultra');
      expect(ultra?.capabilities?.textToImage).toBe(true);
      expect(ultra?.capabilities?.highQuality).toBe(true);
    });

    it('should include SD3 models', () => {
      const models = capabilities.getModels();
      const sd3Medium = models.models.find((m) => m.id === 'sd3-medium');
      const sd3Large = models.models.find((m) => m.id === 'sd3-large');
      const sd3LargeTurbo = models.models.find((m) => m.id === 'sd3-large-turbo');

      expect(sd3Medium).toBeDefined();
      expect(sd3Large).toBeDefined();
      expect(sd3LargeTurbo).toBeDefined();

      expect(sd3Medium?.name).toBe('Stable Diffusion 3 Medium');
      expect(sd3Medium?.capabilities?.textToImage).toBe(true);
      expect(sd3Medium?.capabilities?.cfgScale).toBe(true);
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

    it('should have pricing for stable-image-core', () => {
      const pricing = capabilities.getPricing();
      const corePricing = pricing.models['stable-image-core'];

      expect(corePricing).toBeDefined();
      expect(typeof corePricing).toBe('object');
    });

    it('should have pricing for stable-image-ultra', () => {
      const pricing = capabilities.getPricing();
      const ultraPricing = pricing.models['stable-image-ultra'];

      expect(ultraPricing).toBeDefined();
      expect(typeof ultraPricing).toBe('object');
    });

    it('should have pricing for SD3 models', () => {
      const pricing = capabilities.getPricing();
      const sd3MediumPricing = pricing.models['sd3-medium'];
      const sd3LargePricing = pricing.models['sd3-large'];
      const sd3LargeTurboPricing = pricing.models['sd3-large-turbo'];

      expect(sd3MediumPricing).toBeDefined();
      expect(sd3LargePricing).toBeDefined();
      expect(sd3LargeTurboPricing).toBeDefined();
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(features.textToImage).toBeDefined();
      expect(features.controlSketch).toBeDefined();
      expect(features.controlStructure).toBeDefined();
      expect(features.controlStyle).toBeDefined();
      expect(features.upscaling).toBeDefined();
    });

    it('should indicate text-to-image is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.textToImage.supported).toBe(true);
    });

    it('should indicate control features are supported', () => {
      const features = capabilities.getFeatures();

      expect(features.controlSketch.supported).toBe(true);
      expect(features.controlStructure.supported).toBe(true);
      expect(features.controlStyle.supported).toBe(true);
    });

    it('should indicate upscaling is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.upscaling.supported).toBe(true);
      expect(features.upscaling.modes).toContain('conservative');
      expect(features.upscaling.modes).toContain('fast');
      expect(features.upscaling.modes).toContain('creative');
    });

    it('should indicate inpainting is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.inpainting.supported).toBe(true);
    });

    it('should indicate style presets are supported', () => {
      const features = capabilities.getFeatures();

      expect(features.stylePresets.supported).toBe(true);
      expect(features.stylePresets.count).toBe(17);
      expect(features.stylePresets.presets).toContain('3d-model');
      expect(features.stylePresets.presets).toContain('anime');
      expect(features.stylePresets.presets).toContain('photographic');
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
      expect(capabilities.hasFeature('controlSketch')).toBe(true);
      expect(capabilities.hasFeature('controlStructure')).toBe(true);
      expect(capabilities.hasFeature('controlStyle')).toBe(true);
      expect(capabilities.hasFeature('upscaling')).toBe(true);
      expect(capabilities.hasFeature('inpainting')).toBe(true);
      expect(capabilities.hasFeature('stylePresets')).toBe(true);
    });

    it('should return false for unsupported or non-existent features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('stable-image-core');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Stable Image Core');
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

      expect(description).toContain('Stability AI');
      expect(description).toContain('1.0.0');
      expect(description).toContain('stable-image-core');
      expect(description).toContain('stable-image-ultra');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('Stability AI');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('Stability AI');
    });
  });

  describe('estimateCost', () => {
    it('should calculate cost correctly for stable-image-core', () => {
      const cost = capabilities.estimateCost('stable-image-core', 10);

      expect(cost).toBeGreaterThan(0);
    });

    it('should calculate cost correctly for stable-image-ultra', () => {
      const cost = capabilities.estimateCost('stable-image-ultra', 5);

      expect(cost).toBeGreaterThan(0);
    });

    it('should calculate cost correctly for SD3 models', () => {
      const costMedium = capabilities.estimateCost('sd3-medium', 10);
      const costLarge = capabilities.estimateCost('sd3-large', 10);
      const costLargeTurbo = capabilities.estimateCost('sd3-large-turbo', 10);

      expect(costMedium).toBeGreaterThan(0);
      expect(costLarge).toBeGreaterThan(0);
      expect(costLargeTurbo).toBeGreaterThan(0);

      // Ultra should be more expensive than Core
      const costCore = capabilities.estimateCost('stable-image-core', 10);
      const costUltra = capabilities.estimateCost('stable-image-ultra', 10);
      expect(costUltra).toBeGreaterThan(costCore);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateCost('non-existent-model', 1);
      }).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new StabilityAICapabilities();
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
    it('should recommend stable-image-core as default balanced model', () => {
      const modelId = capabilities.getRecommendedModel({});

      expect(modelId).toBeTruthy();
      expect([
        'stable-image-core',
        'stable-image-ultra',
        'sd3-medium',
        'sd3-large',
        'sd3-large-turbo',
      ]).toContain(modelId);
    });

    it('should recommend stable-image-ultra when prioritizing quality', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeQuality: true });

      expect(modelId).toBe('stable-image-ultra');
    });

    it('should recommend stable-image-core when prioritizing cost', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeCost: true });

      expect(modelId).toBe('stable-image-core');
    });

    it('should recommend sd3-large-turbo when prioritizing speed', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeSpeed: true });

      expect(modelId).toBe('sd3-large-turbo');
    });

    it('should filter by control features requirement', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresControlNet: true,
      });

      expect(modelId).toBeTruthy();
    });

    it('should filter by upscaling requirement', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresUpscaling: true,
      });

      expect(modelId).toBeTruthy();
    });

    it('should filter by inpainting requirement', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresInpainting: true,
      });

      expect(modelId).toBeTruthy();
    });

    it('should filter by style presets requirement', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresStylePresets: true,
      });

      expect(modelId).toBeTruthy();
      // SD3 models don't support style presets
      expect(modelId).not.toContain('sd3');
    });

    it('should filter by multiple requirements successfully', () => {
      // This combination IS possible: stable-image-core supports both ControlNet and style presets
      const modelId = capabilities.getRecommendedModel({
        requiresControlNet: true,
        requiresStylePresets: true,
        prioritizeCost: true,
      });

      expect(modelId).toBe('stable-image-core');
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('Stability AI');
    });

    it('should resolve Finnish translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('Stability AI');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });
  });

  describe('Index exports', () => {
    it('should export StabilityAICapabilities class', async () => {
      const module = await import('../src/index.js');

      expect(module.StabilityAICapabilities).toBeDefined();
      expect(typeof module.StabilityAICapabilities).toBe('function');
    });
  });
});
