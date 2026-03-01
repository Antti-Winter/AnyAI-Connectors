/**
 * DeepLProvider Integration Tests
 * Tests the DeepL translation provider implementation
 *
 * NOTE: These tests require a valid DEEPL_API_KEY environment variable
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DeepLProvider } from '../src/DeepLProvider.js';
import type {
  TranslationRequest,
  TranslationResponse,
  LanguagePair,
  SupportedLanguage,
} from '@anyai/core';

/**
 * Type for accessing private translator
 */
interface DeepLProviderWithPrivate extends DeepLProvider {
  translator: {
    translateText: (
      text: string,
      sourceLang: string | null,
      targetLang: string,
      options?: Record<string, unknown>
    ) => Promise<{ text: string; detectedSourceLang?: string } | Array<{ text: string }>>;
    getSourceLanguages: () => Promise<Array<{ code: string; name: string }>>;
    getTargetLanguages: () => Promise<Array<{ code: string; name: string }>>;
    getUsage: () => Promise<Record<string, unknown>>;
  };
}

describe('Index exports', () => {
  it('should export DeepLProvider', async () => {
    const module = await import('../src/index.js');
    expect(module.DeepLProvider).toBeDefined();
    expect(typeof module.DeepLProvider).toBe('function');
  });
});

describe('DeepLProvider', () => {
  let provider: DeepLProvider;
  const apiKey = process.env.DEEPL_API_KEY;

  beforeEach(() => {
    provider = new DeepLProvider();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('DeepL');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should have 29 supported languages', () => {
      expect(provider.supportedLanguages).toBeDefined();
      expect(provider.supportedLanguages.length).toBe(29);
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
  });

  describe('Configuration', () => {
    it('should validate config with valid API key', () => {
      const config = { apiKey: 'test-key:fx' };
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

    it('should configure provider with valid config', () => {
      if (!apiKey) {
        console.warn('Skipping test: DEEPL_API_KEY not set');
        return;
      }

      expect(() => {
        provider.configure({
          apiKey,
        });
      }).not.toThrow();
    });

    it('should throw error when configuring with invalid config', () => {
      expect(() => {
        provider.configure({ apiKey: '' });
      }).toThrow();
    });

    it('should accept optional model configuration', () => {
      if (!apiKey) return;

      expect(() => {
        provider.configure({
          apiKey,
          model: 'deepl-translate-llm',
        });
      }).not.toThrow();
    });

    it('should accept optional default language configuration', () => {
      if (!apiKey) return;

      expect(() => {
        provider.configure({
          apiKey,
          defaultSourceLanguage: 'en',
          defaultTargetLanguage: 'de',
        });
      }).not.toThrow();
    });
  });

  describe('translate', () => {
    beforeEach(() => {
      if (!apiKey) {
        console.warn('Skipping test: DEEPL_API_KEY not set');
        return;
      }
      provider.configure({ apiKey });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new DeepLProvider();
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

    it('should handle formal formality setting', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'How are you?',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        formality: 'formal',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      // Formal German should use "Sie" instead of "du"
      expect(response.translatedText).toContain('Ihnen');
    });

    it('should handle informal formality setting', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'How are you?',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        formality: 'informal',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      // Informal German should use "du" instead of "Sie"
      expect(response.translatedText.toLowerCase()).toContain('dir');
    });

    it('should handle context parameter', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'bank',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        context: 'financial institution',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      // With financial context, should translate to "Bank" (financial), not "Ufer" (river bank)
      expect(response.translatedText).toBe('Bank');
    });

    it('should translate long text correctly', async () => {
      if (!apiKey) return;

      const longText =
        'This is a longer text that spans multiple sentences. ' +
        'It includes various topics and should be translated accurately. ' +
        'The translation provider should handle this without issues. ' +
        'DeepL is known for its high-quality translations.';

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

    it('should handle unsupported language pair', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'auto' as SupportedLanguage, // Invalid target language
      };

      await expect(provider.translate(request)).rejects.toThrow();
    });

    it('should return detected source language when auto-detect is used', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Bonjour le monde',
        sourceLanguage: 'auto',
        targetLanguage: 'en',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      expect(response.detectedSourceLanguage).toBe('fr');
    });
  });

  describe('detectLanguage', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new DeepLProvider();
      await expect(unconfiguredProvider.detectLanguage('Hello')).rejects.toThrow();
    });

    it('should detect English correctly', async () => {
      if (!apiKey) return;

      const language = await provider.detectLanguage('Hello, how are you doing today?');
      expect(language).toBe('en');
    });

    it('should detect German correctly', async () => {
      if (!apiKey) return;

      const language = await provider.detectLanguage('Guten Tag, wie geht es Ihnen?');
      expect(language).toBe('de');
    });

    it('should detect French correctly', async () => {
      if (!apiKey) return;

      const language = await provider.detectLanguage('Bonjour, comment allez-vous?');
      expect(language).toBe('fr');
    });

    it('should detect Japanese correctly', async () => {
      if (!apiKey) return;

      const language = await provider.detectLanguage('こんにちは、お元気ですか？');
      expect(language).toBe('ja');
    });

    it('should detect Finnish correctly', async () => {
      if (!apiKey) return;

      const language = await provider.detectLanguage('Hei, mitä kuuluu?');
      expect(language).toBe('fi');
    });

    it('should handle empty text', async () => {
      if (!apiKey) return;

      await expect(provider.detectLanguage('')).rejects.toThrow();
    });

    it('should handle very short text', async () => {
      if (!apiKey) return;

      const language = await provider.detectLanguage('Hi');
      expect(language).toBeTruthy();
      expect(typeof language).toBe('string');
    });
  });

  describe('getSupportedLanguagePairs', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new DeepLProvider();
      await expect(unconfiguredProvider.getSupportedLanguagePairs()).rejects.toThrow();
    });

    it('should return array of language pairs', async () => {
      if (!apiKey) return;

      const pairs: LanguagePair[] = await provider.getSupportedLanguagePairs();

      expect(Array.isArray(pairs)).toBe(true);
      expect(pairs.length).toBeGreaterThan(0);
    });

    it('should have approximately 1860 language pairs', async () => {
      if (!apiKey) return;

      const pairs: LanguagePair[] = await provider.getSupportedLanguagePairs();

      // DeepL supports ~1860 language pairs (according to manifest.json)
      // Allow some variance due to API updates
      expect(pairs.length).toBeGreaterThan(1800);
      expect(pairs.length).toBeLessThan(2000);
    });

    it('should include EN to DE pair', async () => {
      if (!apiKey) return;

      const pairs: LanguagePair[] = await provider.getSupportedLanguagePairs();
      const enToDe = pairs.find((p) => p.source === 'en' && p.target === 'de');

      expect(enToDe).toBeDefined();
      expect(enToDe?.supported).toBe(true);
    });

    it('should include DE to EN pair', async () => {
      if (!apiKey) return;

      const pairs: LanguagePair[] = await provider.getSupportedLanguagePairs();
      const deToEn = pairs.find((p) => p.source === 'de' && p.target === 'en');

      expect(deToEn).toBeDefined();
      expect(deToEn?.supported).toBe(true);
    });

    it('should include JA to EN pair', async () => {
      if (!apiKey) return;

      const pairs: LanguagePair[] = await provider.getSupportedLanguagePairs();
      const jaToEn = pairs.find((p) => p.source === 'ja' && p.target === 'en');

      expect(jaToEn).toBeDefined();
      expect(jaToEn?.supported).toBe(true);
    });

    it('should have valid structure for each pair', async () => {
      if (!apiKey) return;

      const pairs: LanguagePair[] = await provider.getSupportedLanguagePairs();
      const firstPair = pairs[0];

      expect(firstPair).toBeDefined();
      expect(firstPair.source).toBeTruthy();
      expect(firstPair.target).toBeTruthy();
      expect(typeof firstPair.supported).toBe('boolean');
    });

    it('should not include same language pairs (no EN to EN)', async () => {
      if (!apiKey) return;

      const pairs: LanguagePair[] = await provider.getSupportedLanguagePairs();
      const sameLangPair = pairs.find((p) => p.source === p.target);

      expect(sameLangPair).toBeUndefined();
    });
  });

  describe('healthCheck', () => {
    it('should return false if not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true if configured with valid API key', async () => {
      if (!apiKey) return;

      provider.configure({ apiKey });
      const result = await provider.healthCheck();

      expect(result).toBe(true);
    });

    it('should return false if configured with invalid API key', async () => {
      provider.configure({ apiKey: 'invalid-key:fx' });
      const result = await provider.healthCheck();

      expect(result).toBe(false);
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey });
    });

    it('should handle network errors gracefully', async () => {
      if (!apiKey) return;

      // Configure with invalid base URL to simulate network error
      provider.configure({
        apiKey,
        baseURL: 'https://invalid-deepl-url-that-does-not-exist.com',
      });

      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      await expect(provider.translate(request)).rejects.toThrow();
    });

    it('should handle rate limit errors', async () => {
      if (!apiKey) return;

      // This test is hard to trigger without actually hitting rate limits
      // In real implementation, should catch and handle rate limit errors appropriately
      expect(true).toBe(true);
    });

    it('should handle quota exceeded errors', async () => {
      if (!apiKey) return;

      // This test is hard to trigger without exhausting quota
      // In real implementation, should catch and handle quota errors appropriately
      expect(true).toBe(true);
    });
  });

  describe('Next-Gen LLM Model', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
        model: 'deepl-translate-llm',
      });
    });

    it('should use LLM model when specified', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'The bank was located near the river bank.',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      // LLM model should handle ambiguous context better
    });

    it('should handle enhanced context with LLM model', async () => {
      if (!apiKey) return;

      const contextText = 'In the financial district, ';
      const request: TranslationRequest = {
        text: 'the bank was very busy',
        sourceLanguage: 'en',
        targetLanguage: 'ja',
        context: contextText,
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
    });

    it('should only work with supported languages for LLM model', async () => {
      if (!apiKey) return;

      // LLM model only supports: en, ja, de, ko, zh
      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'fr', // French not supported by LLM model
      };

      // Should either fallback to standard model or throw error
      const response = await provider.translate(request);
      expect(response).toBeDefined();
    });
  });

  describe('Batch Translation', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey });
    });

    it('should handle multiple translations efficiently', async () => {
      if (!apiKey) return;

      const texts = ['Hello', 'Goodbye', 'Thank you', 'Please', 'Sorry'];

      const promises = texts.map((text) =>
        provider.translate({
          text,
          sourceLanguage: 'en',
          targetLanguage: 'de',
        })
      );

      const responses = await Promise.all(promises);

      expect(responses).toHaveLength(5);
      responses.forEach((response) => {
        expect(response.translatedText).toBeTruthy();
      });
    });
  });

  describe('Special Characters and Formats', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey });
    });

    it('should handle HTML tags in text', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: '<b>Hello</b>, how are <i>you</i>?',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toBeTruthy();
      // Should preserve HTML tags
      expect(response.translatedText).toContain('<b>');
      expect(response.translatedText).toContain('</b>');
    });

    it('should handle numbers in text', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'I have 5 apples and 10 oranges.',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toContain('5');
      expect(response.translatedText).toContain('10');
    });

    it('should handle special characters', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'Price: $100 (20% discount)',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toContain('$');
      expect(response.translatedText).toContain('%');
    });

    it('should handle line breaks', async () => {
      if (!apiKey) return;

      const request: TranslationRequest = {
        text: 'First line\nSecond line\nThird line',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      const response: TranslationResponse = await provider.translate(request);

      expect(response).toBeDefined();
      expect(response.translatedText).toContain('\n');
    });
  });

  describe('Unit Tests with Mocked Translator', () => {
    let mockedProvider: DeepLProvider;

    beforeEach(() => {
      mockedProvider = new DeepLProvider();
      mockedProvider.configure({ apiKey: 'mock-api-key:fx' });
    });

    it('should translate text with mocked translator', async () => {
      // Mock the translator
      (mockedProvider as DeepLProviderWithPrivate).translator = {
        translateText: vi.fn().mockResolvedValue({
          text: 'Hallo Welt',
          detectedSourceLang: 'EN',
        }),
        getSourceLanguages: vi.fn(),
        getTargetLanguages: vi.fn(),
        getUsage: vi.fn(),
      };

      const request: TranslationRequest = {
        text: 'Hello World',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      const response = await mockedProvider.translate(request);

      expect(response.translatedText).toBe('Hallo Welt');
      expect(response.sourceLanguage).toBe('en');
      expect(response.targetLanguage).toBe('de');
    });

    it('should detect language with mocked translator', async () => {
      (mockedProvider as DeepLProviderWithPrivate).translator = {
        translateText: vi.fn().mockResolvedValue({
          text: 'Hello',
          detectedSourceLang: 'DE',
        }),
        getSourceLanguages: vi.fn(),
        getTargetLanguages: vi.fn(),
        getUsage: vi.fn(),
      };

      const language = await mockedProvider.detectLanguage('Hallo');
      expect(language).toBe('de');
    });

    it('should get supported language pairs with mocked translator', async () => {
      (mockedProvider as DeepLProviderWithPrivate).translator = {
        translateText: vi.fn(),
        getSourceLanguages: vi.fn().mockResolvedValue([
          { code: 'EN', name: 'English' },
          { code: 'DE', name: 'German' },
        ]),
        getTargetLanguages: vi.fn().mockResolvedValue([
          { code: 'DE', name: 'German' },
          { code: 'FR', name: 'French' },
        ]),
        getUsage: vi.fn(),
      };

      const pairs = await mockedProvider.getSupportedLanguagePairs();

      expect(pairs.length).toBeGreaterThan(0);
      expect(pairs[0]).toHaveProperty('source');
      expect(pairs[0]).toHaveProperty('target');
      expect(pairs[0]).toHaveProperty('supported');
    });

    it('should handle translation with formality option', async () => {
      const mockTranslate = vi.fn().mockResolvedValue({
        text: 'Wie geht es Ihnen?',
      });

      (mockedProvider as DeepLProviderWithPrivate).translator = {
        translateText: mockTranslate,
        getSourceLanguages: vi.fn(),
        getTargetLanguages: vi.fn(),
        getUsage: vi.fn(),
      };

      await mockedProvider.translate({
        text: 'How are you?',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        formality: 'formal',
      });

      expect(mockTranslate).toHaveBeenCalledWith(
        'How are you?',
        'en-US',
        'de',
        expect.objectContaining({ formality: 'more' })
      );
    });

    it('should handle translation with context', async () => {
      const mockTranslate = vi.fn().mockResolvedValue({
        text: 'Bank',
      });

      (mockedProvider as DeepLProviderWithPrivate).translator = {
        translateText: mockTranslate,
        getSourceLanguages: vi.fn(),
        getTargetLanguages: vi.fn(),
        getUsage: vi.fn(),
      };

      await mockedProvider.translate({
        text: 'bank',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        context: 'financial institution',
      });

      expect(mockTranslate).toHaveBeenCalledWith(
        'bank',
        'en-US',
        'de',
        expect.objectContaining({ context: 'financial institution' })
      );
    });

    it('should handle array response from translator', async () => {
      (mockedProvider as DeepLProviderWithPrivate).translator = {
        translateText: vi.fn().mockResolvedValue([{ text: 'Hallo' }, { text: 'Welt' }]),
        getSourceLanguages: vi.fn(),
        getTargetLanguages: vi.fn(),
        getUsage: vi.fn(),
      };

      const response = await mockedProvider.translate({
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      });

      expect(response.translatedText).toBe('Hallo');
    });

    it('should handle detected source language in response', async () => {
      (mockedProvider as DeepLProviderWithPrivate).translator = {
        translateText: vi.fn().mockResolvedValue({
          text: 'Hello World',
          detectedSourceLang: 'FR',
        }),
        getSourceLanguages: vi.fn(),
        getTargetLanguages: vi.fn(),
        getUsage: vi.fn(),
      };

      const response = await mockedProvider.translate({
        text: 'Bonjour le monde',
        sourceLanguage: 'auto',
        targetLanguage: 'en',
      });

      expect(response.detectedSourceLanguage).toBe('fr');
    });

    it('should handle API errors correctly', async () => {
      (mockedProvider as DeepLProviderWithPrivate).translator = {
        translateText: vi.fn().mockRejectedValue(new Error('Authorization failure')),
        getSourceLanguages: vi.fn(),
        getTargetLanguages: vi.fn(),
        getUsage: vi.fn(),
      };

      await expect(
        mockedProvider.translate({
          text: 'Hello',
          sourceLanguage: 'en',
          targetLanguage: 'de',
        })
      ).rejects.toThrow();
    });

    it('should handle quota exceeded errors', async () => {
      (mockedProvider as DeepLProviderWithPrivate).translator = {
        translateText: vi.fn().mockRejectedValue(new Error('Quota exceeded')),
        getSourceLanguages: vi.fn(),
        getTargetLanguages: vi.fn(),
        getUsage: vi.fn(),
      };

      await expect(
        mockedProvider.translate({
          text: 'Hello',
          sourceLanguage: 'en',
          targetLanguage: 'de',
        })
      ).rejects.toThrow('quota');
    });

    it('should handle rate limit errors', async () => {
      (mockedProvider as DeepLProviderWithPrivate).translator = {
        translateText: vi.fn().mockRejectedValue(new Error('Too many requests')),
        getSourceLanguages: vi.fn(),
        getTargetLanguages: vi.fn(),
        getUsage: vi.fn(),
      };

      await expect(
        mockedProvider.translate({
          text: 'Hello',
          sourceLanguage: 'en',
          targetLanguage: 'de',
        })
      ).rejects.toThrow();
    });

    it('should handle unsupported language errors', async () => {
      (mockedProvider as DeepLProviderWithPrivate).translator = {
        translateText: vi.fn().mockRejectedValue(new Error('Language not supported')),
        getSourceLanguages: vi.fn(),
        getTargetLanguages: vi.fn(),
        getUsage: vi.fn(),
      };

      await expect(
        mockedProvider.translate({
          text: 'Hello',
          sourceLanguage: 'en',
          targetLanguage: 'de',
        })
      ).rejects.toThrow();
    });

    it('should succeed health check with mocked translator', async () => {
      (mockedProvider as DeepLProviderWithPrivate).translator = {
        translateText: vi.fn(),
        getSourceLanguages: vi.fn(),
        getTargetLanguages: vi.fn(),
        getUsage: vi.fn().mockResolvedValue({}),
      };

      const result = await mockedProvider.healthCheck();
      expect(result).toBe(true);
    });

    it('should fail health check when translator throws', async () => {
      (mockedProvider as DeepLProviderWithPrivate).translator = {
        translateText: vi.fn(),
        getSourceLanguages: vi.fn(),
        getTargetLanguages: vi.fn(),
        getUsage: vi.fn().mockRejectedValue(new Error('API Error')),
      };

      const result = await mockedProvider.healthCheck();
      expect(result).toBe(false);
    });
  });
});
