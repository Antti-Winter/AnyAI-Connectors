/**
 * Tests for HiveModerationCapabilities
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { HiveModerationCapabilities } from '../src/HiveModerationCapabilities.js';

describe('HiveModerationCapabilities', () => {
  let capabilities: HiveModerationCapabilities;

  beforeEach(() => {
    capabilities = new HiveModerationCapabilities();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Hive Moderation');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest()', () => {
    it('should return manifest with provider info', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.provider.name).toBe('Hive Moderation');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('v3');
    });

    it('should include supported modalities', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.modalities).toContain('image');
      expect(manifest.modalities).toContain('video');
      expect(manifest.modalities).not.toContain('text');
    });

    it('should include supported languages', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.supportedLanguages).toBeInstanceOf(Array);
      expect(manifest.supportedLanguages.length).toBeGreaterThan(0);
      expect(manifest.supportedLanguages).toContain('en');
      expect(manifest.supportedLanguages).toContain('fi');
      expect(manifest.supportedLanguages).toContain('sv');
    });

    it('should include authentication info', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.authentication).toBeDefined();
      expect(manifest.authentication?.type).toBe('token');
      expect(manifest.authentication?.required).toBe(true);
    });

    it('should include rate limits', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.rateLimits).toBeDefined();
      expect(manifest.rateLimits?.requestsPerDay).toBe(100);
    });
  });

  describe('getModels()', () => {
    it('should return all available models', () => {
      const models = capabilities.getModels();

      expect(models.models).toBeInstanceOf(Array);
      expect(models.models.length).toBe(1);
    });

    it('should include v3-visual-moderation model', () => {
      const models = capabilities.getModels();
      const v3Visual = models.models.find((m) => m.id === 'v3-visual-moderation');

      expect(v3Visual).toBeDefined();
      expect(v3Visual?.name).toBe('V3 Visual Moderation API');
      expect(v3Visual?.supportedModalities).toContain('image');
      expect(v3Visual?.supportedModalities).toContain('video');
    });
  });

  describe('getFeatures()', () => {
    it('should return features object', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(typeof features).toBe('object');
    });

    it('should support image moderation', () => {
      const features = capabilities.getFeatures();

      expect(features.imageModeration).toBeDefined();
      expect(features.imageModeration?.supported).toBe(true);
    });

    it('should support video moderation', () => {
      const features = capabilities.getFeatures();

      expect(features.videoModeration).toBeDefined();
      expect(features.videoModeration?.supported).toBe(true);
    });

    it('should not support text moderation', () => {
      const features = capabilities.getFeatures();

      expect(features.textModeration).toBeDefined();
      expect(features.textModeration?.supported).toBe(false);
    });

    it('should support custom thresholds', () => {
      const features = capabilities.getFeatures();

      expect(features.customThresholds).toBeDefined();
      expect(features.customThresholds?.supported).toBe(true);
    });

    it('should support realtime moderation', () => {
      const features = capabilities.getFeatures();

      expect(features.realtime).toBeDefined();
      expect(features.realtime?.supported).toBe(true);
    });
  });

  describe('getPricing()', () => {
    it('should return pricing information', () => {
      const pricing = capabilities.getPricing();

      expect(pricing).toBeDefined();
      expect(pricing.currency).toBe('USD');
    });

    it('should show v3-visual-moderation as free', () => {
      const pricing = capabilities.getPricing();
      const v3Pricing = pricing.models?.['v3-visual-moderation'];

      expect(v3Pricing).toBeDefined();
      expect(v3Pricing?.perRequest).toBe(0.0);
    });
  });

  describe('getAIReadableDescription()', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Hive Moderation');
      expect(description).toContain('v3');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('Hive Moderation');
      expect(description).toContain('v3');
    });
  });

  describe('estimateCost()', () => {
    it('should estimate cost as $0 for v3-visual-moderation', () => {
      const cost = capabilities.estimateCost('v3-visual-moderation', 100);

      expect(cost).toBe(0);
    });

    it('should throw error for unknown model', () => {
      expect(() => capabilities.estimateCost('unknown-model', 100)).toThrow('not found');
    });
  });

  describe('getRecommendedModel()', () => {
    it('should recommend v3-visual-moderation for all use cases', () => {
      const model = capabilities.getRecommendedModel({});

      expect(model).toBe('v3-visual-moderation');
    });

    it('should recommend v3-visual-moderation for visual-only', () => {
      const model = capabilities.getRecommendedModel({ visualOnly: true });

      expect(model).toBe('v3-visual-moderation');
    });

    it('should recommend v3-visual-moderation for speed priority', () => {
      const model = capabilities.getRecommendedModel({ prioritizeSpeed: true });

      expect(model).toBe('v3-visual-moderation');
    });
  });

  describe('checkDeprecationStatus()', () => {
    it('should return no deprecated models', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels).toEqual([]);
      expect(status.warnings).toEqual([]);
    });
  });

  describe('compareTo()', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new HiveModerationCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison).toBeDefined();
      expect(comparison.betterAt).toBeInstanceOf(Array);
      expect(comparison.worseAt).toBeInstanceOf(Array);
      expect(comparison.similar).toBeInstanceOf(Array);
    });
  });

  describe('getRecommendedModel() edge cases', () => {
    it('should throw error when no models available', () => {
      const emptyCapabilities = new HiveModerationCapabilities();
      // Mock getModels to return empty array
      emptyCapabilities.getModels = (): { models: []; lastUpdated: string; source: string } => ({
        models: [],
        lastUpdated: '',
        source: '',
      });

      expect(() => emptyCapabilities.getRecommendedModel({})).toThrow('No models available');
    });
  });
});
