/**
 * RunwayCapabilities Tests
 * Tests the Runway ML capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { RunwayCapabilities } from '../src/RunwayCapabilities.js';

describe('RunwayCapabilities', () => {
  let capabilities: RunwayCapabilities;

  beforeEach(() => {
    capabilities = new RunwayCapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Runway ML');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('Runway ML');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('2024-11-06');
      expect(manifest.modalities).toContain('video');
      expect(manifest.modalities).toContain('videogen');
    });
  });

  describe('getModels', () => {
    it('should return 5 models', () => {
      const models = capabilities.getModels();

      expect(models.models.length).toBe(5);
    });

    it('should include Gen-4 Turbo model', () => {
      const model = capabilities.getModel('gen4_turbo');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Gen-4 Turbo');
      expect(model?.capabilities?.imageToVideo).toBe(true);
    });

    it('should include Veo3.1 Fast model', () => {
      const model = capabilities.getModel('veo3.1_fast');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Veo3.1 Fast');
      expect(model?.capabilities?.textToVideo).toBe(true);
    });
  });

  describe('getFeatures', () => {
    it('should support image-to-video', () => {
      const features = capabilities.getFeatures();

      expect(features.imageToVideo.supported).toBe(true);
    });

    it('should support text-to-video', () => {
      const features = capabilities.getFeatures();

      expect(features.textToVideo.supported).toBe(true);
    });

    it('should support async generation', () => {
      const features = capabilities.getFeatures();

      expect(features.asyncGeneration.supported).toBe(true);
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Runway ML');
      expect(description.toLowerCase()).toContain('image-to-video');
      expect(description.toLowerCase()).toContain('text-to-video');
    });

    it('should include all models', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Gen-4 Turbo');
      expect(description).toContain('Veo3.1 Fast');
    });
  });

  describe('estimateCost', () => {
    it('should calculate cost for 10-second video', () => {
      const cost = capabilities.estimateCost('gen4_turbo', 10);

      expect(cost).toBe(0.5); // $0.05 * 10s
    });

    it('should calculate cost for Veo3.1 Fast', () => {
      const cost = capabilities.estimateCost('veo3.1_fast', 8);

      expect(cost).toBe(0.32); // $0.04 * 8s
    });

    it('should throw for non-existent model', () => {
      expect(() => capabilities.estimateCost('invalid', 10)).toThrow();
    });
  });

  describe('getRecommendedModel', () => {
    it('should recommend gen4_turbo for speed', () => {
      const model = capabilities.getRecommendedModel({ prioritizeSpeed: true });

      expect(model).toBe('gen4_turbo');
    });

    it('should recommend veo3.1_fast for cost', () => {
      const model = capabilities.getRecommendedModel({ prioritizeCost: true });

      expect(model).toBe('veo3.1_fast');
    });

    it('should recommend model for image-to-video', () => {
      const model = capabilities.getRecommendedModel({ requiresImageToVideo: true });

      expect(['gen4_turbo', 'gen3a_turbo']).toContain(model);
    });

    it('should recommend model for text-to-video', () => {
      const model = capabilities.getRecommendedModel({ requiresTextToVideo: true });

      expect(['veo3', 'veo3.1', 'veo3.1_fast']).toContain(model);
    });

    it('should throw if no models match', () => {
      expect(() =>
        capabilities.getRecommendedModel({
          requiresImageToVideo: true,
          requiresTextToVideo: true,
        })
      ).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare with itself', () => {
      const other = new RunwayCapabilities();
      const comparison = capabilities.compareTo(other);

      expect(comparison.similar.length).toBeGreaterThan(0);
      expect(comparison.betterAt.length).toBe(0);
      expect(comparison.worseAt.length).toBe(0);
    });
  });

  describe('checkDeprecationStatus', () => {
    it('should have no deprecated models', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels.length).toBe(0);
    });
  });

  describe('hasFeature', () => {
    it('should return true for supported features', () => {
      expect(capabilities.hasFeature('imageToVideo')).toBe(true);
      expect(capabilities.hasFeature('textToVideo')).toBe(true);
      expect(capabilities.hasFeature('asyncGeneration')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
    });
  });

  describe('getSupportedLanguages', () => {
    it('should return i18n languages', () => {
      const languages = capabilities.getSupportedLanguages();

      expect(languages).toContain('en');
      expect(languages).toContain('fi');
      expect(languages).toContain('sv');
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve translation keys', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('Runway ML');
    });

    it('should return key if not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });
  });
});
