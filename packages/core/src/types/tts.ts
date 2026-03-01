/**
 * Text-to-Speech Provider types
 * @packageDocumentation
 */

import type { AIProviderConfig, SupportedLanguage, AIFile } from './common.js';

/**
 * Audio chunk for streaming TTS
 */
export interface AudioChunk {
  data: Buffer;
  format: AudioFormat;
  isLast: boolean;
}

/**
 * Interface for TTS providers
 */
export interface ITTSProvider {
  readonly name: string;
  readonly version: string;
  readonly supportedLanguages: readonly SupportedLanguage[];
  readonly supportedVoices: readonly string[];
  readonly supportsStreaming: boolean;
  readonly supportsVoiceCloning: boolean;

  configure(config: TTSProviderConfig): void;
  synthesizeSpeech(request: TTSRequest): Promise<TTSResponse>;
  synthesizeSpeechStream?(request: TTSRequest): AsyncIterableIterator<AudioChunk>;
  cloneVoice?(audio: AIFile, voiceName: string): Promise<VoiceInfo>;
  listVoices(language?: SupportedLanguage): Promise<VoiceInfo[]>;
  validateConfig(config: TTSProviderConfig): boolean;
  healthCheck(): Promise<boolean>;
}

export interface TTSProviderConfig extends AIProviderConfig {
  model?: string;
  defaultVoice?: string;
  defaultLanguage?: SupportedLanguage;
}

export interface TTSRequest {
  text: string;
  voice?: string;
  language?: SupportedLanguage;
  speed?: number;
  pitch?: number;
  volume?: number;
  format?: AudioFormat;
  sampleRate?: number;
  /**
   * Audio profile to optimize output for specific playback scenarios
   * Common values: 'headphone-class-device', 'small-bluetooth-speaker-class-device', etc.
   */
  audioProfile?: string;
  /**
   * Array of voice effect profile IDs to apply
   */
  effectsProfileId?: string[];
  /**
   * Enable word-level timing information in the response
   */
  enableTimePointing?: boolean;
  /**
   * Custom pronunciation lexicons to use (AWS Polly, Azure Speech, etc.)
   */
  lexiconNames?: string[];
  /**
   * Speaking style for neural voices (e.g., 'news', 'conversational')
   * Support varies by provider and voice
   */
  speakingStyle?: string;
}

export interface TTSResponse {
  audioUrl?: string;
  audioData?: string;
  format: AudioFormat;
  duration: number;
  sampleRate: number;
  voice: string;
  language: SupportedLanguage;
  /**
   * Word-level timing information (if enableTimePointing was requested)
   */
  timepoints?: TimepointInfo[];
}

/**
 * Word-level timing information for synchronized playback
 */
export interface TimepointInfo {
  /**
   * SSML mark name or word text
   */
  markName: string;
  /**
   * Time offset in seconds from the start of audio
   */
  timeSeconds: number;
}

export interface VoiceInfo {
  id: string;
  name: string;
  language: SupportedLanguage;
  gender?: 'male' | 'female' | 'neutral';
  description?: string;
  previewUrl?: string;
}

export type AudioFormat = 'mp3' | 'wav' | 'ogg' | 'flac';
