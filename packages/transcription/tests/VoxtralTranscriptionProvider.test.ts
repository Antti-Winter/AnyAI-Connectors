/**
 * @file VoxtralTranscriptionProvider.test.ts
 * @description Tests for VoxtralTranscriptionProvider
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { VoxtralTranscriptionProvider } from '../src/VoxtralTranscriptionProvider.js';
import type { VoxtralTranscriptionConfig } from '../src/VoxtralTranscriptionProvider.js';
import type { TranscriptionRequest } from '@anyai/core';
import { AIProviderError } from '@anyai/core';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('VoxtralTranscriptionProvider', () => {
  let provider: VoxtralTranscriptionProvider;
  let validConfig: VoxtralTranscriptionConfig;

  beforeEach(() => {
    provider = new VoxtralTranscriptionProvider();
    validConfig = {
      apiKey: 'test-mistral-api-key-1234567890',
    };
    mockFetch.mockReset();
  });

  describe('Provider Metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('Voxtral');
    });

    it('should have version 1.0.0', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support multiple audio formats', () => {
      expect(provider.supportedFormats).toBeDefined();
      expect(provider.supportedFormats.length).toBeGreaterThan(0);
      expect(provider.supportedFormats).toContain('mp3');
      expect(provider.supportedFormats).toContain('wav');
      expect(provider.supportedFormats).toContain('flac');
      expect(provider.supportedFormats).toContain('ogg');
      expect(provider.supportedFormats).toContain('webm');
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

    it('should not support timestamps natively', () => {
      expect(provider.supportsTimestamps).toBe(false);
    });
  });

  describe('Configuration', () => {
    describe('validateConfig()', () => {
      it('should validate valid configuration', () => {
        expect(provider.validateConfig(validConfig)).toBe(true);
      });

      it('should reject configuration without API key', () => {
        const invalidConfig = {} as VoxtralTranscriptionConfig;
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration with empty API key', () => {
        const invalidConfig: VoxtralTranscriptionConfig = { apiKey: '' };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should accept configuration with model', () => {
        const configWithModel: VoxtralTranscriptionConfig = {
          ...validConfig,
          model: 'mistral-large-latest',
        };
        expect(provider.validateConfig(configWithModel)).toBe(true);
      });

      it('should accept configuration with timeout', () => {
        const configWithTimeout: VoxtralTranscriptionConfig = { ...validConfig, timeout: 30000 };
        expect(provider.validateConfig(configWithTimeout)).toBe(true);
      });

      it('should accept configuration with default language', () => {
        const configWithLang: VoxtralTranscriptionConfig = {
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
        const invalidConfig = {} as VoxtralTranscriptionConfig;
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should throw error with empty API key', () => {
        const invalidConfig: VoxtralTranscriptionConfig = { apiKey: '' };
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should configure with custom model', () => {
        const configWithModel: VoxtralTranscriptionConfig = {
          ...validConfig,
          model: 'pixtral-large-latest',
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
      const unconfiguredProvider = new VoxtralTranscriptionProvider();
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
          choices: [
            {
              message: {
                content: 'Hello world',
              },
            },
          ],
          usage: {
            prompt_tokens: 100,
            completion_tokens: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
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
          choices: [
            {
              message: {
                content: 'Hei maailma',
              },
            },
          ],
          usage: {
            prompt_tokens: 100,
            completion_tokens: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
        language: 'fi',
      };

      const result = await provider.transcribe(request);

      expect(result.text).toBe('Hei maailma');
      expect(result.language).toBe('fi');
    });

    it('should transcribe with custom model', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: 'Custom model test',
              },
            },
          ],
          usage: {
            prompt_tokens: 100,
            completion_tokens: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
        model: 'pixtral-large-latest',
      };

      const result = await provider.transcribe(request);

      expect(result.text).toBe('Custom model test');
      expect(result.model).toBe('pixtral-large-latest');
    });

    it('should transcribe with temperature', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: 'Temperature test',
              },
            },
          ],
          usage: {
            prompt_tokens: 100,
            completion_tokens: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
        temperature: 0.3,
      };

      const result = await provider.transcribe(request);

      expect(result.text).toBe('Temperature test');
    });

    it('should send data URI in audio_url field', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: 'Data URI test',
              },
            },
          ],
          usage: {
            prompt_tokens: 100,
            completion_tokens: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      const body = JSON.parse(fetchCall[1].body as string) as {
        messages: Array<{
          content: Array<{
            type: string;
            audio_url?: { url: string };
          }>;
        }>;
      };
      const audioContent = body.messages[0]!.content.find((c) => c.type === 'audio_url');
      expect(audioContent).toBeDefined();
      expect(audioContent!.audio_url!.url).toContain('data:audio/mpeg;base64,');
    });

    it('should use default model from config when not specified in request', async () => {
      provider.configure({ ...validConfig, model: 'pixtral-large-latest' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: 'Default model',
              },
            },
          ],
          usage: {
            prompt_tokens: 100,
            completion_tokens: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      const result = await provider.transcribe(request);

      expect(result.model).toBe('pixtral-large-latest');
    });

    it('should use default language from config when not specified in request', async () => {
      provider.configure({ ...validConfig, defaultLanguage: 'de' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: 'German text',
              },
            },
          ],
          usage: {
            prompt_tokens: 100,
            completion_tokens: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      const result = await provider.transcribe(request);

      expect(result.language).toBe('de');
    });

    it('should transcribe with string content audio', async () => {
      const stringAudio = {
        name: 'test.mp3',
        content: 'base64-audio-string',
        mimeType: 'audio/mpeg',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: 'String content test',
              },
            },
          ],
          usage: {
            prompt_tokens: 100,
            completion_tokens: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: stringAudio,
      };

      const result = await provider.transcribe(request);

      expect(result.text).toBe('String content test');
    });

    it('should send request to correct Mistral endpoint', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: 'Endpoint test',
              },
            },
          ],
          usage: {
            prompt_tokens: 100,
            completion_tokens: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(fetchCall[0]).toBe('https://api.mistral.ai/v1/chat/completions');
    });

    it('should include Authorization header', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: 'Auth test',
              },
            },
          ],
          usage: {
            prompt_tokens: 100,
            completion_tokens: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      const headers = fetchCall[1].headers as Record<string, string>;
      expect(headers['Authorization']).toBe('Bearer test-mistral-api-key-1234567890');
    });

    it('should estimate duration from audio size', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: 'Duration test',
              },
            },
          ],
          usage: {
            prompt_tokens: 100,
            completion_tokens: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      const result = await provider.transcribe(request);

      expect(result.duration).toBeGreaterThanOrEqual(0);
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

    it('should handle empty choices response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [],
          usage: {
            prompt_tokens: 0,
            completion_tokens: 0,
          },
        }),
      });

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

    it('should include mistral-large-latest model', async () => {
      const models = await provider.listModels();
      const mistral = models.find((m) => m.id === 'mistral-large-latest');

      expect(mistral).toBeDefined();
      expect(mistral!.name).toBeDefined();
      expect(mistral!.supportedFormats.length).toBeGreaterThan(0);
      expect(mistral!.maxDuration).toBeGreaterThan(0);
    });

    it('should include pixtral-large-latest model', async () => {
      const models = await provider.listModels();
      const pixtral = models.find((m) => m.id === 'pixtral-large-latest');

      expect(pixtral).toBeDefined();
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
        json: async () => ({ data: [] }),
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
      const unconfiguredProvider = new VoxtralTranscriptionProvider();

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
});
