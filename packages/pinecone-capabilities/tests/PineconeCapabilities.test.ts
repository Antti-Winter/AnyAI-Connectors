/**
 * Pinecone Capabilities Tests
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { PineconeCapabilities } from '../src/PineconeCapabilities.js';
import { registry } from '@anyai/core';

describe('PineconeCapabilities', () => {
  let capabilities: PineconeCapabilities;

  beforeEach(() => {
    capabilities = new PineconeCapabilities();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Pinecone');
    });

    it('should have version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('Manifest', () => {
    it('should load manifest successfully', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.name).toBe('Pinecone');
      expect(manifest.provider.apiVersion).toBe('2025-04');
    });

    it('should have supported modalities', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.modalities).toContain('semantic-search');
      expect(manifest.modalities).toContain('vector-database');
    });

    it('should have supported languages', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.supportedLanguages).toContain('en');
      expect(manifest.supportedLanguages).toContain('fi');
      expect(manifest.supportedLanguages).toContain('sv');
      expect(manifest.supportedLanguages.length).toBeGreaterThan(40);
    });

    it('should have authentication configuration', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.authentication.type).toBe('api_key');
      expect(manifest.authentication.required).toBe(true);
    });
  });

  describe('Models', () => {
    it('should load models successfully', () => {
      const models = capabilities.getModels();
      expect(models.models.length).toBeGreaterThan(0);
    });

    it('should have serverless index', () => {
      const model = capabilities.getModel('serverless');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Serverless Index');
    });

    it('should have serverless enterprise index', () => {
      const model = capabilities.getModel('serverless-enterprise');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Serverless Index (Enterprise)');
    });

    it('should have pod indexes', () => {
      const p1Model = capabilities.getModel('pod-p1-x1');
      expect(p1Model).toBeDefined();
      expect(p1Model?.name).toBe('Pod Index (p1.x1)');

      const s1Model = capabilities.getModel('pod-s1-x1');
      expect(s1Model).toBeDefined();
      expect(s1Model?.name).toBe('Pod Index (s1.x1)');
    });
  });

  describe('Pricing', () => {
    it('should load pricing successfully', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.currency).toBe('USD');
    });

    it('should have pricing tiers', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.tiers.starter).toBeDefined();
      expect(pricing.tiers.standard).toBeDefined();
      expect(pricing.tiers.enterprise).toBeDefined();
    });

    it('should estimate cost for serverless index correctly', () => {
      // Storage: 10GB * $0.33/GB = $3.30
      // Read units: 5M * $16/M = $80
      // Write units: 2M * $4/M = $8
      // Total: $91.30 (exceeds $50 minimum)
      const cost = capabilities.estimateCost('serverless', 10, 5, 2);
      expect(cost).toBeCloseTo(91.3, 2);
    });

    it('should apply minimum monthly charge for serverless', () => {
      // Low usage should hit $50 minimum
      const cost = capabilities.estimateCost('serverless', 1, 0.5, 0.5);
      expect(cost).toBeGreaterThanOrEqual(50);
    });

    it('should estimate cost for serverless enterprise correctly', () => {
      // Storage: 10GB * $0.33/GB = $3.30
      // Read units: 5M * $24/M = $120
      // Write units: 2M * $6/M = $12
      // Total: $135.30 (does not exceed $500 minimum, so $500 is applied)
      const cost = capabilities.estimateCost('serverless-enterprise', 10, 5, 2);
      expect(cost).toBe(500); // Minimum monthly charge applies
    });

    it('should apply minimum monthly charge for enterprise', () => {
      // Low usage should hit $500 minimum
      const cost = capabilities.estimateCost('serverless-enterprise', 1, 0.5, 0.5);
      expect(cost).toBeGreaterThanOrEqual(500);
    });

    it('should estimate cost for pod index correctly', () => {
      const cost = capabilities.estimateCost('pod-p1-x1');
      expect(cost).toBe(70); // Estimated monthly cost from models.json
    });

    it('should throw error for unknown index type', () => {
      expect(() => capabilities.estimateCost('unknown-index', 10, 5, 2)).toThrow(
        'Unknown model ID'
      );
    });
  });

  describe('Features', () => {
    it('should load features successfully', () => {
      const features = capabilities.getFeatures();
      expect(Object.keys(features).length).toBeGreaterThan(0);
    });

    it('should support serverless architecture', () => {
      expect(capabilities.hasFeature('serverlessArchitecture')).toBe(true);
    });

    it('should support pod-based indexes', () => {
      expect(capabilities.hasFeature('podBasedIndexes')).toBe(true);
    });

    it('should support hybrid search', () => {
      expect(capabilities.hasFeature('hybridSearch')).toBe(true);
    });

    it('should support metadata filtering', () => {
      expect(capabilities.hasFeature('metadataFiltering')).toBe(true);
    });

    it('should support namespaces', () => {
      expect(capabilities.hasFeature('namespaces')).toBe(true);
    });

    it('should support reranking', () => {
      expect(capabilities.hasFeature('reranking')).toBe(true);
    });

    it('should support backups and restores', () => {
      expect(capabilities.hasFeature('backupsAndRestores')).toBe(true);
    });

    it('should support multi-cloud', () => {
      expect(capabilities.hasFeature('multiCloudSupport')).toBe(true);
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
      expect(description).toBe('Pinecone');
    });

    it('should resolve i18n keys in Finnish', () => {
      const description = capabilities.resolveI18nKey('provider.name', 'fi');
      expect(description).toBe('Pinecone');
    });
  });

  describe('AI-readable description', () => {
    it('should generate AI-readable description in English', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('Pinecone');
      expect(description).toContain('Serverless');
      expect(description).toContain('Hybrid search');
    });

    it('should generate AI-readable description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');
      expect(description).toContain('Pinecone');
    });

    it('should include pricing information', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toMatch(/\$[\d.]+/); // Should contain dollar amounts
    });
  });

  describe('Model recommendation', () => {
    it('should recommend serverless for cost priority', () => {
      const recommended = capabilities.getRecommendedModel({
        prioritizeCost: true,
      });
      expect(recommended).toBe('serverless');
    });

    it('should recommend pod-p1-x1 for latency priority', () => {
      const recommended = capabilities.getRecommendedModel({
        prioritizeLatency: true,
      });
      expect(recommended).toBe('pod-p1-x1');
    });

    it('should recommend serverless for small scale', () => {
      const recommended = capabilities.getRecommendedModel({
        expectedVectorCount: 500000,
        expectedQueriesPerSecond: 5,
        prioritizeCost: true,
      });
      expect(recommended).toBe('serverless');
    });

    it('should recommend pod-s1-x1 for large scale storage', () => {
      const recommended = capabilities.getRecommendedModel({
        expectedVectorCount: 20000000,
        prioritizeCost: true,
      });
      expect(recommended).toBe('pod-s1-x1');
    });

    it('should recommend serverless when explicitly required', () => {
      const recommended = capabilities.getRecommendedModel({
        requiresServerless: true,
      });
      expect(recommended).toBe('serverless');
    });

    it('should recommend serverless-enterprise for serverless + no cost priority', () => {
      const recommended = capabilities.getRecommendedModel({
        requiresServerless: true,
        prioritizeCost: false,
      });
      expect(recommended).toBe('serverless-enterprise');
    });

    it('should recommend pod-p1-x1 for high performance', () => {
      const recommended = capabilities.getRecommendedModel({
        requiresPodBased: true,
        requiresHighPerformance: true,
      });
      expect(recommended).toBe('pod-p1-x1');
    });

    it('should recommend pod-s1-x1 for storage optimization', () => {
      const recommended = capabilities.getRecommendedModel({
        requiresPodBased: true,
        requiresStorageOptimization: true,
      });
      expect(recommended).toBe('pod-s1-x1');
    });

    it('should default to serverless', () => {
      const recommended = capabilities.getRecommendedModel({});
      expect(recommended).toBe('serverless');
    });
  });

  describe('Deprecation check', () => {
    it('should check for deprecated indexes', () => {
      const deprecationStatus = capabilities.checkDeprecationStatus();
      expect(deprecationStatus.hasDeprecated).toBeDefined();
      expect(deprecationStatus.deprecatedModels).toBeInstanceOf(Array);
      expect(deprecationStatus.warnings).toBeInstanceOf(Array);
    });

    it('should not have deprecated indexes currently', () => {
      const deprecationStatus = capabilities.checkDeprecationStatus();
      expect(deprecationStatus.hasDeprecated).toBe(false);
    });
  });

  describe('Capability comparison', () => {
    it('should compare with another provider', () => {
      const otherProvider = new PineconeCapabilities();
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
      expect(allProviders['semanticsearch']).toBeDefined();
      const searchProviders = allProviders['semanticsearch'] || [];
      const pineconeProvider = searchProviders.find((p) => p.providerName === 'Pinecone');
      expect(pineconeProvider).toBeDefined();
    });
  });
});
