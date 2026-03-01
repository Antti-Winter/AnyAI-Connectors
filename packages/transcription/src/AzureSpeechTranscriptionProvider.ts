/**
 * @file AzureSpeechTranscriptionProvider.ts
 * @description Azure Speech Transcription Provider implementation
 * Uses the Azure Cognitive Services Speech-to-Text REST API
 */

import {
  AIProviderError,
  type ITranscriptionProvider,
  type TranscriptionProviderConfig,
  type TranscriptionRequest,
  type TranscriptionResponse,
  type TranscriptionModelInfo,
  type TranscriptionAudioFormat,
  type TranscriptionWord,
  type SupportedLanguage,
} from '@anyai/core';

/**
 * Azure Speech simple response
 */
interface AzureSimpleResponse {
  RecognitionStatus: string;
  DisplayText: string;
  Duration: number;
  Offset: number;
}

/**
 * Azure Speech detailed word
 */
interface AzureDetailedWord {
  Word: string;
  Offset: number;
  Duration: number;
  Confidence: number;
}

/**
 * Azure Speech detailed NBest item
 */
interface AzureNBestItem {
  Confidence: number;
  Display: string;
  Words: AzureDetailedWord[];
}

/**
 * Azure Speech detailed response
 */
interface AzureDetailedResponse {
  RecognitionStatus: string;
  NBest: AzureNBestItem[];
  Duration: number;
  Offset: number;
}

/**
 * Azure Speech transcription provider configuration
 */
export interface AzureSpeechTranscriptionConfig extends TranscriptionProviderConfig {
  /**
   * Azure subscription key
   */
  apiKey: string;

  /**
   * Azure region (e.g., 'eastus', 'westeurope')
   * @default 'eastus'
   */
  region?: string;
}

/**
 * Azure language code mapping from ISO 639-1 to Azure BCP-47 locale
 */
const AZURE_LANGUAGE_MAP: Record<string, string> = {
  en: 'en-US',
  fi: 'fi-FI',
  sv: 'sv-SE',
  de: 'de-DE',
  fr: 'fr-FR',
  es: 'es-ES',
  it: 'it-IT',
  pt: 'pt-BR',
  nl: 'nl-NL',
  ja: 'ja-JP',
  ko: 'ko-KR',
  zh: 'zh-CN',
  ru: 'ru-RU',
  ar: 'ar-SA',
  pl: 'pl-PL',
  tr: 'tr-TR',
  hi: 'hi-IN',
  th: 'th-TH',
  vi: 'vi-VN',
  cs: 'cs-CZ',
  da: 'da-DK',
  el: 'el-GR',
  hu: 'hu-HU',
  ro: 'ro-RO',
  sk: 'sk-SK',
  uk: 'uk-UA',
  no: 'nb-NO',
  id: 'id-ID',
  bg: 'bg-BG',
  hr: 'hr-HR',
  lt: 'lt-LT',
  lv: 'lv-LV',
  et: 'et-EE',
  sl: 'sl-SI',
  sr: 'sr-RS',
  ms: 'ms-MY',
};

/**
 * Azure supported languages
 */
const AZURE_SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = [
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
  'bg',
  'hr',
  'lt',
  'lv',
  'et',
  'sl',
  'sr',
  'ms',
] as const;

/**
 * Azure supported audio formats
 */
const AZURE_SUPPORTED_FORMATS: readonly TranscriptionAudioFormat[] = [
  'wav',
  'ogg',
  'mp3',
  'flac',
] as const;

/**
 * Default Azure region
 */
const DEFAULT_REGION = 'eastus';

/**
 * Default request timeout in milliseconds
 */
const DEFAULT_TIMEOUT = 60000;

/**
 * Azure duration unit: 100-nanosecond ticks per second
 */
const AZURE_TICKS_PER_SECOND = 10000000;

/**
 * Azure Speech Transcription Provider
 * Implements ITranscriptionProvider for Azure Cognitive Services Speech-to-Text
 *
 * Features:
 * - Regional endpoint support
 * - Word-level timestamps with confidence scores
 * - Multiple audio format support (wav, ogg, mp3, flac)
 * - Language specification with BCP-47 locale mapping
 * - 60-second per-request limit (REST API)
 */
export class AzureSpeechTranscriptionProvider implements ITranscriptionProvider {
  public readonly name = 'Azure Speech';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly TranscriptionAudioFormat[] = AZURE_SUPPORTED_FORMATS;
  public readonly supportedLanguages: readonly SupportedLanguage[] = AZURE_SUPPORTED_LANGUAGES;
  public readonly supportsStreaming = false;
  public readonly supportsTimestamps = true;

  private config: AzureSpeechTranscriptionConfig | null = null;

  /**
   * Configure the Azure Speech transcription provider
   * @param config - Provider configuration with API key and region
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: TranscriptionProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Azure Speech provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }
    this.config = config as AzureSpeechTranscriptionConfig;
  }

  /**
   * Transcribe an audio file using the Azure Speech REST API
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

    const language = request.language || this.config.defaultLanguage || 'en';
    const region = this.config.region || DEFAULT_REGION;
    const useDetailed = request.timestamps === true;
    const format = useDetailed ? 'detailed' : 'simple';

    const azureLanguage = this.mapLanguageCode(language);
    const url =
      'https://' +
      region +
      '.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=' +
      azureLanguage +
      '&format=' +
      format;

    const audioBuffer = this.getAudioBuffer(request.audio.content);
    const timeout = this.config.timeout || DEFAULT_TIMEOUT;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': this.config.apiKey,
          'Content-Type': request.audio.mimeType,
        },
        body: audioBuffer,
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
        'Azure Speech API error: ' +
          response.status +
          ' ' +
          response.statusText +
          ' - ' +
          errorText,
        'API_ERROR',
        response.status,
        this.name
      );
    }

    if (useDetailed) {
      return this.parseDetailedResponse((await response.json()) as AzureDetailedResponse, language);
    }

    return this.parseSimpleResponse((await response.json()) as AzureSimpleResponse, language);
  }

  /**
   * List available transcription models
   * @returns Array of available Azure Speech models
   */
  public async listModels(): Promise<TranscriptionModelInfo[]> {
    return [
      {
        id: 'azure-speech-default',
        name: 'Azure Speech Default',
        description:
          'Azure Cognitive Services default speech recognition model (60s max per request)',
        supportedFormats: [...AZURE_SUPPORTED_FORMATS],
        maxDuration: 60,
        supportedLanguages: [...AZURE_SUPPORTED_LANGUAGES],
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
      const region = this.config.region || DEFAULT_REGION;
      const url = 'https://' + region + '.api.cognitive.microsoft.com/sts/v1.0/issueToken';
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': this.config.apiKey,
          'Content-Length': '0',
        },
        signal: AbortSignal.timeout(10000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Parse Azure simple response format
   * @param data - Azure simple response
   * @param language - Language code used for request
   * @returns Transcription response
   */
  private parseSimpleResponse(
    data: AzureSimpleResponse,
    language: SupportedLanguage
  ): TranscriptionResponse {
    if (data.RecognitionStatus !== 'Success') {
      throw new AIProviderError(
        'Azure Speech recognition failed: ' + data.RecognitionStatus,
        'RECOGNITION_FAILED',
        undefined,
        this.name
      );
    }

    return {
      text: data.DisplayText,
      language: language,
      duration: data.Duration / AZURE_TICKS_PER_SECOND,
      model: 'azure-speech-default',
    };
  }

  /**
   * Parse Azure detailed response format with word-level timestamps
   * @param data - Azure detailed response
   * @param language - Language code used for request
   * @returns Transcription response with word timestamps
   */
  private parseDetailedResponse(
    data: AzureDetailedResponse,
    language: SupportedLanguage
  ): TranscriptionResponse {
    if (data.RecognitionStatus !== 'Success') {
      throw new AIProviderError(
        'Azure Speech recognition failed: ' + data.RecognitionStatus,
        'RECOGNITION_FAILED',
        undefined,
        this.name
      );
    }

    const bestResult = data.NBest[0]!;

    const words: TranscriptionWord[] = bestResult.Words.map((w) => ({
      word: w.Word,
      start: w.Offset / AZURE_TICKS_PER_SECOND,
      end: (w.Offset + w.Duration) / AZURE_TICKS_PER_SECOND,
      confidence: w.Confidence,
    }));

    return {
      text: bestResult.Display,
      language: language,
      duration: data.Duration / AZURE_TICKS_PER_SECOND,
      model: 'azure-speech-default',
      words: words,
    };
  }

  /**
   * Map ISO 639-1 language code to Azure BCP-47 locale
   * @param language - ISO 639-1 language code
   * @returns Azure BCP-47 locale code
   */
  private mapLanguageCode(language: string): string {
    const mapped = AZURE_LANGUAGE_MAP[language];
    if (mapped) {
      return mapped;
    }
    return language;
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
