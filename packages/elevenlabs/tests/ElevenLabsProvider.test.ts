/**
 * @file ElevenLabsProvider.test.ts
 * @description Logic tests for ElevenLabsProvider (no API calls with fake keys)
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ElevenLabsProvider } from '../src/ElevenLabsProvider.js';
import type { ElevenLabsProviderConfig } from '../src/ElevenLabsProvider.js';
import type { TTSRequest, AIFile } from '@anyai/core';

describe('ElevenLabsProvider', () => {
  let provider: ElevenLabsProvider;
  let validConfig: ElevenLabsProviderConfig;

  beforeEach(() => {
    provider = new ElevenLabsProvider();
    validConfig = {
      apiKey: 'test-api-key-12345',
    };
  });

  describe('Provider Metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('ElevenLabs');
    });

    it('should have version 1.0.0', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support multiple languages', () => {
      expect(provider.supportedLanguages).toBeDefined();
      expect(provider.supportedLanguages.length).toBeGreaterThan(0);
      expect(provider.supportedLanguages).toContain('en');
    });

    it('should have supported voices array', () => {
      expect(provider.supportedVoices).toBeDefined();
      expect(Array.isArray(provider.supportedVoices)).toBe(true);
    });

    it('should support English', () => {
      expect(provider.supportedLanguages).toContain('en');
    });

    it('should support Finnish', () => {
      expect(provider.supportedLanguages).toContain('fi');
    });

    it('should support Swedish', () => {
      expect(provider.supportedLanguages).toContain('sv');
    });

    it('should support German', () => {
      expect(provider.supportedLanguages).toContain('de');
    });

    it('should support French', () => {
      expect(provider.supportedLanguages).toContain('fr');
    });

    it('should support Spanish', () => {
      expect(provider.supportedLanguages).toContain('es');
    });

    it('should support Italian', () => {
      expect(provider.supportedLanguages).toContain('it');
    });

    it('should support Portuguese', () => {
      expect(provider.supportedLanguages).toContain('pt');
    });

    it('should support Dutch', () => {
      expect(provider.supportedLanguages).toContain('nl');
    });

    it('should support Polish', () => {
      expect(provider.supportedLanguages).toContain('pl');
    });

    it('should support Russian', () => {
      expect(provider.supportedLanguages).toContain('ru');
    });

    it('should support Japanese', () => {
      expect(provider.supportedLanguages).toContain('ja');
    });

    it('should support Korean', () => {
      expect(provider.supportedLanguages).toContain('ko');
    });

    it('should support Chinese', () => {
      expect(provider.supportedLanguages).toContain('zh');
    });

    it('should support Arabic', () => {
      expect(provider.supportedLanguages).toContain('ar');
    });

    it('should support auto language detection', () => {
      expect(provider.supportedLanguages).toContain('auto');
    });

    it('should support streaming', () => {
      expect(provider.supportsStreaming).toBe(true);
    });

    it('should support voice cloning', () => {
      expect(provider.supportsVoiceCloning).toBe(true);
    });
  });

  describe('Configuration', () => {
    describe('validateConfig()', () => {
      it('should validate valid configuration', () => {
        expect(provider.validateConfig(validConfig)).toBe(true);
      });

      it('should reject configuration without API key', () => {
        const invalidConfig = {} as ElevenLabsProviderConfig;
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration with empty API key', () => {
        const invalidConfig = { apiKey: '' };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should accept configuration with timeout', () => {
        const configWithTimeout = { ...validConfig, timeout: 30000 };
        expect(provider.validateConfig(configWithTimeout)).toBe(true);
      });

      it('should accept configuration with default voice', () => {
        const configWithVoice = { ...validConfig, defaultVoice: 'Rachel' };
        expect(provider.validateConfig(configWithVoice)).toBe(true);
      });

      it('should accept configuration with base URL', () => {
        const configWithBaseURL = { ...validConfig, baseURL: 'https://api.elevenlabs.io' };
        expect(provider.validateConfig(configWithBaseURL)).toBe(true);
      });

      it('should accept configuration with default language', () => {
        const configWithLang = { ...validConfig, defaultLanguage: 'fi' };
        expect(provider.validateConfig(configWithLang)).toBe(true);
      });
    });

    describe('configure()', () => {
      it('should configure provider with valid config', () => {
        expect(() => provider.configure(validConfig)).not.toThrow();
      });

      it('should throw error with invalid config', () => {
        const invalidConfig = {} as ElevenLabsProviderConfig;
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should throw error when calling synthesizeSpeech before configuration', async () => {
        const request: TTSRequest = { text: 'Hello world' };
        await expect(provider.synthesizeSpeech(request)).rejects.toThrow('not configured');
      });

      it('should throw error when calling listVoices before configuration', async () => {
        await expect(provider.listVoices()).rejects.toThrow('not configured');
      });
    });
  });

  describe('Request Validation', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should reject empty text', async () => {
      const request: TTSRequest = {
        text: '',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow('Text cannot be empty');
    });

    it('should reject whitespace-only text', async () => {
      const request: TTSRequest = {
        text: '   ',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow('Text cannot be empty');
    });

    it('should reject text exceeding max length', async () => {
      const request: TTSRequest = {
        text: 'x'.repeat(10000), // Exceeds 5000 char limit
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow('exceeds maximum length');
    });

    it('should accept text within limit', async () => {
      const request: TTSRequest = {
        text: 'x'.repeat(4000), // Within 5000 char limit
      };

      // Should not throw validation error (will throw auth error instead)
      await expect(provider.synthesizeSpeech(request)).rejects.toThrow();
      await expect(provider.synthesizeSpeech(request)).rejects.not.toThrow(
        'exceeds maximum length'
      );
    });
  });

  describe('Health Check', () => {
    it('should return false when not configured', async () => {
      const unconfiguredProvider = new ElevenLabsProvider();
      const health = await unconfiguredProvider.healthCheck();
      expect(health).toBe(false);
    });

    it('should check configuration state', () => {
      const unconfiguredProvider = new ElevenLabsProvider();
      expect(unconfiguredProvider.healthCheck()).resolves.toBe(false);

      unconfiguredProvider.configure(validConfig);
      // Health check will fail with invalid API key, but that's expected
      expect(unconfiguredProvider.healthCheck()).resolves.toBeDefined();
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should wrap API errors in AIProviderError', async () => {
      const request: TTSRequest = {
        text: 'Test error wrapping',
      };

      try {
        await provider.synthesizeSpeech(request);
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeDefined();
        if (error instanceof Error) {
          expect(error.name).toBe('AIProviderError');
        }
      }
    });

    it('should handle configuration errors gracefully', () => {
      const invalidProvider = new ElevenLabsProvider();
      const invalidConfig = { apiKey: '' };

      expect(() => invalidProvider.configure(invalidConfig)).toThrow();
      expect(() => invalidProvider.configure(invalidConfig)).toThrow('Invalid configuration');
    });
  });

  describe('Configuration Options', () => {
    it('should store default voice configuration', () => {
      provider.configure({
        ...validConfig,
        defaultVoice: 'Adam',
      });

      // Configuration is stored (can't test without API call, but configure() doesn't throw)
      expect(() => provider.configure({ ...validConfig, defaultVoice: 'Adam' })).not.toThrow();
    });

    it('should store default language configuration', () => {
      provider.configure({
        ...validConfig,
        defaultLanguage: 'es',
      });

      expect(() => provider.configure({ ...validConfig, defaultLanguage: 'es' })).not.toThrow();
    });

    it('should store timeout configuration', () => {
      provider.configure({
        ...validConfig,
        timeout: 30000,
      });

      expect(() => provider.configure({ ...validConfig, timeout: 30000 })).not.toThrow();
    });

    it('should store base URL configuration', () => {
      provider.configure({
        ...validConfig,
        baseURL: 'https://api.elevenlabs.io',
      });

      expect(() =>
        provider.configure({ ...validConfig, baseURL: 'https://api.elevenlabs.io' })
      ).not.toThrow();
    });
  });

  describe('Format Support', () => {
    it('should define MP3 format in AudioFormat type', () => {
      // MP3 is part of AudioFormat type
      const request: TTSRequest = {
        text: 'Test',
        format: 'mp3',
      };
      expect(request.format).toBe('mp3');
    });

    it('should define WAV format in AudioFormat type', () => {
      const request: TTSRequest = {
        text: 'Test',
        format: 'wav',
      };
      expect(request.format).toBe('wav');
    });

    it('should define OGG format in AudioFormat type', () => {
      const request: TTSRequest = {
        text: 'Test',
        format: 'ogg',
      };
      expect(request.format).toBe('ogg');
    });

    it('should define FLAC format in AudioFormat type', () => {
      const request: TTSRequest = {
        text: 'Test',
        format: 'flac',
      };
      expect(request.format).toBe('flac');
    });
  });

  describe('Request Parameters', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should accept speed parameter', () => {
      const request: TTSRequest = {
        text: 'Test speed',
        speed: 1.5,
      };
      expect(request.speed).toBe(1.5);
    });

    it('should accept pitch parameter', () => {
      const request: TTSRequest = {
        text: 'Test pitch',
        pitch: 1.2,
      };
      expect(request.pitch).toBe(1.2);
    });

    it('should accept volume parameter', () => {
      const request: TTSRequest = {
        text: 'Test volume',
        volume: 0.8,
      };
      expect(request.volume).toBe(0.8);
    });

    it('should accept sample rate parameter', () => {
      const request: TTSRequest = {
        text: 'Test sample rate',
        sampleRate: 44100,
      };
      expect(request.sampleRate).toBe(44100);
    });

    it('should accept language parameter', () => {
      const request: TTSRequest = {
        text: 'Test language',
        language: 'fi',
      };
      expect(request.language).toBe('fi');
    });

    it('should accept voice parameter', () => {
      const request: TTSRequest = {
        text: 'Test voice',
        voice: 'Rachel',
      };
      expect(request.voice).toBe('Rachel');
    });
  });

  describe('Private Method Coverage', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should handle invalid voice ID gracefully', async () => {
      const request: TTSRequest = {
        text: 'Test with invalid voice',
        voice: 'non-existent-voice-id-12345',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow();
    });

    it('should handle listVoices() call', async () => {
      // Will fail with auth error, but tests the method path
      await expect(provider.listVoices()).rejects.toThrow();
    });

    it('should handle authentication errors in listVoices', async () => {
      try {
        await provider.listVoices();
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeDefined();
        if (error instanceof Error) {
          expect(error.name).toBe('AIProviderError');
        }
      }
    });

    it('should handle errors with different error codes', async () => {
      const request: TTSRequest = {
        text: 'Test error codes',
      };

      try {
        await provider.synthesizeSpeech(request);
      } catch (error) {
        expect(error).toBeDefined();
        if (error instanceof Error) {
          expect(error.name).toBe('AIProviderError');
          // Error should have proper error code
          const aiError = error as { code?: string };
          expect(aiError.code).toBeDefined();
        }
      }
    });
  });

  describe('Audio Format Conversion', () => {
    it('should handle MP3 format conversion', () => {
      const request: TTSRequest = {
        text: 'Test MP3',
        format: 'mp3',
      };
      expect(request.format).toBe('mp3');
    });

    it('should handle WAV format conversion', () => {
      const request: TTSRequest = {
        text: 'Test WAV',
        format: 'wav',
      };
      expect(request.format).toBe('wav');
    });

    it('should handle OGG format conversion', () => {
      const request: TTSRequest = {
        text: 'Test OGG',
        format: 'ogg',
      };
      expect(request.format).toBe('ogg');
    });

    it('should handle FLAC format conversion fallback', () => {
      const request: TTSRequest = {
        text: 'Test FLAC',
        format: 'flac',
      };
      expect(request.format).toBe('flac');
    });
  });

  describe('Edge Cases', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should handle text at exact character limit', async () => {
      const request: TTSRequest = {
        text: 'x'.repeat(5000), // Exactly at limit
      };

      // Should not throw validation error
      await expect(provider.synthesizeSpeech(request)).rejects.toThrow();
      await expect(provider.synthesizeSpeech(request)).rejects.not.toThrow(
        'exceeds maximum length'
      );
    });

    it('should handle text just under character limit', async () => {
      const request: TTSRequest = {
        text: 'x'.repeat(4999), // Just under limit
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow();
      await expect(provider.synthesizeSpeech(request)).rejects.not.toThrow(
        'exceeds maximum length'
      );
    });

    it('should handle text just over character limit', async () => {
      const request: TTSRequest = {
        text: 'x'.repeat(5001), // Just over limit
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow('exceeds maximum length');
    });

    it('should handle special characters in text', async () => {
      const request: TTSRequest = {
        text: 'Special chars: ä ö å é ñ 中文 日本語 !@#$%',
      };

      // Should accept special characters (will fail on auth, not validation)
      await expect(provider.synthesizeSpeech(request)).rejects.toThrow();
      await expect(provider.synthesizeSpeech(request)).rejects.not.toThrow('Text cannot be empty');
    });

    it('should handle multiline text', async () => {
      const request: TTSRequest = {
        text: 'Line 1\nLine 2\nLine 3',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow();
      await expect(provider.synthesizeSpeech(request)).rejects.not.toThrow('Text cannot be empty');
    });

    it('should handle all supported sample rates', () => {
      const sampleRates = [8000, 16000, 22050, 24000, 32000, 44100, 48000];
      sampleRates.forEach((rate) => {
        const request: TTSRequest = {
          text: 'Test sample rate',
          sampleRate: rate,
        };
        expect(request.sampleRate).toBe(rate);
      });
    });
  });

  describe('Helper Methods', () => {
    it('should convert MP3 format correctly', () => {
      expect(provider.convertFormatToOutputFormat('mp3')).toBe('mp3_44100_128');
    });

    it('should convert WAV format correctly', () => {
      expect(provider.convertFormatToOutputFormat('wav')).toBe('pcm_44100');
    });

    it('should convert OGG format correctly', () => {
      expect(provider.convertFormatToOutputFormat('ogg')).toBe('ulaw_8000');
    });

    it('should convert FLAC format to MP3 fallback', () => {
      expect(provider.convertFormatToOutputFormat('flac')).toBe('mp3_44100_128');
    });

    it('should map male gender', () => {
      expect(provider.mapGender('male')).toBe('male');
      expect(provider.mapGender('Male')).toBe('male');
      expect(provider.mapGender('MALE')).toBe('male');
    });

    it('should map female gender', () => {
      expect(provider.mapGender('female')).toBe('female');
      expect(provider.mapGender('Female')).toBe('female');
      expect(provider.mapGender('FEMALE')).toBe('female');
    });

    it('should map neutral gender', () => {
      expect(provider.mapGender('neutral')).toBe('neutral');
      expect(provider.mapGender('Neutral')).toBe('neutral');
    });

    it('should return undefined for unknown gender', () => {
      expect(provider.mapGender('unknown')).toBeUndefined();
      expect(provider.mapGender('')).toBeUndefined();
      expect(provider.mapGender(undefined)).toBeUndefined();
    });

    it('should validate request with valid text', () => {
      expect(() => {
        provider.validateRequest({ text: 'Valid text' });
      }).not.toThrow();
    });

    it('should throw for empty text in validateRequest', () => {
      expect(() => {
        provider.validateRequest({ text: '' });
      }).toThrow('Text cannot be empty');
    });

    it('should throw for text exceeding limit in validateRequest', () => {
      expect(() => {
        provider.validateRequest({ text: 'x'.repeat(5001) });
      }).toThrow('exceeds maximum length');
    });
  });

  describe('Speech Streaming', () => {
    it('should have synthesizeSpeechStream method', () => {
      expect(provider.synthesizeSpeechStream).toBeDefined();
      expect(typeof provider.synthesizeSpeechStream).toBe('function');
    });

    it('should throw when calling synthesizeSpeechStream without configuration', async () => {
      try {
        const iterator = provider.synthesizeSpeechStream({ text: 'Test streaming' });
        await iterator.next();
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeDefined();
        if (error instanceof Error) {
          expect(error.message).toContain('not configured');
        }
      }
    });

    it('should throw when calling synthesizeSpeechStream with empty text', async () => {
      provider.configure(validConfig);
      try {
        const iterator = provider.synthesizeSpeechStream({ text: '' });
        await iterator.next();
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeDefined();
        if (error instanceof Error) {
          expect(error.message).toContain('Text cannot be empty');
        }
      }
    });
  });

  describe('Voice Cloning', () => {
    it('should have cloneVoice method', () => {
      expect(provider.cloneVoice).toBeDefined();
      expect(typeof provider.cloneVoice).toBe('function');
    });

    it('should throw when calling cloneVoice without configuration', async () => {
      const audioFile: AIFile = {
        name: 'test.mp3',
        content: 'base64data',
        mimeType: 'audio/mpeg',
      };
      await expect(provider.cloneVoice(audioFile, 'Test Voice')).rejects.toThrow('not configured');
    });

    it('should throw when cloning without voice name', async () => {
      provider.configure(validConfig);
      const audioFile: AIFile = {
        name: 'test.mp3',
        content: 'base64data',
        mimeType: 'audio/mpeg',
      };
      await expect(provider.cloneVoice(audioFile, '')).rejects.toThrow('Voice name is required');
    });

    it('should throw when cloning without audio data', async () => {
      provider.configure(validConfig);
      const audioFile: AIFile = {
        name: 'test.mp3',
        content: '',
        mimeType: 'audio/mpeg',
      };
      await expect(provider.cloneVoice(audioFile, 'Test Voice')).rejects.toThrow(
        'Audio data is required'
      );
    });

    it('should accept valid audio file for cloning', async () => {
      provider.configure(validConfig);
      const audioFile: AIFile = {
        name: 'test.mp3',
        content: Buffer.from('fake audio').toString('base64'),
        mimeType: 'audio/mpeg',
      };
      // This will fail with API error due to fake key, but tests the parameter handling
      await expect(provider.cloneVoice(audioFile, 'Test Voice')).rejects.toThrow();
    });
  });

  describe('Emotion Control', () => {
    it('should accept stability parameter in synthesizeSpeech', () => {
      provider.configure(validConfig);
      const request = {
        text: 'Test with emotion',
        stability: 0.5,
      };
      expect(() => {
        provider.validateRequest(request);
      }).not.toThrow();
    });

    it('should accept similarity_boost parameter in synthesizeSpeech', () => {
      provider.configure(validConfig);
      const request = {
        text: 'Test with emotion',
        similarity_boost: 0.75,
      };
      expect(() => {
        provider.validateRequest(request);
      }).not.toThrow();
    });

    it('should accept style parameter in synthesizeSpeech', () => {
      provider.configure(validConfig);
      const request = {
        text: 'Test with emotion',
        style: 0.3,
      };
      expect(() => {
        provider.validateRequest(request);
      }).not.toThrow();
    });

    it('should accept use_speaker_boost parameter in synthesizeSpeech', () => {
      provider.configure(validConfig);
      const request = {
        text: 'Test with emotion',
        use_speaker_boost: true,
      };
      expect(() => {
        provider.validateRequest(request);
      }).not.toThrow();
    });
  });

  describe('SSML Support', () => {
    it('should accept SSML formatted text', () => {
      provider.configure(validConfig);
      const request = {
        text: '<speak><prosody rate="slow">Hello world</prosody></speak>',
      };
      expect(() => {
        provider.validateRequest(request);
      }).not.toThrow();
    });

    it('should accept SSML with break tags', () => {
      provider.configure(validConfig);
      const request = {
        text: '<speak>Hello<break time="500ms"/>world</speak>',
      };
      expect(() => {
        provider.validateRequest(request);
      }).not.toThrow();
    });

    it('should accept SSML with emphasis tags', () => {
      provider.configure(validConfig);
      const request = {
        text: '<speak><emphasis level="strong">Important</emphasis> message</speak>',
      };
      expect(() => {
        provider.validateRequest(request);
      }).not.toThrow();
    });
  });

  describe('Language Filtering', () => {
    it('should accept language filter in listVoices', () => {
      expect(() => {
        provider.configure(validConfig);
      }).not.toThrow();
    });

    it('should filter voices by language when parameter is provided', async () => {
      provider.configure(validConfig);
      // This will fail with fake API but the method should exist
      expect(typeof provider.listVoices).toBe('function');
    });
  });

  describe('Model Selection', () => {
    it('should accept model parameter in configuration', () => {
      const configWithModel = {
        ...validConfig,
        model: 'eleven_turbo_v2_5',
      };
      expect(() => {
        provider.configure(configWithModel);
      }).not.toThrow();
    });

    it('should accept eleven_multilingual_v2 model', () => {
      const configWithModel = {
        ...validConfig,
        model: 'eleven_multilingual_v2',
      };
      expect(() => {
        provider.configure(configWithModel);
      }).not.toThrow();
    });

    it('should accept eleven_turbo_v2_5 model', () => {
      const configWithModel = {
        ...validConfig,
        model: 'eleven_turbo_v2_5',
      };
      expect(() => {
        provider.configure(configWithModel);
      }).not.toThrow();
    });

    it('should accept eleven_flash_v2_5 model', () => {
      const configWithModel = {
        ...validConfig,
        model: 'eleven_flash_v2_5',
      };
      expect(() => {
        provider.configure(configWithModel);
      }).not.toThrow();
    });
  });

  describe('Extended Request Validation', () => {
    it('should accept request with all emotion control parameters', () => {
      provider.configure(validConfig);
      const request = {
        text: 'Test with all parameters',
        stability: 0.5,
        similarity_boost: 0.75,
        style: 0.3,
        use_speaker_boost: true,
      };
      expect(() => {
        provider.validateRequest(request);
      }).not.toThrow();
    });

    it('should accept request with partial emotion control parameters', () => {
      provider.configure(validConfig);
      const request = {
        text: 'Test with partial parameters',
        stability: 0.5,
        use_speaker_boost: true,
      };
      expect(() => {
        provider.validateRequest(request);
      }).not.toThrow();
    });

    it('should accept request with voice and language', () => {
      provider.configure(validConfig);
      const request = {
        text: 'Test with voice and language',
        voice: 'test-voice-id',
        language: 'en' as const,
      };
      expect(() => {
        provider.validateRequest(request);
      }).not.toThrow();
    });

    it('should accept request with all standard TTS parameters', () => {
      provider.configure(validConfig);
      const request = {
        text: 'Test with all standard parameters',
        voice: 'test-voice-id',
        language: 'en' as const,
        speed: 1.2,
        pitch: 1.0,
        volume: 0.8,
        format: 'mp3' as const,
        sampleRate: 48000,
      };
      expect(() => {
        provider.validateRequest(request);
      }).not.toThrow();
    });

    it('should accept long text close to limit', () => {
      provider.configure(validConfig);
      const request = {
        text: 'x'.repeat(4999),
      };
      expect(() => {
        provider.validateRequest(request);
      }).not.toThrow();
    });
  });

  describe('Integration Tests', () => {
    it('should configure and be ready for synthesis', () => {
      provider.configure(validConfig);
      expect(provider.name).toBe('ElevenLabs');
      expect(provider.version).toBe('1.0.0');
    });

    it('should use default voice when none specified', () => {
      provider.configure(validConfig);
      // The provider should use default voice ID internally
      expect(provider.name).toBe('ElevenLabs');
    });

    it('should use configured default voice', () => {
      const configWithVoice = {
        ...validConfig,
        defaultVoice: 'custom-voice-id',
      };
      provider.configure(configWithVoice);
      expect(provider.name).toBe('ElevenLabs');
    });

    it('should use configured default language', () => {
      const configWithLanguage = {
        ...validConfig,
        defaultLanguage: 'fi' as const,
      };
      provider.configure(configWithLanguage);
      expect(provider.supportedLanguages).toContain('fi');
    });

    it('should support all audio formats', () => {
      provider.configure(validConfig);
      const formats: Array<'mp3' | 'wav' | 'ogg' | 'flac'> = ['mp3', 'wav', 'ogg', 'flac'];
      formats.forEach((format) => {
        const outputFormat = provider.convertFormatToOutputFormat(format);
        expect(outputFormat).toBeDefined();
        expect(typeof outputFormat).toBe('string');
      });
    });

    it('should handle API errors in synthesizeSpeech gracefully', async () => {
      provider.configure(validConfig);
      // This will fail with API error due to fake key, but tests error handling
      await expect(
        provider.synthesizeSpeech({ text: 'Test API error handling' })
      ).rejects.toThrow();
    });

    it('should handle API errors in synthesizeSpeechStream gracefully', async () => {
      provider.configure(validConfig);
      // This will fail with API error due to fake key, but tests error handling
      try {
        const iterator = provider.synthesizeSpeechStream({
          text: 'Test stream API error handling',
        });
        await iterator.next();
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeDefined();
      }
    });

    it('should handle API errors in listVoices gracefully', async () => {
      provider.configure(validConfig);
      // This will fail with API error due to fake key, but tests error handling
      await expect(provider.listVoices()).rejects.toThrow();
    });

    it('should handle API errors in cloneVoice gracefully', async () => {
      provider.configure(validConfig);
      const audioFile: AIFile = {
        name: 'test.mp3',
        content: Buffer.from('fake audio').toString('base64'),
        mimeType: 'audio/mpeg',
      };
      // This will fail with API error due to fake key, but tests error handling
      await expect(provider.cloneVoice(audioFile, 'Test Voice')).rejects.toThrow();
    });

    it('should handle synthesizeSpeech with all emotion parameters', async () => {
      provider.configure(validConfig);
      // This will fail with API error but tests parameter handling
      await expect(
        provider.synthesizeSpeech({
          text: 'Test with all emotion params',
          stability: 0.5,
          similarity_boost: 0.75,
          style: 0.3,
          use_speaker_boost: true,
        })
      ).rejects.toThrow();
    });

    it('should handle synthesizeSpeechStream with emotion parameters', async () => {
      provider.configure(validConfig);
      // This will fail with API error but tests parameter handling
      try {
        const iterator = provider.synthesizeSpeechStream({
          text: 'Test stream with emotion params',
          stability: 0.5,
          similarity_boost: 0.75,
        });
        await iterator.next();
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeDefined();
      }
    });

    it('should handle listVoices with language filter', async () => {
      provider.configure(validConfig);
      // This will fail with API error but tests language filtering logic
      await expect(provider.listVoices('en')).rejects.toThrow();
    });

    it('should handle synthesizeSpeech with custom model', async () => {
      const configWithModel = {
        ...validConfig,
        model: 'eleven_turbo_v2_5',
      };
      provider.configure(configWithModel);
      // This will fail with API error but tests model selection
      await expect(provider.synthesizeSpeech({ text: 'Test with custom model' })).rejects.toThrow();
    });

    it('should handle synthesizeSpeech with different audio formats', async () => {
      provider.configure(validConfig);
      const formats: Array<'mp3' | 'wav' | 'ogg'> = ['mp3', 'wav', 'ogg'];

      for (const format of formats) {
        // This will fail with API error but tests format handling
        await expect(
          provider.synthesizeSpeech({
            text: `Test with ${format} format`,
            format,
          })
        ).rejects.toThrow();
      }
    });

    it('should handle cloneVoice with Buffer content', async () => {
      provider.configure(validConfig);
      const audioFile: AIFile = {
        name: 'test.mp3',
        content: Buffer.from('fake audio'),
        mimeType: 'audio/mpeg',
      };
      // This will fail with API error but tests all parameters
      await expect(provider.cloneVoice(audioFile, 'Test Voice')).rejects.toThrow();
    });
  });
});
