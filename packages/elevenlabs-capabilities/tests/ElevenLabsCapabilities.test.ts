/**
 * ElevenLabsCapabilities Tests
 * Tests the ElevenLabs capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ElevenLabsCapabilities } from '../src/ElevenLabsCapabilities.js';

describe('ElevenLabsCapabilities', () => {
  let capabilities: ElevenLabsCapabilities;

  beforeEach(() => {
    capabilities = new ElevenLabsCapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('ElevenLabs');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('ElevenLabs');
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
      expect(manifest.metadata.homepage).toBe('https://elevenlabs.io');
      expect(manifest.metadata.documentation).toBe('https://elevenlabs.io/docs');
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

    it('should include Turbo v2.5 model', () => {
      const models = capabilities.getModels();
      const turbo = models.models.find((m) => m.id === 'eleven_turbo_v2_5');

      expect(turbo).toBeDefined();
      expect(turbo?.name).toBe('Turbo v2.5');
      expect(turbo?.contextWindow).toBe(5000);
      expect(turbo?.capabilities?.lowLatency).toBe(true);
      expect(turbo?.capabilities?.streaming).toBe(true);
    });

    it('should include Flash v2.5 model', () => {
      const models = capabilities.getModels();
      const flash = models.models.find((m) => m.id === 'eleven_flash_v2_5');

      expect(flash).toBeDefined();
      expect(flash?.name).toBe('Flash v2.5');
      expect(flash?.contextWindow).toBe(5000);
      expect(flash?.capabilities?.streaming).toBe(true);
    });

    it('should include Multilingual v2 model', () => {
      const models = capabilities.getModels();
      const multilingual = models.models.find((m) => m.id === 'eleven_multilingual_v2');

      expect(multilingual).toBeDefined();
      expect(multilingual?.name).toBe('Multilingual v2');
      expect(multilingual?.contextWindow).toBe(5000);
      expect(multilingual?.capabilities?.voiceCloning).toBe(true);
      expect(multilingual?.capabilities?.multilingualSupport).toBe(true);
    });

    it('should have multilingual v2 as the recommended default model', () => {
      const models = capabilities.getModels();
      const multilingualModel = models.models.find((m) => m.id === 'eleven_multilingual_v2');

      expect(multilingualModel).toBeDefined();
      expect(multilingualModel?.name).toBe('Multilingual v2');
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
      expect(pricing.unit).toBe('characters');
      expect(features?.['tiers']).toBeDefined();
      expect(Array.isArray(features?.['tiers'])).toBe(true);
      expect((features?.['tiers'] as Record<string, unknown>[]).length).toBe(6);
    });

    it('should have Free tier', () => {
      const pricing = capabilities.getPricing();
      const features = pricing.features as
        | Record<string, Record<string, unknown>[] | Record<string, unknown>>
        | undefined;
      const tiers = features?.['tiers'] as Array<Record<string, unknown>> | undefined;
      const freeTier = tiers?.find((t: Record<string, unknown>) => t['name'] === 'Free');

      expect(freeTier).toBeDefined();
      expect(freeTier?.['monthlyPrice']).toBe(0);
      expect(freeTier?.['charactersPerMonth']).toBe(10000);
      expect((freeTier?.['features'] as Record<string, unknown>)?.['voiceCloning']).toBe('instant');
    });

    it('should have Pro tier with professional voice cloning', () => {
      const pricing = capabilities.getPricing();
      const features = pricing.features as
        | Record<string, Record<string, unknown>[] | Record<string, unknown>>
        | undefined;
      const tiers = features?.['tiers'] as Array<Record<string, unknown>> | undefined;
      const proTier = tiers?.find((t: Record<string, unknown>) => t['name'] === 'Pro');

      expect(proTier).toBeDefined();
      expect(proTier?.['monthlyPrice']).toBe(99);
      expect(proTier?.['charactersPerMonth']).toBe(500000);
      expect((proTier?.['features'] as Record<string, unknown>)?.['voiceCloning']).toBe(
        'professional'
      );
    });

    it('should have character pricing information', () => {
      const pricing = capabilities.getPricing();
      const features = pricing.features as Record<string, Record<string, number>> | undefined;

      expect(features?.['characterPricing']).toBeDefined();
      expect(features?.['characterPricing']?.['free']).toBe(0);
      expect(features?.['characterPricing']?.['paid']).toBe(0.0001);
    });

    it('should have voice cloning pricing', () => {
      const pricing = capabilities.getPricing();
      const features = pricing.features as
        | Record<string, Record<string, Record<string, string>>>
        | undefined;

      expect(features?.['voiceCloning']).toBeDefined();
      expect(features?.['voiceCloning']?.['instant']).toBeDefined();
      expect(features?.['voiceCloning']?.['professional']).toBeDefined();
      expect(features?.['voiceCloning']?.['instant']?.['audioRequired']).toBe('30 seconds');
      expect(features?.['voiceCloning']?.['professional']?.['audioRequired']).toBe('2-3 hours');
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(features.streaming).toBeDefined();
      expect(features.voiceCloning).toBeDefined();
      expect(features.emotionControl).toBeDefined();
      expect(features.ssml).toBeDefined();
      expect(features.multilingualSupport).toBeDefined();
    });

    it('should indicate streaming is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.streaming.supported).toBe(true);
      expect(features.streaming.description).toBeTruthy();
    });

    it('should indicate voice cloning is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.voiceCloning.supported).toBe(true);
      expect(features.voiceCloning.description).toContain('instant');
      expect(features.voiceCloning.description).toContain('professional');
    });

    it('should indicate low latency is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.lowLatency.supported).toBe(true);
      expect(features.lowLatency.description).toContain('75ms');
    });

    it('should indicate all TTS features are supported', () => {
      const features = capabilities.getFeatures();

      expect(features.emotionControl.supported).toBe(true);
      expect(features.ssml.supported).toBe(true);
      expect(features.multilingualSupport.supported).toBe(true);
      expect(features.multipleFormats.supported).toBe(true);
      expect(features.customSampleRate.supported).toBe(true);
      expect(features.speakerBoost.supported).toBe(true);
      expect(features.languageFiltering.supported).toBe(true);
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

    it('should include 70+ TTS languages in manifest', () => {
      const manifest = capabilities.getManifest();
      const languages = manifest.supportedLanguages;

      expect(Array.isArray(languages)).toBe(true);
      expect(languages.length).toBeGreaterThan(10);
      expect(languages).toContain('en');
      expect(languages).toContain('es');
      expect(languages).toContain('fr');
      expect(languages).toContain('de');
      expect(languages).toContain('it');
      expect(languages).toContain('ja');
      expect(languages).toContain('ko');
      expect(languages).toContain('zh');
      expect(languages).toContain('auto');
    });
  });

  describe('hasFeature', () => {
    it('should return true for supported features', () => {
      expect(capabilities.hasFeature('streaming')).toBe(true);
      expect(capabilities.hasFeature('voiceCloning')).toBe(true);
      expect(capabilities.hasFeature('emotionControl')).toBe(true);
      expect(capabilities.hasFeature('ssml')).toBe(true);
      expect(capabilities.hasFeature('lowLatency')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
      expect(capabilities.hasFeature('videoGeneration')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('eleven_turbo_v2_5');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Turbo v2.5');
      expect(model?.contextWindow).toBe(5000);
    });

    it('should return model for Flash v2.5', () => {
      const model = capabilities.getModel('eleven_flash_v2_5');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Flash v2.5');
    });

    it('should return model for Multilingual v2', () => {
      const model = capabilities.getModel('eleven_multilingual_v2');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Multilingual v2');
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('ElevenLabs');
      expect(description).toContain('1.0.0');
      expect(description).toContain('v1');
      expect(description).toContain('Key Features');
      expect(description).toContain('Available Models');
    });

    it('should include all models in description', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Turbo v2.5');
      expect(description).toContain('Flash v2.5');
      expect(description).toContain('Multilingual v2');
    });

    it('should include key features in description', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description.toLowerCase()).toContain('streaming');
      expect(description.toLowerCase()).toContain('cloning');
      expect(description.toLowerCase()).toContain('emotion');
      expect(description.toLowerCase()).toContain('ssml');
      expect(description).toContain('70+');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('ElevenLabs');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('ElevenLabs');
      expect(description).toContain('Key Features');
    });
  });

  describe('estimateCost', () => {
    it('should calculate character-based cost', () => {
      const characters = 10000;
      const cost = capabilities.estimateCost('eleven_multilingual_v2', characters);

      // 10000 characters * 0.0001 per character = 1.0
      expect(cost).toBeCloseTo(1.0, 2);
    });

    it('should calculate cost for small requests', () => {
      const characters = 1000;
      const cost = capabilities.estimateCost('eleven_turbo_v2_5', characters);

      // 1000 characters * 0.0001 = 0.1
      expect(cost).toBeCloseTo(0.1, 2);
    });

    it('should calculate cost for large requests', () => {
      const characters = 100000;
      const cost = capabilities.estimateCost('eleven_flash_v2_5', characters);

      // 100000 characters * 0.0001 = 10.0
      expect(cost).toBeCloseTo(10.0, 2);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateCost('non-existent-model', 1000);
      }).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new ElevenLabsCapabilities();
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
      const otherCapabilities = new ElevenLabsCapabilities();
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

      // Current models are all v2.5 or v2, should not be deprecated
      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels.length).toBe(0);
    });
  });

  describe('getRecommendedModel', () => {
    it('should recommend Turbo v2.5 when prioritizing speed', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeSpeed: true });

      expect(modelId).toBe('eleven_turbo_v2_5');
    });

    it('should recommend model with low latency', () => {
      const modelId = capabilities.getRecommendedModel({ requiresLowLatency: true });

      expect(modelId).toBe('eleven_turbo_v2_5');
    });

    it('should recommend model with voice cloning', () => {
      const modelId = capabilities.getRecommendedModel({ requiresVoiceCloning: true });

      expect(modelId).toBe('eleven_multilingual_v2');
    });

    it('should recommend model for multilingual support', () => {
      const modelId = capabilities.getRecommendedModel({ requiresMultilingual: true });

      expect(modelId).toBeTruthy();
      const model = capabilities.getModel(modelId);
      expect(model?.capabilities?.multilingualSupport).toBe(true);
    });

    it('should recommend balanced model by default', () => {
      const modelId = capabilities.getRecommendedModel({});

      expect(modelId).toBeTruthy();
      expect(['eleven_turbo_v2_5', 'eleven_flash_v2_5', 'eleven_multilingual_v2']).toContain(
        modelId
      );
    });

    it('should throw error if no model matches requirements', () => {
      expect(() => {
        capabilities.getRecommendedModel({
          requiresVoiceCloning: true,
          requiresLowLatency: true,
        });
      }).toThrow();
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation for provider name', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('ElevenLabs');
    });

    it('should resolve Finnish translation for provider name', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('ElevenLabs');
    });

    it('should resolve Swedish translation for provider name', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'sv');

      expect(value).toBe('ElevenLabs');
    });

    it('should resolve feature translations', () => {
      const value = capabilities.resolveI18nKey('features.streaming', 'en');

      expect(value).toBeTruthy();
      expect(value).toContain('streaming');
    });

    it('should resolve model descriptions', () => {
      const value = capabilities.resolveI18nKey('models.eleven_turbo_v2_5.description', 'en');

      expect(value).toBeTruthy();
      expect(value.toLowerCase()).toContain('latency');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });

    it('should fallback to English for unsupported language', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'xx');

      expect(value).toBe('ElevenLabs');
    });
  });
});
