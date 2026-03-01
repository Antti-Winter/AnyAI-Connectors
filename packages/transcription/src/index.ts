/**
 * @anyai/transcription - Unified transcription (STT) provider for AnyAI
 * Supports OpenAI Whisper, Google Gemini, Mistral Voxtral, and Azure Speech
 * @packageDocumentation
 */

// Provider implementations
export { WhisperTranscriptionProvider } from './WhisperTranscriptionProvider.js';
export type { WhisperTranscriptionConfig } from './WhisperTranscriptionProvider.js';

export { GeminiTranscriptionProvider } from './GeminiTranscriptionProvider.js';
export type { GeminiTranscriptionConfig } from './GeminiTranscriptionProvider.js';

export { VoxtralTranscriptionProvider } from './VoxtralTranscriptionProvider.js';
export type { VoxtralTranscriptionConfig } from './VoxtralTranscriptionProvider.js';

export { AzureSpeechTranscriptionProvider } from './AzureSpeechTranscriptionProvider.js';
export type { AzureSpeechTranscriptionConfig } from './AzureSpeechTranscriptionProvider.js';

// Re-export core types for convenience
export type {
  ITranscriptionProvider,
  TranscriptionProviderConfig,
  TranscriptionRequest,
  TranscriptionResponse,
  TranscriptionWord,
  TranscriptionSegment,
  TranscriptionModelInfo,
  TranscriptionAudioFormat,
} from '@anyai/core';
