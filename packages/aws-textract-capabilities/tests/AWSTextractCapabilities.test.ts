/**
 * Tests for AWSTextractCapabilities
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AWSTextractCapabilities } from '../src/AWSTextractCapabilities.js';

describe('AWSTextractCapabilities', () => {
  let capabilities: AWSTextractCapabilities;

  beforeEach(() => {
    capabilities = new AWSTextractCapabilities();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('AWS Textract');
    });

    it('should have correct provider version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest()', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('AWS Textract');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('2018-06-27');
    });

    it('should include supported modalities', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.modalities).toContain('documents');
    });

    it('should include supported languages', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.supportedLanguages).toContain('en');
    });
  });

  describe('getModels()', () => {
    it('should return models data', () => {
      const models = capabilities.getModels();

      expect(models).toBeDefined();
      expect(models.models).toBeInstanceOf(Array);
      expect(models.models.length).toBeGreaterThan(0);
    });

    it('should include detect-document-text model', () => {
      const models = capabilities.getModels();
      const model = models.models.find((m) => m.id === 'detect-document-text');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Detect Document Text');
    });
  });

  describe('getPricing()', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();

      expect(pricing).toBeDefined();
      expect(pricing.currency).toBe('USD');
    });
  });

  describe('getFeatures()', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(features['textDetection']).toBeDefined();
      expect(features['textDetection'].supported).toBe(true);
    });
  });

  describe('getAIReadableDescription()', () => {
    it('should return AI-readable description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toBeDefined();
      expect(typeof description).toBe('string');
      expect(description).toContain('AWS Textract');
    });

    it('should return AI-readable description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toBeDefined();
      expect(typeof description).toBe('string');
      expect(description).toContain('AWS Textract');
    });
  });

  describe('estimateCost()', () => {
    it('should estimate cost for detect-document-text', () => {
      const cost = capabilities.estimateCost('detect-document-text', 100, 0);

      expect(cost).toBeGreaterThan(0);
      expect(cost).toBe(0.15); // 100 pages * $0.0015
    });

    it('should estimate cost for analyze-document-tables', () => {
      const cost = capabilities.estimateCost('analyze-document-tables', 10, 0);

      expect(cost).toBeGreaterThan(0);
      expect(cost).toBe(0.15); // 10 pages * $0.015
    });

    it('should throw error for unknown model', () => {
      expect(() => capabilities.estimateCost('unknown-model', 10, 0)).toThrow();
    });
  });

  describe('getRecommendedModel()', () => {
    it('should recommend detect-document-text for basic text extraction', () => {
      const model = capabilities.getRecommendedModel({
        prioritizeCost: true,
      });

      expect(model).toBe('detect-document-text');
    });

    it('should recommend analyze-document-forms for form extraction', () => {
      const model = capabilities.getRecommendedModel({
        requiresKeyValues: true,
      });

      expect(model).toBe('analyze-document-forms');
    });
  });

  describe('compareTo()', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new AWSTextractCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison).toBeDefined();
      expect(comparison.betterAt).toBeInstanceOf(Array);
      expect(comparison.worseAt).toBeInstanceOf(Array);
      expect(comparison.similar).toBeInstanceOf(Array);
    });
  });

  describe('checkDeprecationStatus()', () => {
    it('should check deprecation status', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status).toBeDefined();
      expect(status.hasDeprecated).toBeDefined();
      expect(status.deprecatedModels).toBeInstanceOf(Array);
      expect(status.warnings).toBeInstanceOf(Array);
    });
  });
});
