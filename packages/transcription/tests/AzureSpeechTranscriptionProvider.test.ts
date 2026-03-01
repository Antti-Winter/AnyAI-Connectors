/**
 * @file AzureSpeechTranscriptionProvider.test.ts
 * @description Tests for AzureSpeechTranscriptionProvider
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AzureSpeechTranscriptionProvider } from '../src/AzureSpeechTranscriptionProvider.js';
import type { AzureSpeechTranscriptionConfig } from '../src/AzureSpeechTranscriptionProvider.js';
import type { TranscriptionRequest } from '@anyai/core';
import { AIProviderError } from '@anyai/core';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('AzureSpeechTranscriptionProvider', () => {
  let provider: AzureSpeechTranscriptionProvider;
  let validConfig: AzureSpeechTranscriptionConfig;

  beforeEach(() => {
    provider = new AzureSpeechTranscriptionProvider();
    validConfig = {
      apiKey: 'test-azure-subscription-key-1234567890',
      region: 'eastus',
    };
    mockFetch.mockReset();
  });

  describe('Provider Metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('Azure Speech');
    });

    it('should have version 1.0.0', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support multiple audio formats', () => {
      expect(provider.supportedFormats).toBeDefined();
      expect(provider.supportedFormats.length).toBeGreaterThan(0);
      expect(provider.supportedFormats).toContain('wav');
      expect(provider.supportedFormats).toContain('ogg');
      expect(provider.supportedFormats).toContain('mp3');
      expect(provider.supportedFormats).toContain('flac');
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
        const invalidConfig = { region: 'eastus' } as AzureSpeechTranscriptionConfig;
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration with empty API key', () => {
        const invalidConfig: AzureSpeechTranscriptionConfig = { apiKey: '', region: 'eastus' };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should accept configuration with region', () => {
        const configWithRegion: AzureSpeechTranscriptionConfig = {
          ...validConfig,
          region: 'westeurope',
        };
        expect(provider.validateConfig(configWithRegion)).toBe(true);
      });

      it('should accept configuration with timeout', () => {
        const configWithTimeout: AzureSpeechTranscriptionConfig = {
          ...validConfig,
          timeout: 30000,
        };
        expect(provider.validateConfig(configWithTimeout)).toBe(true);
      });

      it('should accept configuration with default language', () => {
        const configWithLang: AzureSpeechTranscriptionConfig = {
          ...validConfig,
          defaultLanguage: 'en',
        };
        expect(provider.validateConfig(configWithLang)).toBe(true);
      });

      it('should accept configuration without region (uses default)', () => {
        const configNoRegion: AzureSpeechTranscriptionConfig = { apiKey: 'test-key' };
        expect(provider.validateConfig(configNoRegion)).toBe(true);
      });
    });

    describe('configure()', () => {
      it('should configure provider with valid config', () => {
        expect(() => provider.configure(validConfig)).not.toThrow();
      });

      it('should throw error with invalid config', () => {
        const invalidConfig = {} as AzureSpeechTranscriptionConfig;
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should throw error with empty API key', () => {
        const invalidConfig: AzureSpeechTranscriptionConfig = { apiKey: '', region: 'eastus' };
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should configure with custom region', () => {
        const configWithRegion: AzureSpeechTranscriptionConfig = {
          ...validConfig,
          region: 'northeurope',
        };
        expect(() => provider.configure(configWithRegion)).not.toThrow();
      });
    });
  });

  describe('Transcription', () => {
    const testAudio = {
      name: 'test.wav',
      content: Buffer.from('fake-audio-content-for-testing'),
      mimeType: 'audio/wav',
    };

    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should require configuration before transcribe', async () => {
      const unconfiguredProvider = new AzureSpeechTranscriptionProvider();
      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await expect(unconfiguredProvider.transcribe(request)).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should transcribe basic audio file with simple format', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          RecognitionStatus: 'Success',
          DisplayText: 'Hello world',
          Duration: 55000000,
          Offset: 0,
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
          RecognitionStatus: 'Success',
          DisplayText: 'Hei maailma',
          Duration: 42000000,
          Offset: 0,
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

    it('should transcribe with timestamps (detailed format)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          RecognitionStatus: 'Success',
          NBest: [
            {
              Confidence: 0.95,
              Display: 'Hello world',
              Words: [
                { Word: 'Hello', Offset: 0, Duration: 5000000, Confidence: 0.98 },
                { Word: 'world', Offset: 6000000, Duration: 4000000, Confidence: 0.92 },
              ],
            },
          ],
          Duration: 100000000,
          Offset: 0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
        timestamps: true,
      };

      const result = await provider.transcribe(request);

      expect(result.words).toBeDefined();
      expect(result.words).toHaveLength(2);
      expect(result.words![0]!.word).toBe('Hello');
      expect(result.words![0]!.start).toBe(0);
      expect(result.words![0]!.end).toBe(0.5);
      expect(result.words![0]!.confidence).toBe(0.98);
      expect(result.words![1]!.word).toBe('world');
      expect(result.words![1]!.start).toBe(0.6);
      expect(result.words![1]!.confidence).toBe(0.92);
    });

    it('should include correct Ocp-Apim-Subscription-Key header', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          RecognitionStatus: 'Success',
          DisplayText: 'Header test',
          Duration: 10000000,
          Offset: 0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      const headers = fetchCall[1].headers as Record<string, string>;
      expect(headers['Ocp-Apim-Subscription-Key']).toBe('test-azure-subscription-key-1234567890');
    });

    it('should use correct regional endpoint', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          RecognitionStatus: 'Success',
          DisplayText: 'Region test',
          Duration: 10000000,
          Offset: 0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(fetchCall[0]).toContain('eastus.stt.speech.microsoft.com');
    });

    it('should use custom region when configured', async () => {
      provider.configure({ ...validConfig, region: 'westeurope' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          RecognitionStatus: 'Success',
          DisplayText: 'Custom region test',
          Duration: 10000000,
          Offset: 0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(fetchCall[0]).toContain('westeurope.stt.speech.microsoft.com');
    });

    it('should set correct Content-Type header for audio', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          RecognitionStatus: 'Success',
          DisplayText: 'Content type test',
          Duration: 10000000,
          Offset: 0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      const headers = fetchCall[1].headers as Record<string, string>;
      expect(headers['Content-Type']).toBe('audio/wav');
    });

    it('should use default language from config when not specified in request', async () => {
      provider.configure({ ...validConfig, defaultLanguage: 'fi' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          RecognitionStatus: 'Success',
          DisplayText: 'Default language',
          Duration: 10000000,
          Offset: 0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      const result = await provider.transcribe(request);

      expect(result.language).toBe('fi');
    });

    it('should convert Duration from 100-nanosecond units to seconds', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          RecognitionStatus: 'Success',
          DisplayText: 'Duration test',
          Duration: 50000000,
          Offset: 0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      const result = await provider.transcribe(request);

      expect(result.duration).toBe(5);
    });

    it('should use default region when not configured', async () => {
      provider.configure({ apiKey: 'test-key' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          RecognitionStatus: 'Success',
          DisplayText: 'Default region test',
          Duration: 10000000,
          Offset: 0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(fetchCall[0]).toContain('eastus.stt.speech.microsoft.com');
    });

    it('should transcribe with string content audio', async () => {
      const stringAudio = {
        name: 'test.wav',
        content: 'base64-audio-string',
        mimeType: 'audio/wav',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          RecognitionStatus: 'Success',
          DisplayText: 'String content test',
          Duration: 10000000,
          Offset: 0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: stringAudio,
      };

      const result = await provider.transcribe(request);

      expect(result.text).toBe('String content test');
    });

    it('should transcribe with mp3 format audio', async () => {
      const mp3Audio = {
        name: 'test.mp3',
        content: Buffer.from('fake-mp3-content'),
        mimeType: 'audio/mp3',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          RecognitionStatus: 'Success',
          DisplayText: 'MP3 format test',
          Duration: 10000000,
          Offset: 0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: mp3Audio,
      };

      const result = await provider.transcribe(request);

      expect(result.text).toBe('MP3 format test');
    });

    it('should handle NoMatch recognition status', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          RecognitionStatus: 'NoMatch',
          Duration: 0,
          Offset: 0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: testAudio,
      };

      await expect(provider.transcribe(request)).rejects.toThrow(AIProviderError);
    });
  });

  describe('Error Handling', () => {
    const testAudio = {
      name: 'test.wav',
      content: Buffer.from('fake-audio-content-for-testing'),
      mimeType: 'audio/wav',
    };

    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should handle 401 unauthorized error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        text: async () => 'Invalid subscription key',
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

    it('should include azure-speech-default model', async () => {
      const models = await provider.listModels();
      const azureDefault = models.find((m) => m.id === 'azure-speech-default');

      expect(azureDefault).toBeDefined();
      expect(azureDefault!.name).toBeDefined();
      expect(azureDefault!.supportedFormats.length).toBeGreaterThan(0);
      expect(azureDefault!.maxDuration).toBe(60);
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
        json: async () => ({}),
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
      const unconfiguredProvider = new AzureSpeechTranscriptionProvider();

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

  describe('Azure-specific Language Code Mapping', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should map en to en-US in API call', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          RecognitionStatus: 'Success',
          DisplayText: 'English test',
          Duration: 10000000,
          Offset: 0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: {
          name: 'test.wav',
          content: Buffer.from('fake'),
          mimeType: 'audio/wav',
        },
        language: 'en',
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(fetchCall[0]).toContain('language=en-US');
    });

    it('should map fi to fi-FI in API call', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          RecognitionStatus: 'Success',
          DisplayText: 'Finnish test',
          Duration: 10000000,
          Offset: 0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: {
          name: 'test.wav',
          content: Buffer.from('fake'),
          mimeType: 'audio/wav',
        },
        language: 'fi',
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(fetchCall[0]).toContain('language=fi-FI');
    });

    it('should map sv to sv-SE in API call', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          RecognitionStatus: 'Success',
          DisplayText: 'Swedish test',
          Duration: 10000000,
          Offset: 0,
        }),
      });

      const request: TranscriptionRequest = {
        audio: {
          name: 'test.wav',
          content: Buffer.from('fake'),
          mimeType: 'audio/wav',
        },
        language: 'sv',
      };

      await provider.transcribe(request);

      const fetchCall = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(fetchCall[0]).toContain('language=sv-SE');
    });
  });
});
