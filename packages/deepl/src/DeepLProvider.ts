import * as deepl from 'deepl-node';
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
 * Supported languages by DeepL (31 languages)
 * Based on DeepL API documentation and capabilities/manifest.json
 */
const DEEPL_SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = [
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
] as const;

/**
 * Map our formality options to DeepL's formality options
 */
const FORMALITY_MAP: Record<'formal' | 'informal', deepl.Formality> = {
  formal: 'more',
  informal: 'less',
};

/**
 * DeepL Translation Provider
 * Implements ITranslationProvider for DeepL API
 */
export class DeepLProvider implements ITranslationProvider {
  public readonly name = 'DeepL';
  public readonly version = '1.0.0';
  public readonly supportedLanguages = DEEPL_SUPPORTED_LANGUAGES;

  private translator: deepl.Translator | null = null;
  private config: TranslationProviderConfig | null = null;

  /**
   * Configure the DeepL provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: TranslationProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for DeepL provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...config };

    // Initialize DeepL translator with optional server URL
    const options: deepl.TranslatorOptions = {};
    if (config.baseURL) {
      options.serverUrl = config.baseURL;
    }

    this.translator = new deepl.Translator(config.apiKey!, options);
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: TranslationProviderConfig): boolean {
    return typeof config.apiKey === 'string' && config.apiKey.length > 0;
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

      // Convert language codes to DeepL format
      const sourceLang = this.mapToDeepLLanguageCode(request.sourceLanguage);
      const targetLang = this.mapToDeepLLanguageCode(request.targetLanguage);

      // Validate target language
      if (targetLang === null || targetLang === 'auto') {
        throw new AIProviderError(
          'Target language must be specified and cannot be "auto"',
          'INVALID_TARGET_LANGUAGE',
          undefined,
          this.name
        );
      }

      // Build translation options
      const options: deepl.TranslateTextOptions = {};

      // Add formality if specified and supported
      if (request.formality) {
        options.formality = FORMALITY_MAP[request.formality];
      }

      // Add context if specified (DeepL uses 'context' parameter)
      if (request.context) {
        options.context = request.context;
      }

      // Perform translation
      const result = await this.translator!.translateText(
        request.text,
        sourceLang as deepl.SourceLanguageCode | null,
        targetLang as deepl.TargetLanguageCode,
        options
      );

      // DeepL returns either a single TextResult or array of TextResult
      // For single text translation, we expect a single result
      const translationResult = Array.isArray(result) ? result[0] : result;

      // Build response
      const response: TranslationResponse = {
        translatedText: translationResult.text,
        sourceLanguage: this.mapFromDeepLLanguageCode(request.sourceLanguage),
        targetLanguage: this.mapFromDeepLLanguageCode(request.targetLanguage),
      };

      // Add detected source language if auto-detect was used
      if (request.sourceLanguage === 'auto' && translationResult.detectedSourceLang) {
        response.detectedSourceLanguage = this.mapFromDeepLLanguageCode(
          translationResult.detectedSourceLang.toLowerCase() as SupportedLanguage
        );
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

      // Use DeepL's translation with auto-detect to get detected language
      // We translate to English to get the detected source language
      const result = await this.translator!.translateText(
        text,
        null, // null = auto-detect
        'en-US' as deepl.TargetLanguageCode
      );

      const translationResult = Array.isArray(result) ? result[0] : result;

      if (!translationResult.detectedSourceLang) {
        throw new AIProviderError(
          'Failed to detect language',
          'DETECTION_FAILED',
          undefined,
          this.name
        );
      }

      return this.mapFromDeepLLanguageCode(
        translationResult.detectedSourceLang.toLowerCase() as SupportedLanguage
      );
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
      // Get source and target languages from DeepL API
      const sourceLanguages = await this.translator!.getSourceLanguages();
      const targetLanguages = await this.translator!.getTargetLanguages();

      // Build language pairs
      const pairs: LanguagePair[] = [];

      for (const source of sourceLanguages) {
        const sourceLang = this.mapFromDeepLLanguageCode(
          source.code.toLowerCase() as SupportedLanguage
        );

        for (const target of targetLanguages) {
          const targetLang = this.mapFromDeepLLanguageCode(
            target.code.toLowerCase() as SupportedLanguage
          );

          // Don't include same language pairs
          if (sourceLang !== targetLang) {
            pairs.push({
              source: sourceLang,
              target: targetLang,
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
    if (!this.translator || !this.config) {
      return false;
    }

    try {
      // Try to get usage information as a health check
      await this.translator.getUsage();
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
    if (!this.translator || !this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }
  }

  /**
   * Map our language codes to DeepL language codes
   * DeepL uses variants like 'en-US', 'en-GB', 'pt-BR', 'pt-PT'
   * @param lang - Our language code
   * @returns DeepL language code or null for auto-detect
   */
  private mapToDeepLLanguageCode(lang: SupportedLanguage): string | null {
    if (lang === 'auto') {
      return null; // DeepL uses null for auto-detect
    }

    // Map special cases
    const specialCases: Record<string, string> = {
      en: 'en-US', // Default to US English
      pt: 'pt-PT', // Default to European Portuguese
    };

    return specialCases[lang] || lang;
  }

  /**
   * Map DeepL language codes back to our language codes
   * @param lang - DeepL language code
   * @returns Our language code
   */
  private mapFromDeepLLanguageCode(lang: SupportedLanguage | string): SupportedLanguage {
    // Convert variants back to base codes
    const baseCode = lang.toLowerCase().split('-')[0];

    // Map known base codes
    const codeMap: Record<string, SupportedLanguage> = {
      en: 'en',
      de: 'de',
      fr: 'fr',
      es: 'es',
      pt: 'pt',
      it: 'it',
      nl: 'nl',
      pl: 'pl',
      ru: 'ru',
      ja: 'ja',
      ko: 'ko',
      zh: 'zh',
      ar: 'ar',
      bg: 'bg',
      cs: 'cs',
      da: 'da',
      el: 'el',
      et: 'et',
      fi: 'fi',
      hu: 'hu',
      id: 'id',
      lv: 'lv',
      lt: 'lt',
      ro: 'ro',
      sk: 'sk',
      sl: 'sl',
      sv: 'sv',
      tr: 'tr',
      uk: 'uk',
    };

    // Safe check: baseCode should never be undefined, but handle it just in case
    if (!baseCode) {
      return 'en'; // fallback to English
    }

    return codeMap[baseCode] || (baseCode as SupportedLanguage);
  }

  /**
   * Handle errors from DeepL API
   * @param error - Error from API
   * @returns AIProviderError
   */
  private handleError(error: Error | AIProviderError): AIProviderError {
    // If already an AIProviderError, return as is
    if (error instanceof AIProviderError) {
      return error;
    }

    // Handle DeepL-specific errors
    if (error instanceof Error) {
      // Check for specific DeepL error patterns
      const message = error.message;

      if (message.includes('Authorization failure') || message.includes('auth')) {
        return new AIProviderError(
          'Invalid API key or authorization failure',
          'INVALID_API_KEY',
          401,
          this.name
        );
      }

      if (message.includes('quota') || message.includes('Quota')) {
        return new AIProviderError('DeepL quota exceeded', 'QUOTA_EXCEEDED', 456, this.name);
      }

      if (message.includes('Too many requests') || message.includes('rate limit')) {
        return new AIProviderError('Rate limit exceeded', 'RATE_LIMIT_EXCEEDED', 429, this.name);
      }

      if (message.includes('Language') || message.includes('not supported')) {
        return new AIProviderError(
          `Unsupported language or language pair: ${message}`,
          'UNSUPPORTED_LANGUAGE',
          400,
          this.name
        );
      }

      // Generic error with original message
      return new AIProviderError(`DeepL API error: ${message}`, 'API_ERROR', undefined, this.name);
    }

    // Unknown error
    return new AIProviderError('Unknown error occurred', 'UNKNOWN_ERROR', undefined, this.name);
  }
}
