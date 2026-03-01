/**
 * ClaudeCapabilities Tests
 * Tests the Claude capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ClaudeCapabilities } from '../src/ClaudeCapabilities.js';

describe('ClaudeCapabilities', () => {
  let capabilities: ClaudeCapabilities;

  beforeEach(() => {
    capabilities = new ClaudeCapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Anthropic Claude');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('Anthropic Claude');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.modalities).toContain('text');
      expect(manifest.modalities).toContain('image');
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

    it('should include Claude Sonnet 4.5 model', () => {
      const models = capabilities.getModels();
      const sonnet45 = models.models.find((m) => m.id === 'claude-sonnet-4-5-20250929');

      expect(sonnet45).toBeDefined();
      expect(sonnet45?.name).toBe('Claude Sonnet 4.5');
      expect(sonnet45?.contextWindow).toBe(200000);
      expect(sonnet45?.maxOutputTokens).toBe(8192);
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

    it('should have pricing for Claude Sonnet 4.5', () => {
      const pricing = capabilities.getPricing();
      const sonnetPricing = pricing.models['claude-sonnet-4-5-20250929'];

      expect(sonnetPricing).toBeDefined();
      expect(sonnetPricing.input).toBe(3.0);
      expect(sonnetPricing.output).toBe(15.0);
      expect(sonnetPricing.cachedInput).toBe(0.3);
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(features.streaming).toBeDefined();
      expect(features.toolUse).toBeDefined();
      expect(features.vision).toBeDefined();
    });

    it('should indicate streaming is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.streaming.supported).toBe(true);
    });

    it('should indicate tool use is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.toolUse.supported).toBe(true);
      expect(features.toolUse.maxToolsPerRequest).toBe(64);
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
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('claude-sonnet-4-5-20250929');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Claude Sonnet 4.5');
      expect(model?.contextWindow).toBe(200000);
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Anthropic Claude');
      expect(description).toContain('1.0.0');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('Anthropic Claude');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('Anthropic Claude');
    });
  });

  describe('estimateCost', () => {
    it('should calculate cost correctly for Sonnet 4.5', () => {
      const cost = capabilities.estimateCost('claude-sonnet-4-5-20250929', 1000, 500);

      // (1000/1000000) * 3.0 + (500/1000000) * 15.0 = 0.003 + 0.0075 = 0.0105
      expect(cost).toBeCloseTo(0.0105, 4);
    });

    it('should calculate cost correctly for Haiku 3', () => {
      const cost = capabilities.estimateCost('claude-3-haiku-20240307', 1000000, 1000000);

      // (1000000/1000000) * 0.25 + (1000000/1000000) * 1.25 = 0.25 + 1.25 = 1.5
      expect(cost).toBeCloseTo(1.5, 2);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateCost('non-existent-model', 1000, 500);
      }).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new ClaudeCapabilities();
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

      expect(modelId).toBe('claude-3-haiku-20240307'); // Cheapest model
    });

    it('should recommend fastest model when prioritizing speed', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeSpeed: true });

      // Haiku is fastest
      expect(modelId).toContain('haiku');
    });

    it('should filter by requirements', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresVision: true,
        requiresTools: true,
      });

      expect(modelId).toBeTruthy();

      const model = capabilities.getModel(modelId);
      expect(model?.supportedModalities).toContain('image');
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('Anthropic Claude');
    });

    it('should resolve Finnish translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('Anthropic Claude');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });
  });
});
