/**
 * Common types for all AI providers
 * @packageDocumentation
 */

/**
 * Basic configuration for AI providers
 */
export interface AIProviderConfig {
  /**
   * API key for authentication
   */
  apiKey?: string;

  /**
   * Base URL for API endpoint
   */
  baseURL?: string;

  /**
   * API version to use
   * How this is used depends on the provider:
   * - Some providers use it as a header (e.g., Anthropic: 'anthropic-version', Runway: 'x-api-version')
   * - Some providers include it in the URL path (e.g., OpenAI: '/v1/')
   * - Some providers use it as a query parameter (e.g., Azure: 'api-version=2024-02-01')
   * - Some providers don't use API versioning at all
   */
  apiVersion?: string;

  /**
   * Request timeout in milliseconds
   */
  timeout?: number;

  /**
   * Retry configuration
   */
  retryConfig?: RetryConfig;

  /**
   * Custom headers to include in requests
   */
  headers?: Record<string, string>;
}

/**
 * Configuration for retry behavior
 */
export interface RetryConfig {
  /**
   * Maximum number of retries
   */
  maxRetries: number;

  /**
   * Initial delay in milliseconds before first retry
   */
  initialDelay: number;

  /**
   * Maximum delay in milliseconds between retries
   */
  maxDelay: number;

  /**
   * Multiplier for exponential backoff
   */
  backoffMultiplier: number;
}

/**
 * Represents a file for AI processing
 */
export interface AIFile {
  /**
   * File name
   */
  name: string;

  /**
   * File content (string, Buffer, or Blob)
   */
  content: string | Buffer | Blob;

  /**
   * MIME type of the file
   */
  mimeType: string;

  /**
   * Optional URL if file is hosted remotely
   */
  url?: string;
}

/**
 * Custom error class for AI provider errors
 */
export class AIProviderError extends Error {
  /**
   * Error code (e.g., 'INVALID_API_KEY', 'RATE_LIMIT_EXCEEDED')
   */
  public readonly code: string;

  /**
   * HTTP status code if applicable
   */
  public readonly statusCode?: number;

  /**
   * Provider name that generated the error
   */
  public readonly provider?: string;

  /**
   * Creates a new AIProviderError
   * @param message - Error message
   * @param code - Error code
   * @param statusCode - Optional HTTP status code
   * @param provider - Optional provider name
   */
  constructor(message: string, code: string, statusCode?: number, provider?: string) {
    super(message);
    this.name = 'AIProviderError';
    this.code = code;
    this.statusCode = statusCode;
    this.provider = provider;

    // Maintain proper stack trace in V8 environments
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AIProviderError);
    }
  }
}

/**
 * Supported languages for AI interactions
 */
export type SupportedLanguage =
  | 'en' // English
  | 'fi' // Finnish
  | 'sv' // Swedish
  | 'de' // German
  | 'fr' // French
  | 'es' // Spanish
  | 'it' // Italian
  | 'pt' // Portuguese
  | 'nl' // Dutch
  | 'pl' // Polish
  | 'ru' // Russian
  | 'ja' // Japanese
  | 'ko' // Korean
  | 'zh' // Chinese
  | 'ar' // Arabic
  | 'bg' // Bulgarian
  | 'cs' // Czech
  | 'da' // Danish
  | 'el' // Greek
  | 'et' // Estonian
  | 'hu' // Hungarian
  | 'id' // Indonesian
  | 'lv' // Latvian
  | 'lt' // Lithuanian
  | 'ro' // Romanian
  | 'sk' // Slovak
  | 'sl' // Slovenian
  | 'tr' // Turkish
  | 'uk' // Ukrainian
  // Additional languages for Google Translate (130+ languages)
  | 'af' // Afrikaans
  | 'sq' // Albanian
  | 'am' // Amharic
  | 'hy' // Armenian
  | 'az' // Azerbaijani
  | 'eu' // Basque
  | 'be' // Belarusian
  | 'bn' // Bengali
  | 'bs' // Bosnian
  | 'ca' // Catalan
  | 'ceb' // Cebuano
  | 'ny' // Chichewa
  | 'co' // Corsican
  | 'hr' // Croatian
  | 'eo' // Esperanto
  | 'tl' // Filipino
  | 'fy' // Frisian
  | 'gl' // Galician
  | 'ka' // Georgian
  | 'gu' // Gujarati
  | 'ht' // Haitian Creole
  | 'ha' // Hausa
  | 'haw' // Hawaiian
  | 'iw' // Hebrew
  | 'hi' // Hindi
  | 'hmn' // Hmong
  | 'is' // Icelandic
  | 'ig' // Igbo
  | 'ga' // Irish
  | 'jw' // Javanese
  | 'kn' // Kannada
  | 'kk' // Kazakh
  | 'km' // Khmer
  | 'ku' // Kurdish
  | 'ky' // Kyrgyz
  | 'lo' // Lao
  | 'la' // Latin
  | 'lb' // Luxembourgish
  | 'mk' // Macedonian
  | 'mg' // Malagasy
  | 'ms' // Malay
  | 'ml' // Malayalam
  | 'mt' // Maltese
  | 'mi' // Maori
  | 'mr' // Marathi
  | 'mn' // Mongolian
  | 'my' // Myanmar (Burmese)
  | 'ne' // Nepali
  | 'no' // Norwegian
  | 'ps' // Pashto
  | 'fa' // Persian
  | 'pa' // Punjabi
  | 'sm' // Samoan
  | 'gd' // Scots Gaelic
  | 'sr' // Serbian
  | 'st' // Sesotho
  | 'sn' // Shona
  | 'sd' // Sindhi
  | 'si' // Sinhala
  | 'so' // Somali
  | 'su' // Sundanese
  | 'sw' // Swahili
  | 'tg' // Tajik
  | 'ta' // Tamil
  | 'te' // Telugu
  | 'th' // Thai
  | 'tk' // Turkmen
  | 'ur' // Urdu
  | 'uz' // Uzbek
  | 'vi' // Vietnamese
  | 'cy' // Welsh
  | 'xh' // Xhosa
  | 'yi' // Yiddish
  | 'yo' // Yoruba
  | 'zu' // Zulu
  | 'as' // Assamese
  | 'ay' // Aymara
  | 'bho' // Bhojpuri
  | 'dv' // Dhivehi
  | 'ee' // Ewe
  | 'gn' // Guarani
  | 'ilo' // Ilocano
  | 'kri' // Krio
  | 'lg' // Luganda
  | 'mai' // Maithili
  | 'mni-Mtei' // Meiteilon (Manipuri)
  | 'lus' // Mizo
  | 'or' // Odia (Oriya)
  | 'om' // Oromo
  | 'qu' // Quechua
  | 'sa' // Sanskrit
  | 'nso' // Sepedi
  | 'ti' // Tigrinya
  | 'ts' // Tsonga
  | 'tt' // Tatar
  | 'ug' // Uyghur
  // Additional rare languages
  | 'ak' // Akan
  | 'bm' // Bambara
  | 'doi' // Dogri
  | 'gom' // Konkani
  | 'rw' // Kinyarwanda
  | 'ln' // Lingala
  | 'ckb' // Kurdish (Sorani)
  // Microsoft Translator specific languages
  | 'zh-Hans' // Chinese Simplified
  | 'zh-Hant' // Chinese Traditional
  | 'fj' // Fijian
  | 'fil' // Filipino
  | 'he' // Hebrew
  | 'kmr' // Kurdish (Northern)
  | 'lug' // Ganda
  | 'mn-Cyrl' // Mongolian (Cyrillic)
  | 'mn-Mong' // Mongolian (Traditional)
  | 'nb' // Norwegian Bokmål
  | 'nya' // Nyanja
  | 'run' // Rundi
  | 'sr-Cyrl' // Serbian (Cyrillic)
  | 'sr-Latn' // Serbian (Latin)
  | 'tn' // Setswana
  | 'bo' // Tibetan
  | 'to' // Tongan
  | 'yua' // Yucatec Maya
  | 'ba' // Bashkir
  | 'brx' // Bodo
  | 'fo' // Faroese
  | 'fr-ca' // French (Canada)
  | 'hne' // Chhattisgarhi
  | 'ikt' // Inuinnaqtun
  | 'iu' // Inuktitut
  | 'iu-Latn' // Inuktitut (Latin)
  | 'ks' // Kashmiri
  | 'lzh' // Chinese (Literary)
  | 'mni' // Manipuri
  | 'mww' // Hmong Daw
  | 'otq' // Querétaro Otomi
  | 'prs' // Dari
  | 'pt-pt' // Portuguese (Portugal)
  | 'dsb' // Lower Sorbian
  | 'hsb' // Upper Sorbian
  | 'tlh-Latn' // Klingon (Latin)
  | 'tlh-Piqd' // Klingon (pIqaD)
  | 'ty' // Tahitian
  | 'yue' // Cantonese (Traditional)
  // AWS Translate specific languages
  | 'zh-TW' // Chinese (Traditional) - AWS format
  | 'fa-AF' // Dari - AWS format
  | 'fr-CA' // French (Canada) - AWS format
  | 'pt-PT' // Portuguese (Portugal) - AWS format
  | 'es-MX' // Spanish (Mexico) - AWS format
  | 'auto'; // Auto-detect

/**
 * Language preference configuration
 */
export interface LanguagePreference {
  /**
   * Primary language for the request
   */
  primary: SupportedLanguage;

  /**
   * Fallback languages if primary is not available
   */
  fallback?: SupportedLanguage[];

  /**
   * Whether to auto-detect language from input
   */
  autoDetect?: boolean;
}
