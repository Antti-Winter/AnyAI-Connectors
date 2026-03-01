import { Translate } from '@google-cloud/translate/build/src/v2/index.js';
import type {
  ITranslationProvider,
  TranslationProviderConfig,
  TranslationRequest,
  TranslationResponse,
  LanguagePair,
  SupportedLanguage,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Supported languages by Google Translate (130+ languages)
 * Based on Google Cloud Translation API documentation
 * https://cloud.google.com/translate/docs/languages
 */
const GOOGLE_TRANSLATE_SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = [
  'en',
  'de',
  'fr',
  'es',
  'pt',
  'it',
  'nl',
  'pl',
  'ru',
  'ja',
  'ko',
  'zh',
  'ar',
  'bg',
  'cs',
  'da',
  'el',
  'et',
  'fi',
  'hu',
  'id',
  'lv',
  'lt',
  'ro',
  'sk',
  'sl',
  'sv',
  'tr',
  'uk',
  // Additional languages supported by Google Translate
  'af', // Afrikaans
  'sq', // Albanian
  'am', // Amharic
  'hy', // Armenian
  'az', // Azerbaijani
  'eu', // Basque
  'be', // Belarusian
  'bn', // Bengali
  'bs', // Bosnian
  'ca', // Catalan
  'ceb', // Cebuano
  'ny', // Chichewa
  'co', // Corsican
  'hr', // Croatian
  'eo', // Esperanto
  'tl', // Filipino
  'fy', // Frisian
  'gl', // Galician
  'ka', // Georgian
  'gu', // Gujarati
  'ht', // Haitian Creole
  'ha', // Hausa
  'haw', // Hawaiian
  'iw', // Hebrew
  'hi', // Hindi
  'hmn', // Hmong
  'is', // Icelandic
  'ig', // Igbo
  'ga', // Irish
  'jw', // Javanese
  'kn', // Kannada
  'kk', // Kazakh
  'km', // Khmer
  'ku', // Kurdish
  'ky', // Kyrgyz
  'lo', // Lao
  'la', // Latin
  'lb', // Luxembourgish
  'mk', // Macedonian
  'mg', // Malagasy
  'ms', // Malay
  'ml', // Malayalam
  'mt', // Maltese
  'mi', // Maori
  'mr', // Marathi
  'mn', // Mongolian
  'my', // Myanmar (Burmese)
  'ne', // Nepali
  'no', // Norwegian
  'ps', // Pashto
  'fa', // Persian
  'pa', // Punjabi
  'sm', // Samoan
  'gd', // Scots Gaelic
  'sr', // Serbian
  'st', // Sesotho
  'sn', // Shona
  'sd', // Sindhi
  'si', // Sinhala
  'so', // Somali
  'su', // Sundanese
  'sw', // Swahili
  'tg', // Tajik
  'ta', // Tamil
  'te', // Telugu
  'th', // Thai
  'tk', // Turkmen
  'ur', // Urdu
  'uz', // Uzbek
  'vi', // Vietnamese
  'cy', // Welsh
  'xh', // Xhosa
  'yi', // Yiddish
  'yo', // Yoruba
  'zu', // Zulu
  // Additional languages for Google Translate (130+ total)
  'as', // Assamese
  'ay', // Aymara
  'bho', // Bhojpuri
  'dv', // Dhivehi
  'ee', // Ewe
  'gn', // Guarani
  'ilo', // Ilocano
  'kri', // Krio
  'lg', // Luganda
  'mai', // Maithili
  'mni-Mtei', // Meiteilon (Manipuri)
  'lus', // Mizo
  'or', // Odia (Oriya)
  'om', // Oromo
  'qu', // Quechua
  'sa', // Sanskrit
  'nso', // Sepedi
  'ti', // Tigrinya
  'ts', // Tsonga
  'tt', // Tatar
  'ug', // Uyghur
  // Additional rare languages
  'ak', // Akan
  'bm', // Bambara
  'doi', // Dogri
  'gom', // Konkani
  'rw', // Kinyarwanda
  'ln', // Lingala
  'ckb', // Kurdish (Sorani)
] as const;

/**
 * Google Translate Provider
 * Implements ITranslationProvider for Google Cloud Translation API v2
 */
export class GoogleTranslateProvider implements ITranslationProvider {
  public readonly name = 'Google Translate';
  public readonly version = '1.0.0';
  public readonly supportedLanguages = GOOGLE_TRANSLATE_SUPPORTED_LANGUAGES;

  private client: Translate | null = null;
  private config: TranslationProviderConfig | null = null;

  /**
   * Configure the Google Translate provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: TranslationProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Google Translate provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...config };

    // Initialize Google Translate client
    const options: Record<string, unknown> = {};

    if (config.apiKey) {
      // API key authentication (simpler)
      options['key'] = config.apiKey;
    } else if (config.credentials) {
      // Google Cloud credentials authentication
      options['projectId'] = config.credentials.projectId;
      if (config.credentials.keyFilename) {
        options['keyFilename'] = config.credentials.keyFilename;
      }
    }

    this.client = new Translate(options);
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: TranslationProviderConfig): boolean {
    // Must have either API key or credentials
    if (config.apiKey && config.apiKey.length > 0) {
      return true;
    }

    if (config.credentials && config.credentials.projectId) {
      return true;
    }

    return false;
  }

  /**
   * Translate text from source language to target language
   * @param request - Translation request
   * @returns Promise that returns translation response
   * @throws AIProviderError on API errors
   */
  public async translate(request: TranslationRequest): Promise<TranslationResponse> {
    this.ensureConfigured();

    try {
      // Validate input
      if (!request.text || request.text.trim().length === 0) {
        throw new AIProviderError(
          'Text to translate cannot be empty',
          'INVALID_INPUT',
          undefined,
          this.name
        );
      }

      // Validate target language
      if (request.targetLanguage === 'auto') {
        throw new AIProviderError(
          'Target language must be specified and cannot be "auto"',
          'INVALID_TARGET_LANGUAGE',
          undefined,
          this.name
        );
      }

      // Build translation options
      const options: {
        from?: string;
        to: string;
        format?: string;
      } = {
        to: this.mapToGoogleLanguageCode(request.targetLanguage),
      };

      // Add source language if not auto-detect
      if (request.sourceLanguage !== 'auto') {
        options.from = this.mapToGoogleLanguageCode(request.sourceLanguage);
      }

      // Google Translate API call
      const [translations, metadata] = await this.client!.translate(request.text, options);

      // Handle response (can be string or array)
      const translatedText = Array.isArray(translations) ? translations[0] : translations;

      // Build response
      const response: TranslationResponse = {
        translatedText,
        sourceLanguage: this.mapFromGoogleLanguageCode(request.sourceLanguage),
        targetLanguage: this.mapFromGoogleLanguageCode(request.targetLanguage),
      };

      // Add detected source language if auto-detect was used
      if (request.sourceLanguage === 'auto' && metadata && 'data' in metadata) {
        const detectedLang = (
          metadata as { data?: { translations?: Array<{ detectedSourceLanguage?: string }> } }
        ).data?.translations?.[0]?.detectedSourceLanguage;
        if (detectedLang) {
          response.detectedSourceLanguage = this.mapFromGoogleLanguageCode(detectedLang);
        }
      }

      return response;
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Detect the language of the given text
   * @param text - Text to analyze
   * @returns Promise that returns detected language code
   * @throws AIProviderError on API errors
   */
  public async detectLanguage(text: string): Promise<SupportedLanguage> {
    this.ensureConfigured();

    try {
      // Validate input
      if (!text || text.trim().length === 0) {
        throw new AIProviderError(
          'Text to detect language cannot be empty',
          'INVALID_INPUT',
          undefined,
          this.name
        );
      }

      // Google Translate detection
      const [detections] = await this.client!.detect(text);

      // Handle response (can be single detection or array)
      const detection = Array.isArray(detections) ? detections[0] : detections;

      if (!detection || !detection.language) {
        throw new AIProviderError(
          'Failed to detect language',
          'DETECTION_FAILED',
          undefined,
          this.name
        );
      }

      return this.mapFromGoogleLanguageCode(detection.language);
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Get all supported language pairs
   * @returns Promise that returns array of language pairs
   * @throws AIProviderError on API errors
   */
  public async getSupportedLanguagePairs(): Promise<LanguagePair[]> {
    this.ensureConfigured();

    try {
      // Get supported languages from Google Translate API
      const [languages] = await this.client!.getLanguages();

      // Build language pairs
      const pairs: LanguagePair[] = [];

      // Convert API response to our SupportedLanguage type
      const supportedLangs = languages
        .map((lang) => this.mapFromGoogleLanguageCode(lang.code))
        .filter((lang): lang is SupportedLanguage => this.supportedLanguages.includes(lang));

      for (const source of supportedLangs) {
        for (const target of supportedLangs) {
          // Don't include same language pairs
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
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Check if the provider is healthy and can make requests
   * @returns Promise that returns true if healthy
   */
  public async healthCheck(): Promise<boolean> {
    if (!this.client || !this.config) {
      return false;
    }

    try {
      // Try to get supported languages as a health check
      await this.client.getLanguages();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Ensure the provider is configured before use
   * @throws AIProviderError if not configured
   */
  private ensureConfigured(): void {
    if (!this.client || !this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }
  }

  /**
   * Map our language codes to Google Translate language codes
   * Google Translate uses BCP-47 language tags (mostly same as ISO 639-1)
   * @param lang - Our language code
   * @returns Google language code
   */
  private mapToGoogleLanguageCode(lang: SupportedLanguage): string {
    // Google uses 'zh-CN' for Simplified Chinese, but also accepts 'zh'
    // We'll use the simpler codes for compatibility
    return lang;
  }

  /**
   * Map Google Translate language codes back to our language codes
   * @param lang - Google language code
   * @returns Our language code
   */
  private mapFromGoogleLanguageCode(lang: SupportedLanguage | string): SupportedLanguage {
    // Handle special cases
    const langCode = lang.toLowerCase();

    // Map variants back to base codes
    if (langCode.startsWith('zh-')) {
      return 'zh';
    }

    if (langCode.startsWith('pt-')) {
      return 'pt';
    }

    if (langCode.startsWith('en-')) {
      return 'en';
    }

    // Return as is if it's in our supported list
    if (this.supportedLanguages.includes(langCode as SupportedLanguage)) {
      return langCode as SupportedLanguage;
    }

    // Fallback to English
    return 'en';
  }

  /**
   * Handle errors from Google Translate API
   * @param error - Error from API
   * @returns AIProviderError
   */
  private handleError(error: Error | AIProviderError): AIProviderError {
    // If already an AIProviderError, return as is
    if (error instanceof AIProviderError) {
      return error;
    }

    // Handle Google Cloud-specific errors
    if (error instanceof Error) {
      const message = error.message;

      if (
        message.includes('API key') ||
        message.includes('authentication') ||
        message.includes('credentials')
      ) {
        return new AIProviderError(
          'Invalid API key or authentication failure',
          'INVALID_API_KEY',
          401,
          this.name
        );
      }

      if (message.includes('quota') || message.includes('Quota')) {
        return new AIProviderError(
          'Google Translate quota exceeded',
          'QUOTA_EXCEEDED',
          429,
          this.name
        );
      }

      if (message.includes('Too many requests') || message.includes('rate limit')) {
        return new AIProviderError('Rate limit exceeded', 'RATE_LIMIT_EXCEEDED', 429, this.name);
      }

      if (message.includes('language') || message.includes('not supported')) {
        return new AIProviderError(
          `Unsupported language or language pair: ${message}`,
          'UNSUPPORTED_LANGUAGE',
          400,
          this.name
        );
      }

      if (message.includes('Invalid text') || message.includes('BadRequest')) {
        return new AIProviderError(`Invalid request: ${message}`, 'INVALID_INPUT', 400, this.name);
      }

      // Generic error with original message
      return new AIProviderError(
        `Google Translate API error: ${message}`,
        'API_ERROR',
        undefined,
        this.name
      );
    }

    // Unknown error
    return new AIProviderError('Unknown error occurred', 'UNKNOWN_ERROR', undefined, this.name);
  }
}
