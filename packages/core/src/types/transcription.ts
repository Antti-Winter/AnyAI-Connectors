/**
 * Transcription (Speech-to-Text) Provider types
 * @packageDocumentation
 */

import type { AIProviderConfig, SupportedLanguage, AIFile } from './common.js';

/**
 * Interface for Transcription (STT) providers
 */
export interface ITranscriptionProvider {
  /**
   * Provider name
   */
  readonly name: string;

  /**
   * Provider version
   */
  readonly version: string;

  /**
   * Supported audio formats
   */
  readonly supportedFormats: readonly TranscriptionAudioFormat[];

  /**
   * Supported languages for transcription
   */
  readonly supportedLanguages: readonly SupportedLanguage[];

  /**
   * Whether the provider supports streaming transcription
   */
  readonly supportsStreaming: boolean;

  /**
   * Whether the provider supports word-level timestamps
   */
  readonly supportsTimestamps: boolean;

  /**
   * Configure the provider with API credentials and settings
   * @param config - Provider configuration
   */
  configure(config: TranscriptionProviderConfig): void;

  /**
   * Transcribe an audio file to text
   * @param request - Transcription request
   * @returns Transcription response with text and metadata
   */
  transcribe(request: TranscriptionRequest): Promise<TranscriptionResponse>;

  /**
   * List available transcription models
   * @returns Array of transcription model information
   */
  listModels(): Promise<TranscriptionModelInfo[]>;

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns True if configuration is valid
   */
  validateConfig(config: TranscriptionProviderConfig): boolean;

  /**
   * Check provider health/connectivity
   * @returns True if provider is healthy and accessible
   */
  healthCheck(): Promise<boolean>;
}

/**
 * Configuration for Transcription providers
 */
export interface TranscriptionProviderConfig extends AIProviderConfig {
  /**
   * Transcription model identifier
   */
  model?: string;

  /**
   * Default language for transcription
   */
  defaultLanguage?: SupportedLanguage;

  /**
   * Azure region (for Azure Speech provider)
   */
  region?: string;
}

/**
 * Request to transcribe audio
 */
export interface TranscriptionRequest {
  /**
   * Audio file to transcribe
   */
  audio: AIFile;

  /**
   * Language of the audio (helps improve accuracy)
   */
  language?: SupportedLanguage;

  /**
   * Model to use for transcription (overrides configured model)
   */
  model?: string;

  /**
   * Prompt to guide the model's style or vocabulary
   */
  prompt?: string;

  /**
   * Output response format
   */
  responseFormat?: 'text' | 'json' | 'verbose_json' | 'srt' | 'vtt';

  /**
   * Whether to include word-level timestamps
   */
  timestamps?: boolean;

  /**
   * Temperature for sampling (0.0 to 1.0)
   */
  temperature?: number;
}

/**
 * Response from transcription
 */
export interface TranscriptionResponse {
  /**
   * The transcribed text
   */
  text: string;

  /**
   * Language detected or specified
   */
  language: SupportedLanguage;

  /**
   * Duration of the audio in seconds
   */
  duration: number;

  /**
   * Word-level timestamps (if requested)
   */
  words?: TranscriptionWord[];

  /**
   * Segments of the transcription (with timestamps)
   */
  segments?: TranscriptionSegment[];

  /**
   * Model used for transcription
   */
  model: string;
}

/**
 * Word-level transcription data
 */
export interface TranscriptionWord {
  /**
   * The transcribed word
   */
  word: string;

  /**
   * Start time in seconds
   */
  start: number;

  /**
   * End time in seconds
   */
  end: number;

  /**
   * Confidence score (0.0 to 1.0)
   */
  confidence?: number;
}

/**
 * Segment of a transcription
 */
export interface TranscriptionSegment {
  /**
   * Segment index
   */
  id: number;

  /**
   * Start time in seconds
   */
  start: number;

  /**
   * End time in seconds
   */
  end: number;

  /**
   * Transcribed text for this segment
   */
  text: string;

  /**
   * Average confidence for this segment
   */
  confidence?: number;
}

/**
 * Information about a transcription model
 */
export interface TranscriptionModelInfo {
  /**
   * Model identifier
   */
  id: string;

  /**
   * Human-readable model name
   */
  name: string;

  /**
   * Model description
   */
  description?: string;

  /**
   * Supported audio formats
   */
  supportedFormats: TranscriptionAudioFormat[];

  /**
   * Maximum audio duration in seconds
   */
  maxDuration: number;

  /**
   * Supported languages
   */
  supportedLanguages: SupportedLanguage[];
}

/**
 * Supported audio formats for transcription
 */
export type TranscriptionAudioFormat =
  | 'mp3'
  | 'mp4'
  | 'mpeg'
  | 'mpga'
  | 'wav'
  | 'webm'
  | 'ogg'
  | 'flac'
  | 'm4a';
