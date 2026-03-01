/**
 * MicrosoftTranslatorProvider Integration Tests
 * Tests the Microsoft Translator Text API provider implementation
 *
 * NOTE: These tests require a valid MICROSOFT_TRANSLATOR_API_KEY environment variable
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MicrosoftTranslatorProvider } from '../src/MicrosoftTranslatorProvider.js';
import type {
  TranslationRequest,
  TranslationResponse,
  LanguagePair,
  SupportedLanguage,
} from '@anyai/core';

/**
 * Type for accessing private client methods
 */
interface MicrosoftTranslatorProviderWithPrivate extends MicrosoftTranslatorProvider {
  makeRequest: (endpoint: string, body: unknown) => Promise<unknown>;
}

describe('Index exports', () => {
  it('should export MicrosoftTranslatorProvider', async () => {
    const module = await import('../src/index.js');
    expect(module.MicrosoftTranslatorProvider).toBeDefined();
    expect(typeof module.MicrosoftTranslatorProvider).toBe('function');
  });
});

describe('MicrosoftTranslatorProvider', () => {
  let provider: MicrosoftTranslatorProvider;
  const apiKey = process.env.MICROSOFT_TRANSLATOR_API_KEY;
  const region = process.env.MICROSOFT_TRANSLATOR_REGION || 'global';

  beforeEach(() => {
    provider = new MicrosoftTranslatorProvider();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Microsoft Translator');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should have 113+ supported languages', () => {
      expect(provider.supportedLanguages).toBeDefined();
      expect(provider.supportedLanguages.length).toBeGreaterThanOrEqual(113);
    });

    it('should include English in supported languages', () => {
      expect(provider.supportedLanguages).toContain('en');
    });

    it('should include German in supported languages', () => {
      expect(provider.supportedLanguages).toContain('de');
    });

    it('should include Japanese in supported languages', () => {
      expect(provider.supportedLanguages).toContain('ja');
    });

    it('should include Finnish in supported languages', () => {
      expect(provider.supportedLanguages).toContain('fi');
    });

    it('should include Hindi in supported languages', () => {
      expect(provider.supportedLanguages).toContain('hi');
    });

    it('should include Vietnamese in supported languages', () => {
      expect(provider.supportedLanguages).toContain('vi');
    });

    it('should include Chinese (Simplified) in supported languages', () => {
      expect(provider.supportedLanguages).toContain('zh-Hans');
    });
  });

  describe('Configuration', () => {
    it('should validate config with valid API key', () => {
      const config = { apiKey: 'test-key' };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should validate config with valid API key and region', () => {
      const config = {
        apiKey: 'test-key',
        region: 'westeurope',
      };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should reject config without API key', () => {
      const config = {};
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config with empty API key', () => {
      const config = { apiKey: '' };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should configure provider with valid API key', () => {
      if (!apiKey) {
        console.warn('Skipping test: MICROSOFT_TRANSLATOR_API_KEY not set');
        return;
      }

      expect(() => {
        provider.configure({
          apiKey,
        });
      }).not.toThrow();
    });

    it('should configure provider with API key and region', () => {
      if (!apiKey) return;

      expect(() => {
        provider.configure({
          apiKey,
          region,
        });
      }).not.toThrow();
    });

    it('should throw error when configuring with invalid config', () => {
      expect(() => {
        provider.configure({ apiKey: '' });
      }).toThrow();
    });

    it('should accept optional endpoint configuration', () => {
      if (!apiKey) return;

      expect(() => {
        provider.configure({
          apiKey,
          endpoint: 'https://api.cognitive.microsofttranslator.com',
        });
      }).not.toThrow();
    });
  });

  describe('translate', () => {
    beforeEach(() => {
      if (!apiKey) {
        console.warn('Skipping test: MICROSOFT_TRANSLATOR_API_KEY not set');
        return;
      }
      provider.configure({ apiKey, region });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new MicrosoftTranslatorProvider();
      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      await expect(unconfiguredProvider.translate(request)).rejects.toThrow();
    });

    it('should translate English to German', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Hello, how are you?',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      expect(response.translatedText.toLowerCase()).toContain('hallo');
      expect(response.sourceLanguage).toBe('en');
      expect(response.targetLanguage).toBe('de');
    });

    it('should translate German to English', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Guten Tag, wie geht es Ihnen?',
        sourceLanguage: 'de',
        targetLanguage: 'en',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      expect(response.translatedText.toLowerCase()).toContain('hello');
      expect(response.sourceLanguage).toBe('de');
      expect(response.targetLanguage).toBe('en');
    });

    it('should translate Japanese to English', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'こんにちは、お元気ですか？',
        sourceLanguage: 'ja',
        targetLanguage: 'en',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      expect(response.sourceLanguage).toBe('ja');
      expect(response.targetLanguage).toBe('en');
    });

    it('should translate Finnish to English', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Hei, mitä kuuluu?',
        sourceLanguage: 'fi',
        targetLanguage: 'en',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      expect(response.sourceLanguage).toBe('fi');
      expect(response.targetLanguage).toBe('en');
    });

    it('should translate Hindi to English', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'नमस्ते, आप कैसे हैं?',
        sourceLanguage: 'hi',
        targetLanguage: 'en',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      expect(response.sourceLanguage).toBe('hi');
      expect(response.targetLanguage).toBe('en');
    });

    it('should auto-detect source language', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Bonjour, comment allez-vous?',
        sourceLanguage: 'auto',
        targetLanguage: 'en',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      expect(response.detectedSourceLanguage).toBe('fr');
      expect(response.targetLanguage).toBe('en');
    });

    it('should translate long text correctly', async () => {
      if (!apiKey) return;

      const longText =
        'This is a longer text that spans multiple sentences. ' +
        'It includes various topics and should be translated accurately. ' +
        'The translation provider should handle this without issues. ' +
        'Microsoft Translator is known for its integration with Azure services.';

      const request: TranslationRequest = {
        text: longText,
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      expect(response.translatedText.length).toBeGreaterThan(50);
    });

    it('should handle empty text gracefully', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: '',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      await expect(provider.translate(request)).rejects.toThrow();
    });

    it('should handle whitespace-only text gracefully', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: '   ',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      await expect(provider.translate(request)).rejects.toThrow();
    });

    it('should handle special characters correctly', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Hello! How are you? 😊',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      expect(response.translatedText).toContain('😊');
    });

    it('should translate HTML entities correctly', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Hello &amp; welcome',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
    });

    it('should throw error for invalid target language', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'auto', // 'auto' not valid for target
      };

      await expect(provider.translate(request)).rejects.toThrow();
    });

    it('should translate Chinese Simplified to English', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: '你好，你好吗？',
        sourceLanguage: 'zh-Hans',
        targetLanguage: 'en',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      expect(response.sourceLanguage).toBe('zh-Hans');
      expect(response.targetLanguage).toBe('en');
    });
  });

  describe('detectLanguage', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey, region });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new MicrosoftTranslatorProvider();
      await expect(unconfiguredProvider.detectLanguage('Hello')).rejects.toThrow();
    });

    it('should detect English correctly', async () => {
      if (!apiKey) return;

      const detectedLang = await provider.detectLanguage('Hello, how are you today?');
      expect(detectedLang).toBe('en');
    });

    it('should detect German correctly', async () => {
      if (!apiKey) return;

      const detectedLang = await provider.detectLanguage('Guten Tag, wie geht es Ihnen?');
      expect(detectedLang).toBe('de');
    });

    it('should detect French correctly', async () => {
      if (!apiKey) return;

      const detectedLang = await provider.detectLanguage('Bonjour, comment allez-vous?');
      expect(detectedLang).toBe('fr');
    });

    it('should detect Japanese correctly', async () => {
      if (!apiKey) return;

      const detectedLang = await provider.detectLanguage('こんにちは、お元気ですか？');
      expect(detectedLang).toBe('ja');
    });

    it('should detect Finnish correctly', async () => {
      if (!apiKey) return;

      const detectedLang = await provider.detectLanguage('Hei, mitä kuuluu?');
      expect(detectedLang).toBe('fi');
    });

    it('should handle empty text gracefully', async () => {
      if (!apiKey) return;

      await expect(provider.detectLanguage('')).rejects.toThrow();
    });

    it('should handle whitespace-only text gracefully', async () => {
      if (!apiKey) return;

      await expect(provider.detectLanguage('   ')).rejects.toThrow();
    });
  });

  describe('getSupportedLanguagePairs', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey, region });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new MicrosoftTranslatorProvider();
      await expect(unconfiguredProvider.getSupportedLanguagePairs()).rejects.toThrow();
    });

    it('should return a large number of language pairs', async () => {
      if (!apiKey) return;

      const pairs: LanguagePair[] = await provider.getSupportedLanguagePairs();

      expect(pairs).toBeDefined();
      expect(pairs.length).toBeGreaterThan(1000); // 113+ languages = 113*112 pairs
    });

    it('should include EN to DE pair', async () => {
      if (!apiKey) return;

      const pairs: LanguagePair[] = await provider.getSupportedLanguagePairs();
      const enToDe = pairs.find((p) => p.source === 'en' && p.target === 'de');

      expect(enToDe).toBeDefined();
      expect(enToDe?.supported).toBe(true);
    });

    it('should include JA to EN pair', async () => {
      if (!apiKey) return;

      const pairs: LanguagePair[] = await provider.getSupportedLanguagePairs();
      const jaToEn = pairs.find((p) => p.source === 'ja' && p.target === 'en');

      expect(jaToEn).toBeDefined();
      expect(jaToEn?.supported).toBe(true);
    });

    it('should not include same language pairs', async () => {
      if (!apiKey) return;

      const pairs: LanguagePair[] = await provider.getSupportedLanguagePairs();
      const samePairs = pairs.filter((p) => p.source === p.target);

      expect(samePairs.length).toBe(0);
    });
  });

  describe('healthCheck', () => {
    it('should return false if not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true if configured correctly', async () => {
      if (!apiKey) return;

      provider.configure({ apiKey, region });
      const result = await provider.healthCheck();

      expect(result).toBe(true);
    });

    it('should return false if configured with invalid API key', async () => {
      provider.configure({ apiKey: 'invalid-key-12345', region });
      const result = await provider.healthCheck();

      expect(result).toBe(false);
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey, region });
    });

    it('should handle network errors gracefully', async () => {
      if (!apiKey) return;

      // Create provider with invalid endpoint to simulate network error
      const networkErrorProvider = new MicrosoftTranslatorProvider();
      networkErrorProvider.configure({
        apiKey,
        region,
        endpoint: 'https://invalid-url-that-does-not-exist-12345.com',
      });

      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      await expect(networkErrorProvider.translate(request)).rejects.toThrow();
    });

    it('should handle invalid API key error', async () => {
      const invalidProvider = new MicrosoftTranslatorProvider();
      invalidProvider.configure({ apiKey: 'invalid-key-12345', region });

      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      await expect(invalidProvider.translate(request)).rejects.toThrow();
    });

    it('should handle unsupported language error', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'zz' as SupportedLanguage, // Invalid language code
      };

      await expect(provider.translate(request)).rejects.toThrow();
    });
  });

  describe('Unit Tests (Mocked)', () => {
    it('should handle translate response correctly', async () => {
      const mockProvider =
        new MicrosoftTranslatorProvider() as MicrosoftTranslatorProviderWithPrivate;

      // Mock configure
      mockProvider.configure({ apiKey: 'mock-key', region: 'global' });

      // Mock the makeRequest method
      mockProvider['makeRequest'] = vi.fn().mockResolvedValue([
        {
          detectedLanguage: { language: 'en', score: 1.0 },
          translations: [{ text: 'Hallo', to: 'de' }],
        },
      ]);

      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: 'auto',
        targetLanguage: 'de',
      };

      const response = await mockProvider.translate(request);

      expect(response.translatedText).toBe('Hallo');
      expect(response.detectedSourceLanguage).toBe('en');
      expect(mockProvider['makeRequest']).toHaveBeenCalledTimes(1);
    });

    it('should handle detectLanguage response correctly', async () => {
      const mockProvider =
        new MicrosoftTranslatorProvider() as MicrosoftTranslatorProviderWithPrivate;

      mockProvider.configure({ apiKey: 'mock-key', region: 'global' });

      mockProvider['makeRequest'] = vi.fn().mockResolvedValue([
        {
          language: 'de',
          score: 1.0,
          isTranslationSupported: true,
          isTransliterationSupported: false,
        },
      ]);

      const detectedLang = await mockProvider.detectLanguage('Hallo');

      expect(detectedLang).toBe('de');
      expect(mockProvider['makeRequest']).toHaveBeenCalledTimes(1);
    });
  });

  describe('Profanity Filtering', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey, region });
    });

    it('should filter profanity with NoAction', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'This is a damn test',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        profanityAction: 'NoAction',
      };

      const response = await provider.translate(request);
      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
    });

    it('should filter profanity with Marked and Asterisk', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'This is a damn test',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        profanityAction: 'Marked',
        profanityMarker: 'Asterisk',
      };

      const response = await provider.translate(request);
      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
    });

    it('should filter profanity with Marked and Tag', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'This is a damn test',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        profanityAction: 'Marked',
        profanityMarker: 'Tag',
      };

      const response = await provider.translate(request);
      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
    });

    it('should filter profanity with Deleted', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'This is a damn test',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        profanityAction: 'Deleted',
      };

      const response = await provider.translate(request);
      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
    });
  });

  describe('Word Alignment', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey, region });
    });

    it('should include word alignment information', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Hello world',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        includeAlignment: true,
      };

      const response = await provider.translate(request);
      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      expect(response.alignment).toBeDefined();
      expect(response.alignment?.proj).toBeTruthy();
    });

    it('should not include alignment when not requested', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Hello world',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        includeAlignment: false,
      };

      const response = await provider.translate(request);
      expect(response).toBeDefined();
      expect(response.alignment).toBeUndefined();
    });
  });

  describe('Sentence Boundaries', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey, region });
    });

    it('should include sentence length information', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Hello world. How are you?',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        includeSentenceLength: true,
      };

      const response = await provider.translate(request);
      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      expect(response.sentenceLength).toBeDefined();
      expect(response.sentenceLength?.srcSentLen).toBeInstanceOf(Array);
      expect(response.sentenceLength?.transSentLen).toBeInstanceOf(Array);
    });

    it('should not include sentence length when not requested', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Hello world. How are you?',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        includeSentenceLength: false,
      };

      const response = await provider.translate(request);
      expect(response).toBeDefined();
      expect(response.sentenceLength).toBeUndefined();
    });
  });

  describe('Text Type', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey, region });
    });

    it('should handle HTML text type', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: '<p>Hello <b>world</b></p>',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        textType: 'html',
      };

      const response = await provider.translate(request);
      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      expect(response.translatedText).toContain('<p>');
      expect(response.translatedText).toContain('</p>');
    });

    it('should handle plain text type', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Hello world',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        textType: 'plain',
      };

      const response = await provider.translate(request);
      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
    });
  });

  describe('Custom Translation (Category)', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey, region });
    });

    it('should use custom translation category', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Hello world',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        category: 'general',
      };

      const response = await provider.translate(request);
      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
    });
  });

  describe('Transliteration', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey, region });
    });

    it('should handle toScript parameter', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'ja',
        toScript: 'Latn',
      };

      const response = await provider.translate(request);
      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
    });

    it('should handle fromScript parameter', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'こんにちは',
        sourceLanguage: 'ja',
        targetLanguage: 'en',
        fromScript: 'Jpan',
      };

      const response = await provider.translate(request);
      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
    });
  });
});
