/**
 * @file WhisperTranscriptionProvider.ts
 * @description OpenAI Whisper Transcription Provider implementation
 * Supports whisper-1, gpt-4o-transcribe, and gpt-4o-mini-transcribe models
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
 * OpenAI Whisper verbose JSON response word
 */
interface WhisperResponseWord {
  word: string;
  start: number;
  end: number;
}

/**
 * OpenAI Whisper verbose JSON response segment
 */
interface WhisperResponseSegment {
  id: number;
  start: number;
  end: number;
  text: string;
  avg_logprob: number;
}

/**
 * OpenAI Whisper verbose JSON API response
 */
interface WhisperVerboseJsonResponse {
  text: string;
  language: string;
  duration: number;
  words?: WhisperResponseWord[];
  segments?: WhisperResponseSegment[];
}

/**
 * Multipart form data field
 */
interface MultipartField {
  name: string;
  value: string | Buffer;
  filename?: string;
  contentType?: string;
}

/**
 * Multipart form data result
 */
interface MultipartResult {
  body: Buffer;
  contentType: string;
}

/**
 * OpenAI Whisper transcription provider configuration
 */
export interface WhisperTranscriptionConfig extends TranscriptionProviderConfig {
  /**
   * OpenAI API key
   */
  apiKey: string;
}

/**
 * Whisper supported languages
 */
const WHISPER_SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = [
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
  'ms',
  'hr',
  'bg',
  'sr',
  'sl',
  'lt',
  'lv',
  'et',
  'iw',
  'ka',
  'hy',
  'fa',
  'ur',
  'bn',
  'ta',
  'te',
  'ml',
  'kn',
  'mr',
  'gu',
  'pa',
  'si',
  'ne',
  'my',
  'km',
  'lo',
  'sw',
  'tl',
] as const;

/**
 * Whisper supported audio formats
 */
const WHISPER_SUPPORTED_FORMATS: readonly TranscriptionAudioFormat[] = [
  'mp3',
  'mp4',
  'mpeg',
  'mpga',
  'wav',
  'webm',
  'ogg',
  'flac',
  'm4a',
] as const;

/**
 * Default base URL for OpenAI API
 */
const DEFAULT_BASE_URL = 'https://api.openai.com/v1';

/**
 * Default transcription model
 */
const DEFAULT_MODEL = 'whisper-1';

/**
 * Default request timeout in milliseconds
 */
const DEFAULT_TIMEOUT = 60000;

/**
 * OpenAI Whisper Transcription Provider
 * Implements ITranscriptionProvider for OpenAI Whisper API
 *
 * Features:
 * - Multiple models (whisper-1, gpt-4o-transcribe, gpt-4o-mini-transcribe)
 * - Word and segment-level timestamps
 * - Multiple audio format support (mp3, wav, ogg, flac, webm, m4a, mp4, mpeg, mpga)
 * - Language specification for improved accuracy
 * - Prompt-guided transcription
 * - Temperature control
 */
export class WhisperTranscriptionProvider implements ITranscriptionProvider {
  public readonly name = 'Whisper';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly TranscriptionAudioFormat[] = WHISPER_SUPPORTED_FORMATS;
  public readonly supportedLanguages: readonly SupportedLanguage[] = WHISPER_SUPPORTED_LANGUAGES;
  public readonly supportsStreaming = false;
  public readonly supportsTimestamps = true;

  private config: WhisperTranscriptionConfig | null = null;

  /**
   * Configure the Whisper transcription provider
   * @param config - Provider configuration with API key
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: TranscriptionProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Whisper provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }
    this.config = config as WhisperTranscriptionConfig;
  }

  /**
   * Transcribe an audio file using the OpenAI Whisper API
   * @param request - Transcription request with audio file
   * @returns Transcription response with text, language, and timestamps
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
    const responseFormat = request.responseFormat || 'verbose_json';
    const isTextFormat =
      responseFormat === 'text' || responseFormat === 'srt' || responseFormat === 'vtt';

    const audioBuffer = this.getAudioBuffer(request.audio.content);

    const fields: MultipartField[] = [
      {
        name: 'file',
        value: audioBuffer,
        filename: request.audio.name,
        contentType: request.audio.mimeType,
      },
      { name: 'model', value: model },
      { name: 'response_format', value: responseFormat },
    ];

    if (language) {
      fields.push({ name: 'language', value: language });
    }

    if (request.prompt) {
      fields.push({ name: 'prompt', value: request.prompt });
    }

    if (request.temperature !== undefined) {
      fields.push({ name: 'temperature', value: String(request.temperature) });
    }

    if (request.timestamps) {
      fields.push({ name: 'timestamp_granularities[]', value: 'word' });
      fields.push({ name: 'timestamp_granularities[]', value: 'segment' });
    }

    const multipart = this.buildMultipartFormData(fields);
    const baseUrl = this.config.baseURL || DEFAULT_BASE_URL;
    const url = baseUrl + '/audio/transcriptions';
    const timeout = this.config.timeout || DEFAULT_TIMEOUT;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + this.config.apiKey,
          'Content-Type': multipart.contentType,
        },
        body: multipart.body,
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
        'Whisper API error: ' + response.status + ' ' + response.statusText + ' - ' + errorText,
        'API_ERROR',
        response.status,
        this.name
      );
    }

    if (isTextFormat) {
      const text = await response.text();
      return {
        text: text,
        language: language || 'auto',
        duration: 0,
        model: model,
      };
    }

    const data = (await response.json()) as WhisperVerboseJsonResponse;

    const result: TranscriptionResponse = {
      text: data.text,
      language: (data.language || language || 'auto') as SupportedLanguage,
      duration: data.duration || 0,
      model: model,
    };

    if (data.words) {
      result.words = data.words.map((w) => ({
        word: w.word,
        start: w.start,
        end: w.end,
      }));
    }

    if (data.segments) {
      result.segments = data.segments.map((s) => ({
        id: s.id,
        start: s.start,
        end: s.end,
        text: s.text,
      }));
    }

    return result;
  }

  /**
   * List available transcription models
   * @returns Array of available Whisper transcription models
   */
  public async listModels(): Promise<TranscriptionModelInfo[]> {
    return [
      {
        id: 'whisper-1',
        name: 'Whisper V2',
        description: 'OpenAI Whisper large-v2 model for general-purpose transcription',
        supportedFormats: [...WHISPER_SUPPORTED_FORMATS],
        maxDuration: 7200,
        supportedLanguages: [...WHISPER_SUPPORTED_LANGUAGES],
      },
      {
        id: 'gpt-4o-transcribe',
        name: 'GPT-4o Transcribe',
        description: 'GPT-4o based transcription model with improved accuracy',
        supportedFormats: [...WHISPER_SUPPORTED_FORMATS],
        maxDuration: 7200,
        supportedLanguages: [...WHISPER_SUPPORTED_LANGUAGES],
      },
      {
        id: 'gpt-4o-mini-transcribe',
        name: 'GPT-4o Mini Transcribe',
        description: 'Smaller GPT-4o transcription model, faster and more cost-effective',
        supportedFormats: [...WHISPER_SUPPORTED_FORMATS],
        maxDuration: 7200,
        supportedLanguages: [...WHISPER_SUPPORTED_LANGUAGES],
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
   * Build multipart form data for HTTP request
   * @param fields - Form data fields
   * @returns Buffer and content type for the multipart request
   */
  private buildMultipartFormData(fields: MultipartField[]): MultipartResult {
    const boundary = 'AnyAI-' + Date.now().toString(16);
    const parts: Buffer[] = [];

    for (const field of fields) {
      let header = '--' + boundary + '\r\n';
      if (field.filename) {
        header =
          header +
          'Content-Disposition: form-data; name="' +
          field.name +
          '"; filename="' +
          field.filename +
          '"\r\n';
        header =
          header +
          'Content-Type: ' +
          (field.contentType || 'application/octet-stream') +
          '\r\n\r\n';
      } else {
        header = header + 'Content-Disposition: form-data; name="' + field.name + '"\r\n\r\n';
      }
      parts.push(Buffer.from(header));
      parts.push(Buffer.isBuffer(field.value) ? field.value : Buffer.from(String(field.value)));
      parts.push(Buffer.from('\r\n'));
    }
    parts.push(Buffer.from('--' + boundary + '--\r\n'));

    return {
      body: Buffer.concat(parts),
      contentType: 'multipart/form-data; boundary=' + boundary,
    };
  }

  /**
   * Convert audio content to Buffer
   * @param content - Audio content as string, Buffer, or Blob
   * @returns Buffer containing audio data
   */
  private getAudioBuffer(content: string | Buffer | Blob): Buffer {
    if (Buffer.isBuffer(content)) {
      return content;
    }
    if (typeof content === 'string') {
      return Buffer.from(content, 'base64');
    }
    return Buffer.from('');
  }
}
