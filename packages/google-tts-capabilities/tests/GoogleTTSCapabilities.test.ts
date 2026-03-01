/**
 * GoogleTTSCapabilities Tests
 * Tests the Google Cloud Text-to-Speech capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { GoogleTTSCapabilities } from '../src/GoogleTTSCapabilities.js';

describe('GoogleTTSCapabilities', () => {
  let capabilities: GoogleTTSCapabilities;

  beforeEach(() => {
    capabilities = new GoogleTTSCapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Google Cloud Text-to-Speech');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('Google Cloud Text-to-Speech');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('v1');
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
      expect(manifest.metadata.homepage).toContain('cloud.google.com');
      expect(manifest.metadata.documentation).toContain('cloud.google.com');
      expect(manifest.metadata.autoUpdateEnabled).toBe(true);
    });
  });

  describe('getModels', () => {
    it('should return models data', () => {
      const models = capabilities.getModels();

      expect(models).toBeDefined();
      expect(models.models).toBeDefined();
      expect(Array.isArray(models.models)).toBe(true);
      expect(models.models.length).toBe(6); // Neural2, WaveNet, Standard, Studio, Chirp3-HD, Chirp3-Instant-Custom
    });

    it('should include Neural2 model', () => {
      const models = capabilities.getModels();
      const neural2 = models.models.find((m) => m.id === 'neural2');

      expect(neural2).toBeDefined();
      expect(neural2?.name).toBe('Neural2 Voices');
      expect(neural2?.capabilities?.streaming).toBe(false);
      expect(neural2?.capabilities?.ssml).toBe(true);
      expect(neural2?.capabilities?.multilingualSupport).toBe(true);
      expect(neural2?.capabilities?.voiceCloning).toBe(false);
      expect(neural2?.capabilities?.audioProfiles).toBe(true);
    });

    it('should include WaveNet model', () => {
      const models = capabilities.getModels();
      const wavenet = models.models.find((m) => m.id === 'wavenet');

      expect(wavenet).toBeDefined();
      expect(wavenet?.name).toBe('WaveNet Voices');
      expect(wavenet?.capabilities?.streaming).toBe(false);
      expect(wavenet?.capabilities?.ssml).toBe(true);
      expect(wavenet?.capabilities?.audioProfiles).toBe(true);
    });

    it('should include Standard model', () => {
      const models = capabilities.getModels();
      const standard = models.models.find((m) => m.id === 'standard');

      expect(standard).toBeDefined();
      expect(standard?.name).toBe('Standard Voices');
      expect(standard?.capabilities?.streaming).toBe(false);
      expect(standard?.capabilities?.ssml).toBe(true);
      expect(standard?.capabilities?.audioProfiles).toBe(false);
    });

    it('should include Studio model', () => {
      const models = capabilities.getModels();
      const studio = models.models.find((m) => m.id === 'studio');

      expect(studio).toBeDefined();
      expect(studio?.name).toBe('Studio Voices');
      expect(studio?.capabilities?.streaming).toBe(false);
      expect(studio?.capabilities?.longFormOptimized).toBe(true);
    });
  });

  describe('getPricing', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();
      const features = pricing.features as
        | Record<string, Record<string, unknown>[] | Record<string, unknown>>
        | undefined;

      expect(pricing).toBeDefined();
      expect(pricing.currency).toBe('USD');
      expect(pricing.unit).toBe('varies');
      expect(features?.['tiers']).toBeDefined();
      expect(Array.isArray(features?.['tiers'])).toBe(true);
      expect((features?.['tiers'] as Record<string, unknown>[]).length).toBe(2);
    });

    it('should have Free Tier', () => {
      const pricing = capabilities.getPricing();
      const features = pricing.features as
        | Record<string, Record<string, unknown>[] | Record<string, unknown>>
        | undefined;
      const tiers = features?.['tiers'] as Array<Record<string, unknown>> | undefined;
      const freeTier = tiers?.find((t: Record<string, unknown>) => t['name'] === 'Free Tier');

      expect(freeTier).toBeDefined();
      expect(freeTier?.['monthlyPrice']).toBe(0);
      expect(freeTier?.['features']).toBeDefined();
      expect((freeTier?.['features'] as Record<string, unknown>)?.['wavenetVoices']).toContain(
        '1M'
      );
      expect((freeTier?.['features'] as Record<string, unknown>)?.['standardVoices']).toContain(
        '4M'
      );
    });

    it('should have Pay-as-you-go tier', () => {
      const pricing = capabilities.getPricing();
      const features = pricing.features as
        | Record<string, Record<string, unknown>[] | Record<string, unknown>>
        | undefined;
      const tiers = features?.['tiers'] as Array<Record<string, unknown>> | undefined;
      const payAsYouGo = tiers?.find((t: Record<string, unknown>) => t['name'] === 'Pay-as-you-go');

      expect(payAsYouGo).toBeDefined();
      expect(payAsYouGo?.['monthlyPrice']).toBeNull();
      expect(payAsYouGo?.['features']).toBeDefined();
    });

    it('should have pricing for all models', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.models['neural2']).toBeDefined();
      expect(pricing.models['wavenet']).toBeDefined();
      expect(pricing.models['standard']).toBeDefined();
      expect(pricing.models['studio']).toBeDefined();
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(features.streaming).toBeDefined();
      expect(features.voiceCloning).toBeDefined();
      expect(features.ssml).toBeDefined();
      expect(features.multilingualSupport).toBeDefined();
      expect(features.audioProfiles).toBeDefined();
    });

    it('should indicate streaming is supported with Chirp 3 HD', () => {
      const features = capabilities.getFeatures();

      expect(features.streaming.supported).toBe(true);
      expect(features.streaming.description).toContain('Chirp 3 HD');
    });

    it('should indicate voice cloning is supported with Chirp 3 Instant', () => {
      const features = capabilities.getFeatures();

      expect(features.voiceCloning.supported).toBe(true);
      expect(features.voiceCloning.description).toContain('Chirp 3 Instant');
    });

    it('should indicate SSML is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.ssml.supported).toBe(true);
      expect(features.ssml.description).toContain('SSML');
    });

    it('should indicate all supported TTS features', () => {
      const features = capabilities.getFeatures();

      expect(features.multilingualSupport.supported).toBe(true);
      expect(features.audioProfiles.supported).toBe(true);
      expect(features.customPronunciation.supported).toBe(true);
      expect(features.audioFormats.supported).toBe(true);
      expect(features.voiceEffects.supported).toBe(true);
    });
  });

  describe('getSupportedLanguages', () => {
    it('should return i18n supported languages', () => {
      const languages = capabilities.getSupportedLanguages();

      expect(Array.isArray(languages)).toBe(true);
      expect(languages.length).toBe(3); // en, fi, sv
      expect(languages).toContain('en');
      expect(languages).toContain('fi');
      expect(languages).toContain('sv');
    });

    it('should include 100+ TTS languages in manifest', () => {
      const manifest = capabilities.getManifest();
      const languages = manifest.supportedLanguages;

      expect(Array.isArray(languages)).toBe(true);
      expect(languages.length).toBeGreaterThan(10);
      expect(languages).toContain('en');
      expect(languages).toContain('fi');
      expect(languages).toContain('sv');
      expect(languages).toContain('de');
      expect(languages).toContain('fr');
      expect(languages).toContain('ja');
      expect(languages).toContain('auto');
    });
  });

  describe('hasFeature', () => {
    it('should return true for supported TTS features', () => {
      expect(capabilities.hasFeature('ssml')).toBe(true);
      expect(capabilities.hasFeature('multilingualSupport')).toBe(true);
      expect(capabilities.hasFeature('audioProfiles')).toBe(true);
      expect(capabilities.hasFeature('customPronunciation')).toBe(true);
    });

    it('should return true for supported features', () => {
      expect(capabilities.hasFeature('streaming')).toBe(true);
      expect(capabilities.hasFeature('voiceCloning')).toBe(true);
      expect(capabilities.hasFeature('ssml')).toBe(true);
      expect(capabilities.hasFeature('multilingualSupport')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('emotionControl')).toBe(false);
      expect(capabilities.hasFeature('languageAutoDetection')).toBe(false);
      expect(capabilities.hasFeature('speakingStyles')).toBe(false);
    });

    it('should return false for non-existent features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
      expect(capabilities.hasFeature('videoGeneration')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return Neural2 model by ID', () => {
      const model = capabilities.getModel('neural2');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Neural2 Voices');
    });

    it('should return WaveNet model by ID', () => {
      const model = capabilities.getModel('wavenet');

      expect(model).toBeDefined();
      expect(model?.name).toBe('WaveNet Voices');
    });

    it('should return Standard model by ID', () => {
      const model = capabilities.getModel('standard');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Standard Voices');
    });

    it('should return Studio model by ID', () => {
      const model = capabilities.getModel('studio');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Studio Voices');
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Google Cloud Text-to-Speech');
      expect(description).toContain('1.0.0');
      expect(description).toContain('v1');
      expect(description).toContain('Key Features');
      expect(description).toContain('Available Models');
    });

    it('should include all models in description', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Neural2');
      expect(description).toContain('WaveNet');
      expect(description).toContain('Standard');
      expect(description).toContain('Studio');
    });

    it('should include key features in description', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description.toLowerCase()).toContain('ssml');
      expect(description).toContain('100+');
      expect(description.toLowerCase()).toContain('audio');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('Google Cloud Text-to-Speech');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('Google Cloud Text-to-Speech');
      expect(description).toContain('Key Features');
    });
  });

  describe('estimateCost', () => {
    it('should calculate cost for Neural2 voices', () => {
      const characters = 1_000_000;
      const cost = capabilities.estimateCost('neural2', characters);

      // 1M characters * $16 per 1M = $16
      expect(cost).toBeCloseTo(16.0, 2);
    });

    it('should calculate cost for WaveNet voices', () => {
      const characters = 1_000_000;
      const cost = capabilities.estimateCost('wavenet', characters);

      // 1M characters * $16 per 1M = $16
      expect(cost).toBeCloseTo(16.0, 2);
    });

    it('should calculate cost for Standard voices', () => {
      const characters = 1_000_000;
      const cost = capabilities.estimateCost('standard', characters);

      // 1M characters * $4 per 1M = $4
      expect(cost).toBeCloseTo(4.0, 2);
    });

    it('should calculate cost for Studio voices', () => {
      const characters = 1_000_000;
      const cost = capabilities.estimateCost('studio', characters);

      // 1M characters * $160 per 1M = $160
      expect(cost).toBeCloseTo(160.0, 2);
    });

    it('should calculate cost for small requests', () => {
      const characters = 100_000;
      const cost = capabilities.estimateCost('standard', characters);

      // 100K characters * $4 per 1M = $0.40
      expect(cost).toBeCloseTo(0.4, 2);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateCost('non-existent-model', 1000);
      }).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new GoogleTTSCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison).toBeDefined();
      expect(comparison.betterAt).toBeDefined();
      expect(comparison.worseAt).toBeDefined();
      expect(comparison.similar).toBeDefined();
      expect(Array.isArray(comparison.betterAt)).toBe(true);
      expect(Array.isArray(comparison.worseAt)).toBe(true);
      expect(Array.isArray(comparison.similar)).toBe(true);
    });

    it('should show similar features when comparing to itself', () => {
      const otherCapabilities = new GoogleTTSCapabilities();
      const comparison = capabilities.compareTo(otherCapabilities);

      expect(comparison.similar.length).toBeGreaterThan(0);
      expect(comparison.betterAt.length).toBe(0);
      expect(comparison.worseAt.length).toBe(0);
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

    it('should not have deprecated models', () => {
      const status = capabilities.checkDeprecationStatus();

      // Google maintains active voice models
      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels.length).toBe(0);
    });
  });

  describe('getRecommendedModel', () => {
    it('should recommend neural2 when prioritizing quality', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeQuality: true });

      expect(modelId).toBe('neural2');
    });

    it('should recommend standard when prioritizing cost', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeCost: true });

      expect(modelId).toBe('standard');
    });

    it('should recommend studio for long-form content', () => {
      const modelId = capabilities.getRecommendedModel({ requiresLongForm: true });

      expect(modelId).toBe('studio');
    });

    it('should recommend neural2 by default', () => {
      const modelId = capabilities.getRecommendedModel({});

      expect(modelId).toBe('neural2');
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation for provider name', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('Google Cloud Text-to-Speech');
    });

    it('should resolve Finnish translation for provider name', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('Google Cloud Text-to-Speech');
    });

    it('should resolve Swedish translation for provider name', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'sv');

      expect(value).toBe('Google Cloud Text-to-Speech');
    });

    it('should resolve feature translations', () => {
      const value = capabilities.resolveI18nKey('features.ssml', 'en');

      expect(value).toBeTruthy();
      expect(value).toContain('SSML');
    });

    it('should resolve model descriptions', () => {
      const value = capabilities.resolveI18nKey('models.neural2.description', 'en');

      expect(value).toBeTruthy();
      expect(value.toLowerCase()).toContain('neural');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });

    it('should fallback to English for unsupported language', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'xx');

      expect(value).toBe('Google Cloud Text-to-Speech');
    });
  });
});
