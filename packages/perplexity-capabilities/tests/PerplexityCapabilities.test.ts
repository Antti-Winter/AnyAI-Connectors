import { describe, it, expect, beforeEach } from 'vitest';
import { PerplexityCapabilities } from '../src/PerplexityCapabilities.js';

describe('PerplexityCapabilities', () => {
  let capabilities: PerplexityCapabilities;

  beforeEach(() => {
    capabilities = new PerplexityCapabilities();
  });

  describe('Basic Properties', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Perplexity');
    });

    it('should have correct provider version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest()', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.provider.name).toBe('Perplexity');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.modalities).toContain('text');
    });

    it('should include supported languages', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.supportedLanguages).toContain('en');
      expect(manifest.supportedLanguages).toContain('fi');
      expect(manifest.supportedLanguages).toContain('sv');
    });

    it('should include metadata', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.metadata.homepage).toBeDefined();
      expect(manifest.metadata.documentation).toBeDefined();
    });
  });

  describe('getModels()', () => {
    it('should return list of models', () => {
      const models = capabilities.getModels();

      expect(models.models).toHaveLength(2);
    });

    it('should include Sonar model', () => {
      const models = capabilities.getModels();
      const sonar = models.models.find((m) => m.id === 'sonar');

      expect(sonar).toBeDefined();
      expect(sonar?.name).toBe('Sonar');
      expect(sonar?.contextWindow).toBeGreaterThan(0);
    });

    it('should include Sonar Pro model', () => {
      const models = capabilities.getModels();
      const sonarPro = models.models.find((m) => m.id === 'sonar-pro');

      expect(sonarPro).toBeDefined();
      expect(sonarPro?.name).toBe('Sonar Pro');
      expect(sonarPro?.contextWindow).toBeGreaterThan(0);
    });

    it('should include pricing information', () => {
      const models = capabilities.getModels();
      const sonar = models.models.find((m) => m.id === 'sonar');

      expect(sonar?.pricing).toBeDefined();
      expect(sonar?.pricing?.inputTokenPrice).toBeGreaterThan(0);
      expect(sonar?.pricing?.outputTokenPrice).toBeGreaterThan(0);
    });
  });

  describe('getModel()', () => {
    it('should return specific model by ID', () => {
      const model = capabilities.getModel('sonar');

      expect(model).toBeDefined();
      expect(model?.id).toBe('sonar');
      expect(model?.name).toBe('Sonar');
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent');

      expect(model).toBeUndefined();
    });
  });

  describe('getPricing()', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.currency).toBe('USD');
      expect(pricing.unit).toBe('1M tokens');
      expect(pricing.models).toBeDefined();
    });

    it('should include pricing for all models', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.models['sonar']).toBeDefined();
      expect(pricing.models['sonar-pro']).toBeDefined();
    });

    it('should include search cost', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.models['sonar'].searchCost).toBeDefined();
      expect(pricing.models['sonar-pro'].searchCost).toBeDefined();
    });
  });

  describe('getFeatures()', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(Object.keys(features).length).toBeGreaterThan(0);
    });

    it('should include web search feature', () => {
      const features = capabilities.getFeatures();

      expect(features['webSearch']).toBeDefined();
      expect(features['webSearch'].supported).toBe(true);
    });

    it('should include citations feature', () => {
      const features = capabilities.getFeatures();

      expect(features['citations']).toBeDefined();
      expect(features['citations'].supported).toBe(true);
    });

    it('should include domain filtering feature', () => {
      const features = capabilities.getFeatures();

      expect(features['domainFiltering']).toBeDefined();
      expect(features['domainFiltering'].supported).toBe(true);
    });

    it('should include recency filtering feature', () => {
      const features = capabilities.getFeatures();

      expect(features['recencyFiltering']).toBeDefined();
      expect(features['recencyFiltering'].supported).toBe(true);
    });
  });

  describe('hasFeature()', () => {
    it('should return true for supported features', () => {
      expect(capabilities.hasFeature('webSearch')).toBe(true);
      expect(capabilities.hasFeature('citations')).toBe(true);
      expect(capabilities.hasFeature('domainFiltering')).toBe(true);
      expect(capabilities.hasFeature('recencyFiltering')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('toolUse')).toBe(false);
      expect(capabilities.hasFeature('vision')).toBe(false);
    });
  });

  describe('getSupportedLanguages()', () => {
    it('should return list of supported languages', () => {
      const languages = capabilities.getSupportedLanguages();

      expect(languages).toContain('en');
      expect(languages).toContain('fi');
      expect(languages).toContain('sv');
    });
  });

  describe('resolveI18nKey()', () => {
    it('should resolve i18n keys in English', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('Perplexity');
    });

    it('should resolve i18n keys in Finnish', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('Perplexity');
    });

    it('should resolve nested i18n keys', () => {
      const value = capabilities.resolveI18nKey('models.sonar.name', 'en');

      expect(value).toBe('Sonar');
    });

    it('should return key itself if not found', () => {
      const value = capabilities.resolveI18nKey('non.existent.key', 'en');

      expect(value).toBe('non.existent.key');
    });
  });

  describe('getAIReadableDescription()', () => {
    it('should return description string', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toBeDefined();
      expect(typeof description).toBe('string');
      expect(description.length).toBeGreaterThan(0);
    });

    it('should include provider name and version', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Provider: Perplexity');
      expect(description).toContain('Version: 1.0.0');
    });

    it('should include key features', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Real-time web search');
      expect(description).toContain('citations');
      expect(description).toContain('Domain filtering');
    });

    it('should include available models', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Sonar');
      expect(description).toContain('sonar-pro');
    });

    it('should include pricing information', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toMatch(/\$[\d.]+\/\$[\d.]+/);
    });
  });

  describe('estimateCost()', () => {
    it('should estimate cost for Sonar', () => {
      const cost = capabilities.estimateCost('sonar', 1_000_000, 1_000_000);

      // Sonar: $1.33/1M input + $1.33/1M output = $2.66
      expect(cost).toBeCloseTo(2.66, 2);
    });

    it('should estimate cost for Sonar Pro', () => {
      const cost = capabilities.estimateCost('sonar-pro', 1_000_000, 1_000_000);

      // Sonar Pro: $4/1M input + $20/1M output = $24
      expect(cost).toBeCloseTo(24.0, 2);
    });

    it('should scale with token counts', () => {
      const cost1 = capabilities.estimateCost('sonar', 500_000, 500_000);
      const cost2 = capabilities.estimateCost('sonar', 1_000_000, 1_000_000);

      expect(cost2).toBeCloseTo(cost1 * 2, 2);
    });

    it('should throw error for unknown model', () => {
      expect(() => {
        capabilities.estimateCost('unknown-model', 1000, 1000);
      }).toThrow();
    });
  });

  describe('getRecommendedModel()', () => {
    it('should recommend Sonar for cost priority', () => {
      const model = capabilities.getRecommendedModel({
        prioritizeCost: true,
      });

      expect(model).toBe('sonar');
    });

    it('should recommend Sonar for speed priority', () => {
      const model = capabilities.getRecommendedModel({
        prioritizeSpeed: true,
      });

      expect(model).toBe('sonar');
    });

    it('should recommend Sonar Pro for enhanced citations', () => {
      const model = capabilities.getRecommendedModel({
        requiresEnhancedCitations: true,
      });

      expect(model).toBe('sonar-pro');
    });

    it('should recommend Sonar Pro for latest model', () => {
      const model = capabilities.getRecommendedModel({
        prioritizeLatestModel: true,
      });

      expect(model).toBe('sonar-pro');
    });

    it('should work with domain filtering requirement', () => {
      const model = capabilities.getRecommendedModel({
        requiresDomainFiltering: true,
        prioritizeCost: true,
      });

      expect(model).toBe('sonar');
    });

    it('should work with recency filtering requirement', () => {
      const model = capabilities.getRecommendedModel({
        requiresRecencyFiltering: true,
        prioritizeCost: true,
      });

      expect(model).toBe('sonar');
    });
  });

  describe('compareTo()', () => {
    it('should compare with another provider', () => {
      const other = new PerplexityCapabilities(); // Same provider for testing
      const comparison = capabilities.compareTo(other);

      expect(comparison).toHaveProperty('betterAt');
      expect(comparison).toHaveProperty('worseAt');
      expect(comparison).toHaveProperty('similar');
    });

    it('should identify similar features', () => {
      const other = new PerplexityCapabilities();
      const comparison = capabilities.compareTo(other);

      expect(comparison.similar.length).toBeGreaterThan(0);
      expect(comparison.similar).toContain('webSearch');
      expect(comparison.similar).toContain('citations');
    });
  });

  describe('checkDeprecationStatus()', () => {
    it('should check for deprecated models', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status).toHaveProperty('hasDeprecated');
      expect(status).toHaveProperty('deprecatedModels');
      expect(status).toHaveProperty('warnings');
    });

    it('should return arrays', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(Array.isArray(status.deprecatedModels)).toBe(true);
      expect(Array.isArray(status.warnings)).toBe(true);
    });
  });
});
