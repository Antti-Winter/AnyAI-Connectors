/**
 * Weaviate Capabilities Tests
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { WeaviateCapabilities } from '../src/WeaviateCapabilities.js';

describe('WeaviateCapabilities', () => {
  let capabilities: WeaviateCapabilities;

  beforeEach(() => {
    capabilities = new WeaviateCapabilities();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Weaviate');
    });

    it('should have version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('Manifest', () => {
    it('should load manifest successfully', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.name).toBe('Weaviate');
      expect(manifest.provider.apiVersion).toBe('v3');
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
      expect(manifest.authentication.type).toBe('api_key_or_none');
      expect(manifest.authentication.required).toBe(false); // Not required for self-hosted
    });

    it('should have GitHub repository', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.metadata?.github).toBe('https://github.com/weaviate/weaviate');
    });
  });

  describe('Models', () => {
    it('should load models successfully', () => {
      const models = capabilities.getModels();
      expect(models.models.length).toBeGreaterThan(0);
    });

    it('should have self-hosted option', () => {
      const model = capabilities.getModel('self-hosted');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Self-Hosted (Open Source)');
    });

    it('should have sandbox option', () => {
      const model = capabilities.getModel('serverless-sandbox');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Weaviate Cloud Sandbox');
    });

    it('should have serverless standard', () => {
      const model = capabilities.getModel('serverless-standard');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Serverless Cloud (Standard)');
    });

    it('should have enterprise dedicated', () => {
      const model = capabilities.getModel('enterprise-dedicated');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Enterprise Cloud (Dedicated)');
    });

    it('should have BYOC option', () => {
      const model = capabilities.getModel('byoc');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Bring Your Own Cloud (BYOC)');
    });
  });

  describe('Pricing', () => {
    it('should load pricing successfully', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.currency).toBe('USD');
    });

    it('should have pricing tiers', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.tiers.free).toBeDefined(); // Self-hosted
      expect(pricing.tiers.sandbox).toBeDefined(); // Trial
      expect(pricing.tiers.standard).toBeDefined(); // Serverless
      expect(pricing.tiers.enterprise).toBeDefined();
      expect(pricing.tiers.byoc).toBeDefined();
    });

    it('should estimate cost for self-hosted as free', () => {
      const cost = capabilities.estimateCost('self-hosted', 1000000, 1536);
      expect(cost).toBe(0);
    });

    it('should estimate cost for sandbox as free', () => {
      const cost = capabilities.estimateCost('serverless-sandbox', 100000, 768);
      expect(cost).toBe(0);
    });

    it('should estimate cost for serverless correctly', () => {
      // 1M objects × 1536 dimensions = 1,536M dimensions
      // 1,536 × $0.095 = $145.92
      const cost = capabilities.estimateCost('serverless-standard', 1000000, 1536);
      expect(cost).toBeCloseTo(145.92, 2);
    });

    it('should apply minimum monthly charge for serverless', () => {
      // 100K objects × 768 dimensions = 76.8M dimensions
      // 76.8 × $0.095 = $7.30 (below $25 minimum, so $25 applies)
      const cost = capabilities.estimateCost('serverless-standard', 100000, 768);
      expect(cost).toBe(25); // Minimum monthly charge
    });

    it('should calculate smaller workloads correctly', () => {
      // 10K objects × 384 dimensions = 3.84M dimensions
      // 3.84 × $0.095 = $0.36 (below $25 minimum, so $25 applies)
      const cost = capabilities.estimateCost('serverless-standard', 10000, 384);
      expect(cost).toBe(25); // Minimum monthly charge
    });

    it('should estimate monthly cost for enterprise (annual/12)', () => {
      const cost = capabilities.estimateCost('enterprise-dedicated');
      expect(cost).toBeCloseTo(833.33, 2); // $10,000/year ÷ 12
    });

    it('should return 0 for BYOC (contact sales)', () => {
      const cost = capabilities.estimateCost('byoc', 1000000, 1536);
      expect(cost).toBe(0); // Contact sales required
    });

    it('should throw error for unknown deployment type', () => {
      expect(() => capabilities.estimateCost('unknown-deployment', 1000000, 1536)).toThrow(
        'Unknown model ID'
      );
    });
  });

  describe('Features', () => {
    it('should load features successfully', () => {
      const features = capabilities.getFeatures();
      expect(Object.keys(features).length).toBeGreaterThan(0);
    });

    it('should support open source', () => {
      expect(capabilities.hasFeature('open-source')).toBe(true);
    });

    it('should support self-hosted deployment', () => {
      expect(capabilities.hasFeature('self-hosted')).toBe(true);
    });

    it('should support managed cloud', () => {
      expect(capabilities.hasFeature('managed-cloud')).toBe(true);
    });

    it('should support hybrid search', () => {
      expect(capabilities.hasFeature('hybrid-search')).toBe(true);
    });

    it('should support GraphQL API', () => {
      expect(capabilities.hasFeature('graphql-api')).toBe(true);
    });

    it('should support gRPC API', () => {
      expect(capabilities.hasFeature('grpc-api')).toBe(true);
    });

    it('should support metadata filtering', () => {
      expect(capabilities.hasFeature('metadata-filtering')).toBe(true);
    });

    it('should support multi-vectors', () => {
      expect(capabilities.hasFeature('multi-vectors')).toBe(true);
    });

    it('should support named vectors', () => {
      expect(capabilities.hasFeature('named-vectors')).toBe(true);
    });

    it('should support modular architecture', () => {
      expect(capabilities.hasFeature('modules')).toBe(true);
    });

    it('should support multi-tenancy', () => {
      expect(capabilities.hasFeature('multi-tenancy')).toBe(true);
    });

    it('should support replication', () => {
      expect(capabilities.hasFeature('replication')).toBe(true);
    });

    it('should support backups', () => {
      expect(capabilities.hasFeature('backups')).toBe(true);
    });

    it('should support distance metrics', () => {
      expect(capabilities.hasFeature('distance-metrics')).toBe(true);
    });

    it('should support multi-cloud', () => {
      expect(capabilities.hasFeature('multi-cloud')).toBe(true);
    });
  });

  describe('Model Recommendations', () => {
    it('should recommend self-hosted for open source requirement', () => {
      const recommendation = capabilities.getRecommendedModel({
        requiresOpenSource: true,
      });
      expect(recommendation).toBe('self-hosted');
    });

    it('should recommend self-hosted for self-hosting requirement', () => {
      const recommendation = capabilities.getRecommendedModel({
        requiresSelfHosted: true,
      });
      expect(recommendation).toBe('self-hosted');
    });

    it('should recommend BYOC for data residency requirement', () => {
      const recommendation = capabilities.getRecommendedModel({
        requiresDataResidency: true,
      });
      expect(recommendation).toBe('byoc');
    });

    it('should recommend enterprise for high availability', () => {
      const recommendation = capabilities.getRecommendedModel({
        requiresHighAvailability: true,
      });
      expect(recommendation).toBe('enterprise-dedicated');
    });

    it('should recommend BYOC for control + managed', () => {
      const recommendation = capabilities.getRecommendedModel({
        prioritizeControl: true,
        requiresManaged: true,
      });
      expect(recommendation).toBe('byoc');
    });

    it('should recommend self-hosted for control without managed', () => {
      const recommendation = capabilities.getRecommendedModel({
        prioritizeControl: true,
      });
      expect(recommendation).toBe('self-hosted');
    });

    it('should recommend self-hosted for cost + small scale', () => {
      const recommendation = capabilities.getRecommendedModel({
        prioritizeCost: true,
        expectedVectorCount: 50000,
        expectedQueriesPerSecond: 2,
      });
      expect(recommendation).toBe('self-hosted');
    });

    it('should recommend serverless for cost + managed', () => {
      const recommendation = capabilities.getRecommendedModel({
        prioritizeCost: true,
        requiresManaged: true,
      });
      expect(recommendation).toBe('serverless-standard');
    });

    it('should recommend enterprise for latency priority', () => {
      const recommendation = capabilities.getRecommendedModel({
        prioritizeLatency: true,
      });
      expect(recommendation).toBe('enterprise-dedicated');
    });

    it('should recommend enterprise for large managed scale', () => {
      const recommendation = capabilities.getRecommendedModel({
        requiresManaged: true,
        expectedVectorCount: 50000000,
      });
      expect(recommendation).toBe('enterprise-dedicated');
    });

    it('should recommend serverless as default managed option', () => {
      const recommendation = capabilities.getRecommendedModel({
        requiresManaged: true,
      });
      expect(recommendation).toBe('serverless-standard');
    });

    it('should recommend serverless as overall default', () => {
      const recommendation = capabilities.getRecommendedModel({});
      expect(recommendation).toBe('serverless-standard');
    });
  });

  describe('AI-Readable Description', () => {
    it('should generate AI-readable description in English', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('Provider: Weaviate');
      expect(description).toContain('Open source');
      expect(description).toContain('Hybrid search');
      expect(description).toContain('GraphQL API');
    });

    it('should include all deployment options', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('Self-Hosted (Open Source)');
      expect(description).toContain('Serverless Cloud (Standard)');
      expect(description).toContain('Enterprise Cloud (Dedicated)');
      expect(description).toContain('BYOC');
    });

    it('should include pricing information', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('FREE'); // Self-hosted
      expect(description).toContain('$0.095/M dimensions'); // Serverless
    });
  });

  describe('Provider Comparison', () => {
    it('should compare with another provider', () => {
      const otherCapabilities = new WeaviateCapabilities();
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
      expect(status.warnings).toContain('Weaviate TypeScript client v2 is deprecated');
    });
  });

  describe('Internationalization', () => {
    it('should support English translations', () => {
      const description = capabilities.getAIReadableDescription('en');
      expect(description).toContain('Open source');
    });

    it('should support Finnish translations', () => {
      const description = capabilities.getAIReadableDescription('fi');
      expect(description).toContain('Weaviate');
    });

    it('should support Swedish translations', () => {
      const description = capabilities.getAIReadableDescription('sv');
      expect(description).toContain('Weaviate');
    });
  });
});
