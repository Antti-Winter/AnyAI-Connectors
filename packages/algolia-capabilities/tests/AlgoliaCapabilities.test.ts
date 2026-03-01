/**
 * Algolia Capabilities Tests
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AlgoliaCapabilities } from '../src/AlgoliaCapabilities.js';

describe('AlgoliaCapabilities', () => {
  let capabilities: AlgoliaCapabilities;

  beforeEach(() => {
    capabilities = new AlgoliaCapabilities();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Algolia');
    });

    it('should have version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('Manifest', () => {
    it('should load manifest successfully', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.name).toBe('Algolia');
      expect(manifest.provider.apiVersion).toBe('v5');
    });

    it('should have supported modalities', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.modalities).toContain('semantic-search');
      expect(manifest.modalities).toContain('keyword-search');
      expect(manifest.modalities).toContain('hybrid-search');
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

    it('should have GitHub repository', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.metadata?.github).toBe(
        'https://github.com/algolia/algoliasearch-client-javascript'
      );
    });
  });

  describe('Models', () => {
    it('should load models successfully', () => {
      const models = capabilities.getModels();
      expect(models.models.length).toBeGreaterThan(0);
    });

    it('should have build-free plan', () => {
      const model = capabilities.getModel('build-free');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Build (Free)');
    });

    it('should have grow-payg plan', () => {
      const model = capabilities.getModel('grow-payg');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Grow (Pay-as-you-go)');
    });

    it('should have grow-plus plan', () => {
      const model = capabilities.getModel('grow-plus');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Grow Plus');
    });

    it('should have elevate plan', () => {
      const model = capabilities.getModel('elevate');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Elevate');
    });
  });

  describe('Pricing', () => {
    it('should load pricing successfully', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.currency).toBe('USD');
    });

    it('should have pricing tiers', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.tiers.free).toBeDefined();
      expect(pricing.tiers.grow).toBeDefined();
      expect(pricing.tiers.growPlus).toBeDefined();
      expect(pricing.tiers.elevate).toBeDefined();
    });

    it('should estimate cost for build-free as free', () => {
      const cost = capabilities.estimateCost('build-free', 5000, 500000);
      expect(cost).toBe(0);
    });

    it('should estimate cost for grow-payg within free tier', () => {
      const cost = capabilities.estimateCost('grow-payg', 5000, 50000);
      expect(cost).toBe(0);
    });

    it('should estimate cost for grow-payg with paid searches', () => {
      // 100K searches: (100K - 10K free) = 90K paid → 90K × $0.50/1K = $45
      // 50K records: within free tier (100K)
      const cost = capabilities.estimateCost('grow-payg', 100000, 50000);
      expect(cost).toBe(45);
    });

    it('should estimate cost for grow-payg with paid records', () => {
      // 5K searches: within free tier (10K)
      // 500K records: (500K - 100K free) = 400K paid → 400K × $0.40/1K = $160
      const cost = capabilities.estimateCost('grow-payg', 5000, 500000);
      expect(cost).toBe(160);
    });

    it('should estimate cost for grow-payg with both paid', () => {
      // 100K searches: (100K - 10K free) = 90K paid → 90K × $0.50/1K = $45
      // 500K records: (500K - 100K free) = 400K paid → 400K × $0.40/1K = $160
      const cost = capabilities.estimateCost('grow-payg', 100000, 500000);
      expect(cost).toBe(205);
    });

    it('should return 0 for grow-plus (contact sales)', () => {
      const cost = capabilities.estimateCost('grow-plus', 1000000, 10000000);
      expect(cost).toBe(0);
    });

    it('should return 0 for elevate (annual contract)', () => {
      const cost = capabilities.estimateCost('elevate', 1000000, 10000000);
      expect(cost).toBe(0);
    });

    it('should throw error for unknown model ID', () => {
      expect(() => capabilities.estimateCost('unknown-plan', 1000, 10000)).toThrow(
        'Unknown model ID'
      );
    });
  });

  describe('Features', () => {
    it('should load features successfully', () => {
      const features = capabilities.getFeatures();
      expect(Object.keys(features).length).toBeGreaterThan(0);
    });

    it('should support NeuralSearch', () => {
      expect(capabilities.hasFeature('neuralsearch')).toBe(true);
    });

    it('should support neural hashing', () => {
      expect(capabilities.hasFeature('neural-hashing')).toBe(true);
    });

    it('should support instant search', () => {
      expect(capabilities.hasFeature('instant-search')).toBe(true);
    });

    it('should support typo tolerance', () => {
      expect(capabilities.hasFeature('typo-tolerance')).toBe(true);
    });

    it('should support faceting', () => {
      expect(capabilities.hasFeature('faceting')).toBe(true);
    });

    it('should support multilingual', () => {
      expect(capabilities.hasFeature('multilingual')).toBe(true);
    });

    it('should support personalization', () => {
      expect(capabilities.hasFeature('personalization')).toBe(true);
    });

    it('should support geo-search', () => {
      expect(capabilities.hasFeature('geo-search')).toBe(true);
    });

    it('should support AI re-ranking', () => {
      expect(capabilities.hasFeature('ai-reranking')).toBe(true);
    });

    it('should support analytics', () => {
      expect(capabilities.hasFeature('analytics')).toBe(true);
    });

    it('should support A/B testing', () => {
      expect(capabilities.hasFeature('ab-testing')).toBe(true);
    });

    it('should support security', () => {
      expect(capabilities.hasFeature('security')).toBe(true);
    });

    it('should support scalability', () => {
      expect(capabilities.hasFeature('scalability')).toBe(true);
    });

    it('should support REST API', () => {
      expect(capabilities.hasFeature('rest-api')).toBe(true);
    });
  });

  describe('Model Recommendations', () => {
    it('should recommend build-free for development', () => {
      const recommendation = capabilities.getRecommendedModel({
        isDevelopment: true,
      });
      expect(recommendation).toBe('build-free');
    });

    it('should recommend build-free for small scale', () => {
      const recommendation = capabilities.getRecommendedModel({
        expectedSearches: 5000,
        expectedRecords: 500000,
      });
      expect(recommendation).toBe('build-free');
    });

    it('should recommend grow-payg for medium scale', () => {
      const recommendation = capabilities.getRecommendedModel({
        expectedSearches: 50000,
        expectedRecords: 500000,
      });
      expect(recommendation).toBe('grow-payg');
    });

    it('should recommend grow-plus for AI search requirement', () => {
      const recommendation = capabilities.getRecommendedModel({
        requiresNeuralSearch: true,
      });
      expect(recommendation).toBe('grow-plus');
    });

    it('should recommend grow-plus for semantic search', () => {
      const recommendation = capabilities.getRecommendedModel({
        requiresSemanticSearch: true,
      });
      expect(recommendation).toBe('grow-plus');
    });

    it('should recommend elevate for enterprise requirement', () => {
      const recommendation = capabilities.getRecommendedModel({
        requiresEnterprise: true,
      });
      expect(recommendation).toBe('elevate');
    });

    it('should recommend elevate for high SLA', () => {
      const recommendation = capabilities.getRecommendedModel({
        requiresSLA: true,
      });
      expect(recommendation).toBe('elevate');
    });

    it('should recommend elevate for large scale', () => {
      const recommendation = capabilities.getRecommendedModel({
        expectedSearches: 10000000,
        expectedRecords: 100000000,
      });
      expect(recommendation).toBe('elevate');
    });

    it('should recommend grow-payg for cost priority with moderate scale', () => {
      const recommendation = capabilities.getRecommendedModel({
        prioritizeCost: true,
        expectedSearches: 100000,
      });
      expect(recommendation).toBe('grow-payg');
    });

    it('should recommend grow-payg as default', () => {
      const recommendation = capabilities.getRecommendedModel({});
      expect(recommendation).toBe('grow-payg');
    });
  });

  describe('AI-Readable Description', () => {
    it('should generate AI-readable description in English', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('Provider: Algolia');
      expect(description).toContain('NeuralSearch');
      expect(description).toContain('Build (Free)');
      expect(description).toContain('Grow Plus');
    });

    it('should include all plans', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('Build (Free)');
      expect(description).toContain('Grow (Pay-as-you-go)');
      expect(description).toContain('Grow Plus');
      expect(description).toContain('Elevate');
    });

    it('should include pricing information', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('FREE');
      expect(description).toContain('$0.5/1K searches');
    });

    it('should include key features', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('NeuralSearch');
      expect(description).toContain('Typo tolerance');
      expect(description).toContain('<1ms latency');
    });
  });

  describe('Provider Comparison', () => {
    it('should compare with another provider', () => {
      const otherCapabilities = new AlgoliaCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison.similar.length).toBeGreaterThan(0);
      expect(comparison.betterAt.length).toBe(0); // Same provider
      expect(comparison.worseAt.length).toBe(0); // Same provider
    });
  });

  describe('Deprecation Status', () => {
    it('should check deprecation status', () => {
      const status = capabilities.checkDeprecationStatus();
      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels).toHaveLength(0);
    });
  });

  describe('Internationalization', () => {
    it('should support English translations', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('NeuralSearch');
    });

    it('should support Finnish translations', () => {
      const description = capabilities.getAIReadableDescription('fi');
      expect(description).toContain('Algolia');
    });

    it('should support Swedish translations', () => {
      const description = capabilities.getAIReadableDescription('sv');
      expect(description).toContain('Algolia');
    });
  });
});
