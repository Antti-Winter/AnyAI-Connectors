/**
 * @file GeminiTranscriptionProvider.test.ts
 * @description Tests for GeminiTranscriptionProvider
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GeminiTranscriptionProvider } from '../src/GeminiTranscriptionProvider.js';
import type { GeminiTranscriptionConfig } from '../src/GeminiTranscriptionProvider.js';
import type { TranscriptionRequest } from '@anyai/core';
import { AIProviderError } from '@anyai/core';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('GeminiTranscriptionProvider', () => {
  let provider: GeminiTranscriptionProvider;
  let validConfig: GeminiTranscriptionConfig;

  beforeEach(() => {
    provider = new GeminiTranscriptionProvider();
    validConfig = {
      apiKey: 'test-gemini-api-key-1234567890',
    };
    mockFetch.mockReset();
  });

  describe('Provider Metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('Gemini Transcription');
    });

    it('should have version 1.0.0', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support multiple audio formats', () => {
      expect(provider.supportedFormats).toBeDefined();
      expect(provider.supportedFormats.length).toBeGreaterThan(0);
      expect(provider.supportedFormats).toContain('mp3');
      expect(provider.supportedFormats).toContain('wav');
      expect(provider.supportedFormats).toContain('ogg');
      expect(provider.supportedFormats).toContain('flac');
      expect(provider.supportedFormats).toContain('m4a');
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
        const invalidConfig = {} as GeminiTranscriptionConfig;
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration with empty API key', () => {
        const invalidConfig: GeminiTranscriptionConfig = { apiKey: '' };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should accept configuration with model', () => {
        const configWithModel: GeminiTranscriptionConfig = {
          ...validConfig,
          model: 'gemini-2.0-flash',
        };
        expect(provider.validateConfig(configWithModel)).toBe(true);
      });

      it('should accept configuration with timeout', () => {
        const configWithTimeout: GeminiTranscriptionConfig = { ...validConfig, timeout: 30000 };
        expect(provider.validateConfig(configWithTimeout)).toBe(true);
      });

      it('should accept configuration with default language', () => {
        const configWithLang: GeminiTranscriptionConfig = { ...validConfig, defaultLanguage: 'en' };
        expect(provider.validateConfig(configWithLang)).toBe(true);
      });
    });

    describe('configure()', () => {
      it('should configure provider with valid config', () => {
        expect(() => provider.configure(validConfig)).not.toThrow();
      });

      it('should throw error with invalid config', () => {
        const invalidConfig = {} as GeminiTranscriptionConfig;
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should throw error with empty API key', () => {
        const invalidConfig: GeminiTranscriptionConfig = { apiKey: '' };
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should configure with custom model', () => {
        const configWithModel: GeminiTranscriptionConfig = {
          ...validConfig,
          model: 'gemini-2.0-flash',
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
      const unconfiguredProvider = new GeminiTranscriptionProvider();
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
          candidates: [
            {
              content: {
                parts: [{ text: 'Hello world' }],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 100,
            candidatesTokenCount: 10,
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
          candidates: [
            {
              content: {
                parts: [{ text: 'Hei maailma' }],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 100,
            candidatesTokenCount: 10,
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

    it('should transcribe with timestamps requested', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: '[00:00:00.000 - 00:00:00.500] Hello\n[00:00:00.600 - 00:00:01.000] world',
                  },
                ],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 100,
            candidatesTokenCount: 20,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
        timestamps: true,
      };

      const result = await provider.transcribe(request);

      expect(result.segments).toBeDefined();
      expect(result.segments!.length).toBeGreaterThan(0);
    });

    it('should transcribe with custom model', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: 'Custom model test' }],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 100,
            candidatesTokenCount: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
        model: 'gemini-2.0-flash',
      };

      const result = await provider.transcribe(request);

      expect(result.text).toBe('Custom model test');
      expect(result.model).toBe('gemini-2.0-flash');
    });

    it('should transcribe with temperature', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: 'Temperature test' }],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 100,
            candidatesTokenCount: 10,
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

    it('should send base64 audio data in request', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: 'Base64 test' }],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 100,
            candidatesTokenCount: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      const body = JSON.parse(fetchCall[1].body as string) as {
        contents: Array<{ parts: Array<{ inline_data?: { data: string } }> }>;
      };
      const inlineData = body.contents[0]!.parts[0]!.inline_data;
      expect(inlineData).toBeDefined();
      expect(inlineData!.data).toBe(
        Buffer.from('fake-audio-content-for-testing').toString('base64')
      );
    });

    it('should use default model from config when not specified in request', async () => {
      provider.configure({ ...validConfig, model: 'gemini-2.0-flash' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: 'Default model' }],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 100,
            candidatesTokenCount: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      const result = await provider.transcribe(request);

      expect(result.model).toBe('gemini-2.0-flash');
    });

    it('should use default language from config when not specified in request', async () => {
      provider.configure({ ...validConfig, defaultLanguage: 'sv' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: 'Swedish text' }],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 100,
            candidatesTokenCount: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      const result = await provider.transcribe(request);

      expect(result.language).toBe('sv');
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
          candidates: [
            {
              content: {
                parts: [{ text: 'String content test' }],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 100,
            candidatesTokenCount: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: stringAudio,
      };

      const result = await provider.transcribe(request);

      expect(result.text).toBe('String content test');
    });

    it('should send correct API URL with model and key', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: 'URL test' }],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 100,
            candidatesTokenCount: 10,
          },
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      const url = fetchCall[0];
      expect(url).toContain('generativelanguage.googleapis.com');
      expect(url).toContain('key=' + validConfig.apiKey);
      expect(url).toContain('gemini-2.0-flash');
    });

    it('should estimate duration from audio size', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: 'Duration test' }],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 100,
            candidatesTokenCount: 10,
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

    it('should handle empty candidates response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [],
          usageMetadata: {
            promptTokenCount: 0,
            candidatesTokenCount: 0,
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

    it('should include gemini-2.0-flash model', async () => {
      const models = await provider.listModels();
      const flash = models.find((m) => m.id === 'gemini-2.0-flash');

      expect(flash).toBeDefined();
      expect(flash!.name).toBeDefined();
      expect(flash!.supportedFormats.length).toBeGreaterThan(0);
      expect(flash!.maxDuration).toBeGreaterThan(0);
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
        json: async () => ({ models: [] }),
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
      const unconfiguredProvider = new GeminiTranscriptionProvider();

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
