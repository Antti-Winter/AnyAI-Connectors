/**
 * Tests for SoundverseProvider
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SoundverseProvider } from '../src/SoundverseProvider.js';
import type { MusicGenRequest } from '@anyai/core';

describe('SoundverseProvider', () => {
  let provider: SoundverseProvider;
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    provider = new SoundverseProvider();
    mockFetch = vi.fn();
    global.fetch = mockFetch;
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Soundverse AI');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support mp3, wav, and ogg formats', () => {
      expect(provider.supportedFormats).toEqual(['mp3', 'wav', 'ogg']);
    });

    it('should not support async generation', () => {
      expect(provider.supportsAsync).toBe(false);
    });

    it('should have supported genres', () => {
      expect(provider.supportedGenres).toBeInstanceOf(Array);
      expect(provider.supportedGenres.length).toBeGreaterThan(0);
    });
  });

  describe('configure()', () => {
    it('should configure the provider with valid config', () => {
      const config = {
        apiKey: 'test-api-key',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should throw error when apiKey is missing', () => {
      const config = {};

      expect(() => provider.configure(config as never)).toThrow('API key is required');
    });

    it('should throw error when apiKey is empty string', () => {
      const config = {
        apiKey: '',
      };

      expect(() => provider.configure(config)).toThrow('API key is required');
    });
  });

  describe('validateConfig()', () => {
    it('should return true for valid config', () => {
      const config = {
        apiKey: 'test-api-key',
      };

      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should return false when apiKey is missing', () => {
      const config = {};

      expect(provider.validateConfig(config as never)).toBe(false);
    });

    it('should return false when apiKey is empty', () => {
      const config = {
        apiKey: '',
      };

      expect(provider.validateConfig(config)).toBe(false);
    });
  });

  describe('generateMusic()', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-api-key',
      });
    });

    it('should throw error when provider is not configured', async () => {
      const unconfiguredProvider = new SoundverseProvider();
      const request: MusicGenRequest = {
        prompt: 'A calm piano melody',
      };

      await expect(unconfiguredProvider.generateMusic(request)).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should generate music with basic prompt', async () => {
      const request: MusicGenRequest = {
        prompt: 'A calm piano melody',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        arrayBuffer: async () => new ArrayBuffer(1024),
        headers: new Map([['content-type', 'audio/mpeg']]),
      });

      const response = await provider.generateMusic(request);

      expect(response.audioData).toBeDefined();
      expect(response.format).toBe('mp3');
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('https://api.soundverse.ai/v1/generate/text-to-music'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: 'Bearer test-api-key',
            'Content-Type': 'application/json',
          }),
        })
      );
    });

    it('should include duration parameter', async () => {
      const request: MusicGenRequest = {
        prompt: 'Epic orchestral music',
        duration: 150, // 2:30 in seconds
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        arrayBuffer: async () => new ArrayBuffer(1024),
        headers: new Map([['content-type', 'audio/mpeg']]),
      });

      await provider.generateMusic(request);

      const callArgs = mockFetch.mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody.duration).toBeDefined();
    });

    it('should include tempo (bpm) parameter', async () => {
      const request: MusicGenRequest = {
        prompt: 'Fast paced electronic',
        tempo: 140,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        arrayBuffer: async () => new ArrayBuffer(1024),
        headers: new Map([['content-type', 'audio/mpeg']]),
      });

      await provider.generateMusic(request);

      const callArgs = mockFetch.mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody.bpm).toBe(140);
    });

    it('should include genre in prompt', async () => {
      const request: MusicGenRequest = {
        prompt: 'Energetic music',
        genre: 'Rock',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        arrayBuffer: async () => new ArrayBuffer(1024),
        headers: new Map([['content-type', 'audio/mpeg']]),
      });

      await provider.generateMusic(request);

      const callArgs = mockFetch.mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody.prompt).toContain('Rock');
    });

    it('should include license_type parameter', async () => {
      const request: MusicGenRequest = {
        prompt: 'Background music',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        arrayBuffer: async () => new ArrayBuffer(1024),
        headers: new Map([['content-type', 'audio/mpeg']]),
      });

      await provider.generateMusic(request);

      const callArgs = mockFetch.mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody.license_type).toBe('royalty-free');
    });

    it('should handle API errors', async () => {
      const request: MusicGenRequest = {
        prompt: 'Test music',
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          error: 'Unauthorized',
        }),
      });

      await expect(provider.generateMusic(request)).rejects.toThrow();
    });

    it('should handle rate limit errors', async () => {
      const request: MusicGenRequest = {
        prompt: 'Test music',
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        json: async () => ({
          error: 'Rate limit exceeded',
        }),
      });

      await expect(provider.generateMusic(request)).rejects.toThrow();
    });
  });

  describe('healthCheck()', () => {
    it('should return false when provider is not configured', async () => {
      const unconfiguredProvider = new SoundverseProvider();
      const result = await unconfiguredProvider.healthCheck();

      expect(result).toBe(false);
    });

    it('should return true when API is accessible', async () => {
      provider.configure({
        apiKey: 'test-api-key',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
      });

      const result = await provider.healthCheck();

      expect(result).toBe(true);
    });

    it('should return false when API is not accessible', async () => {
      provider.configure({
        apiKey: 'test-api-key',
      });

      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await provider.healthCheck();

      expect(result).toBe(false);
    });

    it('should return false for invalid API key', async () => {
      provider.configure({
        apiKey: 'invalid-key',
      });

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
      });

      const result = await provider.healthCheck();

      expect(result).toBe(false);
    });
  });
});
