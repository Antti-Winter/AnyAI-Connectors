/**
 * @file WhisperTranscriptionProvider.test.ts
 * @description Tests for WhisperTranscriptionProvider
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { WhisperTranscriptionProvider } from '../src/WhisperTranscriptionProvider.js';
import type { WhisperTranscriptionConfig } from '../src/WhisperTranscriptionProvider.js';
import type { TranscriptionRequest } from '@anyai/core';
import { AIProviderError } from '@anyai/core';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('WhisperTranscriptionProvider', () => {
  let provider: WhisperTranscriptionProvider;
  let validConfig: WhisperTranscriptionConfig;

  beforeEach(() => {
    provider = new WhisperTranscriptionProvider();
    validConfig = {
      apiKey: 'test-api-key-sk-1234567890',
    };
    mockFetch.mockReset();
  });

  describe('Provider Metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('Whisper');
    });

    it('should have version 1.0.0', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support multiple audio formats', () => {
      expect(provider.supportedFormats).toBeDefined();
      expect(provider.supportedFormats.length).toBeGreaterThan(0);
      expect(provider.supportedFormats).toContain('mp3');
      expect(provider.supportedFormats).toContain('wav');
      expect(provider.supportedFormats).toContain('webm');
      expect(provider.supportedFormats).toContain('flac');
      expect(provider.supportedFormats).toContain('ogg');
      expect(provider.supportedFormats).toContain('m4a');
      expect(provider.supportedFormats).toContain('mp4');
      expect(provider.supportedFormats).toContain('mpeg');
      expect(provider.supportedFormats).toContain('mpga');
    });

    it('should support multiple languages', () => {
      expect(provider.supportedLanguages).toBeDefined();
      expect(provider.supportedLanguages.length).toBeGreaterThan(0);
      expect(provider.supportedLanguages).toContain('en');
      expect(provider.supportedLanguages).toContain('fi');
      expect(provider.supportedLanguages).toContain('sv');
    });

    it('should not support streaming', () => {
      expect(provider.supportsStreaming).toBe(false);
    });

    it('should support timestamps', () => {
      expect(provider.supportsTimestamps).toBe(true);
    });
  });

  describe('Configuration', () => {
    describe('validateConfig()', () => {
      it('should validate valid configuration', () => {
        expect(provider.validateConfig(validConfig)).toBe(true);
      });

      it('should reject configuration without API key', () => {
        const invalidConfig = {} as WhisperTranscriptionConfig;
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration with empty API key', () => {
        const invalidConfig: WhisperTranscriptionConfig = { apiKey: '' };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should accept configuration with model', () => {
        const configWithModel: WhisperTranscriptionConfig = {
          ...validConfig,
          model: 'gpt-4o-transcribe',
        };
        expect(provider.validateConfig(configWithModel)).toBe(true);
      });

      it('should accept configuration with timeout', () => {
        const configWithTimeout: WhisperTranscriptionConfig = { ...validConfig, timeout: 30000 };
        expect(provider.validateConfig(configWithTimeout)).toBe(true);
      });

      it('should accept configuration with base URL', () => {
        const configWithBaseURL: WhisperTranscriptionConfig = {
          ...validConfig,
          baseURL: 'https://api.openai.com/v1',
        };
        expect(provider.validateConfig(configWithBaseURL)).toBe(true);
      });

      it('should accept configuration with default language', () => {
        const configWithLang: WhisperTranscriptionConfig = {
          ...validConfig,
          defaultLanguage: 'en',
        };
        expect(provider.validateConfig(configWithLang)).toBe(true);
      });
    });

    describe('configure()', () => {
      it('should configure provider with valid config', () => {
        expect(() => provider.configure(validConfig)).not.toThrow();
      });

      it('should throw error with invalid config', () => {
        const invalidConfig = {} as WhisperTranscriptionConfig;
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should throw error with empty API key', () => {
        const invalidConfig: WhisperTranscriptionConfig = { apiKey: '' };
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should configure with custom model', () => {
        const configWithModel: WhisperTranscriptionConfig = {
          ...validConfig,
          model: 'gpt-4o-transcribe',
        };
        expect(() => provider.configure(configWithModel)).not.toThrow();
      });
    });
  });

  describe('Transcription', () => {
    const testAudio = {
      name: 'test.mp3',
      content: Buffer.from('fake-audio-content-for-testing'),
      mimeType: 'audio/mpeg',
    };

    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should require configuration before transcribe', async () => {
      const unconfiguredProvider = new WhisperTranscriptionProvider();
      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await expect(unconfiguredProvider.transcribe(request)).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should transcribe basic audio file', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          text: 'Hello world',
          language: 'en',
          duration: 5.5,
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
        responseFormat: 'verbose_json',
      };

      const result = await provider.transcribe(request);

      expect(result.text).toBe('Hello world');
      expect(result.model).toBeDefined();
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('should transcribe with language specified', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          text: 'Hei maailma',
          language: 'fi',
          duration: 4.2,
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
        language: 'fi',
        responseFormat: 'verbose_json',
      };

      const result = await provider.transcribe(request);

      expect(result.text).toBe('Hei maailma');
      expect(result.language).toBe('fi');
    });

    it('should transcribe with timestamps requested', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          text: 'Hello world',
          language: 'en',
          duration: 5.5,
          words: [
            { word: 'Hello', start: 0.0, end: 0.5 },
            { word: 'world', start: 0.6, end: 1.0 },
          ],
          segments: [{ id: 0, start: 0.0, end: 1.0, text: 'Hello world', avg_logprob: -0.2 }],
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
        timestamps: true,
        responseFormat: 'verbose_json',
      };

      const result = await provider.transcribe(request);

      expect(result.words).toBeDefined();
      expect(result.words).toHaveLength(2);
      expect(result.words![0]!.word).toBe('Hello');
      expect(result.words![0]!.start).toBe(0.0);
      expect(result.words![0]!.end).toBe(0.5);
      expect(result.segments).toBeDefined();
      expect(result.segments).toHaveLength(1);
      expect(result.segments![0]!.text).toBe('Hello world');
    });

    it('should transcribe with custom model', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          text: 'Hello from GPT-4o',
          language: 'en',
          duration: 3.0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
        model: 'gpt-4o-transcribe',
        responseFormat: 'verbose_json',
      };

      const result = await provider.transcribe(request);

      expect(result.text).toBe('Hello from GPT-4o');
      expect(result.model).toBe('gpt-4o-transcribe');
    });

    it('should transcribe with prompt', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          text: 'ZyntriQix, Currentum',
          language: 'en',
          duration: 2.0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
        prompt: 'ZyntriQix, Currentum',
        responseFormat: 'verbose_json',
      };

      const result = await provider.transcribe(request);

      expect(result.text).toBe('ZyntriQix, Currentum');
    });

    it('should transcribe with temperature', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          text: 'Temperature test',
          language: 'en',
          duration: 1.5,
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
        temperature: 0.5,
        responseFormat: 'verbose_json',
      };

      const result = await provider.transcribe(request);

      expect(result.text).toBe('Temperature test');
    });

    it('should transcribe with text response format', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        text: async () => 'Plain text response',
        json: async () => {
          throw new Error('Not JSON');
        },
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
        responseFormat: 'text',
      };

      const result = await provider.transcribe(request);

      expect(result.text).toBe('Plain text response');
    });

    it('should use default model from config when not specified in request', async () => {
      provider.configure({ ...validConfig, model: 'gpt-4o-mini-transcribe' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          text: 'Default model test',
          language: 'en',
          duration: 2.0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
        responseFormat: 'verbose_json',
      };

      const result = await provider.transcribe(request);

      expect(result.model).toBe('gpt-4o-mini-transcribe');
    });

    it('should use default language from config when not specified in request', async () => {
      provider.configure({ ...validConfig, defaultLanguage: 'fi' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          text: 'Default language',
          language: 'fi',
          duration: 2.0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
        responseFormat: 'verbose_json',
      };

      const result = await provider.transcribe(request);

      expect(result.language).toBe('fi');
    });

    it('should transcribe with wav format audio', async () => {
      const wavAudio = {
        name: 'test.wav',
        content: Buffer.from('fake-wav-content'),
        mimeType: 'audio/wav',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          text: 'WAV audio test',
          language: 'en',
          duration: 3.0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: wavAudio,
        responseFormat: 'verbose_json',
      };

      const result = await provider.transcribe(request);

      expect(result.text).toBe('WAV audio test');
    });

    it('should transcribe with string content audio', async () => {
      const stringAudio = {
        name: 'test.mp3',
        content: 'base64-encoded-audio-string',
        mimeType: 'audio/mpeg',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          text: 'String content test',
          language: 'en',
          duration: 2.0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: stringAudio,
        responseFormat: 'verbose_json',
      };

      const result = await provider.transcribe(request);

      expect(result.text).toBe('String content test');
    });
  });

  describe('Error Handling', () => {
    const testAudio = {
      name: 'test.mp3',
      content: Buffer.from('fake-audio-content-for-testing'),
      mimeType: 'audio/mpeg',
    };

    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should handle 401 unauthorized error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        text: async () => 'Invalid API key',
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await expect(provider.transcribe(request)).rejects.toThrow(AIProviderError);
    });

    it('should handle 429 rate limit error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
        text: async () => 'Rate limit exceeded',
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await expect(provider.transcribe(request)).rejects.toThrow(AIProviderError);
    });

    it('should handle 500 server error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: async () => 'Server error',
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await expect(provider.transcribe(request)).rejects.toThrow(AIProviderError);
    });

    it('should handle network error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await expect(provider.transcribe(request)).rejects.toThrow(AIProviderError);
    });
  });

  describe('listModels()', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should return available models', async () => {
      const models = await provider.listModels();

      expect(models).toBeDefined();
      expect(models.length).toBeGreaterThan(0);
    });

    it('should include whisper-1 model', async () => {
      const models = await provider.listModels();
      const whisper1 = models.find((m) => m.id === 'whisper-1');

      expect(whisper1).toBeDefined();
      expect(whisper1!.name).toBeDefined();
      expect(whisper1!.supportedFormats.length).toBeGreaterThan(0);
      expect(whisper1!.maxDuration).toBeGreaterThan(0);
    });

    it('should include gpt-4o-transcribe model', async () => {
      const models = await provider.listModels();
      const gpt4o = models.find((m) => m.id === 'gpt-4o-transcribe');

      expect(gpt4o).toBeDefined();
    });

    it('should include gpt-4o-mini-transcribe model', async () => {
      const models = await provider.listModels();
      const gpt4oMini = models.find((m) => m.id === 'gpt-4o-mini-transcribe');

      expect(gpt4oMini).toBeDefined();
    });

    it('should include model descriptions', async () => {
      const models = await provider.listModels();

      for (const model of models) {
        expect(model.id).toBeDefined();
        expect(model.name).toBeDefined();
        expect(model.supportedFormats).toBeDefined();
        expect(model.maxDuration).toBeDefined();
        expect(model.supportedLanguages).toBeDefined();
      }
    });
  });

  describe('healthCheck()', () => {
    it('should return true when API is accessible', async () => {
      provider.configure(validConfig);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: [{ id: 'whisper-1' }] }),
      });

      const result = await provider.healthCheck();

      expect(result).toBe(true);
    });

    it('should return false when API is not accessible', async () => {
      provider.configure(validConfig);

      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await provider.healthCheck();

      expect(result).toBe(false);
    });

    it('should return false when not configured', async () => {
      const unconfiguredProvider = new WhisperTranscriptionProvider();

      const result = await unconfiguredProvider.healthCheck();

      expect(result).toBe(false);
    });

    it('should return false on non-ok response', async () => {
      provider.configure(validConfig);

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
      });

      const result = await provider.healthCheck();

      expect(result).toBe(false);
    });
  });

  describe('Multipart Form Data', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should send correct Content-Type with boundary', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          text: 'Multipart test',
          language: 'en',
          duration: 1.0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: {
          name: 'test.mp3',
          content: Buffer.from('fake-audio'),
          mimeType: 'audio/mpeg',
        },
        responseFormat: 'verbose_json',
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      const headers = fetchCall[1].headers as Record<string, string>;
      expect(headers['Content-Type']).toContain('multipart/form-data');
      expect(headers['Content-Type']).toContain('boundary=');
    });

    it('should include Authorization header', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          text: 'Auth test',
          language: 'en',
          duration: 1.0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: {
          name: 'test.mp3',
          content: Buffer.from('fake-audio'),
          mimeType: 'audio/mpeg',
        },
        responseFormat: 'verbose_json',
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      const headers = fetchCall[1].headers as Record<string, string>;
      expect(headers['Authorization']).toBe('Bearer test-api-key-sk-1234567890');
    });

    it('should send request to correct endpoint', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          text: 'Endpoint test',
          language: 'en',
          duration: 1.0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: {
          name: 'test.mp3',
          content: Buffer.from('fake-audio'),
          mimeType: 'audio/mpeg',
        },
        responseFormat: 'verbose_json',
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(fetchCall[0]).toBe('https://api.openai.com/v1/audio/transcriptions');
    });

    it('should use custom base URL when configured', async () => {
      provider.configure({ ...validConfig, baseURL: 'https://custom-api.example.com' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          text: 'Custom URL test',
          language: 'en',
          duration: 1.0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: {
          name: 'test.mp3',
          content: Buffer.from('fake-audio'),
          mimeType: 'audio/mpeg',
        },
        responseFormat: 'verbose_json',
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(fetchCall[0]).toBe('https://custom-api.example.com/audio/transcriptions');
    });
  });
});
