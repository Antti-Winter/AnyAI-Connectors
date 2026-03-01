/**
 * PlayHTCapabilities Tests
 * Tests the Play.ht capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { PlayHTCapabilities } from '../src/PlayHTCapabilities.js';

describe('PlayHTCapabilities', () => {
  let capabilities: PlayHTCapabilities;

  beforeEach(() => {
    capabilities = new PlayHTCapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Play.ht');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('Play.ht');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('v2');
      expect(manifest.modalities).toContain('audio');
      expect(manifest.modalities).toContain('tts');
    });

    it('should support 142 languages', () => {
      const manifest = capabilities.getManifest();
      const languages = manifest.supportedLanguages;

      expect(Array.isArray(languages)).toBe(true);
      expect(languages.length).toBeGreaterThanOrEqual(142);
      expect(languages).toContain('en');
      expect(languages).toContain('fi');
      expect(languages).toContain('sv');
      expect(languages).toContain('de');
      expect(languages).toContain('fr');
      expect(languages).toContain('es');
      expect(languages).toContain('ja');
      expect(languages).toContain('ko');
      expect(languages).toContain('zh');
      expect(languages).toContain('auto');
    });

    it('should have metadata with homepage and documentation', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.metadata).toBeDefined();
      expect(manifest.metadata.homepage).toBe('https://play.ht');
      expect(manifest.metadata.documentation).toBe('https://docs.play.ht');
      expect(manifest.metadata.autoUpdateEnabled).toBe(true);
    });
  });

  describe('getModels', () => {
    it('should return models data', () => {
      const models = capabilities.getModels();

      expect(models).toBeDefined();
      expect(models.models).toBeDefined();
      expect(Array.isArray(models.models)).toBe(true);
      expect(models.models.length).toBe(3);
    });

    it('should include Play 3.0 Mini model', () => {
      const models = capabilities.getModels();
      const play30mini = models.models.find((m) => m.id === 'Play3.0-mini');

      expect(play30mini).toBeDefined();
      expect(play30mini?.name).toBe('Play 3.0 Mini');
      expect(play30mini?.contextWindow).toBe(5000);
      expect(play30mini?.capabilities?.streaming).toBe(true);
      expect(play30mini?.capabilities?.voiceCloning).toBe(true);
      expect(play30mini?.capabilities?.lowLatency).toBe(true);
    });

    it('should include PlayHT 2.0 Turbo model', () => {
      const models = capabilities.getModels();
      const turbo = models.models.find((m) => m.id === 'PlayHT2.0-turbo');

      expect(turbo).toBeDefined();
      expect(turbo?.name).toBe('PlayHT 2.0 Turbo');
      expect(turbo?.contextWindow).toBe(5000);
      expect(turbo?.capabilities?.streaming).toBe(true);
      expect(turbo?.capabilities?.emotionControl).toBe(true);
    });

    it('should include PlayHT 2.0 model', () => {
      const models = capabilities.getModels();
      const playht20 = models.models.find((m) => m.id === 'PlayHT2.0');

      expect(playht20).toBeDefined();
      expect(playht20?.name).toBe('PlayHT 2.0');
      expect(playht20?.contextWindow).toBe(5000);
      expect(playht20?.capabilities?.voiceCloning).toBe(true);
      expect(playht20?.capabilities?.emotionControl).toBe(true);
      expect(playht20?.capabilities?.multilingualSupport).toBe(true);
    });
  });

  describe('getPricing', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();

      expect(pricing).toBeDefined();
      expect(pricing.currency).toBe('USD');
      expect(pricing.unit).toBe('characters');
      expect(pricing.models).toBeDefined();
    });

    it('should have pricing for all models', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.models['Play3.0-mini']).toBeDefined();
      expect(pricing.models['PlayHT2.0-turbo']).toBeDefined();
      expect(pricing.models['PlayHT2.0']).toBeDefined();
    });

    it('should have correct pricing for Play 3.0 Mini', () => {
      const pricing = capabilities.getPricing();
      const model = pricing.models['Play3.0-mini'];

      expect(model.input).toBe(0);
      expect(model.output).toBe(0.00015);
    });

    it('should have Free tier', () => {
      const pricing = capabilities.getPricing();
      const features = pricing.features as Record<string, Record<string, string | number>[]>;
      const tiers = features['tiers'];
      const freeTier = tiers?.find((t) => t['name'] === 'Free');

      expect(freeTier).toBeDefined();
      expect(freeTier?.['monthlyPrice']).toBe(0);
      expect(freeTier?.['charactersPerMonth']).toBe(2500);
    });

    it('should have Ultra tier with professional voice cloning', () => {
      const pricing = capabilities.getPricing();
      const features = pricing.features as Record<
        string,
        Record<string, string | number | boolean>[]
      >;
      const tiers = features['tiers'];
      const ultraTier = tiers?.find((t) => t['name'] === 'Ultra');

      expect(ultraTier).toBeDefined();
      expect(ultraTier?.['monthlyPrice']).toBe(199.2);
      expect(ultraTier?.['charactersPerMonth']).toBe(3000000);
    });

    it('should have voice cloning pricing information', () => {
      const pricing = capabilities.getPricing();
      const features = pricing.features as Record<string, Record<string, Record<string, string>>>;

      expect(features['voiceCloning']).toBeDefined();
      expect(features['voiceCloning']['instant']).toBeDefined();
      expect(features['voiceCloning']['professional']).toBeDefined();
      expect(features['voiceCloning']['instant']['audioRequired']).toBe('30 seconds');
      expect(features['voiceCloning']['professional']['audioRequired']).toBe('2-3 hours');
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(features.streaming).toBeDefined();
      expect(features.voiceCloning).toBeDefined();
      expect(features.emotionControl).toBeDefined();
      expect(features.multilingualSupport).toBeDefined();
      expect(features.multipleVoices).toBeDefined();
    });

    it('should indicate streaming is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.streaming.supported).toBe(true);
      expect(features.streaming.description).toContain('HTTP');
      expect(features.streaming.description).toContain('WebSocket');
    });

    it('should indicate voice cloning is supported with 99% accuracy', () => {
      const features = capabilities.getFeatures();

      expect(features.voiceCloning.supported).toBe(true);
      expect(features.voiceCloning.description).toContain('99%');
      expect(features.voiceCloning.description).toContain('instant');
      expect(features.voiceCloning.description).toContain('professional');
    });

    it('should indicate 900+ voices are available', () => {
      const features = capabilities.getFeatures();

      expect(features.multipleVoices.supported).toBe(true);
      expect(features.multipleVoices.description).toContain('900+');
    });

    it('should indicate 142 languages are supported', () => {
      const features = capabilities.getFeatures();

      expect(features.multilingualSupport.supported).toBe(true);
      expect(features.multilingualSupport.description).toContain('142');
    });

    it('should support multiple audio formats', () => {
      const features = capabilities.getFeatures();

      expect(features.multipleFormats.supported).toBe(true);
      expect(features.multipleFormats.description).toContain('MP3');
      expect(features.multipleFormats.description).toContain('WAV');
      expect(features.multipleFormats.description).toContain('OGG');
      expect(features.multipleFormats.description).toContain('FLAC');
    });

    it('should support speed control', () => {
      const features = capabilities.getFeatures();

      expect(features.speedControl.supported).toBe(true);
      expect(features.speedControl.description).toContain('0.5x');
      expect(features.speedControl.description).toContain('2.0x');
    });

    it('should support HTTP and WebSocket streaming separately', () => {
      const features = capabilities.getFeatures();

      expect(features.httpStreaming.supported).toBe(true);
      expect(features.webSocketStreaming.supported).toBe(true);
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
  });

  describe('hasFeature', () => {
    it('should return true for supported features', () => {
      expect(capabilities.hasFeature('streaming')).toBe(true);
      expect(capabilities.hasFeature('voiceCloning')).toBe(true);
      expect(capabilities.hasFeature('emotionControl')).toBe(true);
      expect(capabilities.hasFeature('multilingualSupport')).toBe(true);
      expect(capabilities.hasFeature('multipleVoices')).toBe(true);
      expect(capabilities.hasFeature('httpStreaming')).toBe(true);
      expect(capabilities.hasFeature('webSocketStreaming')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('customPronunciation')).toBe(false);
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('Play3.0-mini');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Play 3.0 Mini');
      expect(model?.contextWindow).toBe(5000);
    });

    it('should return PlayHT 2.0 Turbo model', () => {
      const model = capabilities.getModel('PlayHT2.0-turbo');

      expect(model).toBeDefined();
      expect(model?.name).toBe('PlayHT 2.0 Turbo');
    });

    it('should return PlayHT 2.0 model', () => {
      const model = capabilities.getModel('PlayHT2.0');

      expect(model).toBeDefined();
      expect(model?.name).toBe('PlayHT 2.0');
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Play.ht');
      expect(description).toContain('1.0.0');
      expect(description).toContain('v2');
      expect(description).toContain('Key Features');
      expect(description).toContain('Available Models');
    });

    it('should include all models in description', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Play 3.0 Mini');
      expect(description).toContain('PlayHT 2.0 Turbo');
      expect(description).toContain('PlayHT 2.0');
    });

    it('should include key features in description', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description.toLowerCase()).toContain('streaming');
      expect(description.toLowerCase()).toContain('cloning');
      expect(description).toContain('900+');
      expect(description).toContain('142');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('Play.ht');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('Play.ht');
      expect(description).toContain('Key Features');
    });
  });

  describe('estimateCost', () => {
    it('should calculate character-based cost for Play 3.0 Mini', () => {
      const characters = 10000;
      const cost = capabilities.estimateCost('Play3.0-mini', characters);

      // 10000 characters * 0.00015 per character = 1.5
      expect(cost).toBeCloseTo(1.5, 2);
    });

    it('should calculate cost for PlayHT 2.0 Turbo', () => {
      const characters = 10000;
      const cost = capabilities.estimateCost('PlayHT2.0-turbo', characters);

      // 10000 characters * 0.00025 = 2.5
      expect(cost).toBeCloseTo(2.5, 2);
    });

    it('should calculate cost for PlayHT 2.0', () => {
      const characters = 10000;
      const cost = capabilities.estimateCost('PlayHT2.0', characters);

      // 10000 characters * 0.0004 = 4.0
      expect(cost).toBeCloseTo(4.0, 2);
    });

    it('should calculate cost for small requests', () => {
      const characters = 1000;
      const cost = capabilities.estimateCost('Play3.0-mini', characters);

      // 1000 characters * 0.00015 = 0.15
      expect(cost).toBeCloseTo(0.15, 2);
    });

    it('should calculate cost for large requests', () => {
      const characters = 100000;
      const cost = capabilities.estimateCost('PlayHT2.0', characters);

      // 100000 characters * 0.0004 = 40.0
      expect(cost).toBeCloseTo(40.0, 2);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateCost('non-existent-model', 1000);
      }).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new PlayHTCapabilities();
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
      const otherCapabilities = new PlayHTCapabilities();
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

    it('should not have deprecated models for current version', () => {
      const status = capabilities.checkDeprecationStatus();

      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels.length).toBe(0);
    });
  });

  describe('getRecommendedModel', () => {
    it('should recommend Play 3.0 Mini when prioritizing cost', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeCost: true });

      expect(modelId).toBe('Play3.0-mini');
    });

    it('should recommend model with emotion control', () => {
      const modelId = capabilities.getRecommendedModel({ requiresEmotionControl: true });

      expect(['PlayHT2.0-turbo', 'PlayHT2.0']).toContain(modelId);
    });

    it('should recommend model with voice cloning', () => {
      const modelId = capabilities.getRecommendedModel({ requiresVoiceCloning: true });

      expect(['Play3.0-mini', 'PlayHT2.0-turbo', 'PlayHT2.0']).toContain(modelId);
    });

    it('should recommend model for low latency', () => {
      const modelId = capabilities.getRecommendedModel({ requiresLowLatency: true });

      expect(modelId).toBe('Play3.0-mini');
    });

    it('should recommend balanced model by default', () => {
      const modelId = capabilities.getRecommendedModel({});

      expect(modelId).toBeTruthy();
      expect(['Play3.0-mini', 'PlayHT2.0-turbo', 'PlayHT2.0']).toContain(modelId);
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation for provider name', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('Play.ht');
    });

    it('should resolve Finnish translation for provider name', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('Play.ht');
    });

    it('should resolve Swedish translation for provider name', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'sv');

      expect(value).toBe('Play.ht');
    });

    it('should resolve feature translations', () => {
      const value = capabilities.resolveI18nKey('features.streaming', 'en');

      expect(value).toBeTruthy();
      expect(value).toContain('streaming');
    });

    it('should resolve model descriptions', () => {
      const value = capabilities.resolveI18nKey('models.Play3-0-mini.description', 'en');

      expect(value).toBeTruthy();
      expect(value.toLowerCase()).toContain('fast');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });

    it('should fallback to English for unsupported language', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'xx');

      expect(value).toBe('Play.ht');
    });
  });
});
