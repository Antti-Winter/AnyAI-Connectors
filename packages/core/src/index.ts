/**
 * @anyai/core - Core types and interfaces for AnyAI
 * @packageDocumentation
 */

// Common types
export {
  AIProviderError,
  type AIProviderConfig,
  type RetryConfig,
  type AIFile,
  type SupportedLanguage,
  type LanguagePreference,
} from './types/common.js';

// LLM types
export type {
  ILLMProvider,
  LLMProviderConfig,
  LLMMessage,
  ContentPart,
  TextContentPart,
  ImageContentPart,
  VideoContentPart,
  AudioContentPart,
  LLMRequest,
  Tool,
  LLMResponse,
  ToolCall,
  TokenUsage,
  LLMStreamChunk,
  ModelInfo,
} from './types/llm.js';

// Image generation types
export type {
  IImageGenProvider,
  ImageGenProviderConfig,
  ImageGenRequest,
  ImageGenResponse,
  ImageFormat,
  ImageSize,
  ImageStyle,
  ImageEditRequest,
  ImageEditResponse,
  IAsyncImageGenProvider,
  AsyncImageGenJob,
  AsyncImageGenStatus,
  AsyncImageGenJobStatus,
  WaitOptions,
} from './types/imagegen.js';

// Video generation types
export type {
  IVideoGenProvider,
  VideoGenProviderConfig,
  VideoGenRequest,
  VideoGenResponse,
  VideoJobStatus,
  VideoFormat,
  VideoResolution,
} from './types/videogen.js';

// TTS types
export type {
  ITTSProvider,
  TTSProviderConfig,
  TTSRequest,
  TTSResponse,
  VoiceInfo,
  AudioFormat,
  AudioChunk,
  TimepointInfo,
} from './types/tts.js';

// Music generation types
export type {
  IMusicGenProvider,
  MusicGenProviderConfig,
  MusicGenRequest,
  MusicGenResponse,
  MusicJobStatus,
  MusicFormat,
} from './types/musicgen.js';

// Translation types
export type {
  ITranslationProvider,
  TranslationProviderConfig,
  TranslationRequest,
  TranslationResponse,
  LanguagePair,
} from './types/translation.js';

// Moderation types
export type {
  IContentModerationProvider,
  ModerationProviderConfig,
  ModerationResult,
  ModerationCategory,
} from './types/moderation.js';

// Document intelligence types
export type {
  IDocumentIntelligenceProvider,
  DocumentIntelligenceProviderConfig,
  DocumentAnalysisResult,
  TextExtractionResult,
  Table,
  TableCell,
  KeyValuePair,
  Entity,
  DocumentType,
} from './types/documentintelligence.js';

// Semantic search types
export type {
  ISemanticSearchProvider,
  SemanticSearchProviderConfig,
  SearchRequest,
  SearchResult,
  IndexConfig,
  Document,
} from './types/semanticsearch.js';

// Embeddings types
export type {
  IEmbeddingsProvider,
  EmbeddingsProviderConfig,
  EmbeddingsRequest,
  EmbeddingsResponse,
  EmbeddingData,
  EmbeddingsUsage,
  EmbeddingModelInfo,
} from './types/embeddings.js';

// Transcription (STT) types
export type {
  ITranscriptionProvider,
  TranscriptionProviderConfig,
  TranscriptionRequest,
  TranscriptionResponse,
  TranscriptionWord,
  TranscriptionSegment,
  TranscriptionModelInfo,
  TranscriptionAudioFormat,
} from './types/transcription.js';

// Code generation types
export type {
  ICodeGenProvider,
  CodeGenProviderConfig,
  CodeCompletionRequest,
  CodeCompletionResponse,
  CodeCompletion,
  CodeReviewResult,
  CodeIssue,
  CodeSuggestion,
  ProgrammingLanguage,
} from './types/codegen.js';

// Capabilities registry
export {
  CapabilitiesRegistry,
  registry,
  type ProviderCapabilities,
  type ProviderType,
} from './registry/CapabilitiesRegistry.js';

export {
  BaseProviderCapabilities,
  type CapabilitiesManifest,
  type CapabilitiesModelInfo,
  type ModelsData,
  type PricingData,
  type FeaturesData,
  type I18nTranslations,
} from './registry/BaseProviderCapabilities.js';

// AI-to-AI Interfaces
export type {
  IProviderCapabilities,
  AIReadableDescription,
  DeprecationInfo,
  Capability,
  UseCaseRecommendation,
  PerformanceMetrics,
  PricingInfo,
  ProviderComparison,
  DeprecationCheckResult,
} from './registry/IProviderCapabilities.js';

export { ProviderDeprecationChecker } from './registry/ProviderDeprecationChecker.js';

// AI Provider Selector
export {
  AIProviderSelector,
  type AITask,
  type ProviderRecommendation,
} from './registry/AIProviderSelector.js';

// Utilities
export {
  readFile,
  writeFile,
  fileExists,
  deleteFile,
  readJsonFile,
  writeJsonFile,
} from './utils/fileHandler.js';

export {
  estimateTokenCount,
  countTokensInMessage,
  countTokensInMessages,
} from './utils/tokenCounter.js';

export {
  validateProviderConfig,
  validateApiKey,
  validateTimeout,
  validateRetryConfig,
  type ValidationResult,
} from './utils/configValidator.js';

export { Logger, createLogger, setLogLevel, getLogLevel } from './utils/logger.js';

export { retry, type RetryOptions } from './utils/retry.js';
