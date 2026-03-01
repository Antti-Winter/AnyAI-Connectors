/**
 * @file ElevenLabsProvider.ts
 * @description ElevenLabs TTS Provider implementation
 * High-quality text-to-speech with voice cloning and 70+ languages
 */

import { ElevenLabsClient } from 'elevenlabs';
import type {
  ITTSProvider,
  TTSProviderConfig,
  TTSRequest,
  TTSResponse,
  VoiceInfo,
  SupportedLanguage,
  AudioFormat,
  AudioChunk,
  AIFile,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * ElevenLabs provider configuration
 */
export interface ElevenLabsProviderConfig extends TTSProviderConfig {
  /**
   * ElevenLabs API key
   */
  apiKey: string;

  /**
   * Base URL for ElevenLabs API (optional)
   * @default "https://api.elevenlabs.io"
   */
  baseURL?: string;

  /**
   * Request timeout in milliseconds
   * @default 60000
   */
  timeout?: number;

  /**
   * Default voice ID (optional)
   */
  defaultVoice?: string;

  /**
   * Default language (optional)
   */
  defaultLanguage?: SupportedLanguage;
}

/**
 * Extended TTS request with ElevenLabs-specific parameters
 */
export interface ElevenLabsTTSRequest extends TTSRequest {
  /**
   * Stability parameter for emotion control (0.0 - 1.0)
   */
  stability?: number;

  /**
   * Similarity boost parameter for emotion control (0.0 - 1.0)
   */
  similarity_boost?: number;

  /**
   * Style parameter for emotion control (0.0 - 1.0)
   */
  style?: number;

  /**
   * Use speaker boost for better clarity
   */
  use_speaker_boost?: boolean;
}

/**
 * Voice cloning request
 */
export interface VoiceCloneRequest {
  /**
   * Name for the cloned voice
   */
  name: string;

  /**
   * Base64 encoded audio data
   */
  audioData: string;

  /**
   * Clone type: instant (30s audio) or professional (2-3h audio)
   */
  type: 'instant' | 'professional';

  /**
   * Description for the voice (optional)
   */
  description?: string;

  /**
   * Labels for the voice (optional)
   */
  labels?: Record<string, string>;
}

/**
 * Voice cloning response
 */
export interface VoiceCloneResponse {
  /**
   * ID of the cloned voice
   */
  voiceId: string;

  /**
   * Name of the cloned voice
   */
  name: string;
}

/**
 * ElevenLabs TTS Provider
 * Implements ITTSProvider for ElevenLabs API
 *
 * Features:
 * - High-quality text-to-speech
 * - 70+ languages support
 * - Voice cloning (instant and professional)
 * - <75ms latency with Turbo v2.5
 * - Emotion control and SSML support
 */
export class ElevenLabsProvider implements ITTSProvider {
  public readonly name = 'ElevenLabs';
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
  public readonly supportedVoices: readonly string[] = [];
  public readonly supportsStreaming = true;
  public readonly supportsVoiceCloning = true;

  private client: ElevenLabsClient | null = null;
  private config: ElevenLabsProviderConfig | null = null;
  private readonly defaultVoiceId = '21m00Tcm4TlvDq8ikWAM'; // Rachel voice

  /**
   * Configure the ElevenLabs provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: TTSProviderConfig): void {
    const elevenLabsConfig = config as ElevenLabsProviderConfig;

    if (!this.validateConfig(elevenLabsConfig)) {
      throw new AIProviderError(
        'Invalid configuration for ElevenLabs provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...elevenLabsConfig };

    this.client = new ElevenLabsClient({
      apiKey: elevenLabsConfig.apiKey,
    });
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: TTSProviderConfig): boolean {
    const elevenLabsConfig = config as ElevenLabsProviderConfig;

    if (!elevenLabsConfig.apiKey || elevenLabsConfig.apiKey.length === 0) {
      return false;
    }

    return true;
  }

  /**
   * Synthesize speech from text
   * @param request - TTS request (supports ElevenLabsTTSRequest for emotion control)
   * @returns TTS response with audio data
   * @throws AIProviderError on API errors
   */
  public async synthesizeSpeech(request: TTSRequest): Promise<TTSResponse> {
    this.ensureConfigured();
    this.validateRequest(request);

    try {
      const elevenRequest = request as ElevenLabsTTSRequest;
      const voiceId = request.voice || this.config!.defaultVoice || this.defaultVoiceId;
      const language = request.language || this.config!.defaultLanguage || 'en';
      const format = request.format || 'mp3';
      const sampleRate = request.sampleRate || 44100;
      const modelId = this.config!.model || 'eleven_multilingual_v2';

      // Convert format to output_format
      const outputFormat = this.convertFormatToOutputFormat(format);

      // Build voice settings for emotion control
      const voiceSettings: Record<string, number | boolean> = {};
      if (elevenRequest.stability !== undefined) {
        voiceSettings['stability'] = elevenRequest.stability;
      }
      if (elevenRequest.similarity_boost !== undefined) {
        voiceSettings['similarity_boost'] = elevenRequest.similarity_boost;
      }
      if (elevenRequest.style !== undefined) {
        voiceSettings['style'] = elevenRequest.style;
      }
      if (elevenRequest.use_speaker_boost !== undefined) {
        voiceSettings['use_speaker_boost'] = elevenRequest.use_speaker_boost;
      }

      const audioStream = await this.client!.textToSpeech.convert(voiceId, {
        text: request.text,
        model_id: modelId,
        output_format: outputFormat as never,
        voice_settings:
          Object.keys(voiceSettings).length > 0 ? (voiceSettings as never) : undefined,
      });

      // Convert stream to buffer
      const audioBuffer = await this.streamToBuffer(audioStream);

      // Convert buffer to base64
      const audioData = audioBuffer.toString('base64');

      // Estimate duration (very rough estimation: ~150 words per minute, ~5 characters per word)
      const wordCount = request.text.split(/\s+/).length;
      const estimatedDuration = (wordCount / 150) * 60;

      return {
        audioData,
        format,
        duration: estimatedDuration,
        sampleRate,
        voice: voiceId,
        language,
      };
    } catch (error) {
      throw this.handleError(error as Error | AIProviderError);
    }
  }

  /**
   * Synthesize speech from text with streaming
   * @param request - TTS request (supports ElevenLabsTTSRequest for emotion control)
   * @returns AsyncIterableIterator of audio chunks
   * @throws AIProviderError on API errors
   */
  public async *synthesizeSpeechStream(request: TTSRequest): AsyncIterableIterator<AudioChunk> {
    this.ensureConfigured();
    this.validateRequest(request);

    try {
      const elevenRequest = request as ElevenLabsTTSRequest;
      const voiceId = request.voice || this.config!.defaultVoice || this.defaultVoiceId;
      const format = request.format || 'mp3';
      const modelId = this.config!.model || 'eleven_multilingual_v2';

      // Convert format to output_format
      const outputFormat = this.convertFormatToOutputFormat(format);

      // Build voice settings for emotion control
      const voiceSettings: Record<string, number | boolean> = {};
      if (elevenRequest.stability !== undefined) {
        voiceSettings['stability'] = elevenRequest.stability;
      }
      if (elevenRequest.similarity_boost !== undefined) {
        voiceSettings['similarity_boost'] = elevenRequest.similarity_boost;
      }
      if (elevenRequest.style !== undefined) {
        voiceSettings['style'] = elevenRequest.style;
      }
      if (elevenRequest.use_speaker_boost !== undefined) {
        voiceSettings['use_speaker_boost'] = elevenRequest.use_speaker_boost;
      }

      const audioStream = await this.client!.textToSpeech.convert(voiceId, {
        text: request.text,
        model_id: modelId,
        output_format: outputFormat as never,
        voice_settings:
          Object.keys(voiceSettings).length > 0 ? (voiceSettings as never) : undefined,
      });

      // Convert stream to async iterator
      let isFirst = true;
      for await (const chunk of audioStream) {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        yield {
          data: buffer,
          format,
          isLast: false,
        };
        isFirst = false;
      }

      // Yield final chunk to indicate completion
      if (isFirst) {
        yield {
          data: Buffer.alloc(0),
          format,
          isLast: true,
        };
      } else {
        // Update the last chunk that was yielded
        // Since we can't modify already yielded chunks, we yield a final empty chunk
        yield {
          data: Buffer.alloc(0),
          format,
          isLast: true,
        };
      }
    } catch (error) {
      throw this.handleError(error as Error | AIProviderError);
    }
  }

  /**
   * Clone a voice
   * @param audio - Audio file for voice cloning
   * @param voiceName - Name for the cloned voice
   * @returns Voice information
   * @throws AIProviderError on API errors
   */
  public async cloneVoice(audio: AIFile, voiceName: string): Promise<VoiceInfo> {
    this.ensureConfigured();

    // Validate parameters
    if (!voiceName || voiceName.trim().length === 0) {
      throw new AIProviderError('Voice name is required', 'INVALID_REQUEST', undefined, this.name);
    }

    if (!audio.content) {
      throw new AIProviderError('Audio data is required', 'INVALID_REQUEST', undefined, this.name);
    }

    try {
      // Convert content to buffer
      let audioBuffer: Buffer;
      if (typeof audio.content === 'string') {
        // Assume base64 encoded string
        audioBuffer = Buffer.from(audio.content, 'base64');
      } else if (Buffer.isBuffer(audio.content)) {
        audioBuffer = audio.content;
      } else if (audio.content instanceof Blob) {
        const arrayBuffer = await audio.content.arrayBuffer();
        audioBuffer = Buffer.from(arrayBuffer);
      } else {
        throw new AIProviderError(
          'Invalid audio content type',
          'INVALID_REQUEST',
          undefined,
          this.name
        );
      }

      // Create a File-like object from the buffer
      const audioFile = new File([audioBuffer], audio.name || 'voice.mp3', {
        type: audio.mimeType || 'audio/mpeg',
      });

      // Add voice to ElevenLabs
      const response = await this.client!.voices.add({
        name: voiceName,
        files: [audioFile],
      });

      // Return VoiceInfo matching the interface
      return {
        id: response.voice_id,
        name: voiceName,
        language: 'en', // ElevenLabs doesn't return language on clone, default to English
      };
    } catch (error) {
      throw this.handleError(error as Error | AIProviderError);
    }
  }

  /**
   * List available voices
   * @param languageFilter - Optional language filter
   * @returns Array of voice information
   * @throws AIProviderError on API errors
   */
  public async listVoices(languageFilter?: SupportedLanguage): Promise<VoiceInfo[]> {
    this.ensureConfigured();

    try {
      const response = await this.client!.voices.getAll();

      let voices = response.voices.map((voice) => ({
        id: voice.voice_id,
        name: voice.name || 'Unknown Voice',
        language: ((voice.labels && voice.labels['language']) || 'en') as SupportedLanguage,
        gender: this.mapGender(voice.labels && voice.labels['gender']),
        description: voice.description || undefined,
        previewUrl: voice.preview_url || undefined,
      }));

      // Filter by language if specified
      if (languageFilter) {
        voices = voices.filter((voice) => voice.language === languageFilter);
      }

      return voices;
    } catch (error) {
      throw this.handleError(error as Error | AIProviderError);
    }
  }

  /**
   * Check provider health
   * @returns true if healthy
   */
  public async healthCheck(): Promise<boolean> {
    if (!this.client || !this.config) {
      return false;
    }

    // Provider is configured and ready
    return true;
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
  public validateRequest(request: TTSRequest): void {
    if (!request.text || request.text.trim().length === 0) {
      throw new AIProviderError('Text cannot be empty', 'INVALID_REQUEST', undefined, this.name);
    }

    // ElevenLabs has a limit of ~5000 characters per request
    if (request.text.length > 5000) {
      throw new AIProviderError(
        'Text exceeds maximum length of 5000 characters',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }
  }

  /**
   * Convert AudioFormat to ElevenLabs output_format
   * @param format - Audio format
   * @returns ElevenLabs output format string
   */
  public convertFormatToOutputFormat(format: AudioFormat): string {
    const formatMap: Record<AudioFormat, string> = {
      mp3: 'mp3_44100_128',
      wav: 'pcm_44100',
      ogg: 'ulaw_8000',
      flac: 'mp3_44100_128', // Fallback to MP3 for FLAC
    };

    return formatMap[format] || 'mp3_44100_128';
  }

  /**
   * Convert stream to buffer
   * @param stream - Readable stream
   * @returns Buffer containing stream data
   */
  private async streamToBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
    const chunks: Uint8Array[] = [];

    return new Promise((resolve, reject) => {
      stream.on('data', (chunk: Uint8Array) => chunks.push(chunk));
      stream.on('end', () => resolve(Buffer.concat(chunks)));
      stream.on('error', reject);
    });
  }

  /**
   * Map gender string to standard format
   * @param gender - Gender string from API
   * @returns Standard gender or undefined
   */
  public mapGender(gender: string | undefined): 'male' | 'female' | 'neutral' | undefined {
    if (!gender) return undefined;

    const lowerGender = gender.toLowerCase();
    if (lowerGender === 'male') return 'male';
    if (lowerGender === 'female') return 'female';
    if (lowerGender === 'neutral') return 'neutral';

    return undefined;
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

    if (error instanceof Error) {
      return new AIProviderError(error.message, 'API_ERROR', undefined, this.name);
    }

    return new AIProviderError('Unknown error occurred', 'API_ERROR', undefined, this.name);
  }
}
