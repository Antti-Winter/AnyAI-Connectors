/**
 * Tests for TTS types
 */

import { describe, it, expect } from 'vitest';
import type {
  ITTSProvider,
  TTSProviderConfig,
  TTSRequest,
  TTSResponse,
  VoiceInfo,
  AudioFormat,
} from '../../src/types/tts.js';
import type { SupportedLanguage } from '../../src/types/common.js';

describe('TTS Types', () => {
  describe('ITTSProvider interface', () => {
    it('should enforce required properties', () => {
      const mockProvider: ITTSProvider = {
        name: 'TestTTSProvider',
        version: '1.0.0',
        supportedLanguages: ['en', 'fi'],
        supportedVoices: ['voice-1', 'voice-2'],
        configure: () => {},
        synthesizeSpeech: async () => ({
          format: 'mp3',
          duration: 5.0,
          sampleRate: 44100,
          voice: 'voice-1',
          language: 'en',
        }),
        listVoices: async () => [
          {
            id: 'voice-1',
            name: 'Voice One',
            language: 'en',
          },
        ],
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      expect(mockProvider.name).toBe('TestTTSProvider');
      expect(mockProvider.version).toBe('1.0.0');
      expect(mockProvider.supportedLanguages).toHaveLength(2);
      expect(mockProvider.supportedVoices).toHaveLength(2);
    });

    it('should support mp3, wav, ogg, and flac audio formats', () => {
      const formats: AudioFormat[] = ['mp3', 'wav', 'ogg', 'flac'];
      expect(formats).toHaveLength(4);
    });
  });

  describe('TTSProviderConfig', () => {
    it('should extend AIProviderConfig with TTS-specific options', () => {
      const config: TTSProviderConfig = {
        apiKey: 'test-key',
        model: 'tts-model-1',
        defaultVoice: 'voice-en-1',
        defaultLanguage: 'en',
      };

      expect(config.apiKey).toBe('test-key');
      expect(config.model).toBe('tts-model-1');
      expect(config.defaultVoice).toBe('voice-en-1');
      expect(config.defaultLanguage).toBe('en');
    });

    it('should allow minimal config with just apiKey', () => {
      const minimalConfig: TTSProviderConfig = {
        apiKey: 'test-key',
      };

      expect(minimalConfig.apiKey).toBe('test-key');
      expect(minimalConfig.model).toBeUndefined();
      expect(minimalConfig.defaultVoice).toBeUndefined();
    });
  });

  describe('TTSRequest', () => {
    it('should require only text', () => {
      const request: TTSRequest = {
        text: 'Hello, world!',
      };

      expect(request.text).toBe('Hello, world!');
      expect(request.voice).toBeUndefined();
      expect(request.language).toBeUndefined();
    });

    it('should support all optional parameters', () => {
      const request: TTSRequest = {
        text: 'Testing speech synthesis',
        voice: 'voice-en-1',
        language: 'en',
        speed: 1.2,
        pitch: 1.0,
        volume: 0.8,
        format: 'mp3',
        sampleRate: 48000,
      };

      expect(request.text).toBe('Testing speech synthesis');
      expect(request.voice).toBe('voice-en-1');
      expect(request.language).toBe('en');
      expect(request.speed).toBe(1.2);
      expect(request.pitch).toBe(1.0);
      expect(request.volume).toBe(0.8);
      expect(request.format).toBe('mp3');
      expect(request.sampleRate).toBe(48000);
    });

    it('should support speed range (0.25 - 4.0 typical)', () => {
      const requests: TTSRequest[] = [
        { text: 'slow', speed: 0.5 },
        { text: 'normal', speed: 1.0 },
        { text: 'fast', speed: 2.0 },
      ];

      requests.forEach((req) => {
        expect(req.speed).toBeGreaterThan(0);
        expect(req.speed).toBeLessThanOrEqual(4.0);
      });
    });

    it('should support pitch range (-1.0 to 1.0 typical)', () => {
      const requests: TTSRequest[] = [
        { text: 'low pitch', pitch: -0.5 },
        { text: 'normal pitch', pitch: 0.0 },
        { text: 'high pitch', pitch: 0.5 },
      ];

      requests.forEach((req) => {
        expect(req.pitch).toBeGreaterThanOrEqual(-1.0);
        expect(req.pitch).toBeLessThanOrEqual(1.0);
      });
    });

    it('should support volume range (0.0 - 1.0)', () => {
      const requests: TTSRequest[] = [
        { text: 'quiet', volume: 0.3 },
        { text: 'medium', volume: 0.5 },
        { text: 'loud', volume: 1.0 },
      ];

      requests.forEach((req) => {
        expect(req.volume).toBeGreaterThanOrEqual(0);
        expect(req.volume).toBeLessThanOrEqual(1.0);
      });
    });
  });

  describe('TTSResponse', () => {
    it('should require format, duration, sampleRate, voice, and language', () => {
      const response: TTSResponse = {
        format: 'mp3',
        duration: 10.5,
        sampleRate: 44100,
        voice: 'voice-en-1',
        language: 'en',
      };

      expect(response.format).toBe('mp3');
      expect(response.duration).toBe(10.5);
      expect(response.sampleRate).toBe(44100);
      expect(response.voice).toBe('voice-en-1');
      expect(response.language).toBe('en');
    });

    it('should support optional audioUrl', () => {
      const response: TTSResponse = {
        audioUrl: 'https://example.com/audio.mp3',
        format: 'mp3',
        duration: 5.0,
        sampleRate: 44100,
        voice: 'voice-1',
        language: 'en',
      };

      expect(response.audioUrl).toBe('https://example.com/audio.mp3');
    });

    it('should support optional audioData for base64-encoded audio', () => {
      const response: TTSResponse = {
        audioData: 'base64-encoded-audio-data',
        format: 'wav',
        duration: 3.0,
        sampleRate: 22050,
        voice: 'voice-2',
        language: 'fi',
      };

      expect(response.audioData).toBe('base64-encoded-audio-data');
      expect(response.format).toBe('wav');
    });

    it('should support common sample rates', () => {
      const commonSampleRates = [8000, 16000, 22050, 44100, 48000];

      commonSampleRates.forEach((rate) => {
        const response: TTSResponse = {
          format: 'mp3',
          duration: 1.0,
          sampleRate: rate,
          voice: 'voice-1',
          language: 'en',
        };

        expect(response.sampleRate).toBe(rate);
      });
    });

    it('should support all audio formats', () => {
      const formats: AudioFormat[] = ['mp3', 'wav', 'ogg', 'flac'];

      formats.forEach((format) => {
        const response: TTSResponse = {
          format,
          duration: 2.0,
          sampleRate: 44100,
          voice: 'voice-1',
          language: 'en',
        };

        expect(response.format).toBe(format);
      });
    });
  });

  describe('VoiceInfo', () => {
    it('should require id, name, and language', () => {
      const voice: VoiceInfo = {
        id: 'voice-en-male-1',
        name: 'John',
        language: 'en',
      };

      expect(voice.id).toBe('voice-en-male-1');
      expect(voice.name).toBe('John');
      expect(voice.language).toBe('en');
    });

    it('should support optional gender field', () => {
      const voices: VoiceInfo[] = [
        {
          id: 'voice-1',
          name: 'Male Voice',
          language: 'en',
          gender: 'male',
        },
        {
          id: 'voice-2',
          name: 'Female Voice',
          language: 'en',
          gender: 'female',
        },
        {
          id: 'voice-3',
          name: 'Neutral Voice',
          language: 'en',
          gender: 'neutral',
        },
      ];

      expect(voices[0]?.gender).toBe('male');
      expect(voices[1]?.gender).toBe('female');
      expect(voices[2]?.gender).toBe('neutral');
    });

    it('should support optional description field', () => {
      const voice: VoiceInfo = {
        id: 'voice-1',
        name: 'Emma',
        language: 'en',
        description: 'A warm, friendly female voice suitable for narration',
      };

      expect(voice.description).toBe('A warm, friendly female voice suitable for narration');
    });

    it('should support optional previewUrl field', () => {
      const voice: VoiceInfo = {
        id: 'voice-1',
        name: 'John',
        language: 'en',
        previewUrl: 'https://example.com/previews/voice-1.mp3',
      };

      expect(voice.previewUrl).toBe('https://example.com/previews/voice-1.mp3');
    });

    it('should support multiple languages', () => {
      const multilingualVoices: VoiceInfo[] = [
        { id: 'v1', name: 'English Voice', language: 'en' },
        { id: 'v2', name: 'Finnish Voice', language: 'fi' },
        { id: 'v3', name: 'Swedish Voice', language: 'sv' },
        { id: 'v4', name: 'Japanese Voice', language: 'ja' },
      ];

      const languages: SupportedLanguage[] = multilingualVoices.map((v) => v.language);
      expect(languages).toContain('en');
      expect(languages).toContain('fi');
      expect(languages).toContain('sv');
      expect(languages).toContain('ja');
    });
  });

  describe('Type Guards and Validation', () => {
    it('should validate AudioFormat types', () => {
      const validFormats: AudioFormat[] = ['mp3', 'wav', 'ogg', 'flac'];
      validFormats.forEach((format) => {
        expect(['mp3', 'wav', 'ogg', 'flac']).toContain(format);
      });
    });

    it('should validate gender types', () => {
      type Gender = VoiceInfo['gender'];
      const validGenders: Gender[] = ['male', 'female', 'neutral', undefined];

      validGenders.forEach((gender) => {
        expect(['male', 'female', 'neutral', undefined]).toContain(gender);
      });
    });
  });

  describe('ITTSProvider methods', () => {
    it('should validate configure method signature', () => {
      const mockProvider: ITTSProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['en'],
        supportedVoices: ['voice-1'],
        configure: (config: TTSProviderConfig) => {
          expect(config).toBeDefined();
          expect(config.apiKey).toBe('test-key');
        },
        synthesizeSpeech: async () => ({
          format: 'mp3',
          duration: 1,
          sampleRate: 44100,
          voice: 'v1',
          language: 'en',
        }),
        listVoices: async () => [],
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      mockProvider.configure({ apiKey: 'test-key' });
    });

    it('should validate synthesizeSpeech returns Promise<TTSResponse>', async () => {
      const mockProvider: ITTSProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['en'],
        supportedVoices: ['voice-1'],
        configure: () => {},
        synthesizeSpeech: async (request: TTSRequest) => {
          expect(request.text).toBe('Hello, world!');
          return {
            audioUrl: 'https://example.com/audio.mp3',
            format: 'mp3',
            duration: 2.5,
            sampleRate: 44100,
            voice: 'voice-1',
            language: 'en',
          };
        },
        listVoices: async () => [],
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const response = await mockProvider.synthesizeSpeech({ text: 'Hello, world!' });
      expect(response.audioUrl).toBe('https://example.com/audio.mp3');
      expect(response.format).toBe('mp3');
      expect(response.duration).toBe(2.5);
    });

    it('should validate listVoices returns Promise<VoiceInfo[]>', async () => {
      const mockProvider: ITTSProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['en', 'fi'],
        supportedVoices: ['voice-1', 'voice-2'],
        configure: () => {},
        synthesizeSpeech: async () => ({
          format: 'mp3',
          duration: 1,
          sampleRate: 44100,
          voice: 'v1',
          language: 'en',
        }),
        listVoices: async () => {
          return [
            {
              id: 'voice-1',
              name: 'English Voice',
              language: 'en',
              gender: 'male',
            },
            {
              id: 'voice-2',
              name: 'Finnish Voice',
              language: 'fi',
              gender: 'female',
            },
          ];
        },
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const voices = await mockProvider.listVoices();
      expect(voices).toHaveLength(2);
      expect(voices[0]?.id).toBe('voice-1');
      expect(voices[1]?.id).toBe('voice-2');
    });

    it('should validate validateConfig returns boolean', () => {
      const mockProvider: ITTSProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['en'],
        supportedVoices: ['voice-1'],
        configure: () => {},
        synthesizeSpeech: async () => ({
          format: 'mp3',
          duration: 1,
          sampleRate: 44100,
          voice: 'v1',
          language: 'en',
        }),
        listVoices: async () => [],
        validateConfig: (config: TTSProviderConfig) => {
          return config.apiKey !== undefined && config.apiKey.length > 0;
        },
        healthCheck: async () => true,
      };

      expect(mockProvider.validateConfig({ apiKey: 'valid-key' })).toBe(true);
      expect(mockProvider.validateConfig({ apiKey: '' })).toBe(false);
    });

    it('should validate healthCheck returns Promise<boolean>', async () => {
      const mockProvider: ITTSProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['en'],
        supportedVoices: ['voice-1'],
        configure: () => {},
        synthesizeSpeech: async () => ({
          format: 'mp3',
          duration: 1,
          sampleRate: 44100,
          voice: 'v1',
          language: 'en',
        }),
        listVoices: async () => [],
        validateConfig: () => true,
        healthCheck: async () => {
          // Simulate health check
          return true;
        },
      };

      const isHealthy = await mockProvider.healthCheck();
      expect(isHealthy).toBe(true);
    });
  });

  describe('Real-world scenarios', () => {
    it('should handle multi-paragraph text', () => {
      const request: TTSRequest = {
        text: 'Paragraph one.\n\nParagraph two.\n\nParagraph three.',
      };

      expect(request.text).toContain('\n\n');
      expect(request.text.split('\n\n')).toHaveLength(3);
    });

    it('should handle SSML-like markup (in text field)', () => {
      const request: TTSRequest = {
        text: '<speak>Hello <break time="500ms"/> world!</speak>',
      };

      expect(request.text).toContain('<speak>');
      expect(request.text).toContain('<break');
    });

    it('should handle empty text edge case', () => {
      const request: TTSRequest = {
        text: '',
      };

      expect(request.text).toBe('');
    });

    it('should handle very long text', () => {
      const longText = 'A'.repeat(10000);
      const request: TTSRequest = {
        text: longText,
      };

      expect(request.text).toHaveLength(10000);
    });

    it('should handle special characters in text', () => {
      const request: TTSRequest = {
        text: "Hello! How are you? I'm fine. Cost: $100.50 (50% off)",
      };

      expect(request.text).toContain('!');
      expect(request.text).toContain('?');
      expect(request.text).toContain('$');
      expect(request.text).toContain('%');
    });

    it('should support response with both URL and data', () => {
      const response: TTSResponse = {
        audioUrl: 'https://example.com/audio.mp3',
        audioData: 'base64-encoded-data',
        format: 'mp3',
        duration: 5.0,
        sampleRate: 44100,
        voice: 'voice-1',
        language: 'en',
      };

      expect(response.audioUrl).toBeDefined();
      expect(response.audioData).toBeDefined();
    });
  });
});
