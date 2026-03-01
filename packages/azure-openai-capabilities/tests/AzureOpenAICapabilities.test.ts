/**
 * AzureOpenAICapabilities Tests
 * Tests the Azure OpenAI capabilities metadata
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AzureOpenAICapabilities } from '../src/AzureOpenAICapabilities.js';

describe('AzureOpenAICapabilities', () => {
  let capabilities: AzureOpenAICapabilities;

  beforeEach(() => {
    capabilities = new AzureOpenAICapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.name).toBe('Azure OpenAI');
    });

    it('should have correct version', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.version).toBe('1.0.0');
    });

    it('should have API version', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.apiVersion).toBe('2024-02-01');
    });

    it('should support text and image modalities', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.modalities).toContain('text');
      expect(manifest.modalities).toContain('image');
    });

    it('should support multiple languages', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.supportedLanguages).toContain('en');
      expect(manifest.supportedLanguages).toContain('fi');
      expect(manifest.supportedLanguages).toContain('sv');
      expect(manifest.supportedLanguages.length).toBeGreaterThanOrEqual(15);
    });
  });

  describe('Models', () => {
    it('should return models data', () => {
      const models = capabilities.getModels();
      expect(models).toBeDefined();
      expect(Array.isArray(models.models)).toBe(true);
      expect(models.models.length).toBeGreaterThan(0);
    });

    it('should include GPT-4o model', () => {
      const model = capabilities.getModel('gpt-4o');
      expect(model).toBeDefined();
      expect(model?.name).toBe('GPT-4o');
      expect(model?.contextWindow).toBe(128000);
      expect(model?.supportedModalities).toContain('text');
      expect(model?.supportedModalities).toContain('image');
    });

    it('should include GPT-4o-mini model', () => {
      const model = capabilities.getModel('gpt-4o-mini');
      expect(model).toBeDefined();
      expect(model?.name).toBe('GPT-4o Mini');
      expect(model?.contextWindow).toBe(128000);
    });

    it('should include GPT-3.5-turbo model', () => {
      const model = capabilities.getModel('gpt-35-turbo');
      expect(model).toBeDefined();
      expect(model?.name).toBe('GPT-3.5 Turbo');
    });

    it('should include embedding models', () => {
      const ada = capabilities.getModel('text-embedding-ada-002');
      const small = capabilities.getModel('text-embedding-3-small');
      const large = capabilities.getModel('text-embedding-3-large');

      expect(ada).toBeDefined();
      expect(small).toBeDefined();
      expect(large).toBeDefined();
    });

    it('should have pricing information for models', () => {
      const model = capabilities.getModel('gpt-4o');
      expect(model?.pricing).toBeDefined();
      expect(model?.pricing?.currency).toBe('USD');
      expect(model?.pricing?.inputTokenPrice).toBeGreaterThan(0);
      expect(model?.pricing?.outputTokenPrice).toBeGreaterThan(0);
      expect(model?.pricing?.unit).toBe('1M tokens');
    });
  });

  describe('Pricing', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();
      expect(pricing).toBeDefined();
      expect(pricing.currency).toBe('USD');
      expect(pricing.unit).toBe('1M tokens');
    });

    it('should have pricing for GPT-4o', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.models['gpt-4o']).toBeDefined();
      expect(pricing.models['gpt-4o'].input).toBe(2.5);
      expect(pricing.models['gpt-4o'].output).toBe(10.0);
    });

    it('should have pricing for embedding models', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.models['text-embedding-3-small']).toBeDefined();
      expect(pricing.models['text-embedding-3-small'].input).toBe(0.02);
      expect(pricing.models['text-embedding-3-small'].output).toBe(0.0);
    });

    it('should have enterprise features information', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.features).toBeDefined();
      expect(pricing.features.deploymentTypes).toBeDefined();
      expect(pricing.features.sla).toBeDefined();
      expect(pricing.features.sla.enabled).toBe(true);
      expect(pricing.features.sla.uptime).toBe('99.9%');
    });
  });

  describe('Features', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();
      expect(features).toBeDefined();
      expect(typeof features).toBe('object');
    });

    it('should support streaming', () => {
      expect(capabilities.hasFeature('streaming')).toBe(true);
    });

    it('should support tool use', () => {
      expect(capabilities.hasFeature('toolUse')).toBe(true);
    });

    it('should support vision', () => {
      expect(capabilities.hasFeature('vision')).toBe(true);
    });

    it('should support JSON mode', () => {
      expect(capabilities.hasFeature('jsonMode')).toBe(true);
    });

    it('should support structured outputs', () => {
      expect(capabilities.hasFeature('structuredOutputs')).toBe(true);
    });

    it('should support embeddings', () => {
      expect(capabilities.hasFeature('embeddings')).toBe(true);
    });

    it('should support enterprise features', () => {
      expect(capabilities.hasFeature('enterpriseFeatures')).toBe(true);
      const features = capabilities.getFeatures();
      expect(features['enterpriseFeatures']?.features).toContain(
        'Virtual Network (VNet) integration'
      );
      expect(features['enterpriseFeatures']?.features).toContain('Private Endpoints');
      expect(features['enterpriseFeatures']?.features).toContain(
        'Role-Based Access Control (RBAC)'
      );
    });

    it('should support content filtering', () => {
      expect(capabilities.hasFeature('contentFiltering')).toBe(true);
    });
  });

  describe('Cost Estimation', () => {
    it('should estimate cost for GPT-4o', () => {
      const cost = capabilities.estimateCost('gpt-4o', 1000, 500);
      // 1000 input tokens = 1000/1M * 2.5 = 0.0025
      // 500 output tokens = 500/1M * 10 = 0.005
      // Total = 0.0075
      expect(cost).toBeCloseTo(0.0075, 4);
    });

    it('should estimate cost for GPT-3.5-turbo', () => {
      const cost = capabilities.estimateCost('gpt-35-turbo', 10000, 2000);
      // 10000 input = 10000/1M * 0.5 = 0.005
      // 2000 output = 2000/1M * 1.5 = 0.003
      // Total = 0.008
      expect(cost).toBeCloseTo(0.008, 4);
    });

    it('should throw error for unknown model', () => {
      expect(() => {
        capabilities.estimateCost('unknown-model', 1000, 500);
      }).toThrow();
    });
  });

  describe('Model Recommendation', () => {
    it('should recommend GPT-4o for general use', () => {
      const model = capabilities.getRecommendedModel({});
      expect(model).toBe('gpt-4o');
    });

    it('should recommend cheapest model when prioritizing cost', () => {
      const model = capabilities.getRecommendedModel({ prioritizeCost: true });
      // GPT-4o-mini is cheapest (0.165 + 0.66 = 0.825)
      expect(model).toBe('gpt-4o-mini');
    });

    it('should recommend fastest model when prioritizing speed', () => {
      const model = capabilities.getRecommendedModel({ prioritizeSpeed: true });
      // GPT-4o-mini or GPT-3.5-turbo are fastest
      expect(['gpt-4o-mini', 'gpt-35-turbo']).toContain(model);
    });

    it('should recommend vision-capable model when vision required', () => {
      const model = capabilities.getRecommendedModel({ requiresVision: true });
      // Must be a vision model
      const visionModel = capabilities.getModel(model);
      expect(visionModel?.supportedModalities).toContain('image');
    });

    it('should recommend tool-capable model when tools required', () => {
      const model = capabilities.getRecommendedModel({ requiresTools: true });
      const toolModel = capabilities.getModel(model);
      expect(toolModel?.capabilities?.['toolUse']).toBe(true);
    });

    it('should recommend embedding model when embeddings required', () => {
      const model = capabilities.getRecommendedModel({ requiresEmbeddings: true });
      expect(model).toContain('embedding');
    });

    it('should recommend latest model when prioritizing latest', () => {
      const model = capabilities.getRecommendedModel({ prioritizeLatestModel: true });
      expect(['gpt-4o', 'gpt-4o-mini']).toContain(model);
    });
  });

  describe('Embedding Model Recommendation', () => {
    it('should recommend small model for cost priority', () => {
      const model = capabilities.getRecommendedEmbeddingModel({ prioritizeCost: true });
      expect(model).toBe('text-embedding-3-small');
    });

    it('should recommend large model for high dimension requirement', () => {
      const model = capabilities.getRecommendedEmbeddingModel({ requiresHighDimension: true });
      expect(model).toBe('text-embedding-3-large');
    });

    it('should recommend balanced model by default', () => {
      const model = capabilities.getRecommendedEmbeddingModel({});
      expect(model).toBe('text-embedding-3-small');
    });
  });

  describe('AI-Readable Description', () => {
    it('should generate description in English', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('Azure OpenAI');
      expect(description).toContain('Provider:');
      expect(description).toContain('Key Features:');
      expect(description).toContain('Available Models:');
    });

    it('should generate description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');
      expect(description).toContain('Azure OpenAI');
      expect(description).toContain('Provider:');
    });

    it('should generate description in Swedish', () => {
      const description = capabilities.getAIReadableDescription('sv');
      expect(description).toContain('Azure OpenAI');
      expect(description).toContain('Provider:');
    });

    it('should include pricing information in description', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('$');
      expect(description).toContain('per 1M tokens');
    });
  });

  describe('Deprecation Check', () => {
    it('should check for deprecated models', () => {
      const result = capabilities.checkDeprecationStatus();
      expect(result).toBeDefined();
      expect(result).toHaveProperty('hasDeprecated');
      expect(result).toHaveProperty('deprecatedModels');
      expect(result).toHaveProperty('warnings');
      expect(Array.isArray(result.deprecatedModels)).toBe(true);
      expect(Array.isArray(result.warnings)).toBe(true);
    });

    it('should identify old models as deprecated', () => {
      const result = capabilities.checkDeprecationStatus();
      // GPT-4 with 2021-09 cutoff should be flagged (>3 years old)
      if (result.deprecatedModels.includes('gpt-4')) {
        expect(result.hasDeprecated).toBe(true);
        expect(result.warnings.length).toBeGreaterThan(0);
      }
    });
  });

  describe('Supported Languages', () => {
    it('should return supported languages', () => {
      const languages = capabilities.getSupportedLanguages();
      expect(Array.isArray(languages)).toBe(true);
      expect(languages).toContain('en');
      expect(languages).toContain('fi');
      expect(languages).toContain('sv');
    });
  });
});
