import { describe, it, expect } from 'vitest';
import { AmazonNovaCanvasCapabilities } from '../src/AmazonNovaCanvasCapabilities.js';

describe('AmazonNovaCanvasCapabilities', () => {
  let capabilities: AmazonNovaCanvasCapabilities;

  beforeEach(() => {
    capabilities = new AmazonNovaCanvasCapabilities();
  });

  describe('Metadata', () => {
    it('should load manifest', () => {
      const manifest = capabilities.getManifest();
      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('Amazon Nova Canvas');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('v1:0');
    });

    it('should have image modality', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.modalities).toContain('image');
    });

    it('should support multiple languages', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.supportedLanguages).toContain('en');
      expect(manifest.supportedLanguages).toContain('fi');
      expect(manifest.supportedLanguages).toContain('sv');
    });
  });

  describe('Models', () => {
    it('should load models', () => {
      const models = capabilities.getModels();
      expect(models).toBeDefined();
      expect(models.models).toHaveLength(1);
    });

    it('should have Nova Canvas v1.0 model', () => {
      const models = capabilities.getModels();
      const model = models.models[0];
      expect(model.id).toBe('amazon.nova-canvas-v1:0');
      expect(model.name).toBe('Amazon Nova Canvas v1.0');
      expect(model.version).toBe('1.0');
    });

    it('should have correct resolution limits', () => {
      const models = capabilities.getModels();
      const model = models.models[0];
      expect(model.maxResolution).toBe('2048x2048');
      expect(model.constraints.minDimension).toBe(320);
      expect(model.constraints.maxDimension).toBe(4096);
      expect(model.constraints.maxTotalPixels).toBe(4194304);
      expect(model.constraints.dimensionMultiple).toBe(16);
    });

    it('should support multiple regions', () => {
      const models = capabilities.getModels();
      const model = models.models[0];
      expect(model.regions).toContain('us-east-1');
      expect(model.regions).toContain('eu-west-1');
      expect(model.regions).toContain('ap-northeast-1');
    });

    it('should have all key capabilities', () => {
      const models = capabilities.getModels();
      const model = models.models[0];
      expect(model.capabilities.textToImage).toBe(true);
      expect(model.capabilities.inpainting).toBe(true);
      expect(model.capabilities.outpainting).toBe(true);
      expect(model.capabilities.backgroundRemoval).toBe(true);
      expect(model.capabilities.virtualTryOn).toBe(true);
      expect(model.capabilities.colorGuidedGeneration).toBe(true);
      expect(model.capabilities.imageVariation).toBe(true);
      expect(model.capabilities.customDimensions).toBe(true);
      expect(model.capabilities.invisibleWatermarks).toBe(true);
      expect(model.capabilities.brandCustomization).toBe(true);
    });

    it('should have 8 style presets', () => {
      const models = capabilities.getModels();
      const model = models.models[0];
      expect(model.capabilities.stylePresets).toBe(8);
    });
  });

  describe('Pricing', () => {
    it('should load pricing', () => {
      const pricing = capabilities.getPricing();
      expect(pricing).toBeDefined();
      expect(pricing.currency).toBe('USD');
      expect(pricing.pricingModel).toBe('per-image');
    });

    it('should have standard pricing', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.details.standard.pricePerImage).toBe(0.025);
      expect(pricing.details.standard.unit).toBe('image');
    });

    it('should have pricing notes', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.notes).toBeDefined();
      expect(pricing.notes.length).toBeGreaterThan(0);
    });
  });

  describe('Features', () => {
    it('should load features', () => {
      const features = capabilities.getFeatures();
      expect(features).toBeDefined();
    });

    it('should support text-to-image', () => {
      const features = capabilities.getFeatures();
      expect(features.textToImage.supported).toBe(true);
    });

    it('should support all editing features', () => {
      const features = capabilities.getFeatures();
      expect(features.inpainting.supported).toBe(true);
      expect(features.outpainting.supported).toBe(true);
      expect(features.backgroundRemoval.supported).toBe(true);
      expect(features.maskBasedEditing.supported).toBe(true);
    });

    it('should support advanced features', () => {
      const features = capabilities.getFeatures();
      expect(features.virtualTryOn.supported).toBe(true);
      expect(features.colorGuidedGeneration.supported).toBe(true);
      expect(features.imageVariation.supported).toBe(true);
      expect(features.stylePresets.supported).toBe(true);
      expect(features.invisibleWatermarks.supported).toBe(true);
      expect(features.brandCustomization.supported).toBe(true);
    });

    it('should support custom dimensions and seed control', () => {
      const features = capabilities.getFeatures();
      expect(features.customDimensions.supported).toBe(true);
      expect(features.seedControl.supported).toBe(true);
      expect(features.promptGuidance.supported).toBe(true);
    });
  });

  describe('AI-Readable Description', () => {
    it('should generate description in English', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('Amazon Nova Canvas');
      expect(description).toContain('Generate images from text descriptions');
      expect(description).toContain('us-east-1');
      expect(description).toContain('$0.025/image');
    });

    it('should generate description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');
      expect(description).toContain('Amazon Nova Canvas');
      expect(description).toContain('Generoi kuvia tekstikuvauksista');
    });

    it('should generate description in Swedish', () => {
      const description = capabilities.getAIReadableDescription('sv');
      expect(description).toContain('Amazon Nova Canvas');
      expect(description).toContain('Generera bilder från textbeskrivningar');
    });

    it('should default to English', () => {
      const description = capabilities.getAIReadableDescription();
      expect(description).toContain('Generate images from text descriptions');
    });

    it('should include all key features', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('Try on clothing and products virtually');
      expect(description).toContain('Remove backgrounds automatically');
      expect(description).toContain('Edit specific areas inside masks');
      expect(description).toContain('Extend images beyond boundaries');
    });

    it('should include constraints', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('320-4096px');
      expect(description).toContain('Max total pixels');
      expect(description).toContain('divisible by 16');
    });

    it('should include use cases', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('Product visualization');
      expect(description).toContain('marketing materials');
      expect(description).toContain('content');
    });
  });

  describe('I18n', () => {
    it('should resolve English translations', () => {
      const text = capabilities.resolveI18nKey('features.textToImage', 'en');
      expect(text).toBe('Generate images from text descriptions');
    });

    it('should resolve Finnish translations', () => {
      const text = capabilities.resolveI18nKey('features.textToImage', 'fi');
      expect(text).toBe('Generoi kuvia tekstikuvauksista');
    });

    it('should resolve Swedish translations', () => {
      const text = capabilities.resolveI18nKey('features.textToImage', 'sv');
      expect(text).toBe('Generera bilder från textbeskrivningar');
    });

    it('should handle missing keys gracefully', () => {
      const text = capabilities.resolveI18nKey('nonexistent.key', 'en');
      expect(text).toContain('nonexistent.key');
    });
  });

  describe('Comparison', () => {
    it('should compare with another provider', () => {
      const otherCapabilities = new AmazonNovaCanvasCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison).toBeDefined();
      expect(comparison.betterAt).toBeDefined();
      expect(comparison.worseAt).toBeDefined();
      expect(comparison.similar).toBeDefined();
    });

    it('should identify similar features when comparing with itself', () => {
      const comparison = capabilities.compareTo(capabilities);
      expect(comparison.similar.length).toBeGreaterThan(0);
      expect(comparison.betterAt.length).toBe(0);
      expect(comparison.worseAt.length).toBe(0);
    });
  });
});
