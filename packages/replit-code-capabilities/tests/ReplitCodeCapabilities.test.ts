import { describe, it, expect, beforeEach } from 'vitest';
import { ReplitCodeCapabilities } from '../src/ReplitCodeCapabilities.js';
import { registry } from '@anyai/core';

describe('ReplitCodeCapabilities auto-registration', () => {
  it('should auto-register when index is imported', async () => {
    if (registry.has('codegen', 'ReplitCode')) {
      registry.unregister('codegen', 'ReplitCode');
    }

    await import('../src/index.js');

    expect(registry.has('codegen', 'ReplitCode')).toBe(true);
  });

  it('should not double-register', async () => {
    if (!registry.has('codegen', 'ReplitCode')) {
      const capabilities = new ReplitCodeCapabilities();
      registry.register('codegen', capabilities);
    }

    await import('../src/index.js');

    expect(registry.has('codegen', 'ReplitCode')).toBe(true);
  });
});

describe('ReplitCodeCapabilities', () => {
  let capabilities: ReplitCodeCapabilities;

  beforeEach(() => {
    capabilities = new ReplitCodeCapabilities();
  });

  describe('constructor and basic properties', () => {
    it('should create an instance', () => {
      expect(capabilities).toBeDefined();
    });

    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('ReplitCode');
    });

    it('should have correct provider version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });

    it('should load manifest data', () => {
      const manifest = capabilities.getManifest();
      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('ReplitCode');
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
      expect(manifest.provider.name).toBe('ReplitCode');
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
    it('should return 2 models', () => {
      const models = capabilities.getModels();
      expect(models.models.length).toBe(2);
    });

    it('should include Replit Code v1.5 3B', () => {
      const models = capabilities.getModels();
      const model = models.models.find((m) => m.id === 'replit/replit-code-v1_5-3b');
      expect(model).toBeDefined();
      expect(model!.name).toBe('Replit Code v1.5 3B');
      expect(model!.contextWindow).toBe(4096);
    });

    it('should include Replit Code v1 3B', () => {
      const models = capabilities.getModels();
      const model = models.models.find((m) => m.id === 'replit/replit-code-v1-3b');
      expect(model).toBeDefined();
      expect(model!.contextWindow).toBe(2048);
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
      expect(pricing.models['replit/replit-code-v1_5-3b']).toBeDefined();
      expect(pricing.models['replit/replit-code-v1-3b']).toBeDefined();
    });

    it('should have free pricing for v1.5', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.models['replit/replit-code-v1_5-3b'].input).toBe(0);
      expect(pricing.models['replit/replit-code-v1_5-3b'].output).toBe(0);
    });

    it('should have paid pricing for v1.0', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.models['replit/replit-code-v1-3b'].input).toBe(0.105);
      expect(pricing.models['replit/replit-code-v1-3b'].output).toBe(0.105);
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

    it('should support GQA', () => {
      const features = capabilities.getFeatures();
      expect(features['groupedQueryAttention']?.supported).toBe(true);
    });

    it('should support ALiBi', () => {
      const features = capabilities.getFeatures();
      expect(features['alibiPositions']?.supported).toBe(true);
    });

    it('should support Flash Attention', () => {
      const features = capabilities.getFeatures();
      expect(features['flashAttention']?.supported).toBe(true);
    });

    it('should support local deployment', () => {
      const features = capabilities.getFeatures();
      expect(features['localDeployment']?.supported).toBe(true);
    });

    it('should support Apache license', () => {
      const features = capabilities.getFeatures();
      expect(features['apacheLicense']?.supported).toBe(true);
    });

    it('should have context window info', () => {
      const features = capabilities.getFeatures();
      expect(features['contextWindow']?.supported).toBe(true);
      expect(features['contextWindow']['contextWindow']).toBe(4096);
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
      expect(description).toContain('ReplitCode');
    });

    it('should include key features', () => {
      const description = capabilities.getAIReadableDescription();
      expect(description).toContain('GQA');
    });

    it('should include model information', () => {
      const description = capabilities.getAIReadableDescription();
      expect(description).toContain('3.3B');
    });

    it('should support Finnish language', () => {
      const description = capabilities.getAIReadableDescription('fi');
      expect(description).toBeTruthy();
      expect(description).toContain('ReplitCode');
    });

    it('should support Swedish language', () => {
      const description = capabilities.getAIReadableDescription('sv');
      expect(description).toBeTruthy();
      expect(description).toContain('ReplitCode');
    });

    it('should fall back to English for unknown language', () => {
      const description = capabilities.getAIReadableDescription('xx');
      expect(description).toBeTruthy();
      expect(description).toContain('ReplitCode');
    });
  });

  describe('compareTo', () => {
    it('should compare with another provider', () => {
      const other = new ReplitCodeCapabilities();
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
      // Training data cutoffs are 2023-05 and 2023-10, in 2026 both are >2 years old
      expect(status.hasDeprecated).toBe(true);
      expect(status.deprecatedModels.length).toBeGreaterThan(0);
      expect(status.warnings.length).toBeGreaterThan(0);
    });
  });

  describe('estimateCost', () => {
    it('should return 0 for free v1.5 model', () => {
      const cost = capabilities.estimateCost('replit/replit-code-v1_5-3b', 1000, 500);
      expect(cost).toBe(0);
    });

    it('should return correct cost for paid v1.0 model', () => {
      const cost = capabilities.estimateCost('replit/replit-code-v1-3b', 1000000, 1000000);
      expect(cost).toBeCloseTo(0.21);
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
      expect(settings.topP).toBe(0.95);
      expect(settings.topK).toBe(4);
    });

    it('should return settings for code-generation', () => {
      const settings = capabilities.getRecommendedSettings('code-generation');
      expect(settings).toBeDefined();
      expect(settings.model).toContain('replit');
    });

    it('should return settings for code-review', () => {
      const settings = capabilities.getRecommendedSettings('code-review');
      expect(settings).toBeDefined();
      expect(settings.model).toContain('replit');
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
