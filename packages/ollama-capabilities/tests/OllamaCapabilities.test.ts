/**
 * OllamaCapabilities Tests
 * Tests the Ollama capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { OllamaCapabilities } from '../src/OllamaCapabilities.js';

describe('Index exports', () => {
  it('should export OllamaCapabilities', async () => {
    const module = await import('../src/index.js');
    expect(module.OllamaCapabilities).toBeDefined();
    expect(typeof module.OllamaCapabilities).toBe('function');
  });
});

describe('OllamaCapabilities', () => {
  let capabilities: OllamaCapabilities;

  beforeEach(() => {
    capabilities = new OllamaCapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Ollama');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('Ollama');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('0.5.14');
      expect(manifest.modalities).toContain('text');
      expect(manifest.modalities).toContain('image');
      expect(manifest.modalities).toContain('embeddings');
      expect(manifest.supportedLanguages).toContain('en');
      expect(manifest.supportedLanguages).toContain('fi');
      expect(manifest.supportedLanguages).toContain('sv');
    });

    it('should have metadata', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.metadata).toBeDefined();
      expect(manifest.metadata.homepage).toBe('https://ollama.com');
      expect(manifest.metadata.documentation).toContain('github.com/ollama');
    });

    it('should indicate no authentication required', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.authentication).toBeDefined();
      expect(manifest.authentication.type).toBe('none');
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

    it('should include Llama 3.1 8B model', () => {
      const models = capabilities.getModels();
      const llama31 = models.models.find((m) => m.id === 'llama3.1:8b');

      expect(llama31).toBeDefined();
      expect(llama31?.name).toBe('Llama 3.1 8B');
      expect(llama31?.contextWindow).toBe(128000);
      expect(llama31?.supportedModalities).toContain('text');
    });

    it('should include DeepSeek R1 model', () => {
      const models = capabilities.getModels();
      const deepseek = models.models.find((m) => m.id === 'deepseek-r1:7b');

      expect(deepseek).toBeDefined();
      expect(deepseek?.name).toBe('DeepSeek R1 7B');
      expect(deepseek?.capabilities?.['reasoning']).toBe(true);
    });

    it('should include vision model', () => {
      const models = capabilities.getModels();
      const vision = models.models.find((m) => m.id === 'llama3.2-vision:11b');

      expect(vision).toBeDefined();
      expect(vision?.supportedModalities).toContain('image');
      expect(vision?.capabilities?.['vision']).toBe(true);
    });

    it('should include embedding model', () => {
      const models = capabilities.getModels();
      const embed = models.models.find((m) => m.id === 'nomic-embed-text');

      expect(embed).toBeDefined();
      expect(embed?.supportedModalities).toContain('embeddings');
      expect(embed?.capabilities?.['embeddings']).toBe(true);
    });
  });

  describe('getPricing', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();

      expect(pricing).toBeDefined();
      expect(pricing.currency).toBe('FREE');
      expect(pricing.unit).toBe('1M tokens');
      expect(pricing.models).toBeDefined();
    });

    it('should have zero cost for all models', () => {
      const pricing = capabilities.getPricing();

      for (const modelKey of Object.keys(pricing.models)) {
        const modelPricing = pricing.models[modelKey];
        expect(modelPricing.input).toBe(0.0);
        expect(modelPricing.output).toBe(0.0);
      }
    });

    it('should have local execution feature', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.features).toBeDefined();
      expect(pricing.features.localExecution).toBeDefined();
      expect(pricing.features.localExecution.enabled).toBe(true);
    });

    it('should have privacy feature', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.features.privacy).toBeDefined();
      expect(pricing.features.privacy.enabled).toBe(true);
    });

    it('should have offline feature', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.features.offline).toBeDefined();
      expect(pricing.features.offline.enabled).toBe(true);
    });

    it('should have hardware requirements', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.features.localExecution.hardwareRequirements).toBeDefined();
      expect(pricing.features.localExecution.hardwareRequirements['7B']).toBeDefined();
      expect(pricing.features.localExecution.hardwareRequirements['70B']).toBeDefined();
      expect(pricing.features.localExecution.hardwareRequirements['405B']).toBeDefined();
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(features.streaming).toBeDefined();
      expect(features.toolUse).toBeDefined();
      expect(features.vision).toBeDefined();
      expect(features.embeddings).toBeDefined();
      expect(features.localExecution).toBeDefined();
    });

    it('should indicate streaming is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.streaming.supported).toBe(true);
    });

    it('should indicate tool use is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.toolUse.supported).toBe(true);
    });

    it('should indicate vision is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.vision.supported).toBe(true);
      expect(features.vision.base64Support).toBe(true);
      expect(features.vision.urlSupport).toBe(false);
    });

    it('should indicate embeddings are supported', () => {
      const features = capabilities.getFeatures();

      expect(features.embeddings.supported).toBe(true);
      expect(features.embeddings.models).toBeDefined();
    });

    it('should indicate local execution is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.localExecution.supported).toBe(true);
      expect(features.localExecution.privacy).toContain('Complete');
      expect(features.localExecution.offline).toBe(true);
      expect(features.localExecution.zeroCost).toBe(true);
    });

    it('should indicate model management is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.modelManagement.supported).toBe(true);
      expect(features.modelManagement.pullModels).toBe(true);
      expect(features.modelManagement.listModels).toBe(true);
      expect(features.modelManagement.deleteModels).toBe(true);
    });

    it('should indicate custom models are supported', () => {
      const features = capabilities.getFeatures();

      expect(features.customModels.supported).toBe(true);
      expect(features.customModels.ggufSupport).toBe(true);
      expect(features.customModels.modelfileSupport).toBe(true);
    });

    it('should indicate quantization is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.quantization.supported).toBe(true);
      expect(features.quantization.formats).toContain('4-bit');
      expect(features.quantization.formats).toContain('8-bit');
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
      expect(capabilities.hasFeature('embeddings')).toBe(true);
      expect(capabilities.hasFeature('localExecution')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('llama3.1:8b');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Llama 3.1 8B');
      expect(model?.contextWindow).toBe(128000);
    });

    it('should return vision model by ID', () => {
      const model = capabilities.getModel('llama3.2-vision:11b');

      expect(model).toBeDefined();
      expect(model?.supportedModalities).toContain('image');
    });

    it('should return embedding model by ID', () => {
      const model = capabilities.getModel('nomic-embed-text');

      expect(model).toBeDefined();
      expect(model?.supportedModalities).toContain('embeddings');
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Ollama');
      expect(description).toContain('1.0.0');
      expect(description).toContain('Local execution');
      expect(description).toContain('zero cost');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('Ollama');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('Ollama');
    });

    it('should include privacy feature', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('privacy');
    });

    it('should include cost information', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('FREE');
      expect(description).toContain('zero API costs');
    });

    it('should include when to use information', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('When to Use');
      expect(description).toContain('When NOT to Use');
    });
  });

  describe('estimateCost', () => {
    it('should always return 0.0 for any model', () => {
      const cost = capabilities.estimateCost('llama3.1:8b', 1000, 500);

      expect(cost).toBe(0.0);
    });

    it('should return 0.0 for large token counts', () => {
      const cost = capabilities.estimateCost('llama3.1:70b', 1000000, 1000000);

      expect(cost).toBe(0.0);
    });

    it('should return 0.0 for vision models', () => {
      const cost = capabilities.estimateCost('llama3.2-vision:11b', 1000, 500);

      expect(cost).toBe(0.0);
    });

    it('should return 0.0 for embedding models', () => {
      const cost = capabilities.estimateCost('nomic-embed-text', 1000000, 0);

      expect(cost).toBe(0.0);
    });

    it('should return 0.0 even for non-existent model', () => {
      const cost = capabilities.estimateCost('non-existent-model', 1000, 500);

      expect(cost).toBe(0.0);
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new OllamaCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison).toBeDefined();
      expect(comparison.betterAt).toBeDefined();
      expect(comparison.worseAt).toBeDefined();
      expect(comparison.similar).toBeDefined();
    });

    it('should identify similar features when comparing with itself', () => {
      const otherCapabilities = new OllamaCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison.similar.length).toBeGreaterThan(0);
    });

    it('should always be better at cost, privacy, and offline', () => {
      const otherCapabilities = new OllamaCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison.betterAt).toContain('zero-cost');
      expect(comparison.betterAt).toContain('privacy');
      expect(comparison.betterAt).toContain('offline');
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

      // Llama 3.1 is from 2023-12, should not be flagged
      const hasDeprecated = status.deprecatedModels.includes('llama3.1:8b');
      expect(hasDeprecated).toBe(false);
    });
  });

  describe('getRecommendedModel', () => {
    it('should recommend smallest model when prioritizing speed', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeSpeed: true });

      expect(modelId).toBeTruthy();
      // Should recommend a smaller model (7B or 8B)
      expect(modelId).toMatch(/7b|8b/i);
    });

    it('should recommend smallest model when prioritizing cost', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeCost: true });

      expect(modelId).toBeTruthy();
      // All models are free, but smaller = less resource usage
      expect(modelId).toMatch(/7b|8b/i);
    });

    it('should recommend largest model when prioritizing quality', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeQuality: true });

      expect(modelId).toBeTruthy();
      const model = capabilities.getModel(modelId);
      expect(model).toBeDefined();
    });

    it('should filter by vision requirement', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresVision: true,
      });

      expect(modelId).toBeTruthy();
      const model = capabilities.getModel(modelId);
      expect(model?.supportedModalities).toContain('image');
    });

    it('should filter by embeddings requirement', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresEmbeddings: true,
      });

      expect(modelId).toBe('nomic-embed-text');
      const model = capabilities.getModel(modelId);
      expect(model?.supportedModalities).toContain('embeddings');
    });

    it('should filter by tool use requirement', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresTools: true,
      });

      expect(modelId).toBeTruthy();
      const model = capabilities.getModel(modelId);
      expect(model?.capabilities?.['toolUse']).toBe(true);
    });

    it('should filter by reasoning requirement', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresReasoning: true,
      });

      expect(modelId).toBeTruthy();
      const model = capabilities.getModel(modelId);
      expect(model?.capabilities?.['reasoning']).toBe(true);
    });

    it('should throw error if no models match requirements', () => {
      expect(() => {
        capabilities.getRecommendedModel({
          requiresEmbeddings: true,
          requiresVision: true,
        });
      }).toThrow('No models match');
    });
  });

  describe('getHardwareRequirements', () => {
    it('should return requirements for 7B model', () => {
      const requirements = capabilities.getHardwareRequirements('mistral:7b');

      expect(requirements).toBeDefined();
      expect(requirements.minRAM).toBe('8GB');
      expect(requirements.recommendedRAM).toBe('16GB');
      expect(requirements.gpuRequired).toBe(false);
    });

    it('should return requirements for 70B model', () => {
      const requirements = capabilities.getHardwareRequirements('llama3.1:70b');

      expect(requirements).toBeDefined();
      expect(requirements.minRAM).toBe('64GB');
      expect(requirements.gpuRequired).toBe(true);
    });

    it('should return requirements for 405B model', () => {
      const requirements = capabilities.getHardwareRequirements('llama3.1:405b');

      expect(requirements).toBeDefined();
      expect(requirements.minRAM).toBe('256GB');
      expect(requirements.recommendedRAM).toBe('512GB');
      expect(requirements.gpuRequired).toBe(true);
    });
  });

  describe('isEmbeddingModel', () => {
    it('should return true for embedding model', () => {
      const isEmbedding = capabilities.isEmbeddingModel('nomic-embed-text');

      expect(isEmbedding).toBe(true);
    });

    it('should return false for text model', () => {
      const isEmbedding = capabilities.isEmbeddingModel('llama3.1:8b');

      expect(isEmbedding).toBe(false);
    });

    it('should return false for non-existent model', () => {
      const isEmbedding = capabilities.isEmbeddingModel('non-existent');

      expect(isEmbedding).toBe(false);
    });
  });

  describe('isVisionModel', () => {
    it('should return true for vision model', () => {
      const isVision = capabilities.isVisionModel('llama3.2-vision:11b');

      expect(isVision).toBe(true);
    });

    it('should return false for text-only model', () => {
      const isVision = capabilities.isVisionModel('llama3.1:8b');

      expect(isVision).toBe(false);
    });

    it('should return false for non-existent model', () => {
      const isVision = capabilities.isVisionModel('non-existent');

      expect(isVision).toBe(false);
    });
  });

  describe('supportsTools', () => {
    it('should return true for models with tool use', () => {
      const supportsTools = capabilities.supportsTools('llama3.1:8b');

      expect(supportsTools).toBe(true);
    });

    it('should return false for vision model without tools', () => {
      const supportsTools = capabilities.supportsTools('llama3.2-vision:11b');

      expect(supportsTools).toBe(false);
    });

    it('should return false for non-existent model', () => {
      const supportsTools = capabilities.supportsTools('non-existent');

      expect(supportsTools).toBe(false);
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('Ollama');
    });

    it('should resolve Finnish translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('Ollama');
    });

    it('should resolve Swedish translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'sv');

      expect(value).toBe('Ollama');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });

    it('should resolve nested model translations', () => {
      // Use a model without dots in the ID to test nested key resolution
      const value = capabilities.resolveI18nKey('models.nomic-embed-text.name', 'en');

      expect(value).toBe('Nomic Embed Text');
    });
  });
});
