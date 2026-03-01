/**
 * @file GeminiTranscriptionProvider.ts
 * @description Google Gemini Transcription Provider implementation
 * Uses the Gemini multimodal API to transcribe audio content
 */

import {
  AIProviderError,
  type ITranscriptionProvider,
  type TranscriptionProviderConfig,
  type TranscriptionRequest,
  type TranscriptionResponse,
  type TranscriptionModelInfo,
  type TranscriptionAudioFormat,
  type TranscriptionSegment,
  type SupportedLanguage,
} from '@anyai/core';

/**
 * Gemini API response part
 */
interface GeminiResponsePart {
  text: string;
}

/**
 * Gemini API response content
 */
interface GeminiResponseContent {
  parts: GeminiResponsePart[];
}

/**
 * Gemini API response candidate
 */
interface GeminiResponseCandidate {
  content: GeminiResponseContent;
}

/**
 * Gemini API usage metadata
 */
interface GeminiUsageMetadata {
  promptTokenCount: number;
  candidatesTokenCount: number;
}

/**
 * Gemini API response
 */
interface GeminiApiResponse {
  candidates: GeminiResponseCandidate[];
  usageMetadata: GeminiUsageMetadata;
}

/**
 * Gemini API request inline data
 */
interface GeminiInlineData {
  mime_type: string;
  data: string;
}

/**
 * Gemini API request part (inline data)
 */
interface GeminiRequestInlineDataPart {
  inline_data: GeminiInlineData;
}

/**
 * Gemini API request part (text)
 */
interface GeminiRequestTextPart {
  text: string;
}

/**
 * Gemini API request content
 */
interface GeminiRequestContent {
  parts: Array<GeminiRequestInlineDataPart | GeminiRequestTextPart>;
}

/**
 * Gemini API generation config
 */
interface GeminiGenerationConfig {
  temperature: number;
}

/**
 * Gemini API request body
 */
interface GeminiRequestBody {
  contents: GeminiRequestContent[];
  generationConfig: GeminiGenerationConfig;
}

/**
 * Gemini transcription provider configuration
 */
export interface GeminiTranscriptionConfig extends TranscriptionProviderConfig {
  /**
   * Google Gemini API key
   */
  apiKey: string;
}

/**
 * Gemini supported languages
 */
const GEMINI_SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = [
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
] as const;

/**
 * Gemini supported audio formats
 */
const GEMINI_SUPPORTED_FORMATS: readonly TranscriptionAudioFormat[] = [
  'mp3',
  'wav',
  'ogg',
  'flac',
  'm4a',
  'webm',
] as const;

/**
 * Default Gemini model for transcription
 */
const DEFAULT_MODEL = 'gemini-2.0-flash';

/**
 * Default request timeout in milliseconds
 */
const DEFAULT_TIMEOUT = 60000;

/**
 * Default base URL for Gemini API
 */
const DEFAULT_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

/**
 * Average bitrate in bytes per second for duration estimation (128kbps MP3)
 */
const AVERAGE_BITRATE_BYTES_PER_SECOND = 16000;

/**
 * Gemini Transcription Provider
 * Implements ITranscriptionProvider using Google's Gemini multimodal API
 *
 * Features:
 * - Multimodal audio understanding via Gemini
 * - Timestamp extraction through prompt engineering
 * - Multiple audio format support
 * - Language detection and specification
 * - Temperature control for output variation
 */
export class GeminiTranscriptionProvider implements ITranscriptionProvider {
  public readonly name = 'Gemini Transcription';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly TranscriptionAudioFormat[] = GEMINI_SUPPORTED_FORMATS;
  public readonly supportedLanguages: readonly SupportedLanguage[] = GEMINI_SUPPORTED_LANGUAGES;
  public readonly supportsStreaming = false;
  public readonly supportsTimestamps = true;

  private config: GeminiTranscriptionConfig | null = null;

  /**
   * Configure the Gemini transcription provider
   * @param config - Provider configuration with API key
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: TranscriptionProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Gemini Transcription provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }
    this.config = config as GeminiTranscriptionConfig;
  }

  /**
   * Transcribe an audio file using the Gemini multimodal API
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
    const temperature = request.temperature !== undefined ? request.temperature : 0.0;

    const audioBase64 = this.getBase64Audio(request.audio.content);

    let promptText = 'Transcribe this audio. Return the transcription text only.';
    if (language) {
      promptText =
        'Transcribe this audio in ' + language + ' language. Return the transcription text only.';
    }
    if (request.timestamps) {
      promptText =
        'Transcribe this audio with timestamps in format [HH:MM:SS.mmm - HH:MM:SS.mmm] text';
      if (language) {
        promptText =
          'Transcribe this audio in ' +
          language +
          ' language with timestamps in format [HH:MM:SS.mmm - HH:MM:SS.mmm] text';
      }
    }

    const requestBody: GeminiRequestBody = {
      contents: [
        {
          parts: [
            {
              inline_data: {
                mime_type: request.audio.mimeType,
                data: audioBase64,
              },
            } as GeminiRequestInlineDataPart,
            {
              text: promptText,
            } as GeminiRequestTextPart,
          ],
        },
      ],
      generationConfig: {
        temperature: temperature,
      },
    };

    const baseUrl = this.config.baseURL || DEFAULT_BASE_URL;
    const url = baseUrl + '/models/' + model + ':generateContent?key=' + this.config.apiKey;
    const timeout = this.config.timeout || DEFAULT_TIMEOUT;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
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
        'Gemini API error: ' + response.status + ' ' + response.statusText + ' - ' + errorText,
        'API_ERROR',
        response.status,
        this.name
      );
    }

    const data = (await response.json()) as GeminiApiResponse;

    if (!data.candidates || data.candidates.length === 0) {
      throw new AIProviderError(
        'No transcription result returned from Gemini API',
        'EMPTY_RESPONSE',
        undefined,
        this.name
      );
    }

    const candidate = data.candidates[0]!;
    const text = candidate.content.parts[0]!.text;

    const estimatedDuration = this.estimateDuration(request.audio.content);

    const result: TranscriptionResponse = {
      text: request.timestamps ? this.extractPlainText(text) : text,
      language: (language || 'auto') as SupportedLanguage,
      duration: estimatedDuration,
      model: model,
    };

    if (request.timestamps) {
      result.segments = this.parseTimestampedText(text);
    }

    return result;
  }

  /**
   * List available transcription models
   * @returns Array of available Gemini transcription models
   */
  public async listModels(): Promise<TranscriptionModelInfo[]> {
    return [
      {
        id: 'gemini-2.0-flash',
        name: 'Gemini 2.0 Flash',
        description: 'Fast multimodal model with audio understanding capabilities',
        supportedFormats: [...GEMINI_SUPPORTED_FORMATS],
        maxDuration: 3600,
        supportedLanguages: [...GEMINI_SUPPORTED_LANGUAGES],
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
      const url = baseUrl + '/models?key=' + this.config.apiKey;
      const response = await fetch(url, {
        method: 'GET',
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

  /**
   * Parse timestamped text from Gemini response into segments
   * Expected format: [HH:MM:SS.mmm - HH:MM:SS.mmm] text
   * @param text - Raw timestamped text from Gemini
   * @returns Array of transcription segments
   */
  private parseTimestampedText(text: string): TranscriptionSegment[] {
    const segments: TranscriptionSegment[] = [];
    const lines = text.split('\n');
    let segmentId = 0;

    for (const line of lines) {
      const trimmedLine = line.trim();
      if (trimmedLine.length === 0) {
        continue;
      }

      const match = trimmedLine.match(
        /\[(\d{2}:\d{2}:\d{2}\.\d{3})\s*-\s*(\d{2}:\d{2}:\d{2}\.\d{3})\]\s*(.*)/
      );
      if (match) {
        const startTime = this.parseTimestamp(match[1]!);
        const endTime = this.parseTimestamp(match[2]!);
        const segmentText = match[3]!;

        segments.push({
          id: segmentId,
          start: startTime,
          end: endTime,
          text: segmentText,
        });
        segmentId = segmentId + 1;
      }
    }

    return segments;
  }

  /**
   * Parse timestamp string (HH:MM:SS.mmm) to seconds
   * @param timestamp - Timestamp string in HH:MM:SS.mmm format
   * @returns Time in seconds
   */
  private parseTimestamp(timestamp: string): number {
    const parts = timestamp.split(':');
    const hours = parseInt(parts[0]!, 10);
    const minutes = parseInt(parts[1]!, 10);
    const secondsParts = parts[2]!.split('.');
    const seconds = parseInt(secondsParts[0]!, 10);
    const milliseconds = parseInt(secondsParts[1]!, 10);
    return hours * 3600 + minutes * 60 + seconds + milliseconds / 1000;
  }

  /**
   * Extract plain text from timestamped text
   * Removes timestamp markers and joins text segments
   * @param text - Raw timestamped text
   * @returns Plain text without timestamps
   */
  private extractPlainText(text: string): string {
    const lines = text.split('\n');
    const textParts: string[] = [];

    for (const line of lines) {
      const trimmedLine = line.trim();
      if (trimmedLine.length === 0) {
        continue;
      }

      const match = trimmedLine.match(/\[.*?\]\s*(.*)/);
      if (match) {
        textParts.push(match[1]!);
      } else {
        textParts.push(trimmedLine);
      }
    }

    return textParts.join(' ');
  }
}
