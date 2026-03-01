/**
 * DallECapabilities Tests
 * Tests the DALL-E capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { DallECapabilities } from '../src/DallECapabilities.js';

describe('DallECapabilities', () => {
  let capabilities: DallECapabilities;

  beforeEach(() => {
    capabilities = new DallECapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('DALL-E');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('DALL-E');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.modalities).toContain('image');
      expect(manifest.modalities).not.toContain('text'); // DALL-E is image-only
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
      expect(models.models.length).toBe(3); // dall-e-3, dall-e-2, gpt-image-1
    });

    it('should include DALL-E 3 model', () => {
      const models = capabilities.getModels();
      const dalle3 = models.models.find((m) => m.id === 'dall-e-3');

      expect(dalle3).toBeDefined();
      expect(dalle3?.name).toBe('DALL-E 3');
      expect(dalle3?.capabilities?.textToImage).toBe(true);
      expect(dalle3?.capabilities?.hdQuality).toBe(true);
      expect(dalle3?.capabilities?.imageEditing).toBe(false);
      expect(dalle3?.supportedSizes).toContain('1024x1024');
      expect(dalle3?.supportedSizes).toContain('1024x1792');
      expect(dalle3?.supportedSizes).toContain('1792x1024');
    });

    it('should include DALL-E 2 model', () => {
      const models = capabilities.getModels();
      const dalle2 = models.models.find((m) => m.id === 'dall-e-2');

      expect(dalle2).toBeDefined();
      expect(dalle2?.name).toBe('DALL-E 2');
      expect(dalle2?.capabilities?.textToImage).toBe(true);
      expect(dalle2?.capabilities?.imageEditing).toBe(true);
      expect(dalle2?.capabilities?.inpainting).toBe(true);
      expect(dalle2?.supportedSizes).toContain('1024x1024');
      expect(dalle2?.supportedSizes).toContain('512x512');
      expect(dalle2?.supportedSizes).toContain('256x256');
    });

    it('should include GPT-Image-1 model', () => {
      const models = capabilities.getModels();
      const gptImage = models.models.find((m) => m.id === 'gpt-image-1');

      expect(gptImage).toBeDefined();
      expect(gptImage?.name).toBe('GPT-Image-1');
      expect(gptImage?.capabilities?.textToImage).toBe(true);
      expect(gptImage?.capabilities?.imageEditing).toBe(true);
      expect(gptImage?.capabilities?.inpainting).toBe(true);
      expect(gptImage?.capabilities?.textRendering).toBe(true);
      expect(gptImage?.supportedSizes).toContain('1024x1024');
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

    it('should have pricing for DALL-E 3', () => {
      const pricing = capabilities.getPricing();
      const dalle3Pricing = pricing.models['dall-e-3'];

      expect(dalle3Pricing).toBeDefined();
      expect(typeof dalle3Pricing).toBe('object');
      if (typeof dalle3Pricing === 'object' && dalle3Pricing !== null) {
        expect('standard' in dalle3Pricing).toBe(true);
        expect('hd' in dalle3Pricing).toBe(true);
      }
    });

    it('should have pricing for DALL-E 2', () => {
      const pricing = capabilities.getPricing();
      const dalle2Pricing = pricing.models['dall-e-2'];

      expect(dalle2Pricing).toBeDefined();
      expect(typeof dalle2Pricing).toBe('object');
      if (typeof dalle2Pricing === 'object' && dalle2Pricing !== null) {
        expect('standard' in dalle2Pricing).toBe(true);
      }
    });

    it('should have pricing for GPT-Image-1', () => {
      const pricing = capabilities.getPricing();
      const gptImagePricing = pricing.models['gpt-image-1'];

      expect(gptImagePricing).toBeDefined();
      expect(typeof gptImagePricing).toBe('object');
      if (typeof gptImagePricing === 'object' && gptImagePricing !== null) {
        expect(
          'low' in gptImagePricing || 'medium' in gptImagePricing || 'high' in gptImagePricing
        ).toBe(true);
      }
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(features.textToImage).toBeDefined();
      expect(features.imageEditing).toBeDefined();
      expect(features.inpainting).toBeDefined();
      expect(features.hdQuality).toBeDefined();
      expect(features.styles).toBeDefined();
    });

    it('should indicate text-to-image is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.textToImage.supported).toBe(true);
    });

    it('should indicate image editing is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.imageEditing.supported).toBe(true);
      expect(features.imageEditing.models).toContain('dall-e-2');
      expect(features.imageEditing.models).toContain('gpt-image-1');
    });

    it('should indicate inpainting is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.inpainting.supported).toBe(true);
      expect(features.inpainting.models).toContain('dall-e-2');
      expect(features.inpainting.models).toContain('gpt-image-1');
    });

    it('should indicate text rendering is supported for GPT-Image-1', () => {
      const features = capabilities.getFeatures();

      expect(features.textRendering.supported).toBe(true);
      expect(features.textRendering.models).toContain('gpt-image-1');
    });

    it('should indicate HD quality is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.hdQuality.supported).toBe(true);
      expect(features.hdQuality.models).toContain('dall-e-3');
      expect(features.hdQuality.models).toContain('gpt-image-1');
    });

    it('should indicate styles are supported for DALL-E 3', () => {
      const features = capabilities.getFeatures();

      expect(features.styles.supported).toBe(true);
      expect(features.styles.models).toContain('dall-e-3');
      expect(features.styles.options).toContain('natural');
      expect(features.styles.options).toContain('vivid');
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
      expect(capabilities.hasFeature('imageEditing')).toBe(true);
      expect(capabilities.hasFeature('inpainting')).toBe(true);
      expect(capabilities.hasFeature('hdQuality')).toBe(true);
      expect(capabilities.hasFeature('textRendering')).toBe(true);
      expect(capabilities.hasFeature('styles')).toBe(true);
    });

    it('should return false for unsupported or non-existent features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('dall-e-3');

      expect(model).toBeDefined();
      expect(model?.name).toBe('DALL-E 3');
      expect(model?.capabilities?.hdQuality).toBe(true);
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('DALL-E');
      expect(description).toContain('1.0.0');
      expect(description).toContain('dall-e-3');
      expect(description).toContain('dall-e-2');
      expect(description).toContain('gpt-image-1');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('DALL-E');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('DALL-E');
    });
  });

  describe('estimateCost', () => {
    it('should calculate cost correctly for DALL-E 3 standard quality 1024x1024', () => {
      const cost = capabilities.estimateCost('dall-e-3', 5, '1024x1024', 'standard');

      // 5 images at $0.04 each = $0.20
      expect(cost).toBeCloseTo(0.2, 2);
    });

    it('should calculate cost correctly for DALL-E 3 HD quality 1024x1024', () => {
      const cost = capabilities.estimateCost('dall-e-3', 5, '1024x1024', 'hd');

      // 5 images at $0.08 each = $0.40
      expect(cost).toBeCloseTo(0.4, 2);
    });

    it('should calculate cost correctly for DALL-E 3 standard quality 1024x1792', () => {
      const cost = capabilities.estimateCost('dall-e-3', 2, '1024x1792', 'standard');

      // 2 images at $0.08 each = $0.16
      expect(cost).toBeCloseTo(0.16, 2);
    });

    it('should calculate cost correctly for DALL-E 2', () => {
      const cost = capabilities.estimateCost('dall-e-2', 10, '1024x1024');

      // 10 images at $0.02 each = $0.20
      expect(cost).toBeCloseTo(0.2, 2);
    });

    it('should calculate cost correctly for GPT-Image-1 medium quality', () => {
      const cost = capabilities.estimateCost('gpt-image-1', 5, '1024x1024', 'medium');

      // 5 images at $0.04 each = $0.20
      expect(cost).toBeCloseTo(0.2, 2);
    });

    it('should calculate cost correctly for GPT-Image-1 high quality', () => {
      const cost = capabilities.estimateCost('gpt-image-1', 2, '1024x1024', 'high');

      // 2 images at $0.17 each = $0.34
      expect(cost).toBeCloseTo(0.34, 2);
    });

    it('should use defaults when size/quality not specified', () => {
      const cost = capabilities.estimateCost('dall-e-3', 1);

      // 1 image at default size/quality
      expect(cost).toBeGreaterThan(0);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateCost('non-existent-model', 1);
      }).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new DallECapabilities();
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

    it('should have warnings about DALL-E 2 being legacy', () => {
      const status = capabilities.checkDeprecationStatus();

      // DALL-E 2 should have a warning (it's legacy)
      expect(status.warnings.length).toBeGreaterThan(0);
      const hasDALLE2Warning = status.warnings.some((w) => w.includes('DALL-E 2'));
      expect(hasDALLE2Warning).toBe(true);
    });
  });

  describe('getRecommendedModel', () => {
    it('should recommend dall-e-3 when prioritizing quality', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeQuality: true });

      expect(modelId).toBe('dall-e-3');
    });

    it('should recommend dall-e-3 when requiring HD quality', () => {
      const modelId = capabilities.getRecommendedModel({ requiresHD: true });

      expect(modelId).toBe('dall-e-3');
    });

    it('should recommend dall-e-3 when requiring style options', () => {
      const modelId = capabilities.getRecommendedModel({ requiresStyle: true });

      expect(modelId).toBe('dall-e-3');
    });

    it('should recommend dall-e-2 when prioritizing cost', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeCost: true });

      expect(modelId).toBe('dall-e-2');
    });

    it('should recommend gpt-image-1 when requiring text rendering', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresTextRendering: true,
      });

      expect(modelId).toBe('gpt-image-1');
    });

    it('should recommend gpt-image-1 when requiring inpainting', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresInpainting: true,
      });

      expect(modelId).toBe('gpt-image-1');
    });

    it('should recommend gpt-image-1 when requiring image editing', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresEditing: true,
      });

      expect(modelId).toBe('gpt-image-1');
    });

    it('should filter by batch generation requirements', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresBatch: true,
      });

      expect(modelId).toBeTruthy();
      // DALL-E 3 can only generate 1 image at a time, so should not be selected
      expect(modelId).not.toBe('dall-e-3');
      expect(['dall-e-2', 'gpt-image-1']).toContain(modelId);
    });

    it('should recommend a model when no specific requirements', () => {
      const modelId = capabilities.getRecommendedModel({});

      expect(modelId).toBeTruthy();
      expect(['dall-e-3', 'dall-e-2', 'gpt-image-1']).toContain(modelId);
    });

    it('should throw error when no models match requirements', () => {
      expect(() => {
        capabilities.getRecommendedModel({
          requiresTextRendering: true,
          requiresStyle: true, // Only gpt-image-1 has text rendering, but it doesn't have styles
        });
      }).toThrow('No models match the specified requirements');
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('DALL-E');
    });

    it('should resolve Finnish translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('DALL-E');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });
  });

  describe('Index exports', () => {
    it('should export DallECapabilities class', async () => {
      const module = await import('../src/index.js');

      expect(module.DallECapabilities).toBeDefined();
      expect(typeof module.DallECapabilities).toBe('function');
    });
  });
});
