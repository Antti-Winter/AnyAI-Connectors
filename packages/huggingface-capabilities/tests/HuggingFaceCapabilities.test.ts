/**
 * HuggingFaceCapabilities Tests
 * Tests the HuggingFace capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { HuggingFaceCapabilities } from '../src/HuggingFaceCapabilities.js';

describe('Index exports', () => {
  it('should export HuggingFaceCapabilities', async () => {
    const module = await import('../src/index.js');
    expect(module.HuggingFaceCapabilities).toBeDefined();
    expect(typeof module.HuggingFaceCapabilities).toBe('function');
  });
});

describe('HuggingFaceCapabilities', () => {
  let capabilities: HuggingFaceCapabilities;

  beforeEach(() => {
    capabilities = new HuggingFaceCapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('HuggingFace');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('HuggingFace');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('inference-api');
      expect(manifest.modalities).toContain('text');
      expect(manifest.supportedLanguages).toContain('en');
      expect(manifest.supportedLanguages).toContain('fi');
      expect(manifest.supportedLanguages).toContain('sv');
    });

    it('should have metadata', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.metadata).toBeDefined();
      expect(manifest.metadata.homepage).toBe('https://huggingface.co');
      expect(manifest.metadata.documentation).toBe('https://huggingface.co/docs/api-inference');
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

    it('should include Mistral 7B model', () => {
      const models = capabilities.getModels();
      const mistral = models.models.find((m) => m.id === 'mistralai/Mistral-7B-Instruct-v0.3');

      expect(mistral).toBeDefined();
      expect(mistral?.name).toBe('Mistral 7B Instruct v0.3');
      expect(mistral?.contextWindow).toBe(32768);
      expect(mistral?.maxOutputTokens).toBe(4096);
    });

    it('should include Llama 3.1 8B model', () => {
      const models = capabilities.getModels();
      const llama = models.models.find((m) => m.id === 'meta-llama/Meta-Llama-3.1-8B-Instruct');

      expect(llama).toBeDefined();
      expect(llama?.name).toBe('Llama 3.1 8B Instruct');
      expect(llama?.contextWindow).toBe(128000);
    });

    it('should include Llama 3.1 70B model', () => {
      const models = capabilities.getModels();
      const llama70b = models.models.find((m) => m.id === 'meta-llama/Meta-Llama-3.1-70B-Instruct');

      expect(llama70b).toBeDefined();
      expect(llama70b?.name).toBe('Llama 3.1 70B Instruct');
    });

    it('should include Gemma 2 9B model', () => {
      const models = capabilities.getModels();
      const gemma = models.models.find((m) => m.id === 'google/gemma-2-9b-it');

      expect(gemma).toBeDefined();
      expect(gemma?.name).toBe('Gemma 2 9B IT');
    });

    it('should include Qwen 2.5 7B model', () => {
      const models = capabilities.getModels();
      const qwen = models.models.find((m) => m.id === 'Qwen/Qwen2.5-7B-Instruct');

      expect(qwen).toBeDefined();
      expect(qwen?.name).toBe('Qwen 2.5 7B Instruct');
    });

    it('should include Phi-3 Mini model', () => {
      const models = capabilities.getModels();
      const phi3 = models.models.find((m) => m.id === 'microsoft/Phi-3-mini-4k-instruct');

      expect(phi3).toBeDefined();
      expect(phi3?.name).toBe('Phi-3 Mini 4K Instruct');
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

    it('should have pricing for Mistral 7B', () => {
      const pricing = capabilities.getPricing();
      const mistralPricing = pricing.models['mistralai/Mistral-7B-Instruct-v0.3'];

      expect(mistralPricing).toBeDefined();
      expect(mistralPricing.input).toBe(0.15);
      expect(mistralPricing.output).toBe(0.15);
    });

    it('should have pricing for Llama 3.1 70B', () => {
      const pricing = capabilities.getPricing();
      const llamaPricing = pricing.models['meta-llama/Meta-Llama-3.1-70B-Instruct'];

      expect(llamaPricing).toBeDefined();
      expect(llamaPricing.input).toBe(0.65);
      expect(llamaPricing.output).toBe(0.8);
    });

    it('should have pricing features', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.features).toBeDefined();
      expect(pricing.features.serverlessInference).toBeDefined();
      expect(pricing.features.dedicatedEndpoints).toBeDefined();
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(features.streaming).toBeDefined();
      expect(features.toolUse).toBeDefined();
      expect(features.modelHub).toBeDefined();
      expect(features.serverlessInference).toBeDefined();
    });

    it('should indicate streaming is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.streaming.supported).toBe(true);
    });

    it('should indicate tool use is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.toolUse.supported).toBe(true);
      expect(features.toolUse.maxToolsPerRequest).toBe(50);
    });

    it('should indicate model hub access', () => {
      const features = capabilities.getFeatures();

      expect(features.modelHub.supported).toBe(true);
      expect(features.modelHub.totalModels).toBe(100000);
    });

    it('should indicate serverless inference is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.serverlessInference.supported).toBe(true);
    });

    it('should indicate dedicated endpoints are supported', () => {
      const features = capabilities.getFeatures();

      expect(features.dedicatedEndpoints.supported).toBe(true);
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
      expect(capabilities.hasFeature('modelHub')).toBe(true);
      expect(capabilities.hasFeature('serverlessInference')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('mistralai/Mistral-7B-Instruct-v0.3');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Mistral 7B Instruct v0.3');
      expect(model?.contextWindow).toBe(32768);
    });

    it('should return Llama model by ID', () => {
      const model = capabilities.getModel('meta-llama/Meta-Llama-3.1-8B-Instruct');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Llama 3.1 8B Instruct');
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('HuggingFace');
      expect(description).toContain('1.0.0');
      expect(description).toContain('Mistral');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('HuggingFace');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('HuggingFace');
    });

    it('should include model hub feature', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('100K+');
    });

    it('should include serverless inference feature', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('serverless');
    });
  });

  describe('estimateCost', () => {
    it('should calculate cost correctly for Mistral 7B', () => {
      const cost = capabilities.estimateCost('mistralai/Mistral-7B-Instruct-v0.3', 1000, 500);

      // (1000/1000000) * 0.15 + (500/1000000) * 0.15 = 0.00015 + 0.000075 = 0.000225
      expect(cost).toBeCloseTo(0.000225, 6);
    });

    it('should calculate cost correctly for Llama 3.1 70B', () => {
      const cost = capabilities.estimateCost(
        'meta-llama/Meta-Llama-3.1-70B-Instruct',
        1000000,
        1000000
      );

      // (1000000/1000000) * 0.65 + (1000000/1000000) * 0.80 = 0.65 + 0.80 = 1.45
      expect(cost).toBeCloseTo(1.45, 2);
    });

    it('should calculate cost correctly for Phi-3 Mini', () => {
      const cost = capabilities.estimateCost('microsoft/Phi-3-mini-4k-instruct', 1000000, 500000);

      // (1000000/1000000) * 0.12 + (500000/1000000) * 0.12 = 0.12 + 0.06 = 0.18
      expect(cost).toBeCloseTo(0.18, 2);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateCost('non-existent-model', 1000, 500);
      }).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new HuggingFaceCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison).toBeDefined();
      expect(comparison.betterAt).toBeDefined();
      expect(comparison.worseAt).toBeDefined();
      expect(comparison.similar).toBeDefined();
    });

    it('should identify similar features when comparing with itself', () => {
      const otherCapabilities = new HuggingFaceCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison.similar.length).toBeGreaterThan(0);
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

    it('should not flag recently trained models as deprecated', () => {
      const status = capabilities.checkDeprecationStatus();
      const mistral = status.deprecatedModels.includes('mistralai/Mistral-7B-Instruct-v0.3');

      expect(mistral).toBe(false);
    });
  });

  describe('getRecommendedModel', () => {
    it('should recommend cheapest model when prioritizing cost', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeCost: true });

      expect(modelId).toBeTruthy();
      const model = capabilities.getModel(modelId);
      expect(model).toBeDefined();
    });

    it('should recommend model with largest context when prioritizing context window', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeContextWindow: true });

      expect(modelId).toBe('meta-llama/Meta-Llama-3.1-8B-Instruct'); // 128K context
    });

    it('should recommend model when requiring streaming', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresStreaming: true,
      });

      expect(modelId).toBeTruthy();
      const model = capabilities.getModel(modelId);
      expect(model?.capabilities?.['streaming']).toBe(true);
    });

    it('should recommend model when requiring tool use', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresToolUse: true,
      });

      expect(modelId).toBeTruthy();
      const model = capabilities.getModel(modelId);
      expect(model?.capabilities?.['toolUse']).toBe(true);
    });

    it('should throw error if no models match requirements', () => {
      expect(() => {
        capabilities.getRecommendedModel({
          minContextWindow: 500000, // No model has this
        });
      }).toThrow('No models match');
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('HuggingFace');
    });

    it('should resolve Finnish translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('HuggingFace');
    });

    it('should resolve Swedish translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'sv');

      expect(value).toBe('HuggingFace');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });

    it('should resolve nested translations', () => {
      const value = capabilities.resolveI18nKey('provider.description', 'en');

      expect(value).toBeTruthy();
      expect(typeof value).toBe('string');
      expect(value).toContain('Open-source');
    });
  });
});
