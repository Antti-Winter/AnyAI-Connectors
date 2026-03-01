/**
 * OpenAITTSCapabilities Tests
 * Tests the OpenAI TTS capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { OpenAITTSCapabilities } from '../src/OpenAITTSCapabilities.js';

describe('OpenAITTSCapabilities', () => {
  let capabilities: OpenAITTSCapabilities;

  beforeEach(() => {
    capabilities = new OpenAITTSCapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('OpenAI TTS');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('OpenAI TTS');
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
      expect(manifest.metadata.homepage).toBe('https://openai.com');
      expect(manifest.metadata.documentation).toBe(
        'https://platform.openai.com/docs/guides/text-to-speech'
      );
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

    it('should include tts-1 model', () => {
      const models = capabilities.getModels();
      const tts1 = models.models.find((m) => m.id === 'tts-1');

      expect(tts1).toBeDefined();
      expect(tts1?.name).toBe('TTS-1');
      expect(tts1?.contextWindow).toBe(4096);
      expect(tts1?.capabilities?.lowLatency).toBe(true);
      expect(tts1?.capabilities?.speedControl).toBe(true);
      expect(tts1?.capabilities?.emotionControl).toBe(false);
    });

    it('should include tts-1-hd model', () => {
      const models = capabilities.getModels();
      const tts1hd = models.models.find((m) => m.id === 'tts-1-hd');

      expect(tts1hd).toBeDefined();
      expect(tts1hd?.name).toBe('TTS-1-HD');
      expect(tts1hd?.contextWindow).toBe(4096);
      expect(tts1hd?.capabilities?.speedControl).toBe(true);
      expect(tts1hd?.capabilities?.lowLatency).toBe(false);
    });

    it('should include gpt-4o-mini-tts model', () => {
      const models = capabilities.getModels();
      const gpt4omini = models.models.find((m) => m.id === 'gpt-4o-mini-tts');

      expect(gpt4omini).toBeDefined();
      expect(gpt4omini?.name).toBe('GPT-4o Mini TTS');
      expect(gpt4omini?.contextWindow).toBe(4096);
      expect(gpt4omini?.capabilities?.emotionControl).toBe(true);
      expect(gpt4omini?.capabilities?.multilingualSupport).toBe(true);
    });

    it('should have tts-1 as the default speed-optimized model', () => {
      const models = capabilities.getModels();
      const tts1Model = models.models.find((m) => m.id === 'tts-1');

      expect(tts1Model).toBeDefined();
      expect(tts1Model?.capabilities?.lowLatency).toBe(true);
    });
  });

  describe('getPricing', () => {
    it('should return pricing data', () => {
      const pricing = capabilities.getPricing();

      expect(pricing).toBeDefined();
      expect(pricing.currency).toBe('USD');
      expect(pricing.unit).toBe('1K characters');
      expect(pricing.models).toBeDefined();
    });

    it('should have pricing for tts-1 model', () => {
      const pricing = capabilities.getPricing();
      const models = pricing.models as Record<string, Record<string, unknown>> | undefined;

      expect(models?.['tts-1']).toBeDefined();
      expect(models?.['tts-1']?.['input']).toBe(0);
      expect(models?.['tts-1']?.['output']).toBe(0.015);
      expect(models?.['tts-1']?.['description']).toBe('Standard quality model optimized for speed');
    });

    it('should have pricing for tts-1-hd model', () => {
      const pricing = capabilities.getPricing();
      const models = pricing.models as Record<string, Record<string, unknown>> | undefined;

      expect(models?.['tts-1-hd']).toBeDefined();
      expect(models?.['tts-1-hd']?.['input']).toBe(0);
      expect(models?.['tts-1-hd']?.['output']).toBe(0.03);
      expect(models?.['tts-1-hd']?.['description']).toBe('High-definition quality model');
    });

    it('should have pricing for gpt-4o-mini-tts model', () => {
      const pricing = capabilities.getPricing();
      const models = pricing.models as Record<string, Record<string, unknown>> | undefined;

      expect(models?.['gpt-4o-mini-tts']).toBeDefined();
      expect(models?.['gpt-4o-mini-tts']?.['input']).toBe(0);
      expect(models?.['gpt-4o-mini-tts']?.['output']).toBe(0.02);
      expect(models?.['gpt-4o-mini-tts']?.['description']).toBe(
        'Advanced model with emotion control'
      );
    });

    it('should have voice options feature', () => {
      const pricing = capabilities.getPricing();
      const features = pricing.features as Record<string, Record<string, unknown>> | undefined;

      expect(features?.['voiceOptions']).toBeDefined();
      expect(features?.['voiceOptions']?.['count']).toBe(6);
      expect(Array.isArray(features?.['voiceOptions']?.['voices'])).toBe(true);
      expect((features?.['voiceOptions']?.['voices'] as string[]).length).toBe(6);
    });

    it('should have speed control feature', () => {
      const pricing = capabilities.getPricing();
      const features = pricing.features as Record<string, Record<string, unknown>> | undefined;

      expect(features?.['speedControl']).toBeDefined();
      expect(features?.['speedControl']?.['enabled']).toBe(true);
      expect(features?.['speedControl']?.['range']).toBe('0.25 - 4.0');
    });

    it('should have emotion control feature', () => {
      const pricing = capabilities.getPricing();
      const features = pricing.features as Record<string, Record<string, unknown>> | undefined;

      expect(features?.['emotionControl']).toBeDefined();
      expect(features?.['emotionControl']?.['enabled']).toBe(true);
      expect(Array.isArray(features?.['emotionControl']?.['models'])).toBe(true);
      expect(features?.['emotionControl']?.['models'] as string[]).toContain('gpt-4o-mini-tts');
    });
  });

  describe('getFeatures', () => {
    it('should return features data', () => {
      const features = capabilities.getFeatures();

      expect(features).toBeDefined();
      expect(features.speedControl).toBeDefined();
      expect(features.emotionControl).toBeDefined();
      expect(features.voiceSelection).toBeDefined();
      expect(features.audioFormats).toBeDefined();
      expect(features.multilingualSupport).toBeDefined();
    });

    it('should indicate speed control is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.speedControl.supported).toBe(true);
      expect(features.speedControl.description).toContain('0.25x - 4.0x');
      expect(features.speedControl.min).toBe(0.25);
      expect(features.speedControl.max).toBe(4.0);
      expect(features.speedControl.default).toBe(1.0);
    });

    it('should indicate emotion control is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.emotionControl.supported).toBe(true);
      expect(features.emotionControl.description).toContain('gpt-4o-mini-tts');
      expect(Array.isArray(features.emotionControl.models)).toBe(true);
      expect(features.emotionControl.models).toContain('gpt-4o-mini-tts');
      expect(Array.isArray(features.emotionControl.tags)).toBe(true);
      expect(features.emotionControl.tags.length).toBeGreaterThan(0);
    });

    it('should indicate voice selection is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.voiceSelection.supported).toBe(true);
      expect(features.voiceSelection.count).toBe(6);
      expect(Array.isArray(features.voiceSelection.voices)).toBe(true);
      expect(features.voiceSelection.voices.length).toBe(6);
    });

    it('should have all 6 voices with metadata', () => {
      const features = capabilities.getFeatures();
      const voices = features.voiceSelection.voices as Array<Record<string, unknown>>;

      const voiceIds = voices.map((v) => v['id']);
      expect(voiceIds).toContain('alloy');
      expect(voiceIds).toContain('echo');
      expect(voiceIds).toContain('fable');
      expect(voiceIds).toContain('onyx');
      expect(voiceIds).toContain('nova');
      expect(voiceIds).toContain('shimmer');

      voices.forEach((voice) => {
        expect(voice['id']).toBeDefined();
        expect(voice['name']).toBeDefined();
        expect(voice['gender']).toBeDefined();
        expect(voice['description']).toBeDefined();
      });
    });

    it('should indicate audio formats are supported', () => {
      const features = capabilities.getFeatures();

      expect(features.audioFormats.supported).toBe(true);
      expect(Array.isArray(features.audioFormats.formats)).toBe(true);
      expect(features.audioFormats.formats.length).toBe(6);
      expect(features.audioFormats.formats).toContain('mp3');
      expect(features.audioFormats.formats).toContain('opus');
      expect(features.audioFormats.formats).toContain('aac');
      expect(features.audioFormats.formats).toContain('flac');
      expect(features.audioFormats.formats).toContain('wav');
      expect(features.audioFormats.formats).toContain('pcm');
      expect(features.audioFormats.defaultFormat).toBe('mp3');
    });

    it('should indicate multilingual support', () => {
      const features = capabilities.getFeatures();

      expect(features.multilingualSupport.supported).toBe(true);
      expect(features.multilingualSupport.description).toContain('15+');
      expect(Array.isArray(features.multilingualSupport.languages)).toBe(true);
      expect(features.multilingualSupport.languages.length).toBeGreaterThan(10);
    });

    it('should indicate model variants are supported', () => {
      const features = capabilities.getFeatures();

      expect(features.modelVariants.supported).toBe(true);
      expect(Array.isArray(features.modelVariants.models)).toBe(true);
      expect(features.modelVariants.models.length).toBe(3);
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

    it('should include 15+ TTS languages in manifest', () => {
      const manifest = capabilities.getManifest();
      const languages = manifest.supportedLanguages;

      expect(Array.isArray(languages)).toBe(true);
      expect(languages.length).toBeGreaterThan(10);
      expect(languages).toContain('en');
      expect(languages).toContain('fi');
      expect(languages).toContain('sv');
      expect(languages).toContain('de');
      expect(languages).toContain('fr');
      expect(languages).toContain('es');
      expect(languages).toContain('auto');
    });
  });

  describe('hasFeature', () => {
    it('should return true for supported features', () => {
      expect(capabilities.hasFeature('speedControl')).toBe(true);
      expect(capabilities.hasFeature('emotionControl')).toBe(true);
      expect(capabilities.hasFeature('voiceSelection')).toBe(true);
      expect(capabilities.hasFeature('audioFormats')).toBe(true);
      expect(capabilities.hasFeature('multilingualSupport')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
      expect(capabilities.hasFeature('voiceCloning')).toBe(false);
      expect(capabilities.hasFeature('videoGeneration')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return model by ID for tts-1', () => {
      const model = capabilities.getModel('tts-1');

      expect(model).toBeDefined();
      expect(model?.name).toBe('TTS-1');
      expect(model?.contextWindow).toBe(4096);
    });

    it('should return model for tts-1-hd', () => {
      const model = capabilities.getModel('tts-1-hd');

      expect(model).toBeDefined();
      expect(model?.name).toBe('TTS-1-HD');
    });

    it('should return model for gpt-4o-mini-tts', () => {
      const model = capabilities.getModel('gpt-4o-mini-tts');

      expect(model).toBeDefined();
      expect(model?.name).toBe('GPT-4o Mini TTS');
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('OpenAI TTS');
      expect(description).toContain('1.0.0');
      expect(description).toContain('v1');
      expect(description).toContain('Key Features');
      expect(description).toContain('Available Models');
    });

    it('should include all models in description', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('TTS-1');
      expect(description).toContain('TTS-1-HD');
      expect(description).toContain('GPT-4o Mini TTS');
    });

    it('should include key features in description', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description.toLowerCase()).toContain('speed');
      expect(description.toLowerCase()).toContain('emotion');
      expect(description.toLowerCase()).toContain('voice');
      expect(description).toContain('6');
    });

    it('should include pricing information in description', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('$0.015');
      expect(description).toContain('$0.03');
      expect(description).toContain('$0.02');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('OpenAI TTS');
      expect(description).toBeTruthy();
    });

    it('should return description in Swedish', () => {
      const description = capabilities.getAIReadableDescription('sv');

      expect(description).toContain('OpenAI TTS');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('OpenAI TTS');
      expect(description).toContain('Key Features');
    });
  });

  describe('estimateCost', () => {
    it('should calculate cost for tts-1 model', () => {
      const characters = 1000;
      const cost = capabilities.estimateCost('tts-1', characters);

      // 1000 characters * 0.015 per 1K characters = 0.015
      expect(cost).toBeCloseTo(0.015, 3);
    });

    it('should calculate cost for tts-1-hd model', () => {
      const characters = 1000;
      const cost = capabilities.estimateCost('tts-1-hd', characters);

      // 1000 characters * 0.030 per 1K characters = 0.030
      expect(cost).toBeCloseTo(0.03, 3);
    });

    it('should calculate cost for gpt-4o-mini-tts model', () => {
      const characters = 1000;
      const cost = capabilities.estimateCost('gpt-4o-mini-tts', characters);

      // 1000 characters * 0.020 per 1K characters = 0.020
      expect(cost).toBeCloseTo(0.02, 3);
    });

    it('should calculate cost for large requests', () => {
      const characters = 100000;
      const cost = capabilities.estimateCost('tts-1', characters);

      // 100000 characters * 0.015 per 1K characters = 1.5
      expect(cost).toBeCloseTo(1.5, 2);
    });

    it('should calculate cost for small requests', () => {
      const characters = 100;
      const cost = capabilities.estimateCost('tts-1-hd', characters);

      // 100 characters * 0.030 per 1K characters = 0.003
      expect(cost).toBeCloseTo(0.003, 3);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateCost('non-existent-model', 1000);
      }).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new OpenAITTSCapabilities();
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
      const otherCapabilities = new OpenAITTSCapabilities();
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

      // Current models are all active, should not be deprecated
      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels.length).toBe(0);
    });
  });

  describe('getRecommendedModel', () => {
    it('should recommend tts-1 when prioritizing speed', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeSpeed: true });

      expect(modelId).toBe('tts-1');
    });

    it('should recommend tts-1-hd when prioritizing quality', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeQuality: true });

      expect(modelId).toBe('tts-1-hd');
    });

    it('should recommend tts-1 when prioritizing cost', () => {
      const modelId = capabilities.getRecommendedModel({ prioritizeCost: true });

      expect(modelId).toBe('tts-1');
    });

    it('should recommend gpt-4o-mini-tts when emotion control required', () => {
      const modelId = capabilities.getRecommendedModel({ requiresEmotionControl: true });

      expect(modelId).toBe('gpt-4o-mini-tts');
    });

    it('should recommend balanced model by default', () => {
      const modelId = capabilities.getRecommendedModel({});

      expect(modelId).toBeTruthy();
      expect(['tts-1', 'tts-1-hd', 'gpt-4o-mini-tts']).toContain(modelId);
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation for provider name', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('OpenAI TTS');
    });

    it('should resolve Finnish translation for provider name', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('OpenAI TTS');
    });

    it('should resolve Swedish translation for provider name', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'sv');

      expect(value).toBe('OpenAI TTS');
    });

    it('should resolve feature translations', () => {
      const value = capabilities.resolveI18nKey('features.speedControl', 'en');

      expect(value).toBeTruthy();
      expect(value.toLowerCase()).toContain('speed');
    });

    it('should resolve model descriptions', () => {
      const value = capabilities.resolveI18nKey('models.tts-1.description', 'en');

      expect(value).toBeTruthy();
      expect(value.toLowerCase()).toContain('speed');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });

    it('should fallback to English for unsupported language', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'xx');

      expect(value).toBe('OpenAI TTS');
    });
  });
});
