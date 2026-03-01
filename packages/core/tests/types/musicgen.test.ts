/**
 * Tests for MusicGen types
 */

import { describe, it, expect } from 'vitest';
import type {
  IMusicGenProvider,
  MusicGenProviderConfig,
  MusicGenRequest,
  MusicGenResponse,
  MusicFormat,
} from '../../src/types/musicgen.js';

describe('MusicGen Types', () => {
  describe('IMusicGenProvider interface', () => {
    it('should enforce required properties', () => {
      const mockProvider: IMusicGenProvider = {
        name: 'TestMusicProvider',
        version: '1.0.0',
        supportedFormats: ['mp3', 'wav'],
        supportedGenres: ['classical', 'electronic', 'jazz'],
        configure: () => {},
        generateMusic: async () => ({
          format: 'mp3',
          duration: 30,
          model: 'test-model',
        }),
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      expect(mockProvider.name).toBe('TestMusicProvider');
      expect(mockProvider.version).toBe('1.0.0');
      expect(mockProvider.supportedFormats).toHaveLength(2);
      expect(mockProvider.supportedGenres).toHaveLength(3);
    });

    it('should support mp3, wav, and ogg formats', () => {
      const formats: MusicFormat[] = ['mp3', 'wav', 'ogg'];
      expect(formats).toHaveLength(3);
    });

    it('should support common music genres', () => {
      const genres = [
        'classical',
        'electronic',
        'jazz',
        'rock',
        'pop',
        'ambient',
        'hip-hop',
        'folk',
      ];

      expect(genres).toContain('classical');
      expect(genres).toContain('electronic');
      expect(genres).toContain('jazz');
    });
  });

  describe('MusicGenProviderConfig', () => {
    it('should extend AIProviderConfig with music-specific options', () => {
      const config: MusicGenProviderConfig = {
        apiKey: 'test-key',
        model: 'music-gen-v1',
        defaultDuration: 30,
        defaultFormat: 'mp3',
      };

      expect(config.apiKey).toBe('test-key');
      expect(config.model).toBe('music-gen-v1');
      expect(config.defaultDuration).toBe(30);
      expect(config.defaultFormat).toBe('mp3');
    });

    it('should allow minimal config with just apiKey', () => {
      const minimalConfig: MusicGenProviderConfig = {
        apiKey: 'test-key',
      };

      expect(minimalConfig.apiKey).toBe('test-key');
      expect(minimalConfig.model).toBeUndefined();
      expect(minimalConfig.defaultDuration).toBeUndefined();
    });
  });

  describe('MusicGenRequest', () => {
    it('should require only prompt', () => {
      const request: MusicGenRequest = {
        prompt: 'Uplifting electronic music with energetic beats',
      };

      expect(request.prompt).toBe('Uplifting electronic music with energetic beats');
      expect(request.duration).toBeUndefined();
      expect(request.genre).toBeUndefined();
    });

    it('should support all optional parameters', () => {
      const request: MusicGenRequest = {
        prompt: 'Calm piano melody',
        duration: 60,
        genre: 'classical',
        mood: 'peaceful',
        tempo: 80,
        format: 'wav',
        instrumental: true,
        seed: 42,
      };

      expect(request.prompt).toBe('Calm piano melody');
      expect(request.duration).toBe(60);
      expect(request.genre).toBe('classical');
      expect(request.mood).toBe('peaceful');
      expect(request.tempo).toBe(80);
      expect(request.format).toBe('wav');
      expect(request.instrumental).toBe(true);
      expect(request.seed).toBe(42);
    });

    it('should support tempo range (typical BPM: 40-200)', () => {
      const requests: MusicGenRequest[] = [
        { prompt: 'slow', tempo: 60 }, // Slow tempo
        { prompt: 'medium', tempo: 120 }, // Medium tempo
        { prompt: 'fast', tempo: 180 }, // Fast tempo
      ];

      requests.forEach((req) => {
        expect(req.tempo).toBeGreaterThanOrEqual(40);
        expect(req.tempo).toBeLessThanOrEqual(200);
      });
    });

    it('should support duration in seconds', () => {
      const requests: MusicGenRequest[] = [
        { prompt: 'short', duration: 10 },
        { prompt: 'medium', duration: 30 },
        { prompt: 'long', duration: 120 },
      ];

      requests.forEach((req) => {
        expect(req.duration).toBeGreaterThan(0);
      });
    });

    it('should support instrumental flag', () => {
      const instrumental: MusicGenRequest = {
        prompt: 'Epic orchestral music',
        instrumental: true,
      };

      const withVocals: MusicGenRequest = {
        prompt: 'Pop song with vocals',
        instrumental: false,
      };

      expect(instrumental.instrumental).toBe(true);
      expect(withVocals.instrumental).toBe(false);
    });

    it('should support common moods', () => {
      const moods = ['happy', 'sad', 'energetic', 'calm', 'dark', 'uplifting'];

      moods.forEach((mood) => {
        const request: MusicGenRequest = {
          prompt: `Music with ${mood} mood`,
          mood,
        };

        expect(request.mood).toBe(mood);
      });
    });
  });

  describe('MusicGenResponse', () => {
    it('should require format, duration, and model', () => {
      const response: MusicGenResponse = {
        format: 'mp3',
        duration: 30,
        model: 'music-gen-v1',
      };

      expect(response.format).toBe('mp3');
      expect(response.duration).toBe(30);
      expect(response.model).toBe('music-gen-v1');
    });

    it('should support optional audioUrl', () => {
      const response: MusicGenResponse = {
        audioUrl: 'https://example.com/music.mp3',
        format: 'mp3',
        duration: 45,
        model: 'music-gen-v1',
      };

      expect(response.audioUrl).toBe('https://example.com/music.mp3');
    });

    it('should support optional audioData for base64-encoded audio', () => {
      const response: MusicGenResponse = {
        audioData: 'base64-encoded-audio',
        format: 'wav',
        duration: 60,
        model: 'music-gen-v1',
      };

      expect(response.audioData).toBe('base64-encoded-audio');
    });

    it('should support optional metadata fields', () => {
      const response: MusicGenResponse = {
        format: 'mp3',
        duration: 120,
        model: 'music-gen-v1',
        genre: 'electronic',
        mood: 'energetic',
        tempo: 128,
      };

      expect(response.genre).toBe('electronic');
      expect(response.mood).toBe('energetic');
      expect(response.tempo).toBe(128);
    });

    it('should support all music formats', () => {
      const formats: MusicFormat[] = ['mp3', 'wav', 'ogg'];

      formats.forEach((format) => {
        const response: MusicGenResponse = {
          format,
          duration: 30,
          model: 'test-model',
        };

        expect(response.format).toBe(format);
      });
    });

    it('should support response with both URL and data', () => {
      const response: MusicGenResponse = {
        audioUrl: 'https://example.com/music.mp3',
        audioData: 'base64-data',
        format: 'mp3',
        duration: 30,
        model: 'test-model',
      };

      expect(response.audioUrl).toBeDefined();
      expect(response.audioData).toBeDefined();
    });
  });

  describe('Type Guards and Validation', () => {
    it('should validate MusicFormat types', () => {
      const validFormats: MusicFormat[] = ['mp3', 'wav', 'ogg'];
      validFormats.forEach((format) => {
        expect(['mp3', 'wav', 'ogg']).toContain(format);
      });
    });

    it('should ensure genre is string', () => {
      const request: MusicGenRequest = {
        prompt: 'test',
        genre: 'jazz',
      };

      expect(typeof request.genre).toBe('string');
    });

    it('should ensure mood is string', () => {
      const request: MusicGenRequest = {
        prompt: 'test',
        mood: 'happy',
      };

      expect(typeof request.mood).toBe('string');
    });
  });

  describe('IMusicGenProvider methods', () => {
    it('should validate configure method signature', () => {
      const mockProvider: IMusicGenProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedFormats: ['mp3'],
        supportedGenres: ['classical'],
        configure: (config: MusicGenProviderConfig) => {
          expect(config).toBeDefined();
          expect(config.apiKey).toBe('test-key');
        },
        generateMusic: async () => ({
          format: 'mp3',
          duration: 30,
          model: 'test',
        }),
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      mockProvider.configure({ apiKey: 'test-key' });
    });

    it('should validate generateMusic returns Promise<MusicGenResponse>', async () => {
      const mockProvider: IMusicGenProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedFormats: ['mp3'],
        supportedGenres: ['electronic'],
        configure: () => {},
        generateMusic: async (request: MusicGenRequest) => {
          expect(request.prompt).toBe('Energetic dance music');
          return {
            audioUrl: 'https://example.com/music.mp3',
            format: 'mp3',
            duration: 60,
            genre: 'electronic',
            tempo: 128,
            model: 'music-gen-v1',
          };
        },
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const response = await mockProvider.generateMusic({
        prompt: 'Energetic dance music',
      });

      expect(response.audioUrl).toBe('https://example.com/music.mp3');
      expect(response.format).toBe('mp3');
      expect(response.duration).toBe(60);
      expect(response.genre).toBe('electronic');
    });

    it('should validate validateConfig returns boolean', () => {
      const mockProvider: IMusicGenProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedFormats: ['mp3'],
        supportedGenres: ['jazz'],
        configure: () => {},
        generateMusic: async () => ({
          format: 'mp3',
          duration: 30,
          model: 'test',
        }),
        validateConfig: (config: MusicGenProviderConfig) => {
          return config.apiKey !== undefined && config.apiKey.length > 0;
        },
        healthCheck: async () => true,
      };

      expect(mockProvider.validateConfig({ apiKey: 'valid-key' })).toBe(true);
      expect(mockProvider.validateConfig({ apiKey: '' })).toBe(false);
    });

    it('should validate healthCheck returns Promise<boolean>', async () => {
      const mockProvider: IMusicGenProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedFormats: ['mp3'],
        supportedGenres: ['rock'],
        configure: () => {},
        generateMusic: async () => ({
          format: 'mp3',
          duration: 30,
          model: 'test',
        }),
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
    it('should handle simple music generation request', () => {
      const request: MusicGenRequest = {
        prompt: 'Relaxing piano music for studying',
        duration: 120,
        genre: 'classical',
        instrumental: true,
      };

      expect(request.prompt).toContain('piano');
      expect(request.duration).toBe(120);
      expect(request.instrumental).toBe(true);
    });

    it('should handle energetic dance music request', () => {
      const request: MusicGenRequest = {
        prompt: 'High-energy electronic dance music',
        duration: 180,
        genre: 'electronic',
        mood: 'energetic',
        tempo: 130,
        format: 'mp3',
      };

      expect(request.tempo).toBe(130);
      expect(request.mood).toBe('energetic');
      expect(request.genre).toBe('electronic');
    });

    it('should handle ambient background music request', () => {
      const request: MusicGenRequest = {
        prompt: 'Calm ambient sounds for meditation',
        duration: 600, // 10 minutes
        genre: 'ambient',
        mood: 'calm',
        tempo: 60,
        instrumental: true,
      };

      expect(request.duration).toBe(600);
      expect(request.mood).toBe('calm');
    });

    it('should handle complete response with all metadata', () => {
      const response: MusicGenResponse = {
        audioUrl: 'https://example.com/generated-music.mp3',
        audioData: 'base64-encoded-audio-data',
        format: 'mp3',
        duration: 120,
        genre: 'jazz',
        mood: 'smooth',
        tempo: 100,
        model: 'music-gen-pro-v2',
      };

      expect(response.audioUrl).toBeDefined();
      expect(response.audioData).toBeDefined();
      expect(response.genre).toBe('jazz');
      expect(response.mood).toBe('smooth');
      expect(response.tempo).toBe(100);
    });

    it('should handle genre-specific parameters', () => {
      const genres = [
        { genre: 'classical', tempo: 80, mood: 'elegant' },
        { genre: 'rock', tempo: 140, mood: 'energetic' },
        { genre: 'jazz', tempo: 110, mood: 'smooth' },
        { genre: 'ambient', tempo: 60, mood: 'calm' },
      ];

      genres.forEach(({ genre, tempo, mood }) => {
        const request: MusicGenRequest = {
          prompt: `${genre} music`,
          genre,
          tempo,
          mood,
        };

        expect(request.genre).toBe(genre);
        expect(request.tempo).toBe(tempo);
        expect(request.mood).toBe(mood);
      });
    });

    it('should handle empty prompt edge case', () => {
      const request: MusicGenRequest = {
        prompt: '',
      };

      expect(request.prompt).toBe('');
    });

    it('should handle very long prompt', () => {
      const longPrompt =
        'Create an epic orchestral piece with dramatic strings, powerful brass sections, ' +
        'thundering percussion, and soaring woodwinds that builds to a climactic finale';
      const request: MusicGenRequest = {
        prompt: longPrompt,
      };

      expect(request.prompt.length).toBeGreaterThan(50);
    });
  });
});
