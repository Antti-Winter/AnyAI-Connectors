/**
 * Tests for UdioProvider
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UdioProvider } from '../src/UdioProvider.js';
import type { MusicGenRequest } from '@anyai/core';

describe('UdioProvider', () => {
  let provider: UdioProvider;
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    provider = new UdioProvider();
    mockFetch = vi.fn();
    global.fetch = mockFetch;
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Udio AI');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support mp3, wav, and ogg formats', () => {
      expect(provider.supportedFormats).toEqual(['mp3', 'wav', 'ogg']);
    });

    it('should support async generation', () => {
      expect(provider.supportsAsync).toBe(true);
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
        model: 'udio-v1.5',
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
      const unconfiguredProvider = new UdioProvider();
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
        json: async () => ({
          code: 200,
          msg: 'success',
          data: {
            workId: 'test-work-id-123',
          },
        }),
      });

      const response = await provider.generateMusic(request);

      expect(response.taskId).toBe('test-work-id-123');
      expect(response.status).toBe('pending');
      expect(mockFetch).toHaveBeenCalledWith(
        'https://udioapi.pro/api/v2/generate',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: 'Bearer test-api-key',
            'Content-Type': 'application/json',
          }),
        })
      );
    });

    it('should generate music with genre and lyrics', async () => {
      const request: MusicGenRequest = {
        prompt: 'An upbeat rock song',
        genre: 'Rock',
        lyrics: 'We are the champions',
        duration: 180,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: {
            workId: 'test-work-id-456',
          },
        }),
      });

      const response = await provider.generateMusic(request);

      expect(response.taskId).toBe('test-work-id-456');
      expect(mockFetch).toHaveBeenCalledWith(
        'https://udioapi.pro/api/v2/generate',
        expect.objectContaining({
          method: 'POST',
        })
      );

      const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(callBody.prompt).toBe('An upbeat rock song');
    });

    it('should handle API error response', async () => {
      const request: MusicGenRequest = {
        prompt: 'Test music',
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({
          code: 400,
          msg: 'Invalid request',
        }),
      });

      await expect(provider.generateMusic(request)).rejects.toThrow();
    });
  });

  describe('getMusicStatus()', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-api-key',
      });
    });

    it('should throw error when provider is not configured', async () => {
      const unconfiguredProvider = new UdioProvider();

      await expect(unconfiguredProvider.getMusicStatus('test-id')).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should get status for pending task', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: {
            status: 'processing',
            audioUrl: null,
          },
        }),
      });

      const status = await provider.getMusicStatus('test-work-id');

      expect(status.status).toBe('processing');
      expect(mockFetch).toHaveBeenCalledWith(
        'https://udioapi.pro/api/v2/feed?workId=test-work-id',
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            Authorization: 'Bearer test-api-key',
          }),
        })
      );
    });

    it('should get status for completed task', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: {
            status: 'completed',
            audioUrl: 'https://example.com/music.mp3',
            duration: 180,
          },
        }),
      });

      const status = await provider.getMusicStatus('test-work-id');

      expect(status.status).toBe('completed');
      expect(status.audioUrl).toBe('https://example.com/music.mp3');
      expect(status.duration).toBe(180);
    });

    it('should handle failed task', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: {
            status: 'failed',
            error: 'Generation failed',
          },
        }),
      });

      const status = await provider.getMusicStatus('test-work-id');

      expect(status.status).toBe('failed');
      expect(status.error).toBe('Generation failed');
    });
  });

  describe('healthCheck()', () => {
    it('should return false when not configured', async () => {
      const result = await provider.healthCheck();

      expect(result).toBe(false);
    });

    it('should return true when configured', async () => {
      provider.configure({
        apiKey: 'test-api-key',
      });

      const result = await provider.healthCheck();

      expect(result).toBe(true);
    });
  });
});
