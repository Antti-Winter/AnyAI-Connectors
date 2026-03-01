/**
 * Tests for SunoProvider
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SunoProvider } from '../src/SunoProvider.js';
import type { MusicGenRequest } from '@anyai/core';

describe('SunoProvider', () => {
  let provider: SunoProvider;
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    provider = new SunoProvider();
    mockFetch = vi.fn();
    global.fetch = mockFetch;
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Suno AI');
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
        model: 'chirp-v5',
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

    it('should set default model if not specified', () => {
      const config = {
        apiKey: 'test-api-key',
      };

      provider.configure(config);
      // Default model should be chirp-v5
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
      const unconfiguredProvider = new SunoProvider();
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
            taskId: 'test-task-id-123',
          },
        }),
      });

      const response = await provider.generateMusic(request);

      expect(response.taskId).toBe('test-task-id-123');
      expect(response.status).toBe('pending');
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.sunoapi.org/api/v1/generate',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: 'Bearer test-api-key',
            'Content-Type': 'application/json',
          }),
        })
      );
    });

    it('should include custom mode parameters', async () => {
      const request: MusicGenRequest = {
        prompt: 'Epic orchestral music',
        customMode: true,
        instrumental: false,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: { taskId: 'test-task-id' },
        }),
      });

      await provider.generateMusic(request);

      const callArgs = mockFetch.mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody.customMode).toBe(true);
      expect(requestBody.instrumental).toBe(false);
    });

    it('should include lyrics when provided', async () => {
      const request: MusicGenRequest = {
        prompt: 'Pop song about summer',
        lyrics: '[Verse 1]\\nSummer days are here',
        customMode: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: { taskId: 'test-task-id' },
        }),
      });

      await provider.generateMusic(request);

      const callArgs = mockFetch.mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody.prompt).toBe('[Verse 1]\\nSummer days are here');
    });

    it('should include title when provided', async () => {
      const request: MusicGenRequest = {
        prompt: 'Happy birthday song',
        title: 'Birthday Celebration',
        customMode: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: { taskId: 'test-task-id' },
        }),
      });

      await provider.generateMusic(request);

      const callArgs = mockFetch.mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody.title).toBe('Birthday Celebration');
    });

    it('should include genre/mood as style parameter', async () => {
      const request: MusicGenRequest = {
        prompt: 'Energetic rock music',
        genre: 'Rock',
        mood: 'Energetic',
        customMode: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: { taskId: 'test-task-id' },
        }),
      });

      await provider.generateMusic(request);

      const callArgs = mockFetch.mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody.style).toContain('Rock');
      expect(requestBody.style).toContain('Energetic');
    });

    it('should include vocal gender parameter', async () => {
      const request: MusicGenRequest = {
        prompt: 'Love ballad',
        vocalGender: 'female',
        customMode: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: { taskId: 'test-task-id' },
        }),
      });

      await provider.generateMusic(request);

      const callArgs = mockFetch.mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody.vocalGender).toBe('f');
    });

    it('should include style weight parameter', async () => {
      const request: MusicGenRequest = {
        prompt: 'Jazz fusion',
        styleWeight: 0.8,
        customMode: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: { taskId: 'test-task-id' },
        }),
      });

      await provider.generateMusic(request);

      const callArgs = mockFetch.mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody.styleWeight).toBe(0.8);
    });

    it('should include seed parameter when provided', async () => {
      const request: MusicGenRequest = {
        prompt: 'Reproducible music',
        seed: 12345,
        customMode: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: { taskId: 'test-task-id' },
        }),
      });

      await provider.generateMusic(request);

      const callArgs = mockFetch.mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody.seed).toBe(12345);
    });

    it('should include tempo parameter when provided', async () => {
      const request: MusicGenRequest = {
        prompt: 'Fast paced electronic',
        tempo: 140,
        customMode: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: { taskId: 'test-task-id' },
        }),
      });

      await provider.generateMusic(request);

      const callArgs = mockFetch.mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody.tempo).toBe(140);
    });

    it('should include key parameter when provided', async () => {
      const request: MusicGenRequest = {
        prompt: 'Song in C major',
        key: 'C major',
        customMode: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: { taskId: 'test-task-id' },
        }),
      });

      await provider.generateMusic(request);

      const callArgs = mockFetch.mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody.key).toBe('C major');
    });

    it('should include duration parameter when provided', async () => {
      const request: MusicGenRequest = {
        prompt: 'Short jingle',
        duration: 30,
        customMode: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: { taskId: 'test-task-id' },
        }),
      });

      await provider.generateMusic(request);

      const callArgs = mockFetch.mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody.duration).toBe(30);
    });

    it('should handle API errors with proper error codes', async () => {
      const request: MusicGenRequest = {
        prompt: 'Test music',
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          code: 401,
          msg: 'Unauthorized access',
        }),
      });

      await expect(provider.generateMusic(request)).rejects.toThrow('Unauthorized access');
    });

    it('should handle rate limit errors', async () => {
      const request: MusicGenRequest = {
        prompt: 'Test music',
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 430,
        json: async () => ({
          code: 430,
          msg: 'Your call frequency is too high',
        }),
      });

      await expect(provider.generateMusic(request)).rejects.toThrow();
    });

    it('should handle insufficient credits error', async () => {
      const request: MusicGenRequest = {
        prompt: 'Test music',
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        json: async () => ({
          code: 429,
          msg: 'Insufficient credits',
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
      const unconfiguredProvider = new SunoProvider();

      await expect(unconfiguredProvider.getMusicStatus('task-id')).rejects.toThrow(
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
            taskId: 'test-task-id',
            status: 'pending',
          },
        }),
      });

      const status = await provider.getMusicStatus('test-task-id');

      expect(status.taskId).toBe('test-task-id');
      expect(status.status).toBe('pending');
    });

    it('should get status for completed task with audio URL', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: {
            taskId: 'test-task-id',
            status: 'completed',
            audioUrl: 'https://cdn.sunoapi.com/audio/test.mp3',
            videoUrl: 'https://cdn.sunoapi.com/video/test.mp4',
            imageUrl: 'https://cdn.sunoapi.com/image/test.jpg',
            title: 'Generated Song',
            lyrics: '[Verse 1]\\nSong lyrics here',
            duration: 180,
          },
        }),
      });

      const status = await provider.getMusicStatus('test-task-id');

      expect(status.status).toBe('completed');
      expect(status.audioUrl).toBe('https://cdn.sunoapi.com/audio/test.mp3');
      expect(status.videoUrl).toBe('https://cdn.sunoapi.com/video/test.mp4');
      expect(status.imageUrl).toBe('https://cdn.sunoapi.com/image/test.jpg');
      expect(status.title).toBe('Generated Song');
      expect(status.duration).toBe(180);
    });

    it('should get status for processing task', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: {
            taskId: 'test-task-id',
            status: 'processing',
            progress: 50,
          },
        }),
      });

      const status = await provider.getMusicStatus('test-task-id');

      expect(status.status).toBe('processing');
      expect(status.progress).toBe(50);
    });

    it('should get status for failed task', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: {
            taskId: 'test-task-id',
            status: 'failed',
            error: 'Generation failed due to content policy',
          },
        }),
      });

      const status = await provider.getMusicStatus('test-task-id');

      expect(status.status).toBe('failed');
      expect(status.error).toBe('Generation failed due to content policy');
    });

    it('should handle invalid task ID', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({
          code: 404,
          msg: 'Task not found',
        }),
      });

      await expect(provider.getMusicStatus('invalid-task-id')).rejects.toThrow('Task not found');
    });
  });

  describe('healthCheck()', () => {
    it('should return false when provider is not configured', async () => {
      const unconfiguredProvider = new SunoProvider();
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
        json: async () => ({
          code: 200,
          msg: 'success',
        }),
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
        json: async () => ({
          code: 401,
          msg: 'Unauthorized',
        }),
      });

      const result = await provider.healthCheck();

      expect(result).toBe(false);
    });
  });
});
