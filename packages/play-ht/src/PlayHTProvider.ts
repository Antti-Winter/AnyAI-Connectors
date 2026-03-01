/**
 * @file PlayHTProvider.ts
 * @description Play.ht TTS Provider implementation
 * Ultra-realistic text-to-speech with 900+ voices and 142 languages
 */

import * as PlayHT from 'playht';
import type {
  ITTSProvider,
  TTSProviderConfig,
  TTSRequest,
  TTSResponse,
  VoiceInfo,
  SupportedLanguage,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Play.ht quality tiers
 */
export type PlayHTQuality = 'draft' | 'low' | 'medium' | 'high' | 'premium';

/**
 * Play.ht TTS provider configuration
 */
export interface PlayHTProviderConfig extends TTSProviderConfig {
  /**
   * Play.ht API key
   */
  apiKey: string;

  /**
   * Play.ht user ID
   */
  userId: string;

  /**
   * Model to use (Play3.0-mini, PlayHT2.0-turbo, PlayHT2.0)
   * @default "Play3.0-mini"
   */
  model?: string;

  /**
   * Quality tier (draft, low, medium, high, premium)
   * @default "medium"
   */
  quality?: PlayHTQuality;

  /**
   * Emotion tag for PlayHT2.0 models
   */
  emotion?: string;

  /**
   * Temperature for emotion variation (0.0 - 2.0)
   * @default 1.0
   */
  temperature?: number;

  /**
   * Default voice (optional)
   */
  defaultVoice?: string;

  /**
   * Default language (optional)
   */
  defaultLanguage?: SupportedLanguage;
}

/**
 * Play.ht TTS Provider
 * Implements ITTSProvider for Play.ht TTS API
 *
 * Features:
 * - 900+ ultra-realistic AI voices
 * - 142 languages with automatic detection
 * - Voice cloning (instant: 30s audio, professional: 2-3h audio)
 * - Real-time streaming (HTTP and WebSocket)
 * - Multiple models (Play3.0-mini, PlayHT2.0-turbo, PlayHT2.0)
 * - Emotion control with PlayHT2.0
 * - Quality tiers (draft to premium)
 * - Speed control (0.5 - 2.0)
 */
export class PlayHTProvider implements ITTSProvider {
  public readonly name = 'Play.ht';
  public readonly version = '1.0.0';
  public readonly supportsStreaming = true; // HTTP and WebSocket streaming
  public readonly supportsVoiceCloning = true; // Instant (30s) and professional (2-3h) voice cloning

  // 142+ supported languages (using type assertion because Play.ht supports more languages than core SupportedLanguage type)
  public readonly supportedLanguages: readonly SupportedLanguage[] = [
    'af',
    'am',
    'ar',
    'as',
    'az',
    'ba',
    'be',
    'bg',
    'bn',
    'bo',
    'br',
    'bs',
    'ca',
    'cs',
    'cy',
    'da',
    'de',
    'el',
    'en',
    'es',
    'et',
    'eu',
    'fa',
    'fi',
    'fo',
    'fr',
    'gl',
    'gu',
    'ha',
    'haw',
    'he',
    'hi',
    'hr',
    'ht',
    'hu',
    'hy',
    'id',
    'is',
    'it',
    'ja',
    'jw',
    'ka',
    'kk',
    'km',
    'kn',
    'ko',
    'la',
    'lb',
    'ln',
    'lo',
    'lt',
    'lv',
    'mg',
    'mi',
    'mk',
    'ml',
    'mn',
    'mr',
    'ms',
    'mt',
    'my',
    'ne',
    'nl',
    'nn',
    'no',
    'oc',
    'pa',
    'pl',
    'ps',
    'pt',
    'ro',
    'ru',
    'sa',
    'sd',
    'si',
    'sk',
    'sl',
    'sn',
    'so',
    'sq',
    'sr',
    'su',
    'sv',
    'sw',
    'ta',
    'te',
    'tg',
    'th',
    'tk',
    'tl',
    'tr',
    'tt',
    'uk',
    'ur',
    'uz',
    'vi',
    'yi',
    'yo',
    'zh',
    'zu',
    // Additional locale-specific languages
    'af-ZA',
    'ar-EG',
    'ar-SA',
    'bg-BG',
    'bn-IN',
    'ca-ES',
    'cs-CZ',
    'da-DK',
    'de-DE',
    'el-GR',
    'en-AU',
    'en-GB',
    'en-IN',
    'en-US',
    'es-ES',
    'es-MX',
    'et-EE',
    'fi-FI',
    'fil-PH',
    'fr-CA',
    'fr-FR',
    'he-IL',
    'hi-IN',
    'hr-HR',
    'hu-HU',
    'id-ID',
    'is-IS',
    'it-IT',
    'ja-JP',
    'ko-KR',
    'lt-LT',
    'lv-LV',
    'ms-MY',
    'nb-NO',
    'nl-NL',
    'pl-PL',
    'pt-BR',
    'pt-PT',
    'ro-RO',
    'ru-RU',
    'sk-SK',
    'sl-SI',
    'sr-RS',
    'sv-SE',
    'ta-IN',
    'te-IN',
    'th-TH',
    'tr-TR',
    'uk-UA',
    'vi-VN',
    'zh-CN',
    'zh-HK',
    'zh-TW',
    'auto',
  ] as unknown as readonly SupportedLanguage[];

  // Voices are loaded dynamically via API
  public readonly supportedVoices: readonly string[] = [];

  private configured = false;
  private config: PlayHTProviderConfig | null = null;
  private readonly defaultVoice =
    's3://voice-cloning-zero-shot/d9ff78ba-d016-47f6-b0ef-dd630f59414e/female-cs/manifest.json';

  /**
   * Configure the Play.ht TTS provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: TTSProviderConfig): void {
    const playhtConfig = config as PlayHTProviderConfig;

    if (!this.validateConfig(playhtConfig)) {
      throw new AIProviderError(
        'Invalid configuration for Play.ht TTS provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...playhtConfig };

    // Initialize Play.ht SDK
    PlayHT.init({
      apiKey: playhtConfig.apiKey,
      userId: playhtConfig.userId,
    });

    this.configured = true;
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: TTSProviderConfig): boolean {
    const playhtConfig = config as PlayHTProviderConfig;

    if (!playhtConfig.apiKey || playhtConfig.apiKey.length === 0) {
      return false;
    }

    if (!playhtConfig.userId || playhtConfig.userId.length === 0) {
      return false;
    }

    return true;
  }

  /**
   * Synthesize speech from text
   * @param request - TTS request
   * @returns TTS response with audio data
   * @throws AIProviderError on API errors
   */
  public async synthesizeSpeech(request: TTSRequest): Promise<TTSResponse> {
    this.ensureConfigured();
    this.validateRequest(request);

    try {
      const voice = request.voice || this.config!.defaultVoice || this.defaultVoice;
      const language = request.language || this.config!.defaultLanguage || 'en';
      const format = request.format || 'mp3';
      const speed = this.clampSpeed(request.speed || 1.0);
      const model = this.config!.model || 'Play3.0-mini';
      const quality = this.config!.quality || 'medium';

      // Build Play.ht generation options
      const options: Record<string, unknown> = {
        voiceEngine: model,
        voice,
        quality,
        speed,
        outputFormat: format,
        sampleRate: request.sampleRate || 24000,
      };

      // Add emotion control for PlayHT2.0 models
      if (model.startsWith('PlayHT2.0') && this.config!.emotion) {
        options['emotion'] = this.config!.emotion;
      }

      // Add temperature for emotion variation
      if (model.startsWith('PlayHT2.0') && this.config!.temperature !== undefined) {
        options['temperature'] = this.config!.temperature;
      }

      // Generate audio
      const stream = await PlayHT.generate(
        request.text,
        options as Parameters<typeof PlayHT.generate>[1]
      );

      // Collect audio chunks
      const chunks: Buffer[] = [];
      // Play.ht SDK returns an async iterable stream
      for await (const chunk of stream as unknown as AsyncIterable<Buffer>) {
        chunks.push(chunk);
      }

      // Combine chunks
      const audioBuffer = Buffer.concat(chunks);

      // Convert to base64
      const audioData = audioBuffer.toString('base64');

      // Estimate duration (rough estimation: ~150 words per minute)
      const wordCount = request.text.split(/\s+/).length;
      const estimatedDuration = (wordCount / 150) * 60 * (1.0 / speed);

      // Determine sample rate
      const sampleRate = request.sampleRate || 24000;

      return {
        audioData,
        format,
        duration: estimatedDuration,
        sampleRate,
        voice,
        language,
      };
    } catch (error) {
      throw this.handleError(error as Error | AIProviderError);
    }
  }

  /**
   * List available voices
   * @returns Array of voice information
   * @throws AIProviderError on API errors
   */
  public async listVoices(): Promise<VoiceInfo[]> {
    this.ensureConfigured();

    try {
      // Fetch voices from Play.ht API
      const voices = await PlayHT.listVoices();

      // Map to VoiceInfo format
      return voices.map((voice: Record<string, unknown>) => ({
        id: String(voice['id'] || ''),
        name: String(voice['name'] || ''),
        language: (voice['language'] as SupportedLanguage) || 'en',
        gender: (voice['gender'] as 'male' | 'female' | 'neutral') || undefined,
        description: String(voice['description'] || ''),
        previewUrl: String(voice['sample'] || ''),
      }));
    } catch (error) {
      throw this.handleError(error as Error | AIProviderError);
    }
  }

  /**
   * Check provider health
   * @returns true if healthy
   */
  public async healthCheck(): Promise<boolean> {
    if (!this.configured || !this.config) {
      return false;
    }

    try {
      // Try to list voices to verify credentials
      await PlayHT.listVoices();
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
    if (!this.configured || !this.config) {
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
  }

  /**
   * Clamp speed to valid range (0.5 - 2.0)
   * @param speed - Requested speed
   * @returns Clamped speed
   */
  private clampSpeed(speed: number): number {
    return Math.max(0.5, Math.min(2.0, speed));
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

    // Check if it's a Play.ht API error
    if ('status' in error && typeof error.status === 'number') {
      return new AIProviderError(error.message, 'API_ERROR', error.status as number, this.name);
    }
    return new AIProviderError(error.message, 'API_ERROR', undefined, this.name);
  }
}
