/**
 * @file GoogleTTSProvider.test.ts
 * @description Tests for GoogleTTSProvider
 * Using mocks to minimize API costs as per instructions
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GoogleTTSProvider } from '../src/GoogleTTSProvider.js';
import type { GoogleTTSProviderConfig } from '../src/GoogleTTSProvider.js';
import type { TTSRequest } from '@anyai/core';

// Mock Google Cloud Text-to-Speech SDK
vi.mock('@google-cloud/text-to-speech', () => {
  // Create mock audio data (8KB)
  const mockAudioData = Buffer.alloc(8192);
  for (let i = 0; i < mockAudioData.length; i++) {
    mockAudioData[i] = Math.floor(Math.random() * 256);
  }

  const mockClient = {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    synthesizeSpeech: vi.fn().mockImplementation((request: any) => {
      const response = {
        audioContent: mockAudioData,
        ...(request.enableTimePointing && {
          timepoints: [
            { markName: 'word1', timeSeconds: 0.1 },
            { markName: 'word2', timeSeconds: 0.3 },
            { markName: 'mark1', timeSeconds: 0.5 },
          ],
        }),
      };
      return Promise.resolve([response]);
    }),
    listVoices: vi.fn().mockResolvedValue([
      {
        voices: [
          {
            name: 'en-US-Neural2-A',
            ssmlGender: 'FEMALE',
            languageCodes: ['en-US'],
            naturalSampleRateHertz: 24000,
          },
          {
            name: 'en-US-Neural2-D',
            ssmlGender: 'MALE',
            languageCodes: ['en-US'],
            naturalSampleRateHertz: 24000,
          },
          {
            name: 'fi-FI-Wavenet-A',
            ssmlGender: 'FEMALE',
            languageCodes: ['fi-FI'],
            naturalSampleRateHertz: 24000,
          },
          {
            name: 'sv-SE-Wavenet-A',
            ssmlGender: 'FEMALE',
            languageCodes: ['sv-SE'],
            naturalSampleRateHertz: 24000,
          },
        ],
      },
    ]),
  };

  return {
    TextToSpeechClient: vi.fn(() => mockClient),
  };
});

describe('GoogleTTSProvider', () => {
  let provider: GoogleTTSProvider;
  let validConfig: GoogleTTSProviderConfig;

  beforeEach(() => {
    provider = new GoogleTTSProvider();
    validConfig = {
      apiKey: 'test-google-api-key-1234567890abcdef',
      projectId: 'test-project-123',
    };
    vi.clearAllMocks();
  });

  describe('Provider Metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('Google Cloud TTS');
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
      expect(provider.supportedVoices).toContain('en-US-Neural2-A');
      expect(provider.supportedVoices).toContain('en-US-Neural2-D');
      expect(provider.supportedVoices).toContain('en-US-Wavenet-A');
    });

    it('should support Finnish neural voices', () => {
      expect(provider.supportedVoices).toContain('fi-FI-Wavenet-A');
      expect(provider.supportedVoices).toContain('fi-FI-Standard-A');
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

    it('should have supportsStreaming = true', () => {
      expect(provider.supportsStreaming).toBe(true);
    });

    it('should have supportsVoiceCloning = true', () => {
      expect(provider.supportsVoiceCloning).toBe(true);
    });
  });

  describe('Configuration', () => {
    describe('validateConfig()', () => {
      it('should validate valid configuration with API key and projectId', () => {
        expect(provider.validateConfig(validConfig)).toBe(true);
      });

      it('should validate valid configuration with only API key', () => {
        const configWithApiKey = { apiKey: 'test-key' };
        expect(provider.validateConfig(configWithApiKey)).toBe(true);
      });

      it('should validate valid configuration with credentials path', () => {
        const configWithCreds = {
          credentialsPath: '/path/to/service-account.json',
        };
        expect(provider.validateConfig(configWithCreds)).toBe(true);
      });

      it('should reject configuration without API key or credentials', () => {
        const invalidConfig = { projectId: 'test-project' } as GoogleTTSProviderConfig;
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration with empty API key', () => {
        const invalidConfig = { apiKey: '', projectId: 'test-project' };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration with empty credentials path', () => {
        const invalidConfig = { credentialsPath: '' };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should accept configuration with default voice', () => {
        const configWithVoice = { ...validConfig, defaultVoice: 'en-US-Neural2-A' };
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
        const invalidConfig = {} as GoogleTTSProviderConfig;
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should throw error without API key or credentials', () => {
        const invalidConfig = { projectId: 'test-project' } as GoogleTTSProviderConfig;
        expect(() => provider.configure(invalidConfig)).toThrow();
      });

      it('should configure with API key only', () => {
        const configWithApiKey = { apiKey: 'test-key' };
        expect(() => provider.configure(configWithApiKey)).not.toThrow();
      });

      it('should configure with credentials path', () => {
        const configWithCreds = { credentialsPath: '/path/to/creds.json' };
        expect(() => provider.configure(configWithCreds)).not.toThrow();
      });
    });
  });

  describe('synthesizeSpeech()', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should throw error if provider not configured', async () => {
      const unconfiguredProvider = new GoogleTTSProvider();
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
      const longText = 'a'.repeat(50000);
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
        voice: 'en-US-Neural2-D',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.voice).toBe('en-US-Neural2-D');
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
        voice: 'en-US-Neural2-A',
        language: 'en',
        speed: 1.2,
        pitch: 1.1,
        volume: 0.9,
        format: 'mp3',
        sampleRate: 24000,
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.voice).toBe('en-US-Neural2-A');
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

    it('should synthesize speech with audio profile', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        audioProfile: 'headphone-class-device',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
      expect(response.audioData).toBeDefined();
    });

    it('should synthesize speech with audio profile for small bluetooth speaker', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        audioProfile: 'small-bluetooth-speaker-class-device',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
    });

    it('should synthesize speech with audio profile for car audio', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        audioProfile: 'car-audio',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
    });

    it('should synthesize speech with voice effects', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        effectsProfileId: ['small-bluetooth-speaker-class-device'],
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
      expect(response.audioData).toBeDefined();
    });

    it('should synthesize speech with multiple voice effects', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        effectsProfileId: ['small-bluetooth-speaker-class-device', 'large-automotive-class-device'],
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
    });

    it('should synthesize speech with timepoint enabled', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        enableTimePointing: true,
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
      expect(response.timepoints).toBeDefined();
      expect(Array.isArray(response.timepoints)).toBe(true);
    });

    it('should synthesize speech with SSML marks and timepoint enabled', async () => {
      const request: TTSRequest = {
        text: '<speak>Hello <mark name="mark1"/> world</speak>',
        enableTimePointing: true,
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
      expect(response.timepoints).toBeDefined();
      if (response.timepoints) {
        expect(response.timepoints.length).toBeGreaterThan(0);
        response.timepoints.forEach((tp) => {
          expect(tp.markName).toBeDefined();
          expect(typeof tp.timeSeconds).toBe('number');
        });
      }
    });

    it('should synthesize speech with all advanced features', async () => {
      const request: TTSRequest = {
        text: '<speak>Hello <mark name="start"/> world</speak>',
        voice: 'en-US-Neural2-A',
        audioProfile: 'headphone-class-device',
        effectsProfileId: ['small-bluetooth-speaker-class-device'],
        enableTimePointing: true,
        format: 'mp3',
        sampleRate: 24000,
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
      expect(response.audioData).toBeDefined();
      expect(response.timepoints).toBeDefined();
    });
  });

  describe('listVoices()', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should throw error if provider not configured', async () => {
      const unconfiguredProvider = new GoogleTTSProvider();
      await expect(unconfiguredProvider.listVoices()).rejects.toThrow('not configured');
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

  describe('synthesizeSpeechStream()', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should throw error if provider not configured', async () => {
      const unconfiguredProvider = new GoogleTTSProvider();
      const request: TTSRequest = { text: 'Hello streaming', voice: 'en-US-Chirp3-HD-Charon' };

      const iterator = unconfiguredProvider.synthesizeSpeechStream(request);
      await expect(iterator.next()).rejects.toThrow('not configured');
    });

    it('should throw error for non-Chirp3-HD voices', async () => {
      const request: TTSRequest = { text: 'Hello streaming', voice: 'en-US-Neural2-A' };

      const iterator = provider.synthesizeSpeechStream(request);
      await expect(iterator.next()).rejects.toThrow('Chirp 3 HD voices');
    });

    it('should stream audio chunks with Chirp3-HD voice', async () => {
      const request: TTSRequest = {
        text: 'Hello streaming world',
        voice: 'en-US-Chirp3-HD-Charon',
      };

      const chunks: AudioChunk[] = [];
      for await (const chunk of provider.synthesizeSpeechStream(request)) {
        chunks.push(chunk);
      }

      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks[0]).toHaveProperty('data');
      expect(chunks[0]).toHaveProperty('format');
      expect(chunks[0]).toHaveProperty('isLast');

      // Last chunk should have isLast = true
      expect(chunks[chunks.length - 1]?.isLast).toBe(true);
    });

    it('should throw error for empty text', async () => {
      const request: TTSRequest = { text: '', voice: 'en-US-Chirp3-HD-Charon' };

      const iterator = provider.synthesizeSpeechStream(request);
      await expect(iterator.next()).rejects.toThrow('Text cannot be empty');
    });

    it('should support SSML input with Chirp3-HD voice', async () => {
      const request: TTSRequest = {
        text: '<speak>Hello <break time="200ms"/> world</speak>',
        voice: 'en-US-Chirp3-HD-Charon',
      };

      const chunks: AudioChunk[] = [];
      for await (const chunk of provider.synthesizeSpeechStream(request)) {
        chunks.push(chunk);
      }

      expect(chunks.length).toBeGreaterThan(0);
    });
  });

  describe('cloneVoice()', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should throw error if provider not configured', async () => {
      const unconfiguredProvider = new GoogleTTSProvider();
      const audioFile = {
        name: 'test.wav',
        content: Buffer.alloc(200000),
        mimeType: 'audio/wav',
      };
      const voiceName = 'MyCustomVoice';

      await expect(unconfiguredProvider.cloneVoice(audioFile, voiceName)).rejects.toThrow(
        'not configured'
      );
    });

    it('should throw error for empty audio file', async () => {
      const audioFile = {
        name: 'test.wav',
        content: Buffer.alloc(0),
        mimeType: 'audio/wav',
      };
      const voiceName = 'MyCustomVoice';

      await expect(provider.cloneVoice(audioFile, voiceName)).rejects.toThrow(
        'Audio file cannot be empty'
      );
    });

    it('should throw error for empty voice name', async () => {
      const audioFile = {
        name: 'test.wav',
        content: Buffer.alloc(200000),
        mimeType: 'audio/wav',
      };
      const voiceName = '';

      await expect(provider.cloneVoice(audioFile, voiceName)).rejects.toThrow(
        'Voice name cannot be empty'
      );
    });

    it('should throw error for audio file that is too short', async () => {
      const audioFile = {
        name: 'test.wav',
        content: Buffer.alloc(1000), // Too short
        mimeType: 'audio/wav',
      };
      const voiceName = 'MyCustomVoice';

      await expect(provider.cloneVoice(audioFile, voiceName)).rejects.toThrow('too short');
    });

    it('should create custom voice and return voice info', async () => {
      const audioFile = {
        name: 'test.wav',
        content: Buffer.alloc(200000), // Sufficient size
        mimeType: 'audio/wav',
      };
      const voiceName = 'MyCustomVoice';

      const voiceInfo = await provider.cloneVoice(audioFile, voiceName);

      expect(voiceInfo).toBeDefined();
      expect(voiceInfo.name).toBe(voiceName);
      expect(voiceInfo.id).toContain('custom-mycustomvoice');
      expect(voiceInfo.language).toBe('en');
      expect(voiceInfo.description).toContain('Chirp 3 Instant Custom Voice');
    });

    it('should throw error if projectId is not configured', async () => {
      const configWithoutProject = { ...validConfig };
      delete configWithoutProject.projectId;
      provider.configure(configWithoutProject);

      const audioFile = {
        name: 'test.wav',
        content: Buffer.alloc(200000),
        mimeType: 'audio/wav',
      };
      const voiceName = 'MyCustomVoice';

      await expect(provider.cloneVoice(audioFile, voiceName)).rejects.toThrow(
        'Project ID is required for voice cloning'
      );
    });
  });

  describe('synthesizeLongAudio()', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should throw error if provider not configured', async () => {
      const unconfiguredProvider = new GoogleTTSProvider();
      const request: TTSRequest = { text: 'a'.repeat(6000) };

      await expect(unconfiguredProvider.synthesizeLongAudio(request)).rejects.toThrow(
        'not configured'
      );
    });

    it('should throw error for empty text', async () => {
      const request: TTSRequest = { text: '' };

      await expect(provider.synthesizeLongAudio(request)).rejects.toThrow('Text cannot be empty');
    });

    it('should require projectId in configuration', async () => {
      const configWithoutProject = { apiKey: 'test-key' };
      const providerWithoutProject = new GoogleTTSProvider();
      providerWithoutProject.configure(configWithoutProject);

      const request: TTSRequest = { text: 'a'.repeat(6000) };

      // Should throw error due to missing projectId
      await expect(providerWithoutProject.synthesizeLongAudio(request)).rejects.toThrow();
    });
  });

  describe('Operations API', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    describe('getOperationStatus()', () => {
      it('should throw error if provider not configured', async () => {
        const unconfiguredProvider = new GoogleTTSProvider();

        await expect(unconfiguredProvider.getOperationStatus('operation-123')).rejects.toThrow(
          'not configured'
        );
      });
    });

    describe('cancelOperation()', () => {
      it('should throw error if provider not configured', async () => {
        const unconfiguredProvider = new GoogleTTSProvider();

        await expect(unconfiguredProvider.cancelOperation('operation-123')).rejects.toThrow(
          'not configured'
        );
      });
    });

    describe('deleteOperation()', () => {
      it('should throw error if provider not configured', async () => {
        const unconfiguredProvider = new GoogleTTSProvider();

        await expect(unconfiguredProvider.deleteOperation('operation-123')).rejects.toThrow(
          'not configured'
        );
      });
    });
  });
});
