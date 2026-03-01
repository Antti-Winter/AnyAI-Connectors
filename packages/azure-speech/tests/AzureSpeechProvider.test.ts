/**
 * @file AzureSpeechProvider.test.ts
 * @description Tests for AzureSpeechProvider
 * Using mocks to minimize API costs as per instructions
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AzureSpeechProvider } from '../src/AzureSpeechProvider.js';
import type { AzureSpeechProviderConfig } from '../src/AzureSpeechProvider.js';
import type { TTSRequest, AudioChunk } from '@anyai/core';

// Mock Azure SDK
vi.mock('microsoft-cognitiveservices-speech-sdk', () => {
  // Create mock audio data (8KB)
  const mockAudioData = new Uint8Array(8192);
  for (let i = 0; i < mockAudioData.length; i++) {
    mockAudioData[i] = Math.floor(Math.random() * 256);
  }

  interface MockSynthesisResult {
    reason: number;
    audioData: Uint8Array;
    errorDetails?: string;
  }

  const mockSynthesizer = {
    speakSsmlAsync: vi.fn(
      (
        ssml: string,
        onSuccess: (result: MockSynthesisResult) => void,
        _onError: (error: string) => void
      ) => {
        // Simulate success
        setTimeout(() => {
          onSuccess({
            reason: 3, // SynthesizingAudioCompleted
            audioData: mockAudioData,
            errorDetails: '',
          });
        }, 10);
      }
    ),
    close: vi.fn(),
  };

  return {
    SpeechConfig: {
      fromSubscription: vi.fn(() => ({
        speechSynthesisVoiceName: '',
        speechSynthesisOutputFormat: 0,
      })),
    },
    AudioConfig: {
      fromDefaultSpeakerOutput: vi.fn(() => ({})),
    },
    SpeechSynthesizer: vi.fn(() => mockSynthesizer),
    ResultReason: {
      SynthesizingAudioCompleted: 3,
      Canceled: 2,
    },
    SpeechSynthesisOutputFormat: {
      Audio16Khz32KBitRateMonoMp3: 0,
      Audio24Khz48KBitRateMonoMp3: 1,
      Audio48Khz96KBitRateMonoMp3: 2,
      Riff16Khz16BitMonoPcm: 3,
      Riff24Khz16BitMonoPcm: 4,
      Riff48Khz16BitMonoPcm: 5,
      Ogg24Khz16BitMonoOpus: 6,
    },
  };
});

describe('AzureSpeechProvider', () => {
  let provider: AzureSpeechProvider;
  let validConfig: AzureSpeechProviderConfig;

  beforeEach(() => {
    provider = new AzureSpeechProvider();
    validConfig = {
      apiKey: 'test-azure-subscription-key-1234567890abcdef',
      region: 'westeurope',
    };
    vi.clearAllMocks();
  });

  describe('Provider Metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('Azure Speech');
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

    it('should support English neural voices', () => {
      expect(provider.supportedVoices).toContain('en-US-AriaNeural');
      expect(provider.supportedVoices).toContain('en-US-JennyNeural');
      expect(provider.supportedVoices).toContain('en-US-GuyNeural');
    });

    it('should support Finnish neural voices', () => {
      expect(provider.supportedVoices).toContain('fi-FI-NooraNeural');
      expect(provider.supportedVoices).toContain('fi-FI-HarriNeural');
    });

    it('should support multilingual voices', () => {
      expect(provider.supportedLanguages).toContain('fi');
      expect(provider.supportedLanguages).toContain('sv');
      expect(provider.supportedLanguages).toContain('de');
      expect(provider.supportedLanguages).toContain('fr');
      expect(provider.supportedLanguages).toContain('es');
      expect(provider.supportedLanguages).toContain('ja');
      expect(provider.supportedLanguages).toContain('zh');
    });
  });

  describe('Configuration', () => {
    describe('validateConfig()', () => {
      it('should validate valid configuration', () => {
        expect(provider.validateConfig(validConfig)).toBe(true);
      });

      it('should reject configuration without API key', () => {
        const invalidConfig = { region: 'westeurope' } as AzureSpeechProviderConfig;
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration with empty API key', () => {
        const invalidConfig = { apiKey: '', region: 'westeurope' };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration without region', () => {
        const invalidConfig = { apiKey: 'test-key' } as AzureSpeechProviderConfig;
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration with empty region', () => {
        const invalidConfig = { apiKey: 'test-key', region: '' };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should accept configuration with default voice', () => {
        const configWithVoice = { ...validConfig, defaultVoice: 'en-US-AriaNeural' };
        expect(provider.validateConfig(configWithVoice)).toBe(true);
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
        const invalidConfig = {} as AzureSpeechProviderConfig;
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should throw error without API key', () => {
        const invalidConfig = { region: 'westeurope' } as AzureSpeechProviderConfig;
        expect(() => provider.configure(invalidConfig)).toThrow();
      });

      it('should throw error without region', () => {
        const invalidConfig = { apiKey: 'test-key' } as AzureSpeechProviderConfig;
        expect(() => provider.configure(invalidConfig)).toThrow();
      });
    });
  });

  describe('synthesizeSpeech()', () => {
    beforeEach(async () => {
      provider.configure(validConfig);

      // Setup default mock behavior
      const sdk = await import('microsoft-cognitiveservices-speech-sdk');
      const mockSynthesizer = new sdk.SpeechSynthesizer();
      const mockAudioData = Buffer.from('fake-audio-data');

      vi.mocked(mockSynthesizer.speakSsmlAsync).mockImplementation(
        (
          _ssml: string,
          successCallback: (result: { reason: number; audioData: ArrayBuffer }) => void
        ) => {
          successCallback({
            reason: 3, // ResultReason.SynthesizingAudioCompleted
            audioData: new Uint8Array(mockAudioData).buffer,
          });
        }
      );
    });

    it('should throw error if provider not configured', async () => {
      const unconfiguredProvider = new AzureSpeechProvider();
      const request: TTSRequest = { text: 'Hello world' };
      await expect(unconfiguredProvider.synthesizeSpeech(request)).rejects.toThrow(
        'not configured'
      );
    });

    it('should throw error for empty text', async () => {
      const request: TTSRequest = { text: '' };
      await expect(provider.synthesizeSpeech(request)).rejects.toThrow('Text cannot be empty');
    });

    it('should throw error for whitespace-only text', async () => {
      const request: TTSRequest = { text: '   ' };
      await expect(provider.synthesizeSpeech(request)).rejects.toThrow('Text cannot be empty');
    });

    it('should throw error for text exceeding maximum length', async () => {
      const longText = 'a'.repeat(100000);
      const request: TTSRequest = { text: longText };
      await expect(provider.synthesizeSpeech(request)).rejects.toThrow();
    });

    it('should synthesize speech with minimal request', async () => {
      const request: TTSRequest = { text: 'Hello world' };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
      expect(response.audioData).toBeDefined();
      expect(response.format).toBe('mp3');
      expect(response.duration).toBeGreaterThan(0);
    });

    it('should synthesize speech with voice parameter', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        voice: 'en-US-JennyNeural',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.voice).toBe('en-US-JennyNeural');
    });

    it('should synthesize speech with language parameter', async () => {
      const request: TTSRequest = {
        text: 'Hei maailma',
        language: 'fi',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.language).toBe('fi');
    });

    it('should synthesize speech with speed parameter', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        speed: 1.5,
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
    });

    it('should synthesize speech with pitch parameter', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        pitch: 1.2,
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
    });

    it('should synthesize speech with volume parameter', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        volume: 0.8,
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
    });

    it('should synthesize speech with WAV format', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        format: 'wav',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.format).toBe('wav');
    });

    it('should synthesize speech with OGG format', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        format: 'ogg',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.format).toBe('ogg');
    });

    it('should synthesize speech with FLAC format', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        format: 'flac',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.format).toBe('flac');
    });

    it('should synthesize speech with sampleRate 16000', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        sampleRate: 16000,
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.sampleRate).toBe(16000);
    });

    it('should synthesize speech with sampleRate 24000', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        sampleRate: 24000,
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.sampleRate).toBe(24000);
    });

    it('should synthesize speech with sampleRate 48000', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        sampleRate: 48000,
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.sampleRate).toBe(48000);
    });

    it('should synthesize speech with all parameters', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        voice: 'en-US-AriaNeural',
        language: 'en',
        speed: 1.2,
        pitch: 1.1,
        volume: 0.9,
        format: 'mp3',
        sampleRate: 24000,
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.voice).toBe('en-US-AriaNeural');
      expect(response.language).toBe('en');
      expect(response.format).toBe('mp3');
      expect(response.sampleRate).toBe(24000);
    });

    it('should use provided SSML without modification', async () => {
      const request: TTSRequest = {
        text: '<speak>Hello <break time="500ms"/> world</speak>',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
    });

    it('should handle prosody tags in SSML', async () => {
      const request: TTSRequest = {
        text: '<speak><prosody rate="slow" pitch="+10Hz">Hello world</prosody></speak>',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
    });

    it('should handle emphasis in SSML', async () => {
      const request: TTSRequest = {
        text: '<speak>This is <emphasis level="strong">very important</emphasis></speak>',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
    });
  });

  describe('listVoices()', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should return array of voices', async () => {
      const voices = await provider.listVoices();
      expect(Array.isArray(voices)).toBe(true);
      expect(voices.length).toBeGreaterThan(0);
    });

    it('should return voices with required properties', async () => {
      const voices = await provider.listVoices();
      const firstVoice = voices[0];

      expect(firstVoice).toHaveProperty('id');
      expect(firstVoice).toHaveProperty('name');
      expect(firstVoice).toHaveProperty('language');
    });

    it('should return English voices', async () => {
      const voices = await provider.listVoices();
      const enVoices = voices.filter((v) => v.language === 'en');
      expect(enVoices.length).toBeGreaterThan(0);
    });

    it('should return Finnish voices', async () => {
      const voices = await provider.listVoices();
      const fiVoices = voices.filter((v) => v.language === 'fi');
      expect(fiVoices.length).toBeGreaterThan(0);
    });

    it('should include voice gender information', async () => {
      const voices = await provider.listVoices();
      const voicesWithGender = voices.filter((v) => v.gender !== undefined);
      expect(voicesWithGender.length).toBeGreaterThan(0);
    });

    it('should include voice descriptions', async () => {
      const voices = await provider.listVoices();
      const voicesWithDesc = voices.filter((v) => v.description !== undefined);
      expect(voicesWithDesc.length).toBeGreaterThan(0);
    });
  });

  describe('synthesizeSpeechStream()', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should throw error if provider not configured', async () => {
      const unconfiguredProvider = new AzureSpeechProvider();
      const request: TTSRequest = { text: 'Hello streaming' };

      const iterator = unconfiguredProvider.synthesizeSpeechStream(request);
      await expect(iterator.next()).rejects.toThrow('Provider not configured');
    });

    it('should stream audio in chunks', async () => {
      const request: TTSRequest = { text: 'Hello streaming world' };

      const chunks: AudioChunk[] = [];
      for await (const chunk of provider.synthesizeSpeechStream(request)) {
        chunks.push(chunk);
      }

      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks[0]).toHaveProperty('data');
      expect(chunks[0]).toHaveProperty('format');
      expect(chunks[0]).toHaveProperty('isLast');
      expect(chunks[0].data).toBeInstanceOf(Buffer);
    });

    it('should set isLast flag correctly on final chunk', async () => {
      const request: TTSRequest = { text: 'Test' };

      const chunks: AudioChunk[] = [];
      for await (const chunk of provider.synthesizeSpeechStream(request)) {
        chunks.push(chunk);
      }

      const lastChunk = chunks[chunks.length - 1];
      expect(lastChunk?.isLast).toBe(true);

      // All except last should be false
      for (let i = 0; i < chunks.length - 1; i++) {
        expect(chunks[i]?.isLast).toBe(false);
      }
    });

    it('should respect format parameter', async () => {
      const request: TTSRequest = { text: 'Hello', format: 'wav' };

      const chunks: AudioChunk[] = [];
      for await (const chunk of provider.synthesizeSpeechStream(request)) {
        chunks.push(chunk);
      }

      expect(chunks[0]?.format).toBe('wav');
    });

    it('should handle errors during streaming', async () => {
      const request: TTSRequest = { text: '' };

      const iterator = provider.synthesizeSpeechStream(request);
      await expect(iterator.next()).rejects.toThrow();
    });
  });

  describe('cloneVoice()', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should throw informative error with Azure Speech Studio instructions', async () => {
      const audioFile = {
        data: Buffer.from('fake audio data'),
        mimeType: 'audio/wav',
      };
      const voiceName = 'MyCustomVoice';

      await expect(provider.cloneVoice(audioFile, voiceName)).rejects.toThrow(
        'Voice cloning requires manual setup in Azure Speech Studio'
      );
      await expect(provider.cloneVoice(audioFile, voiceName)).rejects.toThrow(
        'https://speech.microsoft.com/portal'
      );
    });
  });

  describe('Provider metadata', () => {
    it('should have supportsStreaming = true', () => {
      expect(provider.supportsStreaming).toBe(true);
    });

    it('should have supportsVoiceCloning = true', () => {
      expect(provider.supportsVoiceCloning).toBe(true);
    });
  });

  describe('listVoices() with language filtering', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should filter by language when language parameter provided', async () => {
      const voices = await provider.listVoices('en');

      expect(voices.length).toBeGreaterThan(0);
      voices.forEach((voice) => {
        expect(voice.language).toBe('en');
      });
    });

    it('should return all voices when language is "auto"', async () => {
      const allVoices = await provider.listVoices();
      const autoVoices = await provider.listVoices('auto');

      expect(autoVoices.length).toBe(allVoices.length);
    });

    it('should return all voices when no language specified', async () => {
      const voices = await provider.listVoices();

      expect(voices.length).toBeGreaterThan(0);
      // Should include multiple languages
      const languages = new Set(voices.map((v) => v.language));
      expect(languages.size).toBeGreaterThan(1);
    });

    it('should filter Finnish voices correctly', async () => {
      const voices = await provider.listVoices('fi');

      expect(voices.length).toBeGreaterThan(0);
      voices.forEach((voice) => {
        expect(voice.language).toBe('fi');
      });
    });

    it('should filter Chinese voices correctly', async () => {
      const voices = await provider.listVoices('zh');

      expect(voices.length).toBeGreaterThan(0);
      voices.forEach((voice) => {
        expect(voice.language).toBe('zh');
      });
    });
  });

  describe('healthCheck()', () => {
    it('should return false when not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true when configured', async () => {
      provider.configure(validConfig);
      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });
  });
});
