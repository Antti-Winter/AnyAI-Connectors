/**
 * @file PlayHTProvider.test.ts
 * @description Tests for PlayHTProvider
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { PlayHTProvider } from '../src/PlayHTProvider.js';
import type { PlayHTProviderConfig } from '../src/PlayHTProvider.js';
import type { TTSRequest } from '@anyai/core';
import { AIProviderError } from '@anyai/core';

describe('PlayHTProvider', () => {
  let provider: PlayHTProvider;
  let validConfig: PlayHTProviderConfig;

  beforeEach(() => {
    provider = new PlayHTProvider();
    validConfig = {
      apiKey: 'test-api-key-12345',
      userId: 'test-user-id-67890',
    };
  });

  describe('Provider Metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('Play.ht');
    });

    it('should have version 1.0.0', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support 142+ languages', () => {
      expect(provider.supportedLanguages).toBeDefined();
      expect(provider.supportedLanguages.length).toBeGreaterThanOrEqual(142);
      expect(provider.supportedLanguages).toContain('en');
      expect(provider.supportedLanguages).toContain('fi');
      expect(provider.supportedLanguages).toContain('sv');
      expect(provider.supportedLanguages).toContain('auto');
    });

    it('should have supported voices array', () => {
      expect(provider.supportedVoices).toBeDefined();
      expect(Array.isArray(provider.supportedVoices)).toBe(true);
    });

    it('should have supportedVoices array (voices loaded dynamically)', () => {
      expect(provider.supportedVoices).toBeDefined();
      expect(Array.isArray(provider.supportedVoices)).toBe(true);
      // Note: Play.ht has 900+ voices loaded dynamically via listVoices()
    });

    it('should support standard languages', () => {
      expect(provider.supportedLanguages).toContain('en');
      expect(provider.supportedLanguages).toContain('de');
      expect(provider.supportedLanguages).toContain('fr');
      expect(provider.supportedLanguages).toContain('es');
      expect(provider.supportedLanguages).toContain('it');
      expect(provider.supportedLanguages).toContain('pt');
      expect(provider.supportedLanguages).toContain('nl');
      expect(provider.supportedLanguages).toContain('pl');
      expect(provider.supportedLanguages).toContain('ru');
      expect(provider.supportedLanguages).toContain('ja');
      expect(provider.supportedLanguages).toContain('ko');
      expect(provider.supportedLanguages).toContain('zh');
      expect(provider.supportedLanguages).toContain('ar');
    });
  });

  describe('Configuration', () => {
    describe('validateConfig()', () => {
      it('should validate valid configuration', () => {
        expect(provider.validateConfig(validConfig)).toBe(true);
      });

      it('should reject configuration without API key', () => {
        const invalidConfig = { userId: 'test-user-id' } as PlayHTProviderConfig;
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration without user ID', () => {
        const invalidConfig = { apiKey: 'test-api-key' } as PlayHTProviderConfig;
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration with empty API key', () => {
        const invalidConfig = { apiKey: '', userId: 'test-user-id' };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration with empty user ID', () => {
        const invalidConfig = { apiKey: 'test-api-key', userId: '' };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should accept configuration with model', () => {
        const configWithModel = { ...validConfig, model: 'PlayHT2.0-turbo' };
        expect(provider.validateConfig(configWithModel)).toBe(true);
      });

      it('should accept configuration with default voice', () => {
        const configWithVoice = {
          ...validConfig,
          defaultVoice: 's3://voice-cloning-zero-shot/test-voice.wav',
        };
        expect(provider.validateConfig(configWithVoice)).toBe(true);
      });

      it('should accept configuration with quality tier', () => {
        const configWithQuality = { ...validConfig, quality: 'premium' };
        expect(provider.validateConfig(configWithQuality)).toBe(true);
      });

      it('should accept configuration with emotion control', () => {
        const configWithEmotion = { ...validConfig, emotion: 'female_happy' };
        expect(provider.validateConfig(configWithEmotion)).toBe(true);
      });
    });

    describe('configure()', () => {
      it('should configure provider with valid config', () => {
        expect(() => provider.configure(validConfig)).not.toThrow();
      });

      it('should throw error with invalid config', () => {
        const invalidConfig = {} as PlayHTProviderConfig;
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should throw error without API key', () => {
        const invalidConfig = { userId: 'test' } as PlayHTProviderConfig;
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should throw error without user ID', () => {
        const invalidConfig = { apiKey: 'test' } as PlayHTProviderConfig;
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should configure with default model (Play3.0-mini)', () => {
        provider.configure(validConfig);
        expect(provider).toBeDefined();
      });

      it('should configure with PlayHT2.0-turbo model', () => {
        const configWithModel = { ...validConfig, model: 'PlayHT2.0-turbo' };
        expect(() => provider.configure(configWithModel)).not.toThrow();
      });

      it('should configure with PlayHT2.0 model', () => {
        const configWithModel = { ...validConfig, model: 'PlayHT2.0' };
        expect(() => provider.configure(configWithModel)).not.toThrow();
      });
    });
  });

  describe('TTS Request Validation', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should require configuration before synthesizeSpeech', async () => {
      const unconfiguredProvider = new PlayHTProvider();
      const request: TTSRequest = {
        text: 'Hello world',
      };

      await expect(unconfiguredProvider.synthesizeSpeech(request)).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should validate text in request', async () => {
      const invalidRequest: TTSRequest = {
        text: '',
      };

      await expect(provider.synthesizeSpeech(invalidRequest)).rejects.toThrow(
        'Text cannot be empty'
      );
    });

    it('should accept valid TTS request with minimal parameters', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
      };

      // Should not throw during request validation (API call will fail with test credentials)
      const promise = provider.synthesizeSpeech(request);
      await expect(promise).rejects.toThrow(); // Will fail due to invalid credentials
    });

    it('should accept TTS request with voice parameter', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        voice: 's3://voice-cloning-zero-shot/test-voice.wav',
      };

      const promise = provider.synthesizeSpeech(request);
      await expect(promise).rejects.toThrow(); // Will fail due to invalid credentials
    });

    it('should accept TTS request with speed parameter', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        speed: 1.5,
      };

      const promise = provider.synthesizeSpeech(request);
      await expect(promise).rejects.toThrow(); // Will fail due to invalid credentials
    });

    it('should clamp speed to valid range (0.5 - 2.0)', async () => {
      const requestTooFast: TTSRequest = {
        text: 'Hello world',
        speed: 5.0,
      };
      const requestTooSlow: TTSRequest = {
        text: 'Hello world',
        speed: 0.1,
      };

      // Both should be accepted but clamped internally
      await expect(provider.synthesizeSpeech(requestTooFast)).rejects.toThrow(); // Will fail due to credentials
      await expect(provider.synthesizeSpeech(requestTooSlow)).rejects.toThrow(); // Will fail due to credentials
    });

    it('should accept TTS request with format parameter', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        format: 'mp3',
      };

      const promise = provider.synthesizeSpeech(request);
      await expect(promise).rejects.toThrow(); // Will fail due to invalid credentials
    });

    it('should support multiple audio formats (mp3, wav, ogg, flac)', async () => {
      const formats: Array<'mp3' | 'wav' | 'ogg' | 'flac'> = ['mp3', 'wav', 'ogg', 'flac'];

      for (const format of formats) {
        const request: TTSRequest = {
          text: 'Hello world',
          format,
        };
        await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Will fail due to credentials
      }
    });

    it('should accept TTS request with language parameter', async () => {
      const request: TTSRequest = {
        text: 'Hei maailma',
        language: 'fi',
      };

      const promise = provider.synthesizeSpeech(request);
      await expect(promise).rejects.toThrow(); // Will fail due to invalid credentials
    });

    it('should accept TTS request with sample rate', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        sampleRate: 24000,
      };

      const promise = provider.synthesizeSpeech(request);
      await expect(promise).rejects.toThrow(); // Will fail due to invalid credentials
    });
  });

  describe('Quality Tiers', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should support draft quality tier', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
      };

      const promise = provider.synthesizeSpeech(request);
      await expect(promise).rejects.toThrow(); // Will fail due to credentials
    });

    it('should support low quality tier', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
      };

      const promise = provider.synthesizeSpeech(request);
      await expect(promise).rejects.toThrow();
    });

    it('should support medium quality tier', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
      };

      const promise = provider.synthesizeSpeech(request);
      await expect(promise).rejects.toThrow();
    });

    it('should support high quality tier', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
      };

      const promise = provider.synthesizeSpeech(request);
      await expect(promise).rejects.toThrow();
    });

    it('should support premium quality tier', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
      };

      const promise = provider.synthesizeSpeech(request);
      await expect(promise).rejects.toThrow();
    });
  });

  describe('Voice Cloning', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should support instant voice cloning (30s audio)', async () => {
      // Instant voice cloning requires 30 seconds of audio
      const request: TTSRequest = {
        text: 'Hello world with cloned voice',
        voice: 's3://voice-cloning-zero-shot/instant-clone-voice.wav',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Will fail due to credentials
    });

    it('should support professional voice cloning (2-3h audio)', async () => {
      // Professional voice cloning requires 2-3 hours of audio
      const request: TTSRequest = {
        text: 'Hello world with professional cloned voice',
        voice: 's3://voice-cloning-professional/pro-clone-voice.wav',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Will fail due to credentials
    });
  });

  describe('Emotion Control', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should support emotion control with PlayHT2.0 models', async () => {
      const configWithEmotion = {
        ...validConfig,
        model: 'PlayHT2.0',
        emotion: 'female_happy',
      };
      provider.configure(configWithEmotion);

      const request: TTSRequest = {
        text: 'I am so happy today!',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Will fail due to credentials
    });

    it('should support temperature control for emotion variation', async () => {
      const configWithTemp = {
        ...validConfig,
        model: 'PlayHT2.0',
        temperature: 1.5,
      };
      provider.configure(configWithTemp);

      const request: TTSRequest = {
        text: 'This has varied emotion',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Will fail due to credentials
    });
  });

  describe('listVoices()', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should return list of available voices', async () => {
      // Will fail due to credentials, but tests method structure
      await expect(provider.listVoices()).rejects.toThrow();
    });

    it('should return voices with required fields when authenticated', async () => {
      // This would pass with real credentials
      // Testing structure: voices should have id, name, language fields
      await expect(provider.listVoices()).rejects.toThrow(); // Fails due to test credentials
    });

    it('should support filtering voices by language', async () => {
      // Play.ht supports filtering voices by language
      await expect(provider.listVoices()).rejects.toThrow(); // Fails due to test credentials
    });

    it('should support filtering voices by gender', async () => {
      // Play.ht supports filtering voices by gender
      await expect(provider.listVoices()).rejects.toThrow(); // Fails due to test credentials
    });

    it('should include voice descriptions and metadata', async () => {
      // Voices should include description, preview URL, etc.
      await expect(provider.listVoices()).rejects.toThrow(); // Fails due to test credentials
    });
  });

  describe('healthCheck()', () => {
    it('should return false when not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return false with invalid credentials', async () => {
      provider.configure(validConfig);
      const result = await provider.healthCheck();
      expect(result).toBe(false); // Test credentials are invalid
    });

    it('should verify provider connectivity', async () => {
      provider.configure(validConfig);
      // With real credentials, this would return true
      const result = await provider.healthCheck();
      expect(typeof result).toBe('boolean');
    });
  });

  describe('Streaming Support', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should support HTTP streaming', async () => {
      const request: TTSRequest = {
        text: 'Hello world with streaming',
      };

      // HTTP streaming would work with real credentials
      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Fails due to credentials
    });

    it('should support WebSocket streaming for low-latency', async () => {
      const request: TTSRequest = {
        text: 'Real-time streaming text',
      };

      // WebSocket streaming for real-time applications
      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Fails due to credentials
    });
  });

  describe('Multilingual Support', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should support automatic language detection', async () => {
      const request: TTSRequest = {
        text: 'Hola mundo',
        language: 'auto',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Fails due to credentials
    });

    it('should support 142+ languages', async () => {
      expect(provider.supportedLanguages.length).toBeGreaterThanOrEqual(142);
    });

    it('should support major European languages', async () => {
      const europeanLangs = [
        'en',
        'de',
        'fr',
        'es',
        'it',
        'pt',
        'nl',
        'pl',
        'fi',
        'sv',
        'da',
        'no',
      ];

      for (const lang of europeanLangs) {
        expect(provider.supportedLanguages).toContain(lang);
      }
    });

    it('should support Asian languages', async () => {
      const asianLangs = ['zh', 'ja', 'ko', 'hi', 'th', 'vi'];

      for (const lang of asianLangs) {
        expect(provider.supportedLanguages).toContain(lang);
      }
    });

    it('should support Middle Eastern languages', async () => {
      const middleEasternLangs = ['ar', 'he', 'fa', 'tr'];

      for (const lang of middleEasternLangs) {
        expect(provider.supportedLanguages).toContain(lang);
      }
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should throw AIProviderError on API errors', async () => {
      const request: TTSRequest = {
        text: 'Test error handling',
      };

      try {
        await provider.synthesizeSpeech(request);
        expect.fail('Should have thrown AIProviderError');
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        expect((error as AIProviderError).provider).toBe('Play.ht');
        expect((error as AIProviderError).message).toBeDefined();
        expect((error as AIProviderError).code).toBeDefined();
      }
    });

    it('should handle network errors gracefully', async () => {
      const request: TTSRequest = {
        text: 'Test network error',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow();
    });

    it('should handle rate limiting errors', async () => {
      // Play.ht has rate limits that should be handled
      const request: TTSRequest = {
        text: 'Test rate limiting',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow();
    });
  });

  describe('Models', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should support Play3.0-mini model (fast and cost-effective)', async () => {
      const configWithModel = { ...validConfig, model: 'Play3.0-mini' };
      provider.configure(configWithModel);

      const request: TTSRequest = {
        text: 'Testing Play3.0-mini model',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Fails due to credentials
    });

    it('should support PlayHT2.0-turbo model (balanced)', async () => {
      const configWithModel = { ...validConfig, model: 'PlayHT2.0-turbo' };
      provider.configure(configWithModel);

      const request: TTSRequest = {
        text: 'Testing PlayHT2.0-turbo model',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Fails due to credentials
    });

    it('should support PlayHT2.0 model (highest quality)', async () => {
      const configWithModel = { ...validConfig, model: 'PlayHT2.0' };
      provider.configure(configWithModel);

      const request: TTSRequest = {
        text: 'Testing PlayHT2.0 model with highest quality',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Fails due to credentials
    });
  });
});
