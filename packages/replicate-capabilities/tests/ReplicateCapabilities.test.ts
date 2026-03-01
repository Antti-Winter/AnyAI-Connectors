/**
 * ReplicateCapabilities Tests
 * Tests the Replicate capabilities metadata
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ReplicateCapabilities } from '../src/ReplicateCapabilities.js';

describe('ReplicateCapabilities', () => {
  let capabilities: ReplicateCapabilities;

  beforeEach(() => {
    capabilities = new ReplicateCapabilities();
  });

  describe('Basic Properties', () => {
    it('should have correct provider name', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.name).toBe('Replicate');
    });

    it('should have correct version', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.version).toBe('1.0.0');
    });

    it('should support text and image modalities', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.modalities).toContain('text');
      expect(manifest.modalities).toContain('image');
    });
  });

  describe('Models', () => {
    it('should return list of models', () => {
      const models = capabilities.getModels();
      expect(models.models.length).toBeGreaterThan(0);
    });

    it('should have DeepSeek R1 model', () => {
      const model = capabilities.getModel('deepseek-ai/deepseek-r1');
      expect(model).toBeDefined();
      expect(model?.name).toBe('DeepSeek R1');
    });

    it('should have pricing information for models', () => {
      const model = capabilities.getModel('deepseek-ai/deepseek-r1');
      expect(model?.pricing).toBeDefined();
      expect(model?.pricing?.inputTokenPrice).toBeDefined();
      expect(model?.pricing?.outputTokenPrice).toBeDefined();
    });
  });

  describe('Features', () => {
    it('should support streaming', () => {
      expect(capabilities.hasFeature('streaming')).toBe(true);
    });

    it('should support multiModel access', () => {
      expect(capabilities.hasFeature('multiModel')).toBe(true);
    });
  });

  describe('estimateCost', () => {
    it('should calculate cost correctly', () => {
      const cost = capabilities.estimateCost('deepseek-ai/deepseek-r1', 1000000, 1000000);
      expect(cost).toBeGreaterThan(0);
      expect(cost).toBe(0.14 + 1.1); // $0.14/1M input + $1.1/1M output
    });

    it('should throw error for model without pricing', () => {
      expect(() => {
        capabilities.estimateCost('non-existent-model', 1000, 1000);
      }).toThrow();
    });
  });

  describe('getRecommendedModel', () => {
    it('should recommend cheapest model when prioritizing cost', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeCost: true });
      expect(modelId).toBe('ibm-granite/granite-3.3-8b-instruct');
    });

    it('should recommend model with largest context when prioritizing context', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeContextWindow: true });
      const model = capabilities.getModel(modelId);
      expect(model?.contextWindow).toBe(200000);
    });
  });

  describe('i18n', () => {
    it('should resolve English translations', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');
      expect(value).toBe('Replicate');
    });

    it('should resolve Finnish translations', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');
      expect(value).toBe('Replicate');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');
      expect(value).toBe('nonexistent.key');
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return AI-readable description in English', () => {
      const desc = capabilities.getAIReadableDescription('en');
      expect(desc).toContain('Provider: Replicate');
      expect(desc).toContain('Key Features:');
      expect(desc).toContain('Available Models:');
    });

    it('should return AI-readable description in Finnish', () => {
      const desc = capabilities.getAIReadableDescription('fi');
      expect(desc).toContain('Provider: Replicate');
    });

    it('should include model pricing in description', () => {
      const desc = capabilities.getAIReadableDescription('en');
      expect(desc).toContain('deepseek-ai/deepseek-r1');
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const other = new ReplicateCapabilities();
      const result = capabilities.compareTo(other);
      expect(result).toHaveProperty('betterAt');
      expect(result).toHaveProperty('worseAt');
      expect(result).toHaveProperty('similar');
      expect(Array.isArray(result.similar)).toBe(true);
    });
  });

  describe('checkDeprecationStatus', () => {
    it('should check for deprecated models', () => {
      const status = capabilities.checkDeprecationStatus();
      expect(status).toHaveProperty('hasDeprecated');
      expect(status).toHaveProperty('deprecatedModels');
      expect(status).toHaveProperty('warnings');
      expect(Array.isArray(status.deprecatedModels)).toBe(true);
    });
  });

  describe('getSupportedLanguages', () => {
    it('should return supported languages', () => {
      const langs = capabilities.getSupportedLanguages();
      expect(langs).toContain('en');
      expect(langs).toContain('fi');
      expect(langs).toContain('sv');
    });
  });

  describe('getPricing', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();
      expect(pricing).toBeDefined();
      expect(pricing.currency).toBe('USD');
      expect(pricing.models).toBeDefined();
    });
  });

  describe('getRecommendedModel with various criteria', () => {
    it('should filter by requiresToolUse', () => {
      const modelId = capabilities.getRecommendedModel({ requiresToolUse: true });
      const model = capabilities.getModel(modelId);
      expect(model?.capabilities?.['toolUse']).toBe(true);
    });

    it('should filter by requiresReasoning', () => {
      const modelId = capabilities.getRecommendedModel({ requiresReasoning: true });
      const model = capabilities.getModel(modelId);
      expect(model?.capabilities?.['reasoning']).toBe(true);
    });

    it('should throw if no models match requirements', () => {
      expect(() => {
        capabilities.getRecommendedModel({
          requiresToolUse: true,
          requiresReasoning: true,
          minContextWindow: 999999,
        });
      }).toThrow('No models match');
    });
  });
});
