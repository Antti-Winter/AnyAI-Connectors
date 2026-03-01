/**
 * Translation Provider types
 * @packageDocumentation
 */

import type { AIProviderConfig, SupportedLanguage } from './common.js';

/**
 * Interface for Translation providers
 */
export interface ITranslationProvider {
  readonly name: string;
  readonly version: string;
  readonly supportedLanguages: readonly SupportedLanguage[];

  configure(config: TranslationProviderConfig): void;
  translate(request: TranslationRequest): Promise<TranslationResponse>;
  detectLanguage(text: string): Promise<SupportedLanguage>;
  getSupportedLanguagePairs(): Promise<LanguagePair[]>;
  validateConfig(config: TranslationProviderConfig): boolean;
  healthCheck(): Promise<boolean>;
}

export interface TranslationProviderConfig extends AIProviderConfig {
  model?: string;
  defaultSourceLanguage?: SupportedLanguage;
  defaultTargetLanguage?: SupportedLanguage;
  region?: string;
  endpoint?: string;
  apiSecret?: string; // AWS Secret Access Key or similar secrets
  credentials?: {
    // Google Cloud credentials
    projectId?: string;
    keyFilename?: string;
    client_email?: string;
    private_key?: string;
    // AWS credentials (alternative to apiKey/apiSecret)
    accessKeyId?: string;
    secretAccessKey?: string;
  };
}

export interface TranslationRequest {
  text: string;
  sourceLanguage: SupportedLanguage;
  targetLanguage: SupportedLanguage;
  context?: string;
  formality?: 'formal' | 'informal';
  // Microsoft Translator specific options
  textType?: 'plain' | 'html';
  profanityAction?: 'NoAction' | 'Marked' | 'Deleted';
  profanityMarker?: 'Asterisk' | 'Tag';
  includeAlignment?: boolean;
  includeSentenceLength?: boolean;
  toScript?: string;
  fromScript?: string;
  category?: string; // Custom Translator category/model ID
  // AWS Translate specific options
  brevity?: boolean; // Enable brevity mode to reduce translation length
  profanity?: boolean; // Mask profane words and phrases (AWS)
  terminologyNames?: string[]; // Custom terminology resource names
}

export interface TranslationResponse {
  translatedText: string;
  sourceLanguage: SupportedLanguage;
  targetLanguage: SupportedLanguage;
  detectedSourceLanguage?: SupportedLanguage;
  confidence?: number;
  alternatives?: string[];
  // Microsoft Translator specific fields
  alignment?: {
    proj: string; // Format: "sourceStart:sourceEnd-targetStart:targetEnd ..."
  };
  sentenceLength?: {
    srcSentLen: number[];
    transSentLen: number[];
  };
  transliteration?: {
    text: string;
    script: string;
  };
  // AWS Translate specific fields
  appliedTerminologies?: Array<{
    name: string;
    terms: Array<{
      sourceText: string;
      targetText: string;
    }>;
  }>;
  appliedSettings?: {
    formality?: 'FORMAL' | 'INFORMAL';
    brevity?: 'ON';
    profanity?: 'MASK';
  };
}

export interface LanguagePair {
  source: SupportedLanguage;
  target: SupportedLanguage;
  supported: boolean;
}
