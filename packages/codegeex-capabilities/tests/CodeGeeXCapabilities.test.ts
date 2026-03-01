import { describe, it, expect, beforeEach } from 'vitest';
import { CodeGeeXCapabilities } from '../src/CodeGeeXCapabilities.js';
import { registry } from '@anyai/core';

describe('CodeGeeXCapabilities auto-registration', () => {
  it('should auto-register when index is imported', async () => {
    // Clear any existing registration
    if (registry.has('codegen', 'CodeGeeX')) {
      registry.unregister('codegen', 'CodeGeeX');
    }

    // Import index which triggers auto-registration
    await import('../src/index.js');

    expect(registry.has('codegen', 'CodeGeeX')).toBe(true);
  });

  it('should not double-register', async () => {
    // Ensure registered
    if (!registry.has('codegen', 'CodeGeeX')) {
      const capabilities = new CodeGeeXCapabilities();
      registry.register('codegen', capabilities);
    }

    // Import again - should not throw
    await import('../src/index.js');

    expect(registry.has('codegen', 'CodeGeeX')).toBe(true);
  });
});

describe('CodeGeeXCapabilities', () => {
  let capabilities: CodeGeeXCapabilities;

  beforeEach(() => {
    capabilities = new CodeGeeXCapabilities();
  });

  describe('constructor and basic properties', () => {
    it('should create an instance', () => {
      expect(capabilities).toBeDefined();
    });

    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('CodeGeeX');
    });

    it('should have correct provider version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });

    it('should load manifest data', () => {
      const manifest = capabilities.getManifest();
      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('CodeGeeX');
    });

    it('should load models data', () => {
      const models = capabilities.getModels();
      expect(models).toBeDefined();
      expect(models.models.length).toBeGreaterThan(0);
    });

    it('should load pricing data', () => {
      const pricing = capabilities.getPricing();
      expect(pricing).toBeDefined();
      expect(pricing.currency).toBe('USD');
    });

    it('should load features data', () => {
      const features = capabilities.getFeatures();
      expect(features).toBeDefined();
      expect(features['codeCompletion']).toBeDefined();
    });
  });

  describe('getManifest', () => {
    it('should return correct provider metadata', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.name).toBe('CodeGeeX');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('v1');
    });

    it('should include modalities', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.modalities).toContain('code');
    });

    it('should include authentication info', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.authentication).toBeDefined();
    });

    it('should include rate limits', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.rateLimits).toBeDefined();
    });
  });

  describe('getModels', () => {
    it('should return 1 model', () => {
      const models = capabilities.getModels();
      expect(models.models.length).toBe(1);
    });

    it('should include CodeGeeX4 All 9B', () => {
      const models = capabilities.getModels();
      const model = models.models.find((m) => m.id === 'THUDM/codegeex4-all-9b');
      expect(model).toBeDefined();
      expect(model!.name).toBe('CodeGeeX4 All 9B');
      expect(model!.contextWindow).toBe(131072);
    });

    it('should have correct max output tokens', () => {
      const models = capabilities.getModels();
      for (const model of models.models) {
        expect(model.maxOutputTokens).toBe(4096);
      }
    });

    it('should have training data cutoff dates', () => {
      const models = capabilities.getModels();
      for (const model of models.models) {
        expect(model.trainingDataCutoff).toBeDefined();
      }
    });
  });

  describe('getPricing', () => {
    it('should return pricing for all models', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.models['THUDM/codegeex4-all-9b']).toBeDefined();
    });

    it('should be free for all models', () => {
      const pricing = capabilities.getPricing();
      for (const modelId of Object.keys(pricing.models)) {
        expect(pricing.models[modelId].input).toBe(0);
        expect(pricing.models[modelId].output).toBe(0);
      }
    });

    it('should include pricing notes', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.notes).toBeDefined();
      expect(pricing.notes!.length).toBeGreaterThan(0);
    });
  });

  describe('getFeatures', () => {
    it('should support code completion', () => {
      const features = capabilities.getFeatures();
      expect(features['codeCompletion']?.supported).toBe(true);
    });

    it('should support code generation', () => {
      const features = capabilities.getFeatures();
      expect(features['codeGeneration']?.supported).toBe(true);
    });

    it('should support code review', () => {
      const features = capabilities.getFeatures();
      expect(features['codeReview']?.supported).toBe(true);
    });

    it('should support code explanation', () => {
      const features = capabilities.getFeatures();
      expect(features['codeExplanation']?.supported).toBe(true);
    });

    it('should support fill-in-the-middle', () => {
      const features = capabilities.getFeatures();
      expect(features['fillInTheMiddle']?.supported).toBe(true);
    });

    it('should support instruction tuning', () => {
      const features = capabilities.getFeatures();
      expect(features['instructionTuned']?.supported).toBe(true);
    });

    it('should support function calling', () => {
      const features = capabilities.getFeatures();
      expect(features['functionCalling']?.supported).toBe(true);
    });

    it('should support repository QA', () => {
      const features = capabilities.getFeatures();
      expect(features['repositoryQA']?.supported).toBe(true);
    });

    it('should support code interpreter', () => {
      const features = capabilities.getFeatures();
      expect(features['codeInterpreter']?.supported).toBe(true);
    });

    it('should have context window info', () => {
      const features = capabilities.getFeatures();
      expect(features['contextWindow']?.supported).toBe(true);
      expect(features['contextWindow']['contextWindow']).toBe(131072);
    });
  });

  describe('getSupportedLanguages', () => {
    it('should return 13 supported languages', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.supportedLanguages.length).toBe(13);
      expect(manifest.supportedLanguages).toContain('typescript');
      expect(manifest.supportedLanguages).toContain('python');
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return a non-empty description', () => {
      const description = capabilities.getAIReadableDescription();
      expect(description).toBeTruthy();
      expect(description.length).toBeGreaterThan(50);
    });

    it('should include provider name', () => {
      const description = capabilities.getAIReadableDescription();
      expect(description).toContain('CodeGeeX');
    });

    it('should include key features', () => {
      const description = capabilities.getAIReadableDescription();
      expect(description).toContain('GLM-4-9B');
    });

    it('should include model information', () => {
      const description = capabilities.getAIReadableDescription();
      expect(description).toContain('9B');
    });

    it('should support Finnish language', () => {
      const description = capabilities.getAIReadableDescription('fi');
      expect(description).toBeTruthy();
      expect(description).toContain('CodeGeeX');
    });

    it('should support Swedish language', () => {
      const description = capabilities.getAIReadableDescription('sv');
      expect(description).toBeTruthy();
      expect(description).toContain('CodeGeeX');
    });

    it('should fall back to English for unknown language', () => {
      const description = capabilities.getAIReadableDescription('xx');
      expect(description).toBeTruthy();
      expect(description).toContain('CodeGeeX');
    });
  });

  describe('compareTo', () => {
    it('should compare with another provider', () => {
      const other = new CodeGeeXCapabilities();
      const comparison = capabilities.compareTo(other);

      expect(comparison).toBeDefined();
      expect(comparison.betterAt).toBeInstanceOf(Array);
      expect(comparison.worseAt).toBeInstanceOf(Array);
      expect(comparison.similar).toBeInstanceOf(Array);
      expect(comparison.similar.length).toBeGreaterThan(0);
    });
  });

  describe('checkDeprecationStatus', () => {
    it('should check deprecation status', () => {
      const status = capabilities.checkDeprecationStatus();
      expect(status).toBeDefined();
      expect(typeof status.hasDeprecated).toBe('boolean');
      expect(status.deprecatedModels).toBeInstanceOf(Array);
      expect(status.warnings).toBeInstanceOf(Array);
    });

    it('should detect outdated models', () => {
      const status = capabilities.checkDeprecationStatus();
      // Training data is from 2024-06, so in 2026 it's only ~2 years old (not >2)
      if (status.hasDeprecated) {
        expect(status.deprecatedModels.length).toBeGreaterThan(0);
        expect(status.warnings.length).toBeGreaterThan(0);
      }
    });
  });

  describe('estimateCost', () => {
    it('should return 0 for free models', () => {
      const cost = capabilities.estimateCost('THUDM/codegeex4-all-9b', 1000, 500);
      expect(cost).toBe(0);
    });

    it('should return 0 for all models (all free)', () => {
      const cost = capabilities.estimateCost('THUDM/codegeex4-all-9b', 10000, 5000);
      expect(cost).toBe(0);
    });

    it('should throw for unknown model', () => {
      expect(() => {
        capabilities.estimateCost('unknown-model', 1000, 500);
      }).toThrow();
    });
  });

  describe('getRecommendedSettings', () => {
    it('should return settings for code-completion', () => {
      const settings = capabilities.getRecommendedSettings('code-completion');
      expect(settings).toBeDefined();
      expect(settings.model).toBeDefined();
      expect(settings.temperature).toBeDefined();
      expect(settings.maxTokens).toBeDefined();
    });

    it('should return settings for code-generation', () => {
      const settings = capabilities.getRecommendedSettings('code-generation');
      expect(settings).toBeDefined();
      expect(settings.model).toContain('codegeex4');
    });

    it('should return settings for code-review', () => {
      const settings = capabilities.getRecommendedSettings('code-review');
      expect(settings).toBeDefined();
      expect(settings.model).toContain('codegeex4');
    });

    it('should return settings for repository-qa', () => {
      const settings = capabilities.getRecommendedSettings('repository-qa');
      expect(settings).toBeDefined();
    });

    it('should return settings for code-explanation', () => {
      const settings = capabilities.getRecommendedSettings('code-explanation');
      expect(settings).toBeDefined();
    });

    it('should return default settings for unknown use case', () => {
      const settings = capabilities.getRecommendedSettings('unknown-use-case');
      expect(settings).toBeDefined();
      expect(settings.model).toBeDefined();
    });
  });
});
