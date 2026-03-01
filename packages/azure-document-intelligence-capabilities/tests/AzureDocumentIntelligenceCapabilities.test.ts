/**
 * Tests for AzureDocumentIntelligenceCapabilities
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AzureDocumentIntelligenceCapabilities } from '../src/AzureDocumentIntelligenceCapabilities.js';

describe('AzureDocumentIntelligenceCapabilities', () => {
  let capabilities: AzureDocumentIntelligenceCapabilities;

  beforeEach(() => {
    capabilities = new AzureDocumentIntelligenceCapabilities();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Azure Document Intelligence');
    });

    it('should have correct provider version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest()', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('Azure Document Intelligence');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('2024-11-30');
    });

    it('should include supported modalities', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.modalities).toContain('documents');
    });

    it('should include supported languages', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.supportedLanguages).toContain('en');
      expect(manifest.supportedLanguages).toContain('fi');
      expect(manifest.supportedLanguages).toContain('sv');
    });

    it('should include metadata', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.metadata.homepage).toBeDefined();
      expect(manifest.metadata.documentation).toBeDefined();
      expect(manifest.metadata.apiDocs).toBeDefined();
    });
  });

  describe('getModels()', () => {
    it('should return models data', () => {
      const models = capabilities.getModels();

      expect(models).toBeDefined();
      expect(models.models).toBeInstanceOf(Array);
      expect(models.models.length).toBeGreaterThan(0);
    });

    it('should include prebuilt-read model', () => {
      const models = capabilities.getModels();
      const readModel = models.models.find((m) => m.id === 'prebuilt-read');

      expect(readModel).toBeDefined();
      expect(readModel?.name).toBe('Read Model');
    });

    it('should include prebuilt-layout model', () => {
      const models = capabilities.getModels();
      const layoutModel = models.models.find((m) => m.id === 'prebuilt-layout');

      expect(layoutModel).toBeDefined();
      expect(layoutModel?.name).toBe('Layout Model');
    });

    it('should include prebuilt-invoice model', () => {
      const models = capabilities.getModels();
      const invoiceModel = models.models.find((m) => m.id === 'prebuilt-invoice');

      expect(invoiceModel).toBeDefined();
      expect(invoiceModel?.name).toBe('Invoice Model');
    });

    it('should include pricing information for each model', () => {
      const models = capabilities.getModels();

      for (const model of models.models) {
        expect(model.pricing).toBeDefined();
        expect(model.pricing?.currency).toBe('USD');
        expect(model.pricing?.perPage).toBeGreaterThan(0);
      }
    });
  });

  describe('getPricing()', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();

      expect(pricing).toBeDefined();
      expect(pricing.currency).toBe('USD');
      expect(pricing.unit).toBe('page');
    });

    it('should include pricing for all models', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.models['prebuilt-read']).toBeDefined();
      expect(pricing.models['prebuilt-layout']).toBeDefined();
      expect(pricing.models['prebuilt-invoice']).toBeDefined();
    });

    it('should include free tier information', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.freeTier).toBeDefined();
      expect(pricing.freeTier?.available).toBe(true);
      expect(pricing.freeTier?.limits.pagesPerMonth).toBeGreaterThan(0);
    });
  });

  describe('getFeatures()', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(Object.keys(features).length).toBeGreaterThan(0);
    });

    it('should support OCR extraction', () => {
      const features = capabilities.getFeatures();

      expect(features.ocrExtraction).toBeDefined();
      expect(features.ocrExtraction.supported).toBe(true);
    });

    it('should support layout analysis', () => {
      const features = capabilities.getFeatures();

      expect(features.layoutAnalysis).toBeDefined();
      expect(features.layoutAnalysis.supported).toBe(true);
    });

    it('should support prebuilt models', () => {
      const features = capabilities.getFeatures();

      expect(features.prebuiltModels).toBeDefined();
      expect(features.prebuiltModels.supported).toBe(true);
    });

    it('should support custom models', () => {
      const features = capabilities.getFeatures();

      expect(features.customModels).toBeDefined();
      expect(features.customModels.supported).toBe(true);
      expect(features.customModels.minimumDocuments).toBe(5);
    });

    it('should support container deployment', () => {
      const features = capabilities.getFeatures();

      expect(features.containerDeployment).toBeDefined();
      expect(features.containerDeployment.supported).toBe(true);
    });
  });

  describe('getSupportedLanguages()', () => {
    it('should return supported languages', () => {
      const languages = capabilities.getSupportedLanguages();

      expect(languages).toContain('en');
      expect(languages).toContain('fi');
      expect(languages).toContain('sv');
    });
  });

  describe('hasFeature()', () => {
    it('should return true for supported features', () => {
      expect(capabilities.hasFeature('ocrExtraction')).toBe(true);
      expect(capabilities.hasFeature('layoutAnalysis')).toBe(true);
      expect(capabilities.hasFeature('prebuiltModels')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonExistentFeature')).toBe(false);
    });
  });

  describe('getModel()', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('prebuilt-read');

      expect(model).toBeDefined();
      expect(model?.id).toBe('prebuilt-read');
      expect(model?.name).toBe('Read Model');
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription()', () => {
    it('should return AI-readable description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toBeDefined();
      expect(description).toContain('Azure Document Intelligence');
      expect(description).toContain('OCR');
    });

    it('should return AI-readable description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toBeDefined();
      expect(description).toContain('Azure Document Intelligence');
    });

    it('should default to English when no language specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toBeDefined();
      expect(description).toContain('Azure Document Intelligence');
    });
  });

  describe('estimateCost()', () => {
    it('should estimate cost for read model', () => {
      const cost = capabilities.estimateCost('prebuilt-read', 100);

      expect(cost).toBe(0.1); // $0.001 per page * 100 pages
    });

    it('should estimate cost for layout model', () => {
      const cost = capabilities.estimateCost('prebuilt-layout', 100);

      expect(cost).toBe(1.0); // $0.01 per page * 100 pages
    });

    it('should estimate cost for invoice model', () => {
      const cost = capabilities.estimateCost('prebuilt-invoice', 50);

      expect(cost).toBe(0.5); // $0.01 per page * 50 pages
    });

    it('should throw error for unknown model', () => {
      expect(() => capabilities.estimateCost('unknown-model', 100)).toThrow();
    });
  });

  describe('getRecommendedModel()', () => {
    it('should recommend read model for text extraction', () => {
      const model = capabilities.getRecommendedModel({
        taskType: 'textExtraction',
      });

      expect(model).toBe('prebuilt-read');
    });

    it('should recommend layout model for table extraction', () => {
      const model = capabilities.getRecommendedModel({
        taskType: 'tableExtraction',
      });

      expect(model).toBe('prebuilt-layout');
    });

    it('should recommend invoice model for invoice processing', () => {
      const model = capabilities.getRecommendedModel({
        taskType: 'invoiceProcessing',
      });

      expect(model).toBe('prebuilt-invoice');
    });

    it('should recommend receipt model for receipt processing', () => {
      const model = capabilities.getRecommendedModel({
        taskType: 'receiptProcessing',
      });

      expect(model).toBe('prebuilt-receipt');
    });

    it('should recommend cheapest model when cost is priority', () => {
      const model = capabilities.getRecommendedModel({
        prioritizeCost: true,
      });

      expect(model).toBe('prebuilt-read'); // Cheapest at $0.001 per page
    });

    it('should default to layout model for unknown task', () => {
      const model = capabilities.getRecommendedModel({});

      expect(model).toBe('prebuilt-layout');
    });
  });

  describe('compareTo()', () => {
    it('should return comparison result', () => {
      const other = new AzureDocumentIntelligenceCapabilities();
      const comparison = capabilities.compareTo(other);

      expect(comparison).toBeDefined();
      expect(comparison.betterAt).toBeInstanceOf(Array);
      expect(comparison.worseAt).toBeInstanceOf(Array);
      expect(comparison.similar).toBeInstanceOf(Array);
    });

    it('should have similar features when comparing to itself', () => {
      const other = new AzureDocumentIntelligenceCapabilities();
      const comparison = capabilities.compareTo(other);

      expect(comparison.similar.length).toBeGreaterThan(0);
      expect(comparison.betterAt.length).toBe(0);
      expect(comparison.worseAt.length).toBe(0);
    });
  });

  describe('checkDeprecationStatus()', () => {
    it('should return deprecation status', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status).toBeDefined();
      expect(status.hasDeprecated).toBeDefined();
      expect(status.deprecatedModels).toBeInstanceOf(Array);
      expect(status.warnings).toBeInstanceOf(Array);
    });

    it('should report no deprecated models for current API', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels.length).toBe(0);
    });
  });

  describe('resolveI18nKey()', () => {
    it('should resolve English translation', () => {
      const translation = capabilities.resolveI18nKey('provider.name', 'en');

      expect(translation).toBe('Azure Document Intelligence');
    });

    it('should resolve Finnish translation', () => {
      const translation = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(translation).toBe('Azure Document Intelligence');
    });

    it('should return key if translation not found', () => {
      const translation = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(translation).toBe('nonexistent.key');
    });
  });
});
