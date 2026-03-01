/**
 * @file AzureSpeechProvider.ts
 * @description Azure Speech Services TTS Provider implementation
 * Neural text-to-speech with SSML support and multilingual voices
 */

import * as sdk from 'microsoft-cognitiveservices-speech-sdk';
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
 * Azure Speech provider configuration
 */
export interface AzureSpeechProviderConfig extends TTSProviderConfig {
  /**
   * Azure Speech subscription key
   * @required
   */
  apiKey: string;

  /**
   * Azure region (e.g., 'westeurope', 'eastus', 'northeurope')
   * @required
   */
  region: string;

  /**
   * Default voice (optional)
   * @example 'en-US-AriaNeural', 'fi-FI-NooraNeural'
   */
  defaultVoice?: string;

  /**
   * Default language (optional)
   */
  defaultLanguage?: SupportedLanguage;
}

/**
 * Azure Speech Services TTS Provider
 * Implements ITTSProvider for Azure Cognitive Services Speech API
 *
 * Features:
 * - Neural text-to-speech voices
 * - SSML (Speech Synthesis Markup Language) support
 * - 100+ languages and locales
 * - Voice styles and emotions
 * - Custom neural voices
 * - Multiple audio formats and sample rates
 */
export class AzureSpeechProvider implements ITTSProvider {
  public readonly name = 'Azure Speech';
  public readonly version = '1.0.0';
  public readonly supportsStreaming = true;
  public readonly supportsVoiceCloning = true;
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
    // English (US)
    'en-US-AriaNeural',
    'en-US-JennyNeural',
    'en-US-GuyNeural',
    'en-US-AmberNeural',
    'en-US-AshleyNeural',
    'en-US-BrandonNeural',
    'en-US-ChristopherNeural',
    'en-US-CoraNeural',
    'en-US-DavisNeural',
    'en-US-ElizabethNeural',
    // Finnish
    'fi-FI-NooraNeural',
    'fi-FI-HarriNeural',
    'fi-FI-SelmaNeural',
    // Swedish
    'sv-SE-SofieNeural',
    'sv-SE-MattiasNeural',
    'sv-SE-HilleviNeural',
    // German
    'de-DE-KatjaNeural',
    'de-DE-ConradNeural',
    'de-DE-AmalaNeural',
    // French
    'fr-FR-DeniseNeural',
    'fr-FR-HenriNeural',
    'fr-FR-EloiseNeural',
    // Spanish
    'es-ES-ElviraNeural',
    'es-ES-AlvaroNeural',
    'es-ES-AbrilNeural',
    // Japanese
    'ja-JP-NanamiNeural',
    'ja-JP-KeitaNeural',
    'ja-JP-AoiNeural',
    // Chinese
    'zh-CN-XiaoxiaoNeural',
    'zh-CN-YunxiNeural',
    'zh-CN-YunjianNeural',
  ] as const;

  private speechConfig: sdk.SpeechConfig | null = null;
  private config: AzureSpeechProviderConfig | null = null;
  private readonly defaultVoice = 'en-US-AriaNeural';

  /**
   * Configure the Azure Speech provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: TTSProviderConfig): void {
    const azureConfig = config as AzureSpeechProviderConfig;

    if (!this.validateConfig(azureConfig)) {
      throw new AIProviderError(
        'Invalid configuration for Azure Speech provider. API key and region are required.',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...azureConfig };

    // Create Azure Speech SDK config
    this.speechConfig = sdk.SpeechConfig.fromSubscription(azureConfig.apiKey, azureConfig.region);

    // Set default voice if provided
    if (azureConfig.defaultVoice) {
      this.speechConfig.speechSynthesisVoiceName = azureConfig.defaultVoice;
    } else {
      this.speechConfig.speechSynthesisVoiceName = this.defaultVoice;
    }
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: TTSProviderConfig): boolean {
    const azureConfig = config as AzureSpeechProviderConfig;

    if (!azureConfig.apiKey || azureConfig.apiKey.length === 0) {
      return false;
    }

    if (!azureConfig.region || azureConfig.region.length === 0) {
      return false;
    }

    return true;
  }

  /**
   * Synthesize speech from text
   * @param request - TTS request (supports SSML)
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

      // Set output format
      this.setAudioFormat(format, request.sampleRate);

      // Set voice
      this.speechConfig!.speechSynthesisVoiceName = voice;

      // Create synthesizer (use undefined for audio config to get audio data)
      const synthesizer = new sdk.SpeechSynthesizer(this.speechConfig!, undefined);

      // Determine if input is SSML or plain text
      const isSSML = request.text.trim().startsWith('<speak');
      let ssml: string;

      if (isSSML) {
        // Use provided SSML as-is
        ssml = request.text;
      } else {
        // Build SSML from parameters
        ssml = this.buildSSML(request.text, voice, request.speed, request.pitch, request.volume);
      }

      // Synthesize speech
      const result = await new Promise<sdk.SpeechSynthesisResult>((resolve, reject) => {
        synthesizer.speakSsmlAsync(
          ssml,
          (successResult) => {
            synthesizer.close();
            resolve(successResult);
          },
          (error) => {
            synthesizer.close();
            reject(error);
          }
        );
      });

      // Check result
      if (result.reason === sdk.ResultReason.SynthesizingAudioCompleted) {
        // Convert audio data to base64
        const audioBuffer = Buffer.from(result.audioData);
        const audioData = audioBuffer.toString('base64');

        // Calculate duration from audio data
        const duration = this.calculateDuration(
          result.audioData.byteLength,
          format,
          request.sampleRate || 24000
        );

        return {
          audioData,
          format,
          duration,
          sampleRate: request.sampleRate || 24000,
          voice,
          language,
        };
      } else if (result.reason === sdk.ResultReason.Canceled) {
        // Get cancellation details from result properties
        const errorDetails =
          (result as { errorDetails?: string }).errorDetails || 'Unknown cancellation reason';
        throw new AIProviderError(
          `Speech synthesis canceled: ${errorDetails}`,
          'API_ERROR',
          undefined,
          this.name
        );
      } else {
        throw new AIProviderError('Speech synthesis failed', 'API_ERROR', undefined, this.name);
      }
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * List available voices
   * @param language - Optional language filter
   * @returns Array of voice information
   */
  public async listVoices(language?: SupportedLanguage): Promise<VoiceInfo[]> {
    this.ensureConfigured();

    // Return predefined list of popular neural voices
    // Azure has hundreds of voices, we return a curated list
    const voices: VoiceInfo[] = [
      // English (US)
      {
        id: 'en-US-AriaNeural',
        name: 'Aria (US English)',
        language: 'en',
        gender: 'female',
        description: 'Natural and expressive female voice',
      },
      {
        id: 'en-US-JennyNeural',
        name: 'Jenny (US English)',
        language: 'en',
        gender: 'female',
        description: 'Friendly and professional female voice',
      },
      {
        id: 'en-US-GuyNeural',
        name: 'Guy (US English)',
        language: 'en',
        gender: 'male',
        description: 'Clear and articulate male voice',
      },
      // Finnish
      {
        id: 'fi-FI-NooraNeural',
        name: 'Noora (Finnish)',
        language: 'fi',
        gender: 'female',
        description: 'Natural Finnish female voice',
      },
      {
        id: 'fi-FI-HarriNeural',
        name: 'Harri (Finnish)',
        language: 'fi',
        gender: 'male',
        description: 'Natural Finnish male voice',
      },
      // Swedish
      {
        id: 'sv-SE-SofieNeural',
        name: 'Sofie (Swedish)',
        language: 'sv',
        gender: 'female',
        description: 'Natural Swedish female voice',
      },
      {
        id: 'sv-SE-MattiasNeural',
        name: 'Mattias (Swedish)',
        language: 'sv',
        gender: 'male',
        description: 'Natural Swedish male voice',
      },
      // German
      {
        id: 'de-DE-KatjaNeural',
        name: 'Katja (German)',
        language: 'de',
        gender: 'female',
        description: 'Natural German female voice',
      },
      {
        id: 'de-DE-ConradNeural',
        name: 'Conrad (German)',
        language: 'de',
        gender: 'male',
        description: 'Natural German male voice',
      },
      // French
      {
        id: 'fr-FR-DeniseNeural',
        name: 'Denise (French)',
        language: 'fr',
        gender: 'female',
        description: 'Natural French female voice',
      },
      {
        id: 'fr-FR-HenriNeural',
        name: 'Henri (French)',
        language: 'fr',
        gender: 'male',
        description: 'Natural French male voice',
      },
      // Spanish
      {
        id: 'es-ES-ElviraNeural',
        name: 'Elvira (Spanish)',
        language: 'es',
        gender: 'female',
        description: 'Natural Spanish female voice',
      },
      {
        id: 'es-ES-AlvaroNeural',
        name: 'Alvaro (Spanish)',
        language: 'es',
        gender: 'male',
        description: 'Natural Spanish male voice',
      },
      // Japanese
      {
        id: 'ja-JP-NanamiNeural',
        name: 'Nanami (Japanese)',
        language: 'ja',
        gender: 'female',
        description: 'Natural Japanese female voice',
      },
      {
        id: 'ja-JP-KeitaNeural',
        name: 'Keita (Japanese)',
        language: 'ja',
        gender: 'male',
        description: 'Natural Japanese male voice',
      },
      // Chinese
      {
        id: 'zh-CN-XiaoxiaoNeural',
        name: 'Xiaoxiao (Chinese)',
        language: 'zh',
        gender: 'female',
        description: 'Natural Mandarin Chinese female voice',
      },
      {
        id: 'zh-CN-YunxiNeural',
        name: 'Yunxi (Chinese)',
        language: 'zh',
        gender: 'male',
        description: 'Natural Mandarin Chinese male voice',
      },
    ];

    // Filter by language if specified
    if (language && language !== 'auto') {
      return voices.filter((voice) => voice.language === language);
    }

    return voices;
  }

  /**
   * Check provider health
   * @returns true if healthy
   */
  public async healthCheck(): Promise<boolean> {
    if (!this.speechConfig || !this.config) {
      return false;
    }
    return true;
  }

  /**
   * Synthesize speech with streaming
   * @param request - TTS request
   * @returns Async iterator of audio chunks
   */
  public async *synthesizeSpeechStream(request: TTSRequest): AsyncIterableIterator<AudioChunk> {
    this.ensureConfigured();
    this.validateRequest(request);

    const voice = request.voice || this.config!.defaultVoice || 'en-US-AriaNeural';
    const ssml = this.buildSSML(request.text, voice, request.speed, request.pitch, request.volume);

    this.speechConfig!.speechSynthesisVoiceName = voice;
    this.setAudioFormat(request.format || 'mp3', request.sampleRate);

    const audioConfig = sdk.AudioConfig.fromDefaultSpeakerOutput();
    const synthesizer = new sdk.SpeechSynthesizer(this.speechConfig!, audioConfig);

    try {
      // Azure SDK doesn't support true streaming, so we chunk the complete audio
      const result = await new Promise<sdk.SpeechSynthesisResult>((resolve, reject) => {
        synthesizer.speakSsmlAsync(
          ssml,
          (result) => resolve(result),
          (error) => reject(error)
        );
      });

      if (result.reason === sdk.ResultReason.SynthesizingAudioCompleted) {
        const audioData = result.audioData;
        const chunkSize = 4096; // 4KB chunks

        for (let i = 0; i < audioData.byteLength; i += chunkSize) {
          const end = Math.min(i + chunkSize, audioData.byteLength);
          const chunk = audioData.slice(i, end);
          const isLast = end === audioData.byteLength;

          yield {
            data: Buffer.from(chunk),
            format: request.format || 'mp3',
            isLast,
          };
        }
      } else {
        throw new AIProviderError(
          `Speech synthesis failed: ${result.errorDetails}`,
          'SYNTHESIS_FAILED',
          undefined,
          this.name
        );
      }
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    } finally {
      synthesizer.close();
    }
  }

  /**
   * Clone voice (create custom neural voice)
   * Note: This is a placeholder. Actual voice cloning requires Azure Speech Studio
   * and cannot be done via SDK alone.
   * @param audio - Audio file for voice training
   * @param voiceName - Name for the custom voice
   * @returns Voice information
   */
  public async cloneVoice(_audio: AIFile, _voiceName: string): Promise<VoiceInfo> {
    this.ensureConfigured();

    // Voice cloning requires:
    // 1. Upload training audio to Azure Speech Studio
    // 2. Train custom neural voice model (takes hours/days)
    // 3. Deploy the model
    // 4. Use the deployed model ID as voice name
    //
    // This cannot be automated via SDK, so we throw an error with instructions

    throw new AIProviderError(
      'Voice cloning requires manual setup in Azure Speech Studio. ' +
        'Please visit https://speech.microsoft.com/portal to create custom neural voices. ' +
        'After training and deployment, use the custom voice ID in synthesizeSpeech().',
      'NOT_SUPPORTED_VIA_SDK',
      undefined,
      this.name
    );
  }

  /**
   * Ensure provider is configured
   * @throws AIProviderError if not configured
   */
  private ensureConfigured(): void {
    if (!this.speechConfig || !this.config) {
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

    // Azure has a limit of ~10000 characters per request for SSML
    if (request.text.length > 10000) {
      throw new AIProviderError(
        'Text exceeds maximum length of 10000 characters',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }
  }

  /**
   * Build SSML from text and parameters
   * @param text - Plain text
   * @param voice - Voice name
   * @param speed - Speech rate (0.5 - 2.0)
   * @param pitch - Pitch adjustment (0.5 - 2.0)
   * @param volume - Volume level (0.0 - 1.0)
   * @returns SSML string
   */
  private buildSSML(
    text: string,
    voice: string,
    speed?: number,
    pitch?: number,
    volume?: number
  ): string {
    let ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="en-US">`;
    ssml += `<voice name="${voice}">`;

    // Add prosody if any parameters are provided
    if (speed !== undefined || pitch !== undefined || volume !== undefined) {
      ssml += '<prosody';

      if (speed !== undefined) {
        // Convert speed to Azure format (0.5 = "slow", 1.0 = "medium", 2.0 = "fast")
        const ratePercent = Math.round((speed - 1.0) * 100);
        ssml += ` rate="${ratePercent >= 0 ? '+' : ''}${ratePercent}%"`;
      }

      if (pitch !== undefined) {
        // Convert pitch to Azure format (0.5 = "-50%", 1.0 = "+0%", 2.0 = "+100%")
        const pitchPercent = Math.round((pitch - 1.0) * 100);
        ssml += ` pitch="${pitchPercent >= 0 ? '+' : ''}${pitchPercent}%"`;
      }

      if (volume !== undefined) {
        // Convert volume to Azure format (0.0-1.0 to "silent", "x-soft", "soft", "medium", "loud", "x-loud", "default")
        const volumePercent = Math.round((volume - 1.0) * 100);
        ssml += ` volume="${volumePercent >= 0 ? '+' : ''}${volumePercent}%"`;
      }

      ssml += '>';
      ssml += this.escapeXml(text);
      ssml += '</prosody>';
    } else {
      ssml += this.escapeXml(text);
    }

    ssml += '</voice>';
    ssml += '</speak>';

    return ssml;
  }

  /**
   * Escape XML special characters
   * @param text - Text to escape
   * @returns Escaped text
   */
  private escapeXml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  /**
   * Set audio output format
   * @param format - Audio format
   * @param sampleRate - Sample rate (optional)
   */
  private setAudioFormat(format: AudioFormat, sampleRate?: number): void {
    const rate = sampleRate || 24000;

    // Map format and sample rate to Azure SDK format
    let sdkFormat: sdk.SpeechSynthesisOutputFormat;

    if (format === 'mp3') {
      if (rate <= 16000) {
        sdkFormat = sdk.SpeechSynthesisOutputFormat.Audio16Khz32KBitRateMonoMp3;
      } else if (rate <= 24000) {
        sdkFormat = sdk.SpeechSynthesisOutputFormat.Audio24Khz48KBitRateMonoMp3;
      } else {
        sdkFormat = sdk.SpeechSynthesisOutputFormat.Audio48Khz96KBitRateMonoMp3;
      }
    } else if (format === 'wav') {
      if (rate <= 16000) {
        sdkFormat = sdk.SpeechSynthesisOutputFormat.Riff16Khz16BitMonoPcm;
      } else if (rate <= 24000) {
        sdkFormat = sdk.SpeechSynthesisOutputFormat.Riff24Khz16BitMonoPcm;
      } else {
        sdkFormat = sdk.SpeechSynthesisOutputFormat.Riff48Khz16BitMonoPcm;
      }
    } else if (format === 'ogg') {
      sdkFormat = sdk.SpeechSynthesisOutputFormat.Ogg24Khz16BitMonoOpus;
    } else if (format === 'flac') {
      // FLAC not directly supported, use WAV
      sdkFormat = sdk.SpeechSynthesisOutputFormat.Riff24Khz16BitMonoPcm;
    } else {
      // Default to MP3
      sdkFormat = sdk.SpeechSynthesisOutputFormat.Audio24Khz48KBitRateMonoMp3;
    }

    this.speechConfig!.speechSynthesisOutputFormat = sdkFormat;
  }

  /**
   * Calculate duration from audio data size
   * @param byteLength - Audio data size in bytes
   * @param format - Audio format
   * @param sampleRate - Sample rate
   * @returns Duration in seconds
   */
  private calculateDuration(byteLength: number, format: AudioFormat, sampleRate: number): number {
    // Rough estimation based on format and sample rate
    if (format === 'wav') {
      // WAV: 16-bit mono PCM
      const bytesPerSecond = sampleRate * 2; // 2 bytes per sample (16-bit)
      return byteLength / bytesPerSecond;
    } else if (format === 'mp3') {
      // MP3: approximate bitrate estimation
      const bitrate = 48000; // 48 kbps average
      const bytesPerSecond = bitrate / 8;
      return byteLength / bytesPerSecond;
    } else {
      // Default estimation
      return byteLength / (sampleRate * 2);
    }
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
