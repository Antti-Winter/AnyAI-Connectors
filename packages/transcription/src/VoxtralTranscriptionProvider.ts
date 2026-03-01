/**
 * @file VoxtralTranscriptionProvider.ts
 * @description Mistral Voxtral Transcription Provider implementation
 * Uses the Mistral chat completions API with audio input for transcription
 */

import {
  AIProviderError,
  type ITranscriptionProvider,
  type TranscriptionProviderConfig,
  type TranscriptionRequest,
  type TranscriptionResponse,
  type TranscriptionModelInfo,
  type TranscriptionAudioFormat,
  type SupportedLanguage,
} from '@anyai/core';

/**
 * Voxtral API response message
 */
interface VoxtralResponseMessage {
  content: string;
}

/**
 * Voxtral API response choice
 */
interface VoxtralResponseChoice {
  message: VoxtralResponseMessage;
}

/**
 * Voxtral API usage information
 */
interface VoxtralUsage {
  prompt_tokens: number;
  completion_tokens: number;
}

/**
 * Voxtral API response
 */
interface VoxtralApiResponse {
  choices: VoxtralResponseChoice[];
  usage: VoxtralUsage;
}

/**
 * Voxtral audio URL content part
 */
interface VoxtralAudioUrlPart {
  type: 'audio_url';
  audio_url: {
    url: string;
  };
}

/**
 * Voxtral text content part
 */
interface VoxtralTextPart {
  type: 'text';
  text: string;
}

/**
 * Voxtral message
 */
interface VoxtralMessage {
  role: 'user';
  content: Array<VoxtralAudioUrlPart | VoxtralTextPart>;
}

/**
 * Voxtral API request body
 */
interface VoxtralRequestBody {
  model: string;
  messages: VoxtralMessage[];
  temperature?: number;
}

/**
 * Voxtral transcription provider configuration
 */
export interface VoxtralTranscriptionConfig extends TranscriptionProviderConfig {
  /**
   * Mistral API key
   */
  apiKey: string;
}

/**
 * Voxtral supported languages
 */
const VOXTRAL_SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = [
  'en',
  'fi',
  'sv',
  'de',
  'fr',
  'es',
  'it',
  'pt',
  'nl',
  'ja',
  'ko',
  'zh',
  'ru',
  'ar',
  'pl',
  'tr',
  'hi',
  'th',
  'vi',
  'cs',
  'da',
  'el',
  'hu',
  'ro',
  'sk',
  'uk',
  'no',
  'id',
] as const;

/**
 * Voxtral supported audio formats
 */
const VOXTRAL_SUPPORTED_FORMATS: readonly TranscriptionAudioFormat[] = [
  'mp3',
  'wav',
  'flac',
  'ogg',
  'webm',
] as const;

/**
 * Default Voxtral model
 */
const DEFAULT_MODEL = 'mistral-large-latest';

/**
 * Default request timeout in milliseconds
 */
const DEFAULT_TIMEOUT = 60000;

/**
 * Mistral API base URL
 */
const DEFAULT_BASE_URL = 'https://api.mistral.ai/v1';

/**
 * Average bitrate in bytes per second for duration estimation (128kbps MP3)
 */
const AVERAGE_BITRATE_BYTES_PER_SECOND = 16000;

/**
 * Voxtral Transcription Provider
 * Implements ITranscriptionProvider using Mistral's chat completions API with audio
 *
 * Features:
 * - Audio transcription via Mistral multimodal API
 * - Multiple model support (mistral-large-latest, pixtral-large-latest)
 * - Language specification for improved accuracy
 * - Data URI base64 audio encoding
 */
export class VoxtralTranscriptionProvider implements ITranscriptionProvider {
  public readonly name = 'Voxtral';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly TranscriptionAudioFormat[] = VOXTRAL_SUPPORTED_FORMATS;
  public readonly supportedLanguages: readonly SupportedLanguage[] = VOXTRAL_SUPPORTED_LANGUAGES;
  public readonly supportsStreaming = false;
  public readonly supportsTimestamps = false;

  private config: VoxtralTranscriptionConfig | null = null;

  /**
   * Configure the Voxtral transcription provider
   * @param config - Provider configuration with API key
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: TranscriptionProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Voxtral provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }
    this.config = config as VoxtralTranscriptionConfig;
  }

  /**
   * Transcribe an audio file using the Mistral chat completions API
   * @param request - Transcription request with audio file
   * @returns Transcription response with text and metadata
   * @throws AIProviderError if provider is not configured or API call fails
   */
  public async transcribe(request: TranscriptionRequest): Promise<TranscriptionResponse> {
    if (!this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }

    const model = request.model || this.config.model || DEFAULT_MODEL;
    const language = request.language || this.config.defaultLanguage;

    const audioBase64 = this.getBase64Audio(request.audio.content);
    const dataUri = 'data:' + request.audio.mimeType + ';base64,' + audioBase64;

    let promptText =
      'Transcribe this audio accurately. Return only the transcription text, nothing else.';
    if (language) {
      promptText =
        'Transcribe this audio in ' +
        language +
        ' language. Return only the transcription text, nothing else.';
    }

    const messageContent: Array<VoxtralAudioUrlPart | VoxtralTextPart> = [
      {
        type: 'audio_url',
        audio_url: {
          url: dataUri,
        },
      },
      {
        type: 'text',
        text: promptText,
      },
    ];

    const requestBody: VoxtralRequestBody = {
      model: model,
      messages: [
        {
          role: 'user',
          content: messageContent,
        },
      ],
    };

    if (request.temperature !== undefined) {
      requestBody.temperature = request.temperature;
    }

    const baseUrl = this.config.baseURL || DEFAULT_BASE_URL;
    const url = baseUrl + '/chat/completions';
    const timeout = this.config.timeout || DEFAULT_TIMEOUT;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + this.config.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
        signal: AbortSignal.timeout(timeout),
      });
    } catch (err) {
      const error = err as Error;
      throw new AIProviderError(
        'Network error during transcription: ' + error.message,
        'NETWORK_ERROR',
        undefined,
        this.name
      );
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new AIProviderError(
        'Voxtral API error: ' + response.status + ' ' + response.statusText + ' - ' + errorText,
        'API_ERROR',
        response.status,
        this.name
      );
    }

    const data = (await response.json()) as VoxtralApiResponse;

    if (!data.choices || data.choices.length === 0) {
      throw new AIProviderError(
        'No transcription result returned from Voxtral API',
        'EMPTY_RESPONSE',
        undefined,
        this.name
      );
    }

    const choice = data.choices[0]!;
    const text = choice.message.content;
    const estimatedDuration = this.estimateDuration(request.audio.content);

    return {
      text: text,
      language: (language || 'auto') as SupportedLanguage,
      duration: estimatedDuration,
      model: model,
    };
  }

  /**
   * List available transcription models
   * @returns Array of available Voxtral transcription models
   */
  public async listModels(): Promise<TranscriptionModelInfo[]> {
    return [
      {
        id: 'mistral-large-latest',
        name: 'Mistral Large',
        description: 'Mistral Large model with audio transcription capabilities',
        supportedFormats: [...VOXTRAL_SUPPORTED_FORMATS],
        maxDuration: 3600,
        supportedLanguages: [...VOXTRAL_SUPPORTED_LANGUAGES],
      },
      {
        id: 'pixtral-large-latest',
        name: 'Pixtral Large',
        description: 'Pixtral Large model with multimodal audio support',
        supportedFormats: [...VOXTRAL_SUPPORTED_FORMATS],
        maxDuration: 3600,
        supportedLanguages: [...VOXTRAL_SUPPORTED_LANGUAGES],
      },
    ];
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns True if configuration is valid
   */
  public validateConfig(config: TranscriptionProviderConfig): boolean {
    if (!config.apiKey || config.apiKey.trim().length === 0) {
      return false;
    }
    return true;
  }

  /**
   * Check provider health by testing API connectivity
   * @returns True if the API is accessible
   */
  public async healthCheck(): Promise<boolean> {
    if (!this.config) {
      return false;
    }

    try {
      const baseUrl = this.config.baseURL || DEFAULT_BASE_URL;
      const url = baseUrl + '/models';
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: 'Bearer ' + this.config.apiKey,
        },
        signal: AbortSignal.timeout(10000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Convert audio content to base64 string
   * @param content - Audio content as string, Buffer, or Blob
   * @returns Base64 encoded audio data
   */
  private getBase64Audio(content: string | Buffer | Blob): string {
    if (Buffer.isBuffer(content)) {
      return content.toString('base64');
    }
    if (typeof content === 'string') {
      return content;
    }
    return '';
  }

  /**
   * Estimate audio duration based on content size
   * Uses average bitrate heuristic for estimation
   * @param content - Audio content
   * @returns Estimated duration in seconds
   */
  private estimateDuration(content: string | Buffer | Blob): number {
    let size = 0;
    if (Buffer.isBuffer(content)) {
      size = content.length;
    } else if (typeof content === 'string') {
      size = content.length;
    }
    if (size === 0) {
      return 0;
    }
    return Math.round((size / AVERAGE_BITRATE_BYTES_PER_SECOND) * 100) / 100;
  }
}
