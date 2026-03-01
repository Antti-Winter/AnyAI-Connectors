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
 * Supported languages by Microsoft Translator (113+ languages)
 * Based on Microsoft Translator Text API documentation
 * https://learn.microsoft.com/en-us/azure/ai-services/translator/language-support
 */
const MICROSOFT_TRANSLATOR_SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = [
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
  'zh-Hans', // Chinese Simplified
  'zh-Hant', // Chinese Traditional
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
  'af', // Afrikaans
  'sq', // Albanian
  'am', // Amharic
  'hy', // Armenian
  'az', // Azerbaijani
  'eu', // Basque
  'bn', // Bengali
  'bs', // Bosnian
  'ca', // Catalan
  'hr', // Croatian
  'dv', // Divehi
  'et', // Estonian
  'fj', // Fijian
  'fil', // Filipino
  'gl', // Galician
  'ka', // Georgian
  'gu', // Gujarati
  'ht', // Haitian Creole
  'ha', // Hausa
  'he', // Hebrew
  'hi', // Hindi
  'is', // Icelandic
  'ig', // Igbo
  'ga', // Irish
  'kn', // Kannada
  'kk', // Kazakh
  'km', // Khmer
  'ku', // Kurdish (Central)
  'kmr', // Kurdish (Northern)
  'ky', // Kyrgyz
  'lo', // Lao
  'lv', // Latvian
  'ln', // Lingala
  'lt', // Lithuanian
  'lug', // Ganda
  'mk', // Macedonian
  'mai', // Maithili
  'mg', // Malagasy
  'ms', // Malay
  'ml', // Malayalam
  'mt', // Maltese
  'mi', // Maori
  'mr', // Marathi
  'mn-Cyrl', // Mongolian (Cyrillic)
  'mn-Mong', // Mongolian (Traditional)
  'my', // Myanmar (Burmese)
  'ne', // Nepali
  'nb', // Norwegian
  'nya', // Nyanja
  'or', // Odia
  'ps', // Pashto
  'fa', // Persian
  'pa', // Punjabi
  'ro', // Romanian
  'run', // Rundi
  'ru', // Russian
  'sm', // Samoan
  'sr-Cyrl', // Serbian (Cyrillic)
  'sr-Latn', // Serbian (Latin)
  'st', // Sesotho
  'nso', // Sesotho sa Leboa
  'tn', // Setswana
  'sd', // Sindhi
  'si', // Sinhala
  'sk', // Slovak
  'sl', // Slovenian
  'so', // Somali
  'sw', // Swahili
  'ta', // Tamil
  'tt', // Tatar
  'te', // Telugu
  'th', // Thai
  'bo', // Tibetan
  'ti', // Tigrinya
  'to', // Tongan
  'tk', // Turkmen
  'ur', // Urdu
  'ug', // Uyghur
  'uz', // Uzbek
  'vi', // Vietnamese
  'cy', // Welsh
  'xh', // Xhosa
  'yo', // Yoruba
  'yua', // Yucatec Maya
  'zu', // Zulu
  'as', // Assamese
  'ba', // Bashkir
  'bho', // Bhojpuri
  'brx', // Bodo
  'doi', // Dogri
  'fo', // Faroese
  'fr-ca', // French (Canada)
  'gom', // Konkani
  'hne', // Chhattisgarhi
  'ikt', // Inuinnaqtun
  'iu', // Inuktitut
  'iu-Latn', // Inuktitut (Latin)
  'ks', // Kashmiri
  'lzh', // Chinese (Literary)
  'mni', // Manipuri
  'mww', // Hmong Daw
  'otq', // Querétaro Otomi
  'prs', // Dari
  'pt-pt', // Portuguese (Portugal)
  'rw', // Kinyarwanda
  'sn', // Shona
  'dsb', // Lower Sorbian
  'hsb', // Upper Sorbian
  'tlh-Latn', // Klingon (Latin)
  'tlh-Piqd', // Klingon (pIqaD)
  'ty', // Tahitian
  'yue', // Cantonese (Traditional)
] as const;

/**
 * Microsoft Translator Provider
 * Implements ITranslationProvider for Microsoft Translator Text API v3.0
 *
 * @remarks
 * This provider uses the Microsoft Translator Text API to provide translation services.
 * It supports 113+ languages and includes language detection capabilities.
 *
 * @example
 * ```typescript
 * const provider = new MicrosoftTranslatorProvider();
 * provider.configure({ apiKey: 'your-api-key', region: 'westeurope' });
 *
 * const response = await provider.translate({
 *   text: 'Hello, world!',
 *   sourceLanguage: 'en',
 *   targetLanguage: 'de',
 * });
 * console.log(response.translatedText); // "Hallo, Welt!"
 * ```
 *
 * @see {@link https://learn.microsoft.com/en-us/azure/ai-services/translator/ | Microsoft Translator Documentation}
 */
export class MicrosoftTranslatorProvider implements ITranslationProvider {
  public readonly name = 'Microsoft Translator';
  public readonly version = '1.0.0';
  public readonly supportedLanguages = MICROSOFT_TRANSLATOR_SUPPORTED_LANGUAGES;

  private apiKey: string | null = null;
  private region: string = 'global';
  private endpoint: string = 'https://api.cognitive.microsofttranslator.com';
  private config: TranslationProviderConfig | null = null;

  /**
   * Configure the Microsoft Translator provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: TranslationProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Microsoft Translator provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...config };
    this.apiKey = config.apiKey!;

    // Set optional region
    if (config.region) {
      this.region = config.region;
    }

    // Set optional custom endpoint
    if (config.endpoint) {
      this.endpoint = config.endpoint;
    }
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: TranslationProviderConfig): boolean {
    // Must have API key
    if (config.apiKey && config.apiKey.length > 0) {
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

      // Build query parameters
      const params = new URLSearchParams({
        'api-version': '3.0',
        to: this.mapToMicrosoftLanguageCode(request.targetLanguage),
      });

      // Add source language if not auto-detect
      if (request.sourceLanguage !== 'auto') {
        params.append('from', this.mapToMicrosoftLanguageCode(request.sourceLanguage));
      }

      // Add optional parameters for Microsoft Translator features
      if (request.textType) {
        params.append('textType', request.textType);
      }

      if (request.profanityAction) {
        params.append('profanityAction', request.profanityAction);
      }

      if (request.profanityMarker) {
        params.append('profanityMarker', request.profanityMarker);
      }

      if (request.includeAlignment !== undefined) {
        params.append('includeAlignment', request.includeAlignment.toString());
      }

      if (request.includeSentenceLength !== undefined) {
        params.append('includeSentenceLength', request.includeSentenceLength.toString());
      }

      if (request.toScript) {
        params.append('toScript', request.toScript);
      }

      if (request.fromScript) {
        params.append('fromScript', request.fromScript);
      }

      if (request.category) {
        params.append('category', request.category);
      }

      // Make API request
      const result = await this.makeRequest(`/translate?${params.toString()}`, [
        { Text: request.text },
      ]);

      // Parse response
      const translations = result as Array<{
        detectedLanguage?: { language: string; score: number };
        translations: Array<{
          text: string;
          to: string;
          alignment?: { proj: string };
          sentLen?: { srcSentLen: number[]; transSentLen: number[] };
          transliteration?: { text: string; script: string };
        }>;
      }>;

      if (
        !translations ||
        translations.length === 0 ||
        !translations[0] ||
        !translations[0].translations ||
        translations[0].translations.length === 0
      ) {
        throw new AIProviderError(
          'Invalid response from Microsoft Translator API',
          'API_ERROR',
          undefined,
          this.name
        );
      }

      const translation = translations[0];
      const translatedItem = translation.translations[0]!;
      const translatedText = translatedItem.text;

      // Build response
      const response: TranslationResponse = {
        translatedText,
        sourceLanguage: this.mapFromMicrosoftLanguageCode(request.sourceLanguage),
        targetLanguage: this.mapFromMicrosoftLanguageCode(request.targetLanguage),
      };

      // Add detected source language if auto-detect was used
      if (request.sourceLanguage === 'auto' && translation.detectedLanguage) {
        response.detectedSourceLanguage = this.mapFromMicrosoftLanguageCode(
          translation.detectedLanguage.language
        );
      }

      // Add alignment information if requested
      if (request.includeAlignment && translatedItem.alignment) {
        response.alignment = {
          proj: translatedItem.alignment.proj,
        };
      }

      // Add sentence length information if requested
      if (request.includeSentenceLength && translatedItem.sentLen) {
        response.sentenceLength = {
          srcSentLen: translatedItem.sentLen.srcSentLen,
          transSentLen: translatedItem.sentLen.transSentLen,
        };
      }

      // Add transliteration information if present
      if (translatedItem.transliteration) {
        response.transliteration = {
          text: translatedItem.transliteration.text,
          script: translatedItem.transliteration.script,
        };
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

      // Build query parameters
      const params = new URLSearchParams({
        'api-version': '3.0',
      });

      // Make API request
      const result = await this.makeRequest(`/detect?${params.toString()}`, [{ Text: text }]);

      // Parse response
      const detections = result as Array<{
        language: string;
        score: number;
        isTranslationSupported: boolean;
        isTransliterationSupported: boolean;
      }>;

      if (!detections || detections.length === 0 || !detections[0] || !detections[0].language) {
        throw new AIProviderError(
          'Failed to detect language',
          'DETECTION_FAILED',
          undefined,
          this.name
        );
      }

      return this.mapFromMicrosoftLanguageCode(detections[0]!.language);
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
      // Build language pairs from supported languages
      const pairs: LanguagePair[] = [];

      for (const source of this.supportedLanguages) {
        for (const target of this.supportedLanguages) {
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
    if (!this.apiKey || !this.config) {
      return false;
    }

    try {
      // Try to detect language as a health check
      await this.detectLanguage('Hello');
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Make HTTP request to Microsoft Translator API
   * @param endpoint - API endpoint (e.g., '/translate?api-version=3.0&to=de')
   * @param body - Request body (typically an array of { Text: string } objects)
   * @returns Promise that returns API response
   * @throws Error on network or API errors
   *
   * @remarks
   * This method handles authentication and region-specific configuration.
   * It automatically adds the required headers for Microsoft Translator API:
   * - Ocp-Apim-Subscription-Key: API key for authentication
   * - Ocp-Apim-Subscription-Region: Region for multi-region subscriptions
   * - Content-Type: application/json
   *
   * @internal
   */
  private async makeRequest(endpoint: string, body: unknown): Promise<unknown> {
    const url = `${this.endpoint}${endpoint}`;

    const headers: Record<string, string> = {
      'Ocp-Apim-Subscription-Key': this.apiKey!,
      'Content-Type': 'application/json',
    };

    // Add region header if not global
    if (this.region !== 'global') {
      headers['Ocp-Apim-Subscription-Region'] = this.region;
    }

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API request failed: ${response.status} - ${errorText}`);
    }

    return response.json();
  }

  /**
   * Ensure the provider is configured before use
   * @throws AIProviderError if not configured
   */
  private ensureConfigured(): void {
    if (!this.apiKey || !this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }
  }

  /**
   * Map our language codes to Microsoft Translator language codes
   * Microsoft Translator uses BCP-47 language tags
   * @param lang - Our language code
   * @returns Microsoft language code
   *
   * @remarks
   * Microsoft Translator language codes align with BCP-47 standards and are
   * identical to our SupportedLanguage codes, so this is a direct pass-through.
   * This method exists for consistency with other provider implementations and
   * to allow for future language code mapping if needed.
   *
   * @internal
   */
  private mapToMicrosoftLanguageCode(lang: SupportedLanguage): string {
    // Microsoft Translator language codes are mostly the same as ours
    return lang;
  }

  /**
   * Map Microsoft Translator language codes back to our language codes
   * @param lang - Microsoft language code
   * @returns Our language code
   *
   * @remarks
   * This method handles case-insensitive matching and provides fallback to English
   * if an unknown language code is encountered. This ensures the provider never
   * returns an invalid SupportedLanguage type.
   *
   * @internal
   */
  private mapFromMicrosoftLanguageCode(lang: SupportedLanguage | string): SupportedLanguage {
    // Handle special cases
    const langCode = lang.toLowerCase();

    // Return as is if it's in our supported list
    if (this.supportedLanguages.includes(lang as SupportedLanguage)) {
      return lang as SupportedLanguage;
    }

    // Handle case-insensitive matching
    const matchedLang = this.supportedLanguages.find((l) => l.toLowerCase() === langCode);
    if (matchedLang) {
      return matchedLang;
    }

    // Fallback to English
    return 'en';
  }

  /**
   * Handle errors from Microsoft Translator API
   * @param error - Error from API
   * @returns AIProviderError with appropriate error code and status
   *
   * @remarks
   * This method converts various error types into standardized AIProviderError instances.
   * It recognizes common Microsoft Translator API error patterns and maps them to
   * appropriate error codes:
   * - INVALID_API_KEY: Authentication failures (401/403)
   * - QUOTA_EXCEEDED: Monthly character limit exceeded (429)
   * - RATE_LIMIT_EXCEEDED: Too many requests (429)
   * - INVALID_INPUT: Malformed requests (400)
   * - UNSUPPORTED_LANGUAGE: Invalid language codes
   * - API_ERROR: Generic API errors
   * - UNKNOWN_ERROR: Unrecognized errors
   *
   * @internal
   */
  private handleError(error: Error | AIProviderError): AIProviderError {
    // If already an AIProviderError, return as is
    if (error instanceof AIProviderError) {
      return error;
    }

    // Handle Microsoft Translator-specific errors
    if (error instanceof Error) {
      const message = error.message;

      if (
        message.includes('401') ||
        message.includes('403') ||
        message.includes('authentication') ||
        message.includes('Subscription')
      ) {
        return new AIProviderError(
          'Invalid API key or authentication failure',
          'INVALID_API_KEY',
          401,
          this.name
        );
      }

      if (message.includes('429') || message.includes('quota') || message.includes('Quota')) {
        return new AIProviderError(
          'Microsoft Translator quota exceeded',
          'QUOTA_EXCEEDED',
          429,
          this.name
        );
      }

      if (message.includes('rate limit') || message.includes('Too many requests')) {
        return new AIProviderError('Rate limit exceeded', 'RATE_LIMIT_EXCEEDED', 429, this.name);
      }

      if (
        message.includes('400') ||
        message.includes('BadRequest') ||
        message.includes('Invalid')
      ) {
        return new AIProviderError(`Invalid request: ${message}`, 'INVALID_INPUT', 400, this.name);
      }

      if (message.includes('language') || message.includes('not supported')) {
        return new AIProviderError(
          `Unsupported language or language pair: ${message}`,
          'UNSUPPORTED_LANGUAGE',
          400,
          this.name
        );
      }

      // Generic error with original message
      return new AIProviderError(
        `Microsoft Translator API error: ${message}`,
        'API_ERROR',
        undefined,
        this.name
      );
    }

    // Unknown error
    return new AIProviderError('Unknown error occurred', 'UNKNOWN_ERROR', undefined, this.name);
  }
}
