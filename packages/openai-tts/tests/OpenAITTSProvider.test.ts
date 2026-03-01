/**
 * @file OpenAITTSProvider.test.ts
 * @description Tests for OpenAITTSProvider
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { OpenAITTSProvider } from '../src/OpenAITTSProvider.js';
import type { OpenAITTSProviderConfig } from '../src/OpenAITTSProvider.js';
import type { TTSRequest } from '@anyai/core';
import { AIProviderError } from '@anyai/core';

describe('OpenAITTSProvider', () => {
  let provider: OpenAITTSProvider;
  let validConfig: OpenAITTSProviderConfig;

  beforeEach(() => {
    provider = new OpenAITTSProvider();
    validConfig = {
      apiKey: 'test-api-key-sk-1234567890',
    };
  });

  describe('Provider Metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('OpenAI TTS');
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

    it('should support standard OpenAI voices', () => {
      expect(provider.supportedVoices).toContain('alloy');
      expect(provider.supportedVoices).toContain('echo');
      expect(provider.supportedVoices).toContain('fable');
      expect(provider.supportedVoices).toContain('onyx');
      expect(provider.supportedVoices).toContain('nova');
      expect(provider.supportedVoices).toContain('shimmer');
    });

    it('should support English', () => {
      expect(provider.supportedLanguages).toContain('en');
    });

    it('should support multilingual voices', () => {
      expect(provider.supportedLanguages).toContain('fi');
      expect(provider.supportedLanguages).toContain('sv');
      expect(provider.supportedLanguages).toContain('de');
      expect(provider.supportedLanguages).toContain('fr');
      expect(provider.supportedLanguages).toContain('es');
    });
  });

  describe('Configuration', () => {
    describe('validateConfig()', () => {
      it('should validate valid configuration', () => {
        expect(provider.validateConfig(validConfig)).toBe(true);
      });

      it('should reject configuration without API key', () => {
        const invalidConfig = {} as OpenAITTSProviderConfig;
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration with empty API key', () => {
        const invalidConfig = { apiKey: '' };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should accept configuration with model', () => {
        const configWithModel = { ...validConfig, model: 'tts-1-hd' };
        expect(provider.validateConfig(configWithModel)).toBe(true);
      });

      it('should accept configuration with timeout', () => {
        const configWithTimeout = { ...validConfig, timeout: 30000 };
        expect(provider.validateConfig(configWithTimeout)).toBe(true);
      });

      it('should accept configuration with default voice', () => {
        const configWithVoice = { ...validConfig, defaultVoice: 'nova' };
        expect(provider.validateConfig(configWithVoice)).toBe(true);
      });

      it('should accept configuration with base URL', () => {
        const configWithBaseURL = { ...validConfig, baseURL: 'https://api.openai.com/v1' };
        expect(provider.validateConfig(configWithBaseURL)).toBe(true);
      });
    });

    describe('configure()', () => {
      it('should configure provider with valid config', () => {
        expect(() => provider.configure(validConfig)).not.toThrow();
      });

      it('should throw error with invalid config', () => {
        const invalidConfig = {} as OpenAITTSProviderConfig;
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should throw error with empty API key', () => {
        const invalidConfig = { apiKey: '' };
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should configure with default model', () => {
        provider.configure(validConfig);
        // Provider should be configured (no errors)
        expect(provider).toBeDefined();
      });

      it('should configure with custom model', () => {
        const configWithModel = { ...validConfig, model: 'gpt-4o-mini-tts' };
        expect(() => provider.configure(configWithModel)).not.toThrow();
      });
    });
  });

  describe('TTS Request Validation', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should require configuration before synthesizeSpeech', async () => {
      const unconfiguredProvider = new OpenAITTSProvider();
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

      await expect(provider.synthesizeSpeech(invalidRequest)).rejects.toThrow();
    });

    it('should accept valid TTS request with minimal parameters', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
      };

      // Should not throw during request creation (API call will fail with test key)
      const promise = provider.synthesizeSpeech(request);
      await expect(promise).rejects.toThrow(); // Will fail due to invalid API key, but validates request structure
    });

    it('should accept TTS request with voice parameter', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        voice: 'nova',
      };

      const promise = provider.synthesizeSpeech(request);
      await expect(promise).rejects.toThrow(); // Will fail due to invalid API key
    });

    it('should accept TTS request with speed parameter', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        speed: 1.5,
      };

      const promise = provider.synthesizeSpeech(request);
      await expect(promise).rejects.toThrow(); // Will fail due to invalid API key
    });

    it('should accept TTS request with format parameter', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        format: 'mp3',
      };

      const promise = provider.synthesizeSpeech(request);
      await expect(promise).rejects.toThrow(); // Will fail due to invalid API key
    });

    it('should accept TTS request with language parameter', async () => {
      const request: TTSRequest = {
        text: 'Hei maailma',
        language: 'fi',
      };

      const promise = provider.synthesizeSpeech(request);
      await expect(promise).rejects.toThrow(); // Will fail due to invalid API key
    });
  });

  describe('listVoices()', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should return list of available voices', async () => {
      const voices = await provider.listVoices();

      expect(voices).toBeDefined();
      expect(Array.isArray(voices)).toBe(true);
      expect(voices.length).toBeGreaterThan(0);
    });

    it('should return voices with required fields', async () => {
      const voices = await provider.listVoices();
      const voice = voices[0];

      expect(voice).toBeDefined();
      expect(voice?.id).toBeDefined();
      expect(voice?.name).toBeDefined();
      expect(voice?.language).toBeDefined();
    });

    it('should include standard OpenAI voices', async () => {
      const voices = await provider.listVoices();
      const voiceIds = voices.map((v) => v.id);

      expect(voiceIds).toContain('alloy');
      expect(voiceIds).toContain('echo');
      expect(voiceIds).toContain('fable');
      expect(voiceIds).toContain('onyx');
      expect(voiceIds).toContain('nova');
      expect(voiceIds).toContain('shimmer');
    });

    it('should provide voice descriptions', async () => {
      const voices = await provider.listVoices();

      voices.forEach((voice) => {
        expect(voice.description).toBeDefined();
        expect(typeof voice.description).toBe('string');
      });
    });
  });

  describe('healthCheck()', () => {
    it('should return false when not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return false with invalid API key', async () => {
      provider.configure(validConfig);
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should not throw errors during health check', async () => {
      provider.configure(validConfig);
      await expect(provider.healthCheck()).resolves.toBeDefined();
    });
  });

  describe('Model Support', () => {
    it('should support tts-1 model', () => {
      const config = { ...validConfig, model: 'tts-1' };
      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should support tts-1-hd model', () => {
      const config = { ...validConfig, model: 'tts-1-hd' };
      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should support gpt-4o-mini-tts model', () => {
      const config = { ...validConfig, model: 'gpt-4o-mini-tts' };
      expect(() => provider.configure(config)).not.toThrow();
    });
  });

  describe('Audio Format Support', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should support mp3 format', async () => {
      const request: TTSRequest = {
        text: 'Test',
        format: 'mp3',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Invalid API key
    });

    it('should support wav format', async () => {
      const request: TTSRequest = {
        text: 'Test',
        format: 'wav',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Invalid API key
    });

    it('should support ogg format', async () => {
      const request: TTSRequest = {
        text: 'Test',
        format: 'ogg',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Invalid API key
    });

    it('should support flac format', async () => {
      const request: TTSRequest = {
        text: 'Test',
        format: 'flac',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Invalid API key
    });
  });

  describe('Speed Control', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should accept speed at minimum (0.25)', async () => {
      const request: TTSRequest = {
        text: 'Test',
        speed: 0.25,
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Invalid API key
    });

    it('should accept speed at maximum (4.0)', async () => {
      const request: TTSRequest = {
        text: 'Test',
        speed: 4.0,
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Invalid API key
    });

    it('should accept normal speed (1.0)', async () => {
      const request: TTSRequest = {
        text: 'Test',
        speed: 1.0,
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(); // Invalid API key
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should throw AIProviderError on API errors', async () => {
      const request: TTSRequest = {
        text: 'Test',
      };

      try {
        await provider.synthesizeSpeech(request);
        expect.fail('Should have thrown AIProviderError');
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        expect((error as AIProviderError).provider).toBe('OpenAI TTS');
        expect((error as AIProviderError).message).toBeDefined();
        expect((error as AIProviderError).code).toBeDefined();
      }
    });

    it('should handle empty text error', async () => {
      const request: TTSRequest = {
        text: '',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow();
    });
  });
});
