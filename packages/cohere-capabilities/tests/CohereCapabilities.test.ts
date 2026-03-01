/**
 * CohereCapabilities Tests
 * Tests the Cohere capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { CohereCapabilities } from '../src/CohereCapabilities.js';

describe('Index exports', () => {
  it('should export CohereCapabilities', async () => {
    const module = await import('../src/index.js');
    expect(module.CohereCapabilities).toBeDefined();
    expect(typeof module.CohereCapabilities).toBe('function');
  });
});

describe('CohereCapabilities', () => {
  let capabilities: CohereCapabilities;

  beforeEach(() => {
    capabilities = new CohereCapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Cohere');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('Cohere');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('v2');
      expect(manifest.modalities).toContain('text');
      expect(manifest.supportedLanguages).toContain('en');
      expect(manifest.supportedLanguages).toContain('fi');
      expect(manifest.supportedLanguages).toContain('sv');
    });

    it('should have metadata', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.metadata).toBeDefined();
      expect(manifest.metadata.homepage).toBe('https://cohere.com');
      expect(manifest.metadata.documentation).toBe('https://docs.cohere.com');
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

    it('should include Command A model', () => {
      const models = capabilities.getModels();
      const commandA = models.models.find((m) => m.id === 'command-a-03-2025');

      expect(commandA).toBeDefined();
      expect(commandA?.name).toBe('Command A');
      expect(commandA?.contextWindow).toBe(256000);
      expect(commandA?.maxOutputTokens).toBe(4096);
    });

    it('should include Command R+ model', () => {
      const models = capabilities.getModels();
      const commandRPlus = models.models.find((m) => m.id === 'command-r-plus');

      expect(commandRPlus).toBeDefined();
      expect(commandRPlus?.name).toBe('Command R+');
    });

    it('should include Embed v4 model', () => {
      const models = capabilities.getModels();
      const embedV4 = models.models.find((m) => m.id === 'embed-english-v4.0');

      expect(embedV4).toBeDefined();
      expect(embedV4?.name).toBe('Embed English v4');
    });

    it('should include Rerank 3.5 model', () => {
      const models = capabilities.getModels();
      const rerank = models.models.find((m) => m.id === 'rerank-v3.5');

      expect(rerank).toBeDefined();
      expect(rerank?.name).toBe('Rerank 3.5');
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

    it('should have pricing for Command A', () => {
      const pricing = capabilities.getPricing();
      const commandAPricing = pricing.models['command-a-03-2025'];

      expect(commandAPricing).toBeDefined();
      expect(commandAPricing.input).toBe(2.5);
      expect(commandAPricing.output).toBe(10.0);
    });

    it('should have pricing for Embed v4', () => {
      const pricing = capabilities.getPricing();
      const embedPricing = pricing.models['embed-english-v4.0'];

      expect(embedPricing).toBeDefined();
      expect(embedPricing.input).toBe(0.1);
      expect(embedPricing.output).toBe(0.0);
    });

    it('should have pricing features', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.features).toBeDefined();
      expect(pricing.features.embeddings).toBeDefined();
      expect(pricing.features.rerank).toBeDefined();
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(features.streaming).toBeDefined();
      expect(features.toolUse).toBeDefined();
      expect(features.embeddings).toBeDefined();
      expect(features.rerank).toBeDefined();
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

    it('should indicate embeddings are supported', () => {
      const features = capabilities.getFeatures();

      expect(features.embeddings.supported).toBe(true);
      expect(features.embeddings.matryoshkaSupport).toBe(true);
    });

    it('should indicate rerank is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.rerank.supported).toBe(true);
      expect(features.rerank.maxDocuments).toBe(1000);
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
      expect(capabilities.hasFeature('embeddings')).toBe(true);
      expect(capabilities.hasFeature('rerank')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('command-a-03-2025');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Command A');
      expect(model?.contextWindow).toBe(256000);
    });

    it('should return embed model by ID', () => {
      const model = capabilities.getModel('embed-english-v4.0');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Embed English v4');
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Cohere');
      expect(description).toContain('1.0.0');
      expect(description).toContain('Command A');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('Cohere');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('Cohere');
    });

    it('should include embeddings feature', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('embeddings');
    });

    it('should include rerank feature', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('rerank');
    });
  });

  describe('estimateCost', () => {
    it('should calculate cost correctly for Command A', () => {
      const cost = capabilities.estimateCost('command-a-03-2025', 1000, 500);

      // (1000/1000000) * 2.5 + (500/1000000) * 10.0 = 0.0025 + 0.005 = 0.0075
      expect(cost).toBeCloseTo(0.0075, 4);
    });

    it('should calculate cost correctly for Command R', () => {
      const cost = capabilities.estimateCost('command-r', 1000000, 1000000);

      // (1000000/1000000) * 0.15 + (1000000/1000000) * 0.6 = 0.15 + 0.6 = 0.75
      expect(cost).toBeCloseTo(0.75, 2);
    });

    it('should calculate cost for embeddings correctly', () => {
      const cost = capabilities.estimateCost('embed-english-v4.0', 1000000, 0);

      // (1000000/1000000) * 0.1 + 0 = 0.1
      expect(cost).toBeCloseTo(0.1, 2);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateCost('non-existent-model', 1000, 500);
      }).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new CohereCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison).toBeDefined();
      expect(comparison.betterAt).toBeDefined();
      expect(comparison.worseAt).toBeDefined();
      expect(comparison.similar).toBeDefined();
    });

    it('should identify similar features when comparing with itself', () => {
      const otherCapabilities = new CohereCapabilities();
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
      const commandA = status.deprecatedModels.includes('command-a-03-2025');

      expect(commandA).toBe(false);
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

      expect(modelId).toBe('command-a-03-2025'); // 256K context
    });

    it('should filter by embeddings requirement', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresEmbeddings: true,
      });

      expect(modelId).toBeTruthy();
      const model = capabilities.getModel(modelId);
      expect(model?.capabilities?.['embeddings']).toBe(true);
    });

    it('should filter by rerank requirement', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresRerank: true,
      });

      expect(modelId).toBe('rerank-v3.5');
    });

    it('should filter by RAG requirement', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresRAG: true,
      });

      expect(modelId).toBeTruthy();
      const model = capabilities.getModel(modelId);
      expect(model?.capabilities?.['ragOptimized']).toBe(true);
    });

    it('should throw error if no models match requirements', () => {
      expect(() => {
        capabilities.getRecommendedModel({
          requiresEmbeddings: true,
          requiresRerank: true,
        });
      }).toThrow('No models match');
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('Cohere');
    });

    it('should resolve Finnish translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('Cohere');
    });

    it('should resolve Swedish translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'sv');

      expect(value).toBe('Cohere');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });

    it('should resolve nested model translations', () => {
      const value = capabilities.resolveI18nKey('models.command-a-03-2025.name', 'en');

      expect(value).toBe('Command A');
    });
  });
});
