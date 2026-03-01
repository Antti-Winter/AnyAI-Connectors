import { describe, it, expect, beforeEach } from 'vitest';
import { DeepSeekCoderCapabilities } from '../src/DeepSeekCoderCapabilities.js';

describe('DeepSeekCoderCapabilities', () => {
  let capabilities: DeepSeekCoderCapabilities;

  beforeEach(() => {
    capabilities = new DeepSeekCoderCapabilities();
  });

  describe('constructor and basic properties', () => {
    it('should create instance successfully', () => {
      expect(capabilities).toBeInstanceOf(DeepSeekCoderCapabilities);
    });

    it('should have provider name', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.name).toBe('DeepSeek Coder');
    });

    it('should have version', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.version).toBe('1.0.0');
    });

    it('should support code modality', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.modalities).toContain('code');
    });

    it('should support multiple programming languages', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.supportedLanguages.length).toBeGreaterThanOrEqual(13);
      expect(manifest.supportedLanguages).toContain('typescript');
      expect(manifest.supportedLanguages).toContain('python');
      expect(manifest.supportedLanguages).toContain('java');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();
      expect(manifest).toBeDefined();
      expect(manifest.provider).toBeDefined();
      expect(manifest.metadata).toBeDefined();
      expect(manifest.authentication).toBeDefined();
    });

    it('should have API authentication details', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.authentication?.type).toBe('api_key');
    });
  });

  describe('getModels', () => {
    it('should return models data', () => {
      const models = capabilities.getModels();
      expect(models).toBeDefined();
      expect(models.models).toBeInstanceOf(Array);
      expect(models.models.length).toBeGreaterThan(0);
    });

    it('should have deepseek-chat model', () => {
      const model = capabilities.getModel('deepseek-chat');
      expect(model).toBeDefined();
      expect(model?.name).toBe('DeepSeek Chat');
      expect(model?.contextWindow).toBe(128000);
    });

    it('should have deepseek-reasoner model', () => {
      const model = capabilities.getModel('deepseek-reasoner');
      expect(model).toBeDefined();
      expect(model?.name).toBe('DeepSeek Reasoner');
      expect(model?.contextWindow).toBe(128000);
    });

    it('should include pricing information', () => {
      const model = capabilities.getModel('deepseek-chat');
      expect(model?.pricing).toBeDefined();
      expect(model?.pricing?.inputTokenPrice).toBe(0.27);
      expect(model?.pricing?.outputTokenPrice).toBe(1.1);
      expect(model?.pricing?.cachedInputTokenPrice).toBe(0.07);
    });
  });

  describe('getPricing', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();
      expect(pricing).toBeDefined();
      expect(pricing.currency).toBe('USD');
      expect(pricing.unit).toBe('1M tokens');
    });

    it('should have pricing for both models', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.models['deepseek-chat']).toBeDefined();
      expect(pricing.models['deepseek-reasoner']).toBeDefined();
    });

    it('should include context caching feature', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.features?.contextCaching).toBeDefined();
      expect(pricing.features?.contextCaching.enabled).toBe(true);
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();
      expect(features).toBeDefined();
      expect(Object.keys(features).length).toBeGreaterThan(0);
    });

    it('should support code completion', () => {
      expect(capabilities.hasFeature('codeCompletion')).toBe(true);
    });

    it('should support code generation', () => {
      expect(capabilities.hasFeature('codeGeneration')).toBe(true);
    });

    it('should support code review', () => {
      expect(capabilities.hasFeature('codeReview')).toBe(true);
    });

    it('should support code explanation', () => {
      expect(capabilities.hasFeature('codeExplanation')).toBe(true);
    });

    it('should support context caching', () => {
      expect(capabilities.hasFeature('contextCaching')).toBe(true);
    });

    it('should support FIM (Fill-in-the-Middle)', () => {
      expect(capabilities.hasFeature('fillInTheMiddle')).toBe(true);
    });

    it('should support reasoning', () => {
      expect(capabilities.hasFeature('reasoning')).toBe(true);
    });
  });

  describe('getSupportedLanguages', () => {
    it('should return supported languages', () => {
      const languages = capabilities.getSupportedLanguages();
      expect(languages).toContain('en');
      expect(languages).toContain('fi');
      expect(languages).toContain('sv');
    });
  });

  describe('getAIReadableDescription', () => {
    it('should generate description in English', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('DeepSeek Coder');
      expect(description).toContain('code completion');
      expect(description).toContain('128');
    });

    it('should generate description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');
      expect(description).toBeDefined();
      expect(typeof description).toBe('string');
      expect(description.length).toBeGreaterThan(100);
    });

    it('should generate description in Swedish', () => {
      const description = capabilities.getAIReadableDescription('sv');
      expect(description).toBeDefined();
      expect(typeof description).toBe('string');
      expect(description.length).toBeGreaterThan(100);
    });

    it('should include model information', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('deepseek-chat');
      expect(description).toContain('deepseek-reasoner');
    });

    it('should include pricing information', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('$0.27');
      expect(description).toContain('$1.1');
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new DeepSeekCoderCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison).toHaveProperty('betterAt');
      expect(comparison).toHaveProperty('worseAt');
      expect(comparison).toHaveProperty('similar');
      expect(comparison.betterAt).toBeInstanceOf(Array);
      expect(comparison.worseAt).toBeInstanceOf(Array);
      expect(comparison.similar).toBeInstanceOf(Array);
    });
  });

  describe('checkDeprecationStatus', () => {
    it('should check for deprecated models', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status).toHaveProperty('hasDeprecated');
      expect(status).toHaveProperty('deprecatedModels');
      expect(status).toHaveProperty('warnings');
      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels).toBeInstanceOf(Array);
      expect(status.warnings).toBeInstanceOf(Array);
    });
  });

  describe('estimateCost', () => {
    it('should estimate cost for deepseek-chat', () => {
      const cost = capabilities.estimateCost('deepseek-chat', 1000, 500, 0);
      expect(cost).toBeGreaterThan(0);
      expect(cost).toBeLessThan(0.01);
    });

    it('should estimate cost with cache hits', () => {
      const costNoCaching = capabilities.estimateCost('deepseek-chat', 1000000, 500000, 0);
      const costWithCaching = capabilities.estimateCost('deepseek-chat', 1000000, 500000, 0.5);

      expect(costWithCaching).toBeLessThan(costNoCaching);
    });

    it('should estimate cost for deepseek-reasoner', () => {
      const cost = capabilities.estimateCost('deepseek-reasoner', 1000, 500, 0);
      expect(cost).toBeGreaterThan(0);
    });

    it('should throw error for invalid model', () => {
      expect(() => {
        capabilities.estimateCost('invalid-model', 1000, 500);
      }).toThrow();
    });

    it('should calculate correct cost with 100% cache hit', () => {
      const cost = capabilities.estimateCost('deepseek-chat', 1000000, 0, 1.0);
      expect(cost).toBeCloseTo(0.07, 2);
    });

    it('should calculate correct cost with 0% cache hit', () => {
      const cost = capabilities.estimateCost('deepseek-chat', 1000000, 1000000, 0);
      expect(cost).toBeCloseTo(0.27 + 1.1, 2);
    });
  });

  describe('getRecommendedSettings', () => {
    it('should return settings for code-completion', () => {
      const settings = capabilities.getRecommendedSettings('code-completion');
      expect(settings.model).toBe('deepseek-chat');
      expect(settings.temperature).toBe(0.3);
    });

    it('should return settings for code-generation', () => {
      const settings = capabilities.getRecommendedSettings('code-generation');
      expect(settings.model).toBe('deepseek-chat');
      expect(settings.temperature).toBe(0.5);
    });

    it('should return settings for complex-reasoning', () => {
      const settings = capabilities.getRecommendedSettings('complex-reasoning');
      expect(settings.model).toBe('deepseek-reasoner');
    });

    it('should return settings for code-review', () => {
      const settings = capabilities.getRecommendedSettings('code-review');
      expect(settings.model).toBe('deepseek-chat');
      expect(settings.temperature).toBe(0.3);
    });

    it('should return default settings for unknown use case', () => {
      const settings = capabilities.getRecommendedSettings('unknown-use-case');
      expect(settings).toBeDefined();
      expect(settings.model).toBeDefined();
    });
  });
});
