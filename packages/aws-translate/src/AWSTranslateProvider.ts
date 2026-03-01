import type {
  ITranslationProvider,
  TranslationProviderConfig,
  TranslationRequest,
  TranslationResponse,
  LanguagePair,
  SupportedLanguage,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';
import {
  TranslateClient,
  TranslateTextCommand,
  type TranslateTextCommandInput,
  type TranslationSettings,
} from '@aws-sdk/client-translate';

/**
 * Supported languages by AWS Translate (75 languages)
 * Based on AWS Translate documentation
 * https://docs.aws.amazon.com/translate/latest/dg/what-is-languages.html
 */
const AWS_TRANSLATE_SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = [
  'af', // Afrikaans
  'sq', // Albanian
  'am', // Amharic
  'ar', // Arabic
  'hy', // Armenian
  'az', // Azerbaijani
  'bn', // Bengali
  'bs', // Bosnian
  'bg', // Bulgarian
  'ca', // Catalan
  'zh', // Chinese (Simplified)
  'zh-TW', // Chinese (Traditional)
  'hr', // Croatian
  'cs', // Czech
  'da', // Danish
  'fa-AF', // Dari
  'nl', // Dutch
  'en', // English
  'et', // Estonian
  'fa', // Farsi (Persian)
  'tl', // Filipino, Tagalog
  'fi', // Finnish
  'fr', // French
  'fr-CA', // French (Canada)
  'ka', // Georgian
  'de', // German
  'el', // Greek
  'gu', // Gujarati
  'ht', // Haitian Creole
  'ha', // Hausa
  'he', // Hebrew
  'hi', // Hindi
  'hu', // Hungarian
  'is', // Icelandic
  'id', // Indonesian
  'ga', // Irish
  'it', // Italian
  'ja', // Japanese
  'kn', // Kannada
  'kk', // Kazakh
  'ko', // Korean
  'lv', // Latvian
  'lt', // Lithuanian
  'mk', // Macedonian
  'ms', // Malay
  'ml', // Malayalam
  'mt', // Maltese
  'mr', // Marathi
  'mn', // Mongolian
  'no', // Norwegian (Bokmål)
  'ps', // Pashto
  'pl', // Polish
  'pt', // Portuguese (Brazil)
  'pt-PT', // Portuguese (Portugal)
  'pa', // Punjabi
  'ro', // Romanian
  'ru', // Russian
  'sr', // Serbian
  'si', // Sinhala
  'sk', // Slovak
  'sl', // Slovenian
  'so', // Somali
  'es', // Spanish
  'es-MX', // Spanish (Mexico)
  'sw', // Swahili
  'sv', // Swedish
  'ta', // Tamil
  'te', // Telugu
  'th', // Thai
  'tr', // Turkish
  'uk', // Ukrainian
  'ur', // Urdu
  'uz', // Uzbek
  'vi', // Vietnamese
  'cy', // Welsh
];

/**
 * AWS Translate Provider
 *
 * Provides translation capabilities using AWS Translate service.
 * Supports 75+ languages, auto language detection, custom terminology,
 * and advanced settings like formality, brevity, and profanity masking.
 *
 * @example
 * ```typescript
 * const provider = new AWSTranslateProvider();
 * provider.configure({
 *   apiKey: process.env.AWS_ACCESS_KEY_ID,
 *   apiSecret: process.env.AWS_SECRET_ACCESS_KEY,
 *   region: 'us-east-1'
 * });
 *
 * const response = await provider.translate({
 *   text: 'Hello, world!',
 *   sourceLanguage: 'en',
 *   targetLanguage: 'es'
 * });
 * ```
 */
export class AWSTranslateProvider implements ITranslationProvider {
  public readonly name = 'AWS Translate';
  public readonly version = '1.0.0';
  public readonly supportedLanguages = AWS_TRANSLATE_SUPPORTED_LANGUAGES;

  private client?: TranslateClient;
  private config?: TranslationProviderConfig;

  /**
   * Validates the provider configuration
   *
   * @param config - Configuration to validate
   * @returns True if configuration is valid, false otherwise
   *
   * @example
   * ```typescript
   * const isValid = provider.validateConfig({
   *   apiKey: 'AWS_ACCESS_KEY_ID',
   *   apiSecret: 'AWS_SECRET_ACCESS_KEY',
   *   region: 'us-east-1'
   * });
   * ```
   */
  public validateConfig(config: TranslationProviderConfig): boolean {
    if (!config.apiKey || !config.apiSecret) {
      return false;
    }

    return true;
  }

  /**
   * Configures the AWS Translate provider
   *
   * @param config - Provider configuration with AWS credentials
   * @throws {AIProviderError} If configuration is invalid
   *
   * @example
   * ```typescript
   * provider.configure({
   *   apiKey: process.env.AWS_ACCESS_KEY_ID,
   *   apiSecret: process.env.AWS_SECRET_ACCESS_KEY,
   *   region: 'us-west-2'
   * });
   * ```
   */
  public configure(config: TranslationProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid AWS Translate configuration. apiKey (AWS Access Key ID) and apiSecret (AWS Secret Access Key) are required.',
        'INVALID_CONFIG'
      );
    }

    this.config = config;

    // At this point, validateConfig has confirmed apiKey and apiSecret exist
    this.client = new TranslateClient({
      region: config.region || 'us-east-1',
      credentials: {
        accessKeyId: config.apiKey!,
        secretAccessKey: config.apiSecret!,
      },
    });
  }

  /**
   * Translates text from source language to target language
   *
   * @param request - Translation request with text and language parameters
   * @returns Translation response with translated text and metadata
   * @throws {AIProviderError} If translation fails or provider not configured
   *
   * @example
   * ```typescript
   * const response = await provider.translate({
   *   text: 'Hello, world!',
   *   sourceLanguage: 'en',
   *   targetLanguage: 'es',
   *   formality: 'formal'
   * });
   * ```
   */
  public async translate(request: TranslationRequest): Promise<TranslationResponse> {
    if (!this.client || !this.config) {
      throw new AIProviderError(
        'AWS Translate provider is not configured. Call configure() first.',
        'NOT_CONFIGURED'
      );
    }

    if (!request.text || request.text.trim().length === 0) {
      throw new AIProviderError('Text cannot be empty', 'INVALID_REQUEST');
    }

    // AWS Translate has a limit of 10,000 bytes
    const textSizeBytes = new TextEncoder().encode(request.text).length;
    if (textSizeBytes > 10000) {
      throw new AIProviderError(
        'Text size exceeds AWS Translate limit of 10,000 bytes',
        'TEXT_SIZE_LIMIT_EXCEEDED'
      );
    }

    try {
      // Build translation settings
      const settings: TranslationSettings = {};

      if (request.formality) {
        settings.Formality = request.formality === 'formal' ? 'FORMAL' : 'INFORMAL';
      }

      if (request.brevity) {
        settings.Brevity = 'ON';
      }

      if (request.profanity) {
        settings.Profanity = 'MASK';
      }

      // Build command input
      const commandInput: TranslateTextCommandInput = {
        Text: request.text,
        SourceLanguageCode: request.sourceLanguage === 'auto' ? 'auto' : request.sourceLanguage,
        TargetLanguageCode: request.targetLanguage,
      };

      // Add settings if any are defined
      if (Object.keys(settings).length > 0) {
        commandInput.Settings = settings;
      }

      // Add custom terminology if specified
      if (request.terminologyNames && request.terminologyNames.length > 0) {
        commandInput.TerminologyNames = request.terminologyNames;
      }

      const command = new TranslateTextCommand(commandInput);
      const response = await this.client.send(command);

      // Build response
      const translationResponse: TranslationResponse = {
        translatedText: response.TranslatedText || '',
        sourceLanguage: request.sourceLanguage,
        targetLanguage: request.targetLanguage,
      };

      // If auto-detection was used, include detected language
      if (request.sourceLanguage === 'auto' && response.SourceLanguageCode) {
        translationResponse.detectedSourceLanguage =
          response.SourceLanguageCode as SupportedLanguage;
      }

      // Include applied settings if present
      if (response.AppliedSettings) {
        translationResponse.appliedSettings = {};

        if (response.AppliedSettings.Formality) {
          translationResponse.appliedSettings.formality = response.AppliedSettings.Formality as
            | 'FORMAL'
            | 'INFORMAL';
        }

        if (response.AppliedSettings.Brevity) {
          translationResponse.appliedSettings.brevity = response.AppliedSettings.Brevity as 'ON';
        }

        if (response.AppliedSettings.Profanity) {
          translationResponse.appliedSettings.profanity = response.AppliedSettings
            .Profanity as 'MASK';
        }
      }

      // Include applied terminologies if present
      if (response.AppliedTerminologies && response.AppliedTerminologies.length > 0) {
        translationResponse.appliedTerminologies = response.AppliedTerminologies.map(
          (terminology) => ({
            name: terminology.Name || '',
            terms:
              terminology.Terms?.map((term) => ({
                sourceText: term.SourceText || '',
                targetText: term.TargetText || '',
              })) || [],
          })
        );
      }

      return translationResponse;
    } catch (error: unknown) {
      // Handle AWS-specific errors
      const err = error as Error & { name?: string; code?: string; message: string };
      if (err.name === 'UnsupportedLanguagePairException') {
        throw new AIProviderError(
          `Unsupported language pair: ${request.sourceLanguage} -> ${request.targetLanguage}`,
          'UNSUPPORTED_LANGUAGE_PAIR',
          undefined,
          this.name
        );
      }

      if (err.name === 'DetectedLanguageLowConfidenceException') {
        throw new AIProviderError(
          'Could not detect source language with sufficient confidence',
          'LOW_CONFIDENCE_DETECTION',
          undefined,
          this.name
        );
      }

      if (err.name === 'TextSizeLimitExceededException') {
        throw new AIProviderError(
          'Text size exceeds AWS Translate limit',
          'TEXT_SIZE_LIMIT_EXCEEDED',
          undefined,
          this.name
        );
      }

      if (err.name === 'TooManyRequestsException') {
        throw new AIProviderError(
          'Rate limit exceeded',
          'RATE_LIMIT_EXCEEDED',
          undefined,
          this.name
        );
      }

      if (err.name === 'ResourceNotFoundException') {
        throw new AIProviderError(
          'Resource not found (e.g., custom terminology)',
          'RESOURCE_NOT_FOUND',
          undefined,
          this.name
        );
      }

      if (err.name === 'ServiceUnavailableException') {
        throw new AIProviderError(
          'AWS Translate service is temporarily unavailable',
          'SERVICE_UNAVAILABLE',
          undefined,
          this.name
        );
      }

      if (err.name === 'InternalServerException') {
        throw new AIProviderError(
          'AWS Translate internal server error',
          'INTERNAL_SERVER_ERROR',
          undefined,
          this.name
        );
      }

      if (err.name === 'InvalidRequestException') {
        throw new AIProviderError(
          'Invalid translation request',
          'INVALID_REQUEST',
          undefined,
          this.name
        );
      }

      // Rethrow as generic provider error
      throw new AIProviderError(
        err.message || 'Translation failed',
        err.code || 'TRANSLATION_FAILED',
        undefined,
        this.name
      );
    }
  }

  /**
   * Detects the language of the provided text
   *
   * Uses AWS Translate's auto-detection by translating to English
   * and capturing the detected source language.
   *
   * @param text - Text to detect language for
   * @returns Detected language code
   * @throws {AIProviderError} If detection fails or provider not configured
   *
   * @example
   * ```typescript
   * const language = await provider.detectLanguage('Bonjour le monde');
   * console.log(language); // 'fr'
   * ```
   */
  public async detectLanguage(text: string): Promise<SupportedLanguage> {
    if (!this.client || !this.config) {
      throw new AIProviderError(
        'AWS Translate provider is not configured. Call configure() first.',
        'NOT_CONFIGURED'
      );
    }

    if (!text || text.trim().length === 0) {
      throw new AIProviderError('Text cannot be empty', 'INVALID_REQUEST');
    }

    try {
      // Use translate with auto-detection to get the source language
      const command = new TranslateTextCommand({
        Text: text,
        SourceLanguageCode: 'auto',
        TargetLanguageCode: 'en',
      });

      const response = await this.client.send(command);

      if (!response.SourceLanguageCode) {
        throw new AIProviderError('Could not detect language', 'DETECTION_FAILED');
      }

      return response.SourceLanguageCode as SupportedLanguage;
    } catch (error: unknown) {
      const err = error as Error & { name?: string; message: string };
      if (err.name === 'DetectedLanguageLowConfidenceException') {
        throw new AIProviderError(
          'Could not detect language with sufficient confidence',
          'LOW_CONFIDENCE_DETECTION',
          undefined,
          this.name
        );
      }

      if (error instanceof AIProviderError) {
        throw error;
      }

      throw new AIProviderError(
        err.message || 'Language detection failed',
        'DETECTION_FAILED',
        undefined,
        this.name
      );
    }
  }

  /**
   * Gets all supported language pairs
   *
   * AWS Translate supports translation between any combination of its
   * supported languages (except translating from a language to itself).
   *
   * @returns Array of all supported language pairs
   *
   * @example
   * ```typescript
   * const pairs = await provider.getSupportedLanguagePairs();
   * console.log(pairs.length); // 5550 (75 * 74)
   * ```
   */
  public async getSupportedLanguagePairs(): Promise<LanguagePair[]> {
    const pairs: LanguagePair[] = [];

    // AWS Translate supports translation between any language pair
    // (except from a language to itself)
    for (const source of this.supportedLanguages) {
      for (const target of this.supportedLanguages) {
        if (source !== target) {
          pairs.push({
            source,
            target,
            supported: true,
          });
        }
      }
    }

    return pairs;
  }

  /**
   * Checks if the AWS Translate service is available
   *
   * Performs a simple translation to verify connectivity and credentials.
   *
   * @returns True if service is available, false otherwise
   *
   * @example
   * ```typescript
   * const isHealthy = await provider.healthCheck();
   * console.log(isHealthy); // true
   * ```
   */
  public async healthCheck(): Promise<boolean> {
    if (!this.client || !this.config) {
      return false;
    }

    try {
      // Perform a simple translation to check if the service is available
      const command = new TranslateTextCommand({
        Text: 'test',
        SourceLanguageCode: 'en',
        TargetLanguageCode: 'es',
      });

      await this.client.send(command);
      return true;
    } catch {
      return false;
    }
  }
}
