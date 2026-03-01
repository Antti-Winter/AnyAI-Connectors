/**
 * MistralCapabilities Tests
 * Tests the Mistral capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { MistralCapabilities } from '../src/MistralCapabilities.js';

describe('MistralCapabilities', () => {
  let capabilities: MistralCapabilities;

  beforeEach(() => {
    capabilities = new MistralCapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Mistral AI');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('Mistral AI');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.modalities).toContain('text');
      expect(manifest.modalities).toContain('audio');
      expect(manifest.supportedLanguages).toContain('en');
      expect(manifest.supportedLanguages).toContain('fi');
      expect(manifest.supportedLanguages).toContain('sv');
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

    it('should include Mistral Large model', () => {
      const models = capabilities.getModels();
      const large = models.models.find((m) => m.id === 'mistral-large-latest');

      expect(large).toBeDefined();
      expect(large?.name).toBe('Mistral Large');
      expect(large?.contextWindow).toBe(128000);
      expect(large?.maxOutputTokens).toBe(8192);
    });

    it('should include Codestral model', () => {
      const models = capabilities.getModels();
      const codestral = models.models.find((m) => m.id === 'codestral-latest');

      expect(codestral).toBeDefined();
      expect(codestral?.name).toBe('Codestral');
      expect(codestral?.capabilities?.['fillInMiddle']).toBe(true);
    });

    it('should include Voxtral model', () => {
      const models = capabilities.getModels();
      const voxtral = models.models.find((m) => m.id === 'voxtral-mini-latest');

      expect(voxtral).toBeDefined();
      expect(voxtral?.name).toBe('Voxtral Mini');
      expect(voxtral?.supportedModalities).toContain('audio');
    });

    it('should include Mistral OCR model', () => {
      const models = capabilities.getModels();
      const ocr = models.models.find((m) => m.id === 'mistral-ocr-latest');

      expect(ocr).toBeDefined();
      expect(ocr?.name).toBe('Mistral OCR');
      expect(ocr?.capabilities?.['ocr']).toBe(true);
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

    it('should have pricing for Mistral Large', () => {
      const pricing = capabilities.getPricing();
      const largePricing = pricing.models['mistral-large-latest'];

      expect(largePricing).toBeDefined();
      expect(largePricing.input).toBe(2.0);
      expect(largePricing.output).toBe(6.0);
    });

    it('should have pricing for Codestral', () => {
      const pricing = capabilities.getPricing();
      const codestralPricing = pricing.models['codestral-latest'];

      expect(codestralPricing).toBeDefined();
      expect(codestralPricing.input).toBe(0.3);
      expect(codestralPricing.output).toBe(0.9);
    });

    it('should have Agents API feature pricing', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.features).toBeDefined();
      expect(pricing.features?.['agentsAPI']).toBeDefined();
      expect(pricing.features?.['agentsAPI']?.['enabled']).toBe(true);
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(features.streaming).toBeDefined();
      expect(features.toolUse).toBeDefined();
      expect(features.vision).toBeDefined();
      expect(features.agentsAPI).toBeDefined();
    });

    it('should indicate streaming is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.streaming.supported).toBe(true);
    });

    it('should indicate tool use is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.toolUse.supported).toBe(true);
      expect(features.toolUse.maxToolsPerRequest).toBe(64);
    });

    it('should indicate Agents API is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.agentsAPI.supported).toBe(true);
      expect(features.agentsAPI.connectors).toBeDefined();
      expect(features.agentsAPI.connectors?.['web_search']).toBeDefined();
      expect(features.agentsAPI.connectors?.['image_generation']).toBeDefined();
      expect(features.agentsAPI.connectors?.['code_interpreter']).toBeDefined();
    });

    it('should indicate Codestral is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.codestral.supported).toBe(true);
      expect(features.codestral.fillInMiddle).toBe(true);
    });

    it('should indicate Voxtral is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.voxtral.supported).toBe(true);
      expect(features.voxtral.models).toContain('voxtral-mini-latest');
    });

    it('should indicate Mistral OCR is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.mistralOCR.supported).toBe(true);
      expect(features.mistralOCR.models).toContain('mistral-ocr-latest');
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
      expect(capabilities.hasFeature('agentsAPI')).toBe(true);
      expect(capabilities.hasFeature('codestral')).toBe(true);
      expect(capabilities.hasFeature('voxtral')).toBe(true);
      expect(capabilities.hasFeature('mistralOCR')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('mistral-large-latest');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Mistral Large');
      expect(model?.contextWindow).toBe(128000);
    });

    it('should return Codestral model', () => {
      const model = capabilities.getModel('codestral-latest');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Codestral');
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Mistral AI');
      expect(description).toContain('1.0.0');
      expect(description).toContain('Agents API');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('Mistral AI');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('Mistral AI');
    });
  });

  describe('estimateCost', () => {
    it('should calculate cost correctly for Mistral Large', () => {
      const cost = capabilities.estimateCost('mistral-large-latest', 1000, 500);

      // (1000/1000000) * 2.0 + (500/1000000) * 6.0 = 0.002 + 0.003 = 0.005
      expect(cost).toBeCloseTo(0.005, 4);
    });

    it('should calculate cost correctly for Mistral Small', () => {
      const cost = capabilities.estimateCost('mistral-small-latest', 1000000, 1000000);

      // (1000000/1000000) * 0.2 + (1000000/1000000) * 0.6 = 0.2 + 0.6 = 0.8
      expect(cost).toBeCloseTo(0.8, 2);
    });

    it('should calculate cost correctly for Codestral', () => {
      const cost = capabilities.estimateCost('codestral-latest', 500000, 500000);

      // (500000/1000000) * 0.3 + (500000/1000000) * 0.9 = 0.15 + 0.45 = 0.6
      expect(cost).toBeCloseTo(0.6, 2);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateCost('non-existent-model', 1000, 500);
      }).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new MistralCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison).toBeDefined();
      expect(comparison.betterAt).toBeDefined();
      expect(comparison.worseAt).toBeDefined();
      expect(comparison.similar).toBeDefined();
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
  });

  describe('getRecommendedModel', () => {
    it('should recommend cheapest model when prioritizing cost', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeCost: true });

      expect(modelId).toBe('ministral-3b-latest'); // Cheapest model
    });

    it('should recommend fastest model when prioritizing speed', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeSpeed: true });

      // Ministral is fastest
      expect(modelId).toContain('ministral');
    });

    it('should filter by vision requirements', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresVision: true,
      });

      expect(modelId).toBeTruthy();

      const model = capabilities.getModel(modelId);
      expect(model?.supportedModalities).toContain('image');
    });

    it('should filter by tools requirements', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresTools: true,
      });

      expect(modelId).toBeTruthy();

      const model = capabilities.getModel(modelId);
      expect(model?.capabilities?.['toolUse']).toBe(true);
    });

    it('should filter by Agents API requirements', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresAgentsAPI: true,
      });

      expect(modelId).toBeTruthy();

      const model = capabilities.getModel(modelId);
      expect(model?.capabilities?.['agentsAPI']).toBe(true);
    });

    it('should filter by code generation requirements', () => {
      const modelId = capabilities.getRecommendedModel({
        requiresCodeGeneration: true,
      });

      expect(modelId).toBe('codestral-latest');
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('Mistral AI');
    });

    it('should resolve Finnish translation', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('Mistral AI');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });

    it('should resolve model description', () => {
      const value = capabilities.resolveI18nKey('models.mistral-large-latest.description', 'en');

      expect(value).toContain('reasoning');
    });
  });
});
