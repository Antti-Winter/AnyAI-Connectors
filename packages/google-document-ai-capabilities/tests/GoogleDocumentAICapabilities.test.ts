/**
 * Google Document AI Capabilities Tests
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { GoogleDocumentAICapabilities } from '../src/GoogleDocumentAICapabilities.js';
import { registry } from '@anyai/core';

describe('GoogleDocumentAICapabilities', () => {
  let capabilities: GoogleDocumentAICapabilities;

  beforeEach(() => {
    capabilities = new GoogleDocumentAICapabilities();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Google Document AI');
    });

    it('should have version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('Manifest', () => {
    it('should load manifest successfully', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.name).toBe('Google Document AI');
      expect(manifest.provider.apiVersion).toBe('v1');
    });

    it('should have supported modalities', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.modalities).toContain('documents');
    });

    it('should have supported languages', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.supportedLanguages).toContain('en');
      expect(manifest.supportedLanguages).toContain('fi');
      expect(manifest.supportedLanguages).toContain('sv');
      expect(manifest.supportedLanguages.length).toBeGreaterThan(35);
    });
  });

  describe('Models', () => {
    it('should load models successfully', () => {
      const models = capabilities.getModels();
      expect(models.models.length).toBeGreaterThan(0);
    });

    it('should have OCR processor', () => {
      const model = capabilities.getModel('ocr-processor');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Enterprise Document OCR');
    });

    it('should have form parser', () => {
      const model = capabilities.getModel('form-parser');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Form Parser');
    });

    it('should have invoice parser', () => {
      const model = capabilities.getModel('invoice-parser');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Invoice Parser');
    });

    it('should have receipt parser', () => {
      const model = capabilities.getModel('receipt-parser');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Receipt Parser');
    });

    it('should have identity document parser', () => {
      const model = capabilities.getModel('identity-document-parser');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Identity Document Parser');
    });

    it('should have custom extractor models', () => {
      const flashModel = capabilities.getModel('custom-extractor-flash');
      expect(flashModel).toBeDefined();
      expect(flashModel?.name).toContain('Gemini 2.5 Flash');

      const proModel = capabilities.getModel('custom-extractor-pro');
      expect(proModel).toBeDefined();
      expect(proModel?.name).toContain('Gemini 2.5 Pro');
    });
  });

  describe('Pricing', () => {
    it('should load pricing successfully', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.currency).toBe('USD');
      expect(pricing.unit).toBe('per page');
    });

    it('should have pricing for all processors', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.models['ocr-processor']).toBeDefined();
      expect(pricing.models['form-parser']).toBeDefined();
      expect(pricing.models['invoice-parser']).toBeDefined();
      expect(pricing.models['receipt-parser']).toBeDefined();
      expect(pricing.models['identity-document-parser']).toBeDefined();
    });

    it('should estimate cost correctly for OCR processor', () => {
      const cost = capabilities.estimateCost('ocr-processor', 100);
      expect(cost).toBe(0.15); // 100 pages * $0.0015/page
    });

    it('should estimate cost correctly for invoice parser', () => {
      const cost = capabilities.estimateCost('invoice-parser', 50);
      expect(cost).toBe(3.25); // 50 pages * $0.065/page
    });

    it('should estimate cost correctly for identity document parser', () => {
      const cost = capabilities.estimateCost('identity-document-parser', 10);
      expect(cost).toBe(15); // 10 pages * $1.5/page
    });

    it('should throw error for unknown processor', () => {
      expect(() => capabilities.estimateCost('unknown-processor', 10)).toThrow();
    });
  });

  describe('Features', () => {
    it('should load features successfully', () => {
      const features = capabilities.getFeatures();
      expect(Object.keys(features).length).toBeGreaterThan(0);
    });

    it('should support enterprise OCR', () => {
      expect(capabilities.hasFeature('enterpriseOCR')).toBe(true);
    });

    it('should support form parsing', () => {
      expect(capabilities.hasFeature('formParsing')).toBe(true);
    });

    it('should support table extraction', () => {
      expect(capabilities.hasFeature('tableExtraction')).toBe(true);
    });

    it('should support batch processing', () => {
      expect(capabilities.hasFeature('batchProcessing')).toBe(true);
    });

    it('should support custom extractors', () => {
      expect(capabilities.hasFeature('customExtractors')).toBe(true);
    });

    it('should support multi-language', () => {
      expect(capabilities.hasFeature('multiLanguage')).toBe(true);
    });
  });

  describe('i18n', () => {
    it('should support English', () => {
      expect(capabilities.getSupportedLanguages()).toContain('en');
    });

    it('should support Finnish', () => {
      expect(capabilities.getSupportedLanguages()).toContain('fi');
    });

    it('should support Swedish', () => {
      expect(capabilities.getSupportedLanguages()).toContain('sv');
    });

    it('should resolve i18n keys in English', () => {
      const description = capabilities.resolveI18nKey('provider.name', 'en');
      expect(description).toBe('Google Document AI');
    });

    it('should resolve i18n keys in Finnish', () => {
      const description = capabilities.resolveI18nKey('provider.name', 'fi');
      expect(description).toBe('Google Document AI');
    });
  });

  describe('AI-readable description', () => {
    it('should generate AI-readable description in English', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('Google Document AI');
      expect(description).toContain('Enterprise OCR');
      expect(description).toContain('Form Parser');
    });

    it('should generate AI-readable description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');
      expect(description).toContain('Google Document AI');
    });
  });

  describe('Model recommendation', () => {
    it('should recommend invoice parser for invoice documents', () => {
      const recommended = capabilities.getRecommendedModel({
        documentType: 'invoice',
      });
      expect(recommended).toBe('invoice-parser');
    });

    it('should recommend receipt parser for receipt documents', () => {
      const recommended = capabilities.getRecommendedModel({
        documentType: 'receipt',
      });
      expect(recommended).toBe('receipt-parser');
    });

    it('should recommend identity document parser for identity documents', () => {
      const recommended = capabilities.getRecommendedModel({
        documentType: 'identity',
      });
      expect(recommended).toBe('identity-document-parser');
    });

    it('should recommend form parser for generic documents', () => {
      const recommended = capabilities.getRecommendedModel({
        documentType: 'generic',
      });
      expect(recommended).toBe('form-parser');
    });

    it('should recommend custom extractor when LLM-powered is required', () => {
      const recommended = capabilities.getRecommendedModel({
        requiresLLMPowered: true,
      });
      expect(recommended).toContain('custom-extractor');
    });

    it('should prioritize cost when requested', () => {
      const recommended = capabilities.getRecommendedModel({
        requiresCustomExtraction: true,
        prioritizeCost: true,
      });
      expect(recommended).toBe('custom-extractor-flash'); // Flash is cheaper than Pro
    });
  });

  describe('Deprecation check', () => {
    it('should check for deprecated processors', () => {
      const deprecationStatus = capabilities.checkDeprecationStatus();
      expect(deprecationStatus.hasDeprecated).toBeDefined();
      expect(deprecationStatus.deprecatedModels).toBeInstanceOf(Array);
      expect(deprecationStatus.warnings).toBeInstanceOf(Array);
    });

    it('should not have deprecated processors currently', () => {
      const deprecationStatus = capabilities.checkDeprecationStatus();
      expect(deprecationStatus.hasDeprecated).toBe(false);
    });
  });

  describe('Capability comparison', () => {
    it('should compare with another provider', () => {
      const otherProvider = new GoogleDocumentAICapabilities();
      const comparison = capabilities.compareTo(otherProvider);
      expect(comparison.betterAt).toBeInstanceOf(Array);
      expect(comparison.worseAt).toBeInstanceOf(Array);
      expect(comparison.similar).toBeInstanceOf(Array);
    });
  });

  describe('Auto-registration', () => {
    it('should auto-register with global registry', async () => {
      // Force import to trigger auto-registration
      await import('../src/index.js');
      const allProviders = registry.listAll();
      expect(allProviders['documentintelligence']).toBeDefined();
      const docIntelProviders = allProviders['documentintelligence'] || [];
      const googleProvider = docIntelProviders.find((p) => p.providerName === 'Google Document AI');
      expect(googleProvider).toBeDefined();
    });
  });
});
