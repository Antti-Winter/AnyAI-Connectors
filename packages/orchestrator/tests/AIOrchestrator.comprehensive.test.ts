/**
 * Comprehensive AIOrchestrator tests for all modalities
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AIOrchestrator } from '../src/AIOrchestrator.js';
import type {
  ILLMProvider,
  IImageGenProvider,
  IVideoGenProvider,
  ITTSProvider,
  IMusicGenProvider,
  LLMProviderConfig,
  LLMRequest,
  LLMResponse,
  LLMStreamChunk,
  ModelInfo,
  ImageGenProviderConfig,
  ImageGenRequest,
  ImageGenResponse,
  VideoGenProviderConfig,
  VideoGenRequest,
  VideoGenResponse,
  TTSProviderConfig,
  TTSRequest,
  TTSResponse,
  MusicGenProviderConfig,
  MusicGenRequest,
  MusicGenResponse,
  SupportedLanguage,
  VoiceInfo,
  ImageFormat,
  ImageSize,
  VideoFormat,
  VideoResolution,
  VideoJobStatus,
  MusicJobStatus,
  MusicFormat,
} from '@anyai/core';

// Mock LLM Provider
class MockLLMProvider implements ILLMProvider {
  public readonly name = 'Mock LLM Provider';
  public readonly version = '1.0.0';
  public readonly supportedModalities = ['text'] as const;
  public readonly supportsStreaming = false;
  public readonly supportsToolUse = false;

  configure(_config: LLMProviderConfig): void {}

  async sendMessage(_request: LLMRequest): Promise<LLMResponse> {
    return {
      content: 'Mock LLM response',
      usage: { inputTokens: 10, outputTokens: 5, totalTokens: 15 },
      model: 'mock-llm',
      finishReason: 'stop',
    };
  }

  async *sendMessageStream(_request: LLMRequest): AsyncIterableIterator<LLMStreamChunk> {
    yield { type: 'content', content: 'Mock' };
  }

  async listModels(): Promise<ModelInfo[]> {
    return [
      {
        id: 'mock-llm',
        name: 'Mock LLM',
        contextWindow: 4096,
        maxOutputTokens: 2048,
        supportedModalities: ['text'],
      },
    ];
  }

  validateConfig(_config: LLMProviderConfig): boolean {
    return true;
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }
}

// Mock Image Generation Provider
class MockImageGenProvider implements IImageGenProvider {
  public readonly name = 'Mock Image Provider';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly ImageFormat[] = ['png', 'jpeg'];
  public readonly supportedSizes: readonly ImageSize[] = ['1024x1024'];

  configure(_config: ImageGenProviderConfig): void {}

  async generateImage(_request: ImageGenRequest): Promise<ImageGenResponse> {
    return {
      images: [{ url: 'https://mock.image/test.png', b64_json: 'mockbase64' }],
      created: Date.now(),
    };
  }

  validateConfig(_config: ImageGenProviderConfig): boolean {
    return true;
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }
}

// Mock Video Generation Provider
class MockVideoGenProvider implements IVideoGenProvider {
  public readonly name = 'Mock Video Provider';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly VideoFormat[] = ['mp4'];
  public readonly supportedResolutions: readonly VideoResolution[] = ['1080p'];

  configure(_config: VideoGenProviderConfig): void {}

  async generateVideo(_request: VideoGenRequest): Promise<VideoGenResponse> {
    return {
      jobId: 'mock-job-123',
      status: 'completed',
      videoUrl: 'https://mock.video/test.mp4',
    };
  }

  async getJobStatus(_jobId: string): Promise<VideoJobStatus> {
    return {
      jobId: 'mock-job-123',
      status: 'completed',
      videoUrl: 'https://mock.video/test.mp4',
    };
  }

  validateConfig(_config: VideoGenProviderConfig): boolean {
    return true;
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }
}

// Mock TTS Provider
class MockTTSProvider implements ITTSProvider {
  public readonly name = 'Mock TTS Provider';
  public readonly version = '1.0.0';
  public readonly supportedLanguages: readonly SupportedLanguage[] = ['en', 'fi'];
  public readonly supportedVoices: readonly string[] = ['voice1', 'voice2'];
  public readonly supportsStreaming = false;
  public readonly supportsVoiceCloning = false;

  configure(_config: TTSProviderConfig): void {}

  async synthesizeSpeech(_request: TTSRequest): Promise<TTSResponse> {
    return {
      audio: Buffer.from('mock audio data'),
      format: 'mp3',
      duration: 5.0,
    };
  }

  async listVoices(_language?: SupportedLanguage): Promise<VoiceInfo[]> {
    return [
      { id: 'voice1', name: 'Voice 1', language: 'en', gender: 'female' },
      { id: 'voice2', name: 'Voice 2', language: 'fi', gender: 'male' },
    ];
  }

  validateConfig(_config: TTSProviderConfig): boolean {
    return true;
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }
}

// Mock Music Generation Provider
class MockMusicGenProvider implements IMusicGenProvider {
  public readonly name = 'Mock Music Provider';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly MusicFormat[] = ['mp3', 'wav'];
  public readonly supportedGenres: readonly string[] = ['pop', 'rock'];
  public readonly supportsAsync = true;

  configure(_config: MusicGenProviderConfig): void {}

  async generateMusic(_request: MusicGenRequest): Promise<MusicGenResponse> {
    return {
      taskId: 'mock-music-123',
      status: 'completed',
      audioUrl: 'https://mock.music/test.mp3',
    };
  }

  async getMusicStatus(_taskId: string): Promise<MusicJobStatus> {
    return {
      taskId: 'mock-music-123',
      status: 'completed',
      audioUrl: 'https://mock.music/test.mp3',
    };
  }

  validateConfig(_config: MusicGenProviderConfig): boolean {
    return true;
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }
}

describe('AIOrchestrator - Comprehensive Tests', () => {
  let orchestrator: AIOrchestrator;

  beforeEach(() => {
    orchestrator = new AIOrchestrator({
      textProviders: [{ name: 'mock-llm', priority: 1 }],
      imageProviders: [{ name: 'mock-image', priority: 1 }],
      videoProviders: [{ name: 'mock-video', priority: 1 }],
      audioProviders: [{ name: 'mock-tts', priority: 1 }],
      musicProviders: [{ name: 'mock-music', priority: 1 }],
    });
  });

  describe('All Provider Types Registration', () => {
    it('should register image generation provider', () => {
      const provider = new MockImageGenProvider();
      expect(() => {
        orchestrator.registerImageProvider('mock-image', provider);
      }).not.toThrow();
    });

    it('should register video generation provider', () => {
      const provider = new MockVideoGenProvider();
      expect(() => {
        orchestrator.registerVideoProvider('mock-video', provider);
      }).not.toThrow();
    });

    it('should register TTS provider', () => {
      const provider = new MockTTSProvider();
      expect(() => {
        orchestrator.registerTTSProvider('mock-tts', provider);
      }).not.toThrow();
    });

    it('should register music generation provider', () => {
      const provider = new MockMusicGenProvider();
      expect(() => {
        orchestrator.registerMusicProvider('mock-music', provider);
      }).not.toThrow();
    });

    it('should throw error when registering duplicate image provider', () => {
      const provider = new MockImageGenProvider();
      orchestrator.registerImageProvider('mock-image', provider);
      expect(() => {
        orchestrator.registerImageProvider('mock-image', provider);
      }).toThrow('Provider mock-image is already registered for image');
    });

    it('should throw error when registering duplicate video provider', () => {
      const provider = new MockVideoGenProvider();
      orchestrator.registerVideoProvider('mock-video', provider);
      expect(() => {
        orchestrator.registerVideoProvider('mock-video', provider);
      }).toThrow('Provider mock-video is already registered for video');
    });

    it('should throw error when registering duplicate TTS provider', () => {
      const provider = new MockTTSProvider();
      orchestrator.registerTTSProvider('mock-tts', provider);
      expect(() => {
        orchestrator.registerTTSProvider('mock-tts', provider);
      }).toThrow('Provider mock-tts is already registered for audio');
    });

    it('should throw error when registering duplicate music provider', () => {
      const provider = new MockMusicGenProvider();
      orchestrator.registerMusicProvider('mock-music', provider);
      expect(() => {
        orchestrator.registerMusicProvider('mock-music', provider);
      }).toThrow('Provider mock-music is already registered for music');
    });
  });

  describe('Request Routing', () => {
    it('should send text request successfully', async () => {
      const provider = new MockLLMProvider();
      orchestrator.registerTextProvider('mock-llm', provider);

      const response = await orchestrator.sendTextRequest({
        messages: [{ role: 'user', content: 'Hello' }],
      });

      expect(response.content).toBe('Mock LLM response');
      expect(response.model).toBe('mock-llm');
    });

    it('should generate image successfully', async () => {
      const provider = new MockImageGenProvider();
      orchestrator.registerImageProvider('mock-image', provider);

      const response = await orchestrator.generateImage({
        prompt: 'A beautiful landscape',
      });

      expect(response.images).toHaveLength(1);
      expect(response.images[0]?.url).toBe('https://mock.image/test.png');
    });

    it('should generate video successfully', async () => {
      const provider = new MockVideoGenProvider();
      orchestrator.registerVideoProvider('mock-video', provider);

      const response = await orchestrator.generateVideo({
        prompt: 'A flying bird',
      });

      expect(response.jobId).toBe('mock-job-123');
      expect(response.status).toBe('completed');
    });

    it('should synthesize speech successfully', async () => {
      const provider = new MockTTSProvider();
      orchestrator.registerTTSProvider('mock-tts', provider);

      const response = await orchestrator.synthesizeSpeech({
        text: 'Hello world',
      });

      expect(response.audio).toBeInstanceOf(Buffer);
      expect(response.format).toBe('mp3');
    });

    it('should generate music successfully', async () => {
      const provider = new MockMusicGenProvider();
      orchestrator.registerMusicProvider('mock-music', provider);

      const response = await orchestrator.generateMusic({
        prompt: 'Happy birthday song',
      });

      expect(response.taskId).toBe('mock-music-123');
      expect(response.status).toBe('completed');
    });

    it('should use specified provider when provided', async () => {
      const provider = new MockLLMProvider();
      orchestrator.registerTextProvider('specific-provider', provider);

      const response = await orchestrator.sendTextRequest(
        { messages: [{ role: 'user', content: 'Test' }] },
        'specific-provider'
      );

      expect(response.content).toBe('Mock LLM response');
    });

    it('should throw error when provider not found', async () => {
      await expect(
        orchestrator.sendTextRequest(
          { messages: [{ role: 'user', content: 'Test' }] },
          'non-existent'
        )
      ).rejects.toThrow('Provider non-existent not found');
    });
  });

  describe('Provider Selection', () => {
    it('should select image provider', async () => {
      const provider = new MockImageGenProvider();
      orchestrator.registerImageProvider('mock-image', provider);

      const selected = await orchestrator.selectProvider('image', { modality: 'image' });
      expect(selected).toBe('mock-image');
    });

    it('should select video provider', async () => {
      const provider = new MockVideoGenProvider();
      orchestrator.registerVideoProvider('mock-video', provider);

      const selected = await orchestrator.selectProvider('video', { modality: 'video' });
      expect(selected).toBe('mock-video');
    });

    it('should select audio provider', async () => {
      const provider = new MockTTSProvider();
      orchestrator.registerTTSProvider('mock-tts', provider);

      const selected = await orchestrator.selectProvider('audio', { modality: 'audio' });
      expect(selected).toBe('mock-tts');
    });

    it('should select music provider', async () => {
      const provider = new MockMusicGenProvider();
      orchestrator.registerMusicProvider('mock-music', provider);

      const selected = await orchestrator.selectProvider('music', { modality: 'music' });
      expect(selected).toBe('mock-music');
    });

    it('should exclude providers', async () => {
      const provider1 = new MockLLMProvider();
      const provider2 = new MockLLMProvider();

      orchestrator = new AIOrchestrator({
        textProviders: [
          { name: 'provider1', priority: 1 },
          { name: 'provider2', priority: 2 },
        ],
      });

      orchestrator.registerTextProvider('provider1', provider1);
      orchestrator.registerTextProvider('provider2', provider2);

      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        excludeProviders: ['provider1'],
      });

      expect(selected).toBe('provider2');
    });

    it('should throw error when no providers available', async () => {
      await expect(async () => {
        await orchestrator.selectProvider('text', { modality: 'text' });
      }).rejects.toThrow('No providers available for modality text');
    });
  });

  describe('Usage Statistics', () => {
    it('should track successful requests', async () => {
      const provider = new MockLLMProvider();
      orchestrator.registerTextProvider('mock-llm', provider);

      await orchestrator.sendTextRequest({
        messages: [{ role: 'user', content: 'Test' }],
      });

      const stats = orchestrator.getUsageStats();
      expect(stats.totalRequests).toBe(1);
      expect(stats.successfulRequests).toBe(1);
      expect(stats.failedRequests).toBe(0);
    });

    it('should track failed requests', async () => {
      class FailingProvider extends MockLLMProvider {
        async sendMessage(_request: LLMRequest): Promise<LLMResponse> {
          throw new Error('Provider error');
        }
      }

      const provider = new FailingProvider();
      orchestrator.registerTextProvider('failing', provider);

      await expect(
        orchestrator.sendTextRequest({ messages: [{ role: 'user', content: 'Test' }] }, 'failing')
      ).rejects.toThrow('Provider error');

      const stats = orchestrator.getUsageStats();
      expect(stats.totalRequests).toBe(1);
      expect(stats.failedRequests).toBe(1);
    });

    it('should track provider-specific statistics', async () => {
      const provider = new MockLLMProvider();
      orchestrator.registerTextProvider('mock-llm', provider);

      await orchestrator.sendTextRequest({
        messages: [{ role: 'user', content: 'Test 1' }],
      });
      await orchestrator.sendTextRequest({
        messages: [{ role: 'user', content: 'Test 2' }],
      });

      const stats = orchestrator.getUsageStats();
      const providerStats = stats.providers['mock-llm'];

      expect(providerStats).toBeDefined();
      expect(providerStats?.totalRequests).toBe(2);
      expect(providerStats?.successfulRequests).toBe(2);
      expect(providerStats?.health).toBe('healthy');
    });

    it('should track modality statistics', async () => {
      const llmProvider = new MockLLMProvider();
      const imageProvider = new MockImageGenProvider();

      orchestrator.registerTextProvider('mock-llm', llmProvider);
      orchestrator.registerImageProvider('mock-image', imageProvider);

      await orchestrator.sendTextRequest({
        messages: [{ role: 'user', content: 'Test' }],
      });
      await orchestrator.generateImage({ prompt: 'Test' });

      const stats = orchestrator.getUsageStats();

      expect(stats.modalities.text.totalRequests).toBe(1);
      expect(stats.modalities.image.totalRequests).toBe(1);
    });

    it('should include start and end times in stats', async () => {
      const stats = orchestrator.getUsageStats();

      expect(stats.startTime).toBeInstanceOf(Date);
      expect(stats.endTime).toBeInstanceOf(Date);
      expect(stats.endTime.getTime()).toBeGreaterThanOrEqual(stats.startTime.getTime());
    });
  });

  describe('Error Handling', () => {
    it('should handle provider failures gracefully', async () => {
      class ErrorProvider extends MockLLMProvider {
        async sendMessage(_request: LLMRequest): Promise<LLMResponse> {
          throw new Error('Simulated provider error');
        }
      }

      const provider = new ErrorProvider();
      orchestrator.registerTextProvider('error-provider', provider);

      await expect(
        orchestrator.sendTextRequest(
          { messages: [{ role: 'user', content: 'Test' }] },
          'error-provider'
        )
      ).rejects.toThrow('Simulated provider error');

      const stats = orchestrator.getUsageStats();
      expect(stats.failedRequests).toBe(1);
    });

    it('should update health status based on error rate', async () => {
      let failCount = 0;
      class UnstableProvider extends MockLLMProvider {
        async sendMessage(request: LLMRequest): Promise<LLMResponse> {
          failCount++;
          if (failCount <= 3) {
            throw new Error('Provider temporarily unavailable');
          }
          return super.sendMessage(request);
        }
      }

      const provider = new UnstableProvider();
      orchestrator.registerTextProvider('unstable', provider);

      // First 3 requests fail
      for (let i = 0; i < 3; i++) {
        await expect(
          orchestrator.sendTextRequest(
            { messages: [{ role: 'user', content: 'Test' }] },
            'unstable'
          )
        ).rejects.toThrow();
      }

      const stats1 = orchestrator.getUsageStats();
      const providerStats1 = stats1.providers['unstable'];
      expect(providerStats1?.health).not.toBe('healthy');

      // Next requests succeed (need 28 successful to get error rate below 10%)
      // 3 failures / (3 failures + 28 successes) = 3/31 = 9.68% < 10%
      for (let i = 0; i < 28; i++) {
        await orchestrator.sendTextRequest(
          { messages: [{ role: 'user', content: 'Test' }] },
          'unstable'
        );
      }

      const stats2 = orchestrator.getUsageStats();
      const providerStats2 = stats2.providers['unstable'];
      expect(providerStats2?.health).toBe('healthy');
    });
  });
});
