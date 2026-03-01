/**
 * @file OpenAITTSProvider.ts
 * @description OpenAI TTS Provider implementation
 * High-quality text-to-speech with emotion control support
 */

import OpenAI from 'openai';
import type {
  ITTSProvider,
  TTSProviderConfig,
  TTSRequest,
  TTSResponse,
  VoiceInfo,
  SupportedLanguage,
  AudioFormat,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * OpenAI TTS provider configuration
 */
export interface OpenAITTSProviderConfig extends TTSProviderConfig {
  /**
   * OpenAI API key
   */
  apiKey: string;

  /**
   * Base URL for OpenAI API (optional)
   * @default "https://api.openai.com/v1"
   */
  baseURL?: string;

  /**
   * Request timeout in milliseconds
   * @default 60000
   */
  timeout?: number;

  /**
   * Default voice (optional)
   */
  defaultVoice?: string;

  /**
   * Default language (optional)
   */
  defaultLanguage?: SupportedLanguage;

  /**
   * Model to use (tts-1, tts-1-hd, gpt-4o-mini-tts)
   * @default "tts-1"
   */
  model?: string;
}

/**
 * Extended TTS request with OpenAI-specific parameters
 */
export interface OpenAITTSRequest extends TTSRequest {
  /**
   * Emotion tags for gpt-4o-mini-tts model (e.g., "[mad scientist]", "[serene]")
   */
  emotion?: string;
}

/**
 * OpenAI TTS Provider
 * Implements ITTSProvider for OpenAI TTS API
 *
 * Features:
 * - High-quality text-to-speech
 * - Multiple models (tts-1, tts-1-hd, gpt-4o-mini-tts)
 * - 6 high-quality voices
 * - Emotion control (gpt-4o-mini-tts)
 * - Speed control (0.25 - 4.0)
 * - Multiple audio formats
 */
export class OpenAITTSProvider implements ITTSProvider {
  public readonly name = 'OpenAI TTS';
  public readonly version = '1.0.0';
  public readonly supportedLanguages: readonly SupportedLanguage[] = [
    'en',
    'fi',
    'sv',
    'de',
    'fr',
    'es',
    'it',
    'pt',
    'nl',
    'pl',
    'ru',
    'ja',
    'ko',
    'zh',
    'ar',
    'auto',
  ] as const;
  public readonly supportedVoices: readonly string[] = [
    'alloy',
    'echo',
    'fable',
    'onyx',
    'nova',
    'shimmer',
  ] as const;
  public readonly supportsStreaming = false;
  public readonly supportsVoiceCloning = false;

  private client: OpenAI | null = null;
  private config: OpenAITTSProviderConfig | null = null;
  private readonly defaultVoice = 'alloy';

  /**
   * Configure the OpenAI TTS provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: TTSProviderConfig): void {
    const openaiConfig = config as OpenAITTSProviderConfig;

    if (!this.validateConfig(openaiConfig)) {
      throw new AIProviderError(
        'Invalid configuration for OpenAI TTS provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...openaiConfig };

    this.client = new OpenAI({
      apiKey: openaiConfig.apiKey,
      baseURL: openaiConfig.baseURL,
      timeout: openaiConfig.timeout || 60000,
    });
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: TTSProviderConfig): boolean {
    const openaiConfig = config as OpenAITTSProviderConfig;

    if (!openaiConfig.apiKey || openaiConfig.apiKey.length === 0) {
      return false;
    }

    return true;
  }

  /**
   * Synthesize speech from text
   * @param request - TTS request (supports OpenAITTSRequest for emotion control)
   * @returns TTS response with audio data
   * @throws AIProviderError on API errors
   */
  public async synthesizeSpeech(request: TTSRequest): Promise<TTSResponse> {
    this.ensureConfigured();
    this.validateRequest(request);

    try {
      const openaiRequest = request as OpenAITTSRequest;
      const voice = request.voice || this.config!.defaultVoice || this.defaultVoice;
      const language = request.language || this.config!.defaultLanguage || 'en';
      const format = request.format || 'mp3';
      const speed = request.speed || 1.0;
      const model = this.config!.model || 'tts-1';

      // Prepare input text with emotion tags if provided
      let inputText = request.text;
      if (openaiRequest.emotion && model === 'gpt-4o-mini-tts') {
        inputText = `${openaiRequest.emotion} ${request.text}`;
      }

      // Convert format to OpenAI response_format
      const responseFormat = this.convertFormatToResponseFormat(format);

      // Make API request
      const response = await this.client!.audio.speech.create({
        model,
        voice: voice as 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer',
        input: inputText,
        response_format: responseFormat as 'mp3' | 'opus' | 'aac' | 'flac' | 'wav' | 'pcm',
        speed: this.clampSpeed(speed),
      });

      // Convert response to buffer
      const audioBuffer = Buffer.from(await response.arrayBuffer());

      // Convert buffer to base64
      const audioData = audioBuffer.toString('base64');

      // Estimate duration (rough estimation: ~150 words per minute)
      const wordCount = request.text.split(/\s+/).length;
      const estimatedDuration = (wordCount / 150) * 60 * (1.0 / speed);

      // Determine sample rate based on format
      const sampleRate = this.getSampleRateForFormat(format);

      return {
        audioData,
        format,
        duration: estimatedDuration,
        sampleRate,
        voice,
        language,
      };
    } catch (error) {
      throw this.handleError(error as Error);
    }
  }

  /**
   * List available voices
   * @returns Array of voice information
   */
  public async listVoices(): Promise<VoiceInfo[]> {
    // OpenAI doesn't have a voices endpoint, return static list
    const voices: VoiceInfo[] = [
      {
        id: 'alloy',
        name: 'Alloy',
        language: 'en',
        gender: 'neutral',
        description: 'Versatile and balanced voice',
      },
      {
        id: 'echo',
        name: 'Echo',
        language: 'en',
        gender: 'male',
        description: 'Clear and articulate male voice',
      },
      {
        id: 'fable',
        name: 'Fable',
        language: 'en',
        gender: 'neutral',
        description: 'Expressive and engaging voice',
      },
      {
        id: 'onyx',
        name: 'Onyx',
        language: 'en',
        gender: 'male',
        description: 'Deep and authoritative male voice',
      },
      {
        id: 'nova',
        name: 'Nova',
        language: 'en',
        gender: 'female',
        description: 'Warm and friendly female voice',
      },
      {
        id: 'shimmer',
        name: 'Shimmer',
        language: 'en',
        gender: 'female',
        description: 'Clear and bright female voice',
      },
    ];

    return voices;
  }

  /**
   * Check provider health
   * @returns true if healthy
   */
  public async healthCheck(): Promise<boolean> {
    if (!this.client || !this.config) {
      return false;
    }

    try {
      // Try a minimal API call to verify credentials
      await this.client.audio.speech.create({
        model: 'tts-1',
        voice: 'alloy',
        input: 'test',
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Ensure provider is configured
   * @throws AIProviderError if not configured
   */
  private ensureConfigured(): void {
    if (!this.client || !this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }
  }

  /**
   * Validate TTS request
   * @param request - Request to validate
   * @throws AIProviderError if request is invalid
   */
  private validateRequest(request: TTSRequest): void {
    if (!request.text || request.text.trim().length === 0) {
      throw new AIProviderError('Text cannot be empty', 'INVALID_REQUEST', undefined, this.name);
    }

    // OpenAI has a limit of ~4096 characters per request
    if (request.text.length > 4096) {
      throw new AIProviderError(
        'Text exceeds maximum length of 4096 characters',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }
  }

  /**
   * Convert AudioFormat to OpenAI response_format
   * @param format - Audio format
   * @returns OpenAI response format string
   */
  private convertFormatToResponseFormat(format: AudioFormat): string {
    const formatMap: Record<AudioFormat, string> = {
      mp3: 'mp3',
      wav: 'wav',
      ogg: 'opus', // OGG uses Opus codec
      flac: 'flac',
    };

    return formatMap[format] || 'mp3';
  }

  /**
   * Clamp speed to valid range (0.25 - 4.0)
   * @param speed - Requested speed
   * @returns Clamped speed
   */
  private clampSpeed(speed: number): number {
    return Math.max(0.25, Math.min(4.0, speed));
  }

  /**
   * Get sample rate for audio format
   * @param format - Audio format
   * @returns Sample rate in Hz
   */
  private getSampleRateForFormat(format: AudioFormat): number {
    const sampleRateMap: Record<AudioFormat, number> = {
      mp3: 24000,
      wav: 24000,
      ogg: 24000,
      flac: 24000,
    };

    return sampleRateMap[format] || 24000;
  }

  /**
   * Handle errors and convert to AIProviderError
   * @param error - Error object
   * @returns AIProviderError
   */
  private handleError(error: Error | AIProviderError): AIProviderError {
    if (error instanceof AIProviderError) {
      return error;
    }
    return new AIProviderError(error.message, 'API_ERROR', undefined, this.name);
  }
}
