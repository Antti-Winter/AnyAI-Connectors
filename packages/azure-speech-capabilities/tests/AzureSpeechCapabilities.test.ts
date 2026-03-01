/**
 * AzureSpeechCapabilities Tests
 * Tests the Azure Speech Services capabilities metadata loading and methods
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AzureSpeechCapabilities } from '../src/AzureSpeechCapabilities.js';

describe('AzureSpeechCapabilities', () => {
  let capabilities: AzureSpeechCapabilities;

  beforeEach(() => {
    capabilities = new AzureSpeechCapabilities();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('Azure Speech Services');
    });

    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('getManifest', () => {
    it('should return manifest data', () => {
      const manifest = capabilities.getManifest();

      expect(manifest).toBeDefined();
      expect(manifest.provider.name).toBe('Azure Speech Services');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.provider.apiVersion).toBe('v1');
      expect(manifest.modalities).toContain('audio');
      expect(manifest.modalities).toContain('tts');
      expect(manifest.modalities).toContain('stt');
      expect(manifest.modalities).toContain('transcription');
      expect(manifest.supportedLanguages).toContain('en');
      expect(manifest.supportedLanguages).toContain('fi');
      expect(manifest.supportedLanguages).toContain('sv');
      expect(manifest.supportedLanguages).toContain('auto');
    });

    it('should have metadata with homepage and documentation', () => {
      const manifest = capabilities.getManifest();

      expect(manifest.metadata).toBeDefined();
      expect(manifest.metadata.homepage).toContain('azure.microsoft.com');
      expect(manifest.metadata.documentation).toContain('learn.microsoft.com');
      expect(manifest.metadata.autoUpdateEnabled).toBe(true);
    });
  });

  describe('getModels', () => {
    it('should return models data', () => {
      const models = capabilities.getModels();

      expect(models).toBeDefined();
      expect(models.models).toBeDefined();
      expect(Array.isArray(models.models)).toBe(true);
      expect(models.models.length).toBe(4);
    });

    it('should include Neural TTS model', () => {
      const models = capabilities.getModels();
      const neuralTTS = models.models.find((m) => m.id === 'neural-tts');

      expect(neuralTTS).toBeDefined();
      expect(neuralTTS?.name).toBe('Neural Text-to-Speech');
      expect(neuralTTS?.capabilities?.streaming).toBe(true);
      expect(neuralTTS?.capabilities?.ssml).toBe(true);
      expect(neuralTTS?.capabilities?.multilingualSupport).toBe(true);
      expect(neuralTTS?.capabilities?.voiceCloning).toBe(false);
    });

    it('should include Custom Neural TTS model', () => {
      const models = capabilities.getModels();
      const customNeural = models.models.find((m) => m.id === 'custom-neural-tts');

      expect(customNeural).toBeDefined();
      expect(customNeural?.name).toBe('Custom Neural Voice');
      expect(customNeural?.capabilities?.streaming).toBe(true);
      expect(customNeural?.capabilities?.voiceCloning).toBe(true);
      expect(customNeural?.capabilities?.brandVoice).toBe(true);
    });

    it('should include Standard STT model', () => {
      const models = capabilities.getModels();
      const standardSTT = models.models.find((m) => m.id === 'standard-stt');

      expect(standardSTT).toBeDefined();
      expect(standardSTT?.name).toBe('Standard Speech-to-Text');
      expect(standardSTT?.capabilities?.streaming).toBe(true);
      expect(standardSTT?.capabilities?.realTimeTranscription).toBe(true);
      expect(standardSTT?.capabilities?.speakerDiarization).toBe(false);
    });

    it('should include Custom STT model', () => {
      const models = capabilities.getModels();
      const customSTT = models.models.find((m) => m.id === 'custom-stt');

      expect(customSTT).toBeDefined();
      expect(customSTT?.name).toBe('Custom Speech-to-Text');
      expect(customSTT?.capabilities?.streaming).toBe(true);
      expect(customSTT?.capabilities?.realTimeTranscription).toBe(true);
      expect(customSTT?.capabilities?.speakerDiarization).toBe(true);
      expect(customSTT?.capabilities?.customModel).toBe(true);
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

    it('should have Free tier', () => {
      const pricing = capabilities.getPricing();
      const features = pricing.features as
        | Record<string, Record<string, unknown>[] | Record<string, unknown>>
        | undefined;
      const tiers = features?.['tiers'] as Array<Record<string, unknown>> | undefined;
      const freeTier = tiers?.find((t: Record<string, unknown>) => t['name'] === 'Free');

      expect(freeTier).toBeDefined();
      expect(freeTier?.['monthlyPrice']).toBe(0);
      expect(freeTier?.['features']).toBeDefined();
      expect((freeTier?.['features'] as Record<string, unknown>)?.['neuralTTS']).toContain('5M');
      expect((freeTier?.['features'] as Record<string, unknown>)?.['standardSTT']).toContain(
        '5 audio hours'
      );
      expect((freeTier?.['features'] as Record<string, unknown>)?.['customNeuralVoice']).toBe(
        false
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

    it('should have custom neural voice training pricing', () => {
      const pricing = capabilities.getPricing();
      const features = pricing.features as
        | Record<string, Record<string, Record<string, unknown>>>
        | undefined;

      expect(features?.['customNeuralVoiceTraining']).toBeDefined();
      expect(features?.['customNeuralVoiceTraining']?.['lite']).toBeDefined();
      expect(features?.['customNeuralVoiceTraining']?.['pro']).toBeDefined();
      expect(features?.['customNeuralVoiceTraining']?.['lite']?.['audioRequired']).toBe(
        '30-60 minutes'
      );
      expect(features?.['customNeuralVoiceTraining']?.['pro']?.['audioRequired']).toBe(
        '300-2000 minutes'
      );
    });

    it('should have pricing for all models', () => {
      const pricing = capabilities.getPricing();

      expect(pricing.models['neural-tts']).toBeDefined();
      expect(pricing.models['custom-neural-tts']).toBeDefined();
      expect(pricing.models['standard-stt']).toBeDefined();
      expect(pricing.models['custom-stt']).toBeDefined();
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
      expect(features.realTimeTranscription).toBeDefined();
      expect(features.speakerDiarization).toBeDefined();
    });

    it('should indicate streaming is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.streaming.supported).toBe(true);
      expect(features.streaming.description).toContain('TTS');
      expect(features.streaming.description).toContain('STT');
    });

    it('should indicate voice cloning is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.voiceCloning.supported).toBe(true);
      expect(features.voiceCloning.description).toContain('custom neural');
    });

    it('should indicate SSML is supported', () => {
      const features = capabilities.getFeatures();

      expect(features.ssml.supported).toBe(true);
      expect(features.ssml.description).toContain('SSML');
    });

    it('should indicate all TTS features are supported', () => {
      const features = capabilities.getFeatures();

      expect(features.emotionControl.supported).toBe(true);
      expect(features.customPronunciation.supported).toBe(true);
      expect(features.audioFormats.supported).toBe(true);
      expect(features.neuralVoices.supported).toBe(true);
    });

    it('should indicate all STT features are supported', () => {
      const features = capabilities.getFeatures();

      expect(features.realTimeTranscription.supported).toBe(true);
      expect(features.batchTranscription.supported).toBe(true);
      expect(features.speakerDiarization.supported).toBe(true);
      expect(features.punctuationAndCapitalization.supported).toBe(true);
      expect(features.profanityFilter.supported).toBe(true);
      expect(features.languageIdentification.supported).toBe(true);
      expect(features.customModels.supported).toBe(true);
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
      expect(capabilities.hasFeature('streaming')).toBe(true);
      expect(capabilities.hasFeature('voiceCloning')).toBe(true);
      expect(capabilities.hasFeature('ssml')).toBe(true);
      expect(capabilities.hasFeature('emotionControl')).toBe(true);
    });

    it('should return true for supported STT features', () => {
      expect(capabilities.hasFeature('realTimeTranscription')).toBe(true);
      expect(capabilities.hasFeature('batchTranscription')).toBe(true);
      expect(capabilities.hasFeature('speakerDiarization')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('nonexistent')).toBe(false);
      expect(capabilities.hasFeature('videoGeneration')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return neural TTS model by ID', () => {
      const model = capabilities.getModel('neural-tts');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Neural Text-to-Speech');
    });

    it('should return custom neural TTS model by ID', () => {
      const model = capabilities.getModel('custom-neural-tts');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Custom Neural Voice');
    });

    it('should return standard STT model by ID', () => {
      const model = capabilities.getModel('standard-stt');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Standard Speech-to-Text');
    });

    it('should return custom STT model by ID', () => {
      const model = capabilities.getModel('custom-stt');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Custom Speech-to-Text');
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');

      expect(model).toBeUndefined();
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return description in English', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Azure Speech Services');
      expect(description).toContain('1.0.0');
      expect(description).toContain('v1');
      expect(description).toContain('Key Features');
      expect(description).toContain('Available Models');
    });

    it('should include all models in description', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description).toContain('Neural Text-to-Speech');
      expect(description).toContain('Custom Neural Voice');
      expect(description).toContain('Standard Speech-to-Text');
      expect(description).toContain('Custom Speech-to-Text');
    });

    it('should include key features in description', () => {
      const description = capabilities.getAIReadableDescription('en');

      expect(description.toLowerCase()).toContain('streaming');
      expect(description.toLowerCase()).toContain('neural');
      expect(description.toLowerCase()).toContain('ssml');
      expect(description).toContain('100+');
    });

    it('should return description in Finnish', () => {
      const description = capabilities.getAIReadableDescription('fi');

      expect(description).toContain('Azure Speech Services');
      expect(description).toBeTruthy();
    });

    it('should default to English if language not specified', () => {
      const description = capabilities.getAIReadableDescription();

      expect(description).toContain('Azure Speech Services');
      expect(description).toContain('Key Features');
    });
  });

  describe('estimateTTSCost', () => {
    it('should calculate cost for neural TTS', () => {
      const characters = 1_000_000;
      const cost = capabilities.estimateTTSCost('neural-tts', characters);

      // 1M characters * $15 per 1M = $15
      expect(cost).toBeCloseTo(15.0, 2);
    });

    it('should calculate cost for small TTS requests', () => {
      const characters = 100_000;
      const cost = capabilities.estimateTTSCost('neural-tts', characters);

      // 100K characters * $15 per 1M = $1.50
      expect(cost).toBeCloseTo(1.5, 2);
    });

    it('should calculate cost for custom neural TTS', () => {
      const characters = 10_000;
      const cost = capabilities.estimateTTSCost('custom-neural-tts', characters);

      // 1 request * $6 per 1000 requests = $0.006
      expect(cost).toBeCloseTo(0.006, 3);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateTTSCost('non-existent-model', 1000);
      }).toThrow();
    });
  });

  describe('estimateSTTCost', () => {
    it('should calculate cost for standard STT', () => {
      const audioHours = 10;
      const cost = capabilities.estimateSTTCost('standard-stt', audioHours);

      // 10 hours * $1 per hour = $10
      expect(cost).toBeCloseTo(10.0, 2);
    });

    it('should calculate cost for custom STT', () => {
      const audioHours = 5;
      const cost = capabilities.estimateSTTCost('custom-stt', audioHours);

      // 5 hours * $1.40 per hour = $7.00
      expect(cost).toBeCloseTo(7.0, 2);
    });

    it('should calculate cost for fractional hours', () => {
      const audioHours = 0.5;
      const cost = capabilities.estimateSTTCost('standard-stt', audioHours);

      // 0.5 hours * $1 per hour = $0.50
      expect(cost).toBeCloseTo(0.5, 2);
    });

    it('should throw error for non-existent model', () => {
      expect(() => {
        capabilities.estimateSTTCost('non-existent-model', 1.0);
      }).toThrow();
    });
  });

  describe('compareTo', () => {
    it('should compare capabilities with another provider', () => {
      const otherCapabilities = new AzureSpeechCapabilities();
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
      const otherCapabilities = new AzureSpeechCapabilities();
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

      // Azure maintains backwards compatibility
      expect(status.hasDeprecated).toBe(false);
      expect(status.deprecatedModels.length).toBe(0);
    });
  });

  describe('getRecommendedTTSModel', () => {
    it('should recommend custom neural TTS when requiring custom voice', () => {
      const modelId = capabilities.getRecommendedTTSModel({ requiresCustomVoice: true });

      expect(modelId).toBe('custom-neural-tts');
    });

    it('should recommend neural TTS by default', () => {
      const modelId = capabilities.getRecommendedTTSModel({});

      expect(modelId).toBe('neural-tts');
    });

    it('should recommend neural TTS when prioritizing cost', () => {
      const modelId = capabilities.getRecommendedTTSModel({ prioritizeCost: true });

      expect(modelId).toBe('neural-tts');
    });
  });

  describe('getRecommendedSTTModel', () => {
    it('should recommend custom STT when requiring custom model', () => {
      const modelId = capabilities.getRecommendedSTTModel({ requiresCustomModel: true });

      expect(modelId).toBe('custom-stt');
    });

    it('should recommend custom STT when requiring speaker diarization', () => {
      const modelId = capabilities.getRecommendedSTTModel({ requiresSpeakerDiarization: true });

      expect(modelId).toBe('custom-stt');
    });

    it('should recommend custom STT when requiring domain vocabulary', () => {
      const modelId = capabilities.getRecommendedSTTModel({
        requiresDomainSpecificVocabulary: true,
      });

      expect(modelId).toBe('custom-stt');
    });

    it('should recommend standard STT by default', () => {
      const modelId = capabilities.getRecommendedSTTModel({});

      expect(modelId).toBe('standard-stt');
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve English translation for provider name', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'en');

      expect(value).toBe('Azure Speech Services');
    });

    it('should resolve Finnish translation for provider name', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'fi');

      expect(value).toBe('Azure Speech Services');
    });

    it('should resolve Swedish translation for provider name', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'sv');

      expect(value).toBe('Azure Speech Services');
    });

    it('should resolve feature translations', () => {
      const value = capabilities.resolveI18nKey('features.streaming', 'en');

      expect(value).toBeTruthy();
      expect(value).toContain('streaming');
    });

    it('should resolve model descriptions', () => {
      const value = capabilities.resolveI18nKey('models.neural-tts.description', 'en');

      expect(value).toBeTruthy();
      expect(value.toLowerCase()).toContain('neural');
    });

    it('should return key if translation not found', () => {
      const value = capabilities.resolveI18nKey('nonexistent.key', 'en');

      expect(value).toBe('nonexistent.key');
    });

    it('should fallback to English for unsupported language', () => {
      const value = capabilities.resolveI18nKey('provider.name', 'xx');

      expect(value).toBe('Azure Speech Services');
    });
  });
});
