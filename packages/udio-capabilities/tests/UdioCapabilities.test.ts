/**
 * Tests for UdioCapabilities
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { UdioCapabilities } from '../src/UdioCapabilities.js';

describe('UdioCapabilities', () => {
  let capabilities: UdioCapabilities;

  beforeEach(() => {
    capabilities = new UdioCapabilities();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Udio AI');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest()', () => {
    it('should return manifest with provider info', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.provider.name).toBe('Udio AI');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('v2');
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

    it('should include udio-v1.5 model', () => {
      const models = capabilities.getModels();
      const v15 = models.models.find((m) => m.id === 'udio-v1.5');

      expect(v15).toBeDefined();
      expect(v15?.name).toBe('Udio V1.5');
      expect(v15?.maxDuration).toBe(240);
    });

    it('should include udio-v1.5-allegro model', () => {
      const models = capabilities.getModels();
      const v15allegro = models.models.find((m) => m.id === 'udio-v1.5-allegro');

      expect(v15allegro).toBeDefined();
      expect(v15allegro?.name).toBe('Udio V1.5 Allegro');
    });

    it('should include pricing information', () => {
      const models = capabilities.getModels();
      const v15 = models.models.find((m) => m.id === 'udio-v1.5');

      expect(v15?.pricing).toBeDefined();
      expect(v15?.pricing?.perGeneration).toBe(0.02);
    });
  });

  describe('getPricing()', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.currency).toBe('USD');
      expect(pricing.unit).toBe('per generation');
      expect(pricing.models).toBeDefined();
    });

    it('should include model pricing', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.models['udio-v1.5']).toBeDefined();
      expect(pricing.models['udio-v1.5'].perGeneration).toBe(0.02);
    });
  });

  describe('getFeatures()', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(typeof features).toBe('object');
    });

    it('should include async generation feature', () => {
      const features = capabilities.getFeatures();

      expect(features['asyncGeneration']).toBeDefined();
      expect(features['asyncGeneration'].supported).toBe(true);
    });

    it('should include vocal generation feature', () => {
      const features = capabilities.getFeatures();

      expect(features['vocalGeneration']).toBeDefined();
      expect(features['vocalGeneration'].supported).toBe(true);
    });

    it('should include genre control feature', () => {
      const features = capabilities.getFeatures();

      expect(features['genreControl']).toBeDefined();
      expect(features['genreControl'].supported).toBe(true);
    });
  });

  describe('hasFeature()', () => {
    it('should return true for supported features', () => {
      expect(capabilities.hasFeature('asyncGeneration')).toBe(true);
      expect(capabilities.hasFeature('vocalGeneration')).toBe(true);
      expect(capabilities.hasFeature('genreControl')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonExistentFeature')).toBe(false);
    });
  });

  describe('getModel()', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('udio-v1.5');

      expect(model).toBeDefined();
      expect(model?.id).toBe('udio-v1.5');
      expect(model?.name).toBe('Udio V1.5');
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getSupportedLanguages()', () => {
    it('should return array of supported languages', () => {
      const languages = capabilities.getSupportedLanguages();

      expect(languages).toBeInstanceOf(Array);
      expect(languages).toContain('en');
      expect(languages).toContain('fi');
      expect(languages).toContain('sv');
    });
  });

  describe('getAIReadableDescription()', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Provider: Udio AI');
      expect(description).toContain('Version: 1.0.0');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('Provider: Udio AI');
      expect(description).toContain('Version: 1.0.0');
    });

    it('should include models information', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Udio V1.5');
      expect(description).toContain('udio-v1.5');
    });
  });

  describe('estimateCost()', () => {
    it('should calculate cost for udio-v1.5', () => {
      const cost = capabilities.estimateCost('udio-v1.5', 10);

      expect(cost).toBe(0.2); // 10 * 0.02
    });

    it('should calculate cost for udio-v1.5-allegro', () => {
      const cost = capabilities.estimateCost('udio-v1.5-allegro', 5);

      expect(cost).toBe(0.125); // 5 * 0.025
    });

    it('should throw error for invalid model', () => {
      expect(() => {
        capabilities.estimateCost('invalid-model', 1);
      }).toThrow('Pricing information not available');
    });
  });

  describe('getRecommendedModel()', () => {
    it('should recommend udio-v1.5 for quality priority', () => {
      const model = capabilities.getRecommendedModel({
        prioritizeQuality: true,
      });

      expect(model).toBe('udio-v1.5');
    });

    it('should recommend udio-v1.5 for cost priority', () => {
      const model = capabilities.getRecommendedModel({
        prioritizeCost: true,
      });

      expect(model).toBe('udio-v1.5');
    });

    it('should recommend udio-v1.5-allegro for speed priority', () => {
      const model = capabilities.getRecommendedModel({
        prioritizeSpeed: true,
      });

      expect(model).toBe('udio-v1.5-allegro');
    });
  });

  describe('compareTo()', () => {
    it('should compare features with another provider', () => {
      const otherCapabilities = new UdioCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison).toHaveProperty('betterAt');
      expect(comparison).toHaveProperty('worseAt');
      expect(comparison).toHaveProperty('similar');
      expect(Array.isArray(comparison.betterAt)).toBe(true);
      expect(Array.isArray(comparison.worseAt)).toBe(true);
      expect(Array.isArray(comparison.similar)).toBe(true);
    });
  });

  describe('checkDeprecationStatus()', () => {
    it('should return deprecation status', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status).toHaveProperty('hasDeprecated');
      expect(status).toHaveProperty('deprecatedModels');
      expect(status).toHaveProperty('warnings');
      expect(typeof status.hasDeprecated).toBe('boolean');
      expect(Array.isArray(status.deprecatedModels)).toBe(true);
      expect(Array.isArray(status.warnings)).toBe(true);
    });
  });
});
