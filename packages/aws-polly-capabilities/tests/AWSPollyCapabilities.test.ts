/**
 * AWSPollyCapabilities Tests
 * Tests the AWS Polly Text-to-Speech capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AWSPollyCapabilities } from '../src/AWSPollyCapabilities.js';

describe('AWSPollyCapabilities', () => {
  let capabilities: AWSPollyCapabilities;

  beforeEach(() => {
    capabilities = new AWSPollyCapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('AWS Polly');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('AWS Polly');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('2016-06-10');
      expect(manifest.modalities).toContain('audio');
      expect(manifest.modalities).toContain('tts');
      expect(manifest.supportedLanguages).toContain('en');
      expect(manifest.supportedLanguages).toContain('fi');
      expect(manifest.supportedLanguages).toContain('sv');
      expect(manifest.supportedLanguages).toContain('auto');
    });

    it('should have metadata with homepage and documentation', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.metadata).toBeDefined();
      expect(manifest.metadata.homepage).toContain('aws.amazon.com/polly');
      expect(manifest.metadata.documentation).toContain('docs.aws.amazon.com/polly');
      expect(manifest.metadata.autoUpdateEnabled).toBe(true);
    });
  });

  describe('getModels', () => {
    it('should return models data', () => {
      const models = capabilities.getModels();

      expect(models).toBeDefined();
      expect(models.models).toBeDefined();
      expect(Array.isArray(models.models)).toBe(true);
      expect(models.models.length).toBe(4); // Neural, Standard, Long-Form, Generative
    });

    it('should include Neural model', () => {
      const models = capabilities.getModels();
      const neural = models.models.find((m) => m.id === 'neural');

      expect(neural).toBeDefined();
      expect(neural?.name).toBe('Neural Voices');
      expect(neural?.capabilities?.streaming).toBe(false);
      expect(neural?.capabilities?.ssml).toBe(true);
      expect(neural?.capabilities?.multilingualSupport).toBe(true);
      expect(neural?.capabilities?.voiceCloning).toBe(false);
      expect(neural?.capabilities?.speechMarks).toBe(true);
      expect(neural?.capabilities?.lexicons).toBe(true);
      expect(neural?.capabilities?.prosodyControl).toBe(true);
    });

    it('should include Standard model', () => {
      const models = capabilities.getModels();
      const standard = models.models.find((m) => m.id === 'standard');

      expect(standard).toBeDefined();
      expect(standard?.name).toBe('Standard Voices');
      expect(standard?.capabilities?.streaming).toBe(false);
      expect(standard?.capabilities?.ssml).toBe(true);
    });

    it('should include Long-Form model', () => {
      const models = capabilities.getModels();
      const longForm = models.models.find((m) => m.id === 'long-form');

      expect(longForm).toBeDefined();
      expect(longForm?.name).toBe('Long-Form Voices');
      expect(longForm?.capabilities?.longFormOptimized).toBe(true);
      expect(longForm?.contextWindow).toBe(100000);
    });

    it('should include Generative model', () => {
      const models = capabilities.getModels();
      const generative = models.models.find((m) => m.id === 'generative');

      expect(generative).toBeDefined();
      expect(generative?.name).toBe('Generative Voices');
      expect(generative?.capabilities?.generativeAI).toBe(true);
    });

    it('should have correct pricing for Neural voices', () => {
      const models = capabilities.getModels();
      const neural = models.models.find((m) => m.id === 'neural');

      expect(neural?.pricing).toBeDefined();
      expect(neural?.pricing?.currency).toBe('USD');
      expect(neural?.pricing?.outputTokenPrice).toBe(16.0);
      expect(neural?.pricing?.unit).toBe('1M characters');
    });

    it('should have correct pricing for Standard voices', () => {
      const models = capabilities.getModels();
      const standard = models.models.find((m) => m.id === 'standard');

      expect(standard?.pricing).toBeDefined();
      expect(standard?.pricing?.outputTokenPrice).toBe(4.0);
    });

    it('should have correct pricing for Long-Form voices', () => {
      const models = capabilities.getModels();
      const longForm = models.models.find((m) => m.id === 'long-form');

      expect(longForm?.pricing).toBeDefined();
      expect(longForm?.pricing?.outputTokenPrice).toBe(100.0);
    });

    it('should have correct pricing for Generative voices', () => {
      const models = capabilities.getModels();
      const generative = models.models.find((m) => m.id === 'generative');

      expect(generative?.pricing).toBeDefined();
      expect(generative?.pricing?.outputTokenPrice).toBe(30.0);
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(typeof features).toBe('object');
    });

    it('should indicate streaming is not supported', () => {
      const features = capabilities.getFeatures();
      expect(features.streaming.supported).toBe(false);
    });

    it('should indicate voice cloning is not supported', () => {
      const features = capabilities.getFeatures();
      expect(features.voiceCloning.supported).toBe(false);
    });

    it('should indicate SSML is supported', () => {
      const features = capabilities.getFeatures();
      expect(features.ssml.supported).toBe(true);
      expect(features.ssml.tags).toBeDefined();
      expect(Array.isArray(features.ssml.tags)).toBe(true);
    });

    it('should indicate speech marks are supported', () => {
      const features = capabilities.getFeatures();
      expect(features.speechMarks.supported).toBe(true);
      expect(features.speechMarks.types).toContain('word');
      expect(features.speechMarks.types).toContain('sentence');
    });

    it('should indicate prosody control is supported', () => {
      const features = capabilities.getFeatures();
      expect(features.prosodyControl.supported).toBe(true);
      expect(features.prosodyControl.parameters).toContain('rate');
      expect(features.prosodyControl.parameters).toContain('pitch');
      expect(features.prosodyControl.parameters).toContain('volume');
    });

    it('should indicate lexicons are supported', () => {
      const features = capabilities.getFeatures();
      expect(features.lexicons.supported).toBe(true);
      expect(features.lexicons.maxLexicons).toBe(5);
    });

    it('should indicate neural voices are supported', () => {
      const features = capabilities.getFeatures();
      expect(features.neuralVoices.supported).toBe(true);
      expect(features.neuralVoices.voiceCount).toBe(60);
    });

    it('should indicate generative voices are supported', () => {
      const features = capabilities.getFeatures();
      expect(features.generativeVoices.supported).toBe(true);
      expect(features.generativeVoices.voiceCount).toBe(26);
    });

    it('should indicate long-form synthesis is supported', () => {
      const features = capabilities.getFeatures();
      expect(features.longFormSynthesis.supported).toBe(true);
      expect(features.longFormSynthesis.voiceCount).toBe(6);
    });
  });

  describe('hasFeature', () => {
    it('should return true for supported features', () => {
      expect(capabilities.hasFeature('ssml')).toBe(true);
      expect(capabilities.hasFeature('speechMarks')).toBe(true);
      expect(capabilities.hasFeature('prosodyControl')).toBe(true);
      expect(capabilities.hasFeature('lexicons')).toBe(true);
      expect(capabilities.hasFeature('neuralVoices')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('streaming')).toBe(false);
      expect(capabilities.hasFeature('voiceCloning')).toBe(false);
    });

    it('should return false for non-existent features', () => {
      expect(capabilities.hasFeature('nonExistentFeature')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return a model by ID', () => {
      const neural = capabilities.getModel('neural');

      expect(neural).toBeDefined();
      expect(neural?.id).toBe('neural');
      expect(neural?.name).toBe('Neural Voices');
    });

    it('should return null for non-existent model', () => {
      const result = capabilities.getModel('non-existent-model');
      expect(result).toBeUndefined();
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toBeDefined();
      expect(typeof description).toBe('string');
      expect(description).toContain('AWS Polly');
      expect(description).toContain('Neural Voices');
      expect(description).toContain('Standard Voices');
      expect(description).toContain('Long-Form Voices');
      expect(description).toContain('Generative Voices');
      expect(description).toContain('SSML');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toBeDefined();
      expect(typeof description).toBe('string');
      expect(description).toContain('AWS Polly');
    });
  });

  describe('estimateCost', () => {
    it('should estimate cost for Neural voices', () => {
      const cost = capabilities.estimateCost('neural', 1000000);
      expect(cost).toBe(16.0);
    });

    it('should estimate cost for Standard voices', () => {
      const cost = capabilities.estimateCost('standard', 1000000);
      expect(cost).toBe(4.0);
    });

    it('should estimate cost for Long-Form voices', () => {
      const cost = capabilities.estimateCost('long-form', 1000000);
      expect(cost).toBe(100.0);
    });

    it('should estimate cost for Generative voices', () => {
      const cost = capabilities.estimateCost('generative', 1000000);
      expect(cost).toBe(30.0);
    });

    it('should estimate cost for partial characters', () => {
      const cost = capabilities.estimateCost('neural', 500000);
      expect(cost).toBe(8.0);
    });

    it('should throw error for non-existent model', () => {
      expect(() => capabilities.estimateCost('non-existent', 1000000)).toThrow();
    });
  });

  describe('getRecommendedModel', () => {
    it('should recommend neural for default case', () => {
      const model = capabilities.getRecommendedModel({});
      expect(model).toBe('neural');
    });

    it('should recommend standard when prioritizing cost', () => {
      const model = capabilities.getRecommendedModel({ prioritizeCost: true });
      expect(model).toBe('standard');
    });

    it('should recommend generative when prioritizing quality', () => {
      const model = capabilities.getRecommendedModel({ prioritizeQuality: true });
      expect(model).toBe('generative');
    });

    it('should recommend long-form when required', () => {
      const model = capabilities.getRecommendedModel({ requiresLongForm: true });
      expect(model).toBe('long-form');
    });

    it('should recommend generative when required', () => {
      const model = capabilities.getRecommendedModel({ requiresGenerative: true });
      expect(model).toBe('generative');
    });
  });

  describe('checkDeprecationStatus', () => {
    it('should return no deprecated models', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels).toEqual([]);
      expect(status.warnings).toEqual([]);
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new AWSPollyCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison).toBeDefined();
      expect(comparison.betterAt).toBeDefined();
      expect(comparison.worseAt).toBeDefined();
      expect(comparison.similar).toBeDefined();
      expect(Array.isArray(comparison.betterAt)).toBe(true);
      expect(Array.isArray(comparison.worseAt)).toBe(true);
      expect(Array.isArray(comparison.similar)).toBe(true);
    });
  });
});
