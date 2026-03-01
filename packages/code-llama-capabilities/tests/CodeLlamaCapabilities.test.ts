import { describe, it, expect, beforeEach } from 'vitest';
import { CodeLlamaCapabilities } from '../src/CodeLlamaCapabilities.js';

describe('CodeLlamaCapabilities', () => {
  let capabilities: CodeLlamaCapabilities;

  beforeEach(() => {
    capabilities = new CodeLlamaCapabilities();
  });

  describe('constructor and basic properties', () => {
    it('should create instance successfully', () => {
      expect(capabilities).toBeInstanceOf(CodeLlamaCapabilities);
    });

    it('should have provider name', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.name).toBe('Code Llama');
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

    it('should have CodeLlama-7b-hf model', () => {
      const model = capabilities.getModel('codellama/CodeLlama-7b-hf');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Code Llama 7B');
      expect(model?.contextWindow).toBe(16384);
    });

    it('should have CodeLlama-13b-hf model', () => {
      const model = capabilities.getModel('codellama/CodeLlama-13b-hf');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Code Llama 13B');
      expect(model?.contextWindow).toBe(16384);
    });

    it('should have CodeLlama-34b-hf model', () => {
      const model = capabilities.getModel('codellama/CodeLlama-34b-hf');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Code Llama 34B');
    });

    it('should have CodeLlama-70b-hf model', () => {
      const model = capabilities.getModel('codellama/CodeLlama-70b-hf');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Code Llama 70B');
    });

    it('should include pricing information', () => {
      const model = capabilities.getModel('codellama/CodeLlama-7b-hf');
      expect(model?.pricing).toBeDefined();
      expect(model?.pricing?.inputTokenPrice).toBe(0.0);
      expect(model?.pricing?.outputTokenPrice).toBe(0.0);
    });
  });

  describe('getPricing', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();
      expect(pricing).toBeDefined();
      expect(pricing.currency).toBe('USD');
      expect(pricing.unit).toBe('1M tokens');
    });

    it('should have pricing for all models', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.models['codellama/CodeLlama-7b-hf']).toBeDefined();
      expect(pricing.models['codellama/CodeLlama-13b-hf']).toBeDefined();
      expect(pricing.models['codellama/CodeLlama-34b-hf']).toBeDefined();
      expect(pricing.models['codellama/CodeLlama-70b-hf']).toBeDefined();
    });

    it('should have free pricing (0.0) for all models', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.models['codellama/CodeLlama-7b-hf'].input).toBe(0.0);
      expect(pricing.models['codellama/CodeLlama-7b-hf'].output).toBe(0.0);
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

    it('should support FIM (Fill-in-the-Middle)', () => {
      expect(capabilities.hasFeature('fillInTheMiddle')).toBe(true);
    });

    it('should support streaming', () => {
      expect(capabilities.hasFeature('streaming')).toBe(true);
    });

    it('should support multiple model sizes', () => {
      expect(capabilities.hasFeature('multipleModelSizes')).toBe(true);
    });

    it('should be open source', () => {
      expect(capabilities.hasFeature('openSource')).toBe(true);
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
      expect(description).toContain('Code Llama');
      expect(description).toContain('code completion');
      expect(description).toContain('16384');
    });

    it('should include model information', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('codellama/CodeLlama-7b-hf');
      expect(description).toContain('codellama/CodeLlama-13b-hf');
      expect(description).toContain('codellama/CodeLlama-34b-hf');
      expect(description).toContain('codellama/CodeLlama-70b-hf');
    });

    it('should indicate models are free', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('Free');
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
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new CodeLlamaCapabilities();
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
      expect(status.deprecatedModels).toBeInstanceOf(Array);
      expect(status.warnings).toBeInstanceOf(Array);
    });

    it('should flag models with outdated training data', () => {
      const status = capabilities.checkDeprecationStatus();

      // Code Llama training data is from 2023-09, which is more than 2 years old as of 2026
      expect(status.hasDeprecated).toBe(true);
      expect(status.deprecatedModels.length).toBeGreaterThan(0);
    });
  });

  describe('estimateCost', () => {
    it('should estimate cost for CodeLlama-7b-hf', () => {
      const cost = capabilities.estimateCost('codellama/CodeLlama-7b-hf', 1000, 500);
      expect(cost).toBe(0);
    });

    it('should estimate cost for all models as zero', () => {
      const models = [
        'codellama/CodeLlama-7b-hf',
        'codellama/CodeLlama-13b-hf',
        'codellama/CodeLlama-34b-hf',
        'codellama/CodeLlama-70b-hf',
      ];

      for (const modelId of models) {
        const cost = capabilities.estimateCost(modelId, 1000000, 500000);
        expect(cost).toBe(0);
      }
    });

    it('should throw error for invalid model', () => {
      expect(() => {
        capabilities.estimateCost('invalid-model', 1000, 500);
      }).toThrow();
    });
  });

  describe('getRecommendedSettings', () => {
    it('should return settings for code-completion', () => {
      const settings = capabilities.getRecommendedSettings('code-completion');
      expect(settings.model).toBe('codellama/CodeLlama-7b-hf');
      expect(settings.temperature).toBe(0.2);
      expect(settings.maxTokens).toBe(512);
    });

    it('should return settings for code-generation', () => {
      const settings = capabilities.getRecommendedSettings('code-generation');
      expect(settings.model).toBe('codellama/CodeLlama-13b-hf');
      expect(settings.temperature).toBe(0.3);
      expect(settings.maxTokens).toBe(1024);
    });

    it('should return settings for code-review', () => {
      const settings = capabilities.getRecommendedSettings('code-review');
      expect(settings.model).toBe('codellama/CodeLlama-34b-hf');
      expect(settings.temperature).toBe(0.3);
      expect(settings.maxTokens).toBe(2048);
    });

    it('should return settings for complex-tasks', () => {
      const settings = capabilities.getRecommendedSettings('complex-tasks');
      expect(settings.model).toBe('codellama/CodeLlama-70b-hf');
    });

    it('should return settings for code-explanation', () => {
      const settings = capabilities.getRecommendedSettings('code-explanation');
      expect(settings.model).toBe('codellama/CodeLlama-13b-hf');
      expect(settings.temperature).toBe(0.5);
    });

    it('should return default settings for unknown use case', () => {
      const settings = capabilities.getRecommendedSettings('unknown-use-case');
      expect(settings).toBeDefined();
      expect(settings.model).toBeDefined();
      expect(settings.model).toBe('codellama/CodeLlama-7b-hf');
    });
  });
});
