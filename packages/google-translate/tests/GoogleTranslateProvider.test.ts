/**
 * GoogleTranslateProvider Integration Tests
 * Tests the Google Cloud Translation provider implementation
 *
 * NOTE: These tests require a valid GOOGLE_APPLICATION_CREDENTIALS environment variable
 * or a GOOGLE_TRANSLATE_API_KEY for API key auth
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GoogleTranslateProvider } from '../src/GoogleTranslateProvider.js';
import type {
  TranslationRequest,
  TranslationResponse,
  LanguagePair,
  SupportedLanguage,
} from '@anyai/core';

/**
 * Type for accessing private client
 */
interface GoogleTranslateProviderWithPrivate extends GoogleTranslateProvider {
  client: {
    translate: (
      text: string | string[],
      options: {
        from?: string;
        to: string;
        format?: string;
      }
    ) => Promise<
      [string | string[], { data?: { translations?: Array<{ detectedSourceLanguage?: string }> } }]
    >;
    detect: (
      text: string | string[]
    ) => Promise<[Array<{ language: string; confidence: number; input: string }>]>;
    getLanguages: () => Promise<[Array<{ code: string; name: string }>]>;
  };
}

describe('Index exports', () => {
  it('should export GoogleTranslateProvider', async () => {
    const module = await import('../src/index.js');
    expect(module.GoogleTranslateProvider).toBeDefined();
    expect(typeof module.GoogleTranslateProvider).toBe('function');
  });
});

describe('GoogleTranslateProvider', () => {
  let provider: GoogleTranslateProvider;
  const apiKey = process.env.GOOGLE_TRANSLATE_API_KEY;
  const projectId = process.env.GOOGLE_CLOUD_PROJECT_ID || 'test-project';

  beforeEach(() => {
    provider = new GoogleTranslateProvider();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Google Translate');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should have 130+ supported languages', () => {
      expect(provider.supportedLanguages).toBeDefined();
      expect(provider.supportedLanguages.length).toBeGreaterThanOrEqual(130);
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

    it('should include less common languages like Hindi', () => {
      expect(provider.supportedLanguages).toContain('hi');
    });

    it('should include less common languages like Vietnamese', () => {
      expect(provider.supportedLanguages).toContain('vi');
    });
  });

  describe('Configuration', () => {
    it('should validate config with valid API key', () => {
      const config = { apiKey: 'test-key' };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should validate config with valid credentials', () => {
      const config = {
        credentials: {
          projectId,
          keyFilename: '/path/to/key.json',
        },
      };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should reject config without API key or credentials', () => {
      const config = {};
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config with empty API key', () => {
      const config = { apiKey: '' };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should configure provider with valid API key', () => {
      if (!apiKey) {
        console.warn('Skipping test: GOOGLE_TRANSLATE_API_KEY not set');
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
          model: 'nmt',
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
        console.warn('Skipping test: GOOGLE_TRANSLATE_API_KEY not set');
        return;
      }
      provider.configure({ apiKey });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new GoogleTranslateProvider();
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
        'Google Translate is known for its broad language coverage.';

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
  });

  describe('detectLanguage', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new GoogleTranslateProvider();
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
      provider.configure({ apiKey });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new GoogleTranslateProvider();
      await expect(unconfiguredProvider.getSupportedLanguagePairs()).rejects.toThrow();
    });

    it('should return a large number of language pairs', async () => {
      if (!apiKey) return;

      const pairs: LanguagePair[] = await provider.getSupportedLanguagePairs();

      expect(pairs).toBeDefined();
      expect(pairs.length).toBeGreaterThan(1000); // 130+ languages = 130*129 pairs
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

      provider.configure({ apiKey });
      const result = await provider.healthCheck();

      expect(result).toBe(true);
    });

    it('should return false if configured with invalid API key', async () => {
      provider.configure({ apiKey: 'invalid-key-12345' });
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

      // Create provider with invalid base URL to simulate network error
      const networkErrorProvider = new GoogleTranslateProvider();
      networkErrorProvider.configure({
        apiKey,
        baseURL: 'https://invalid-url-that-does-not-exist-12345.com',
      });

      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      await expect(networkErrorProvider.translate(request)).rejects.toThrow();
    });

    it('should handle invalid API key error', async () => {
      const invalidProvider = new GoogleTranslateProvider();
      invalidProvider.configure({ apiKey: 'invalid-key-12345' });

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
      const mockProvider = new GoogleTranslateProvider() as GoogleTranslateProviderWithPrivate;

      // Mock configure
      mockProvider.configure({ apiKey: 'mock-key' });

      // Mock the client - Google Translate returns [result, metadata] tuple
      mockProvider['client'] = {
        translate: vi.fn().mockResolvedValue([
          'Hallo', // result
          {
            data: {
              translations: [{ detectedSourceLanguage: 'en' }],
            },
          }, // metadata
        ]),
        detect: vi.fn(),
        getLanguages: vi.fn(),
      } as unknown as (typeof mockProvider)['client'];

      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: 'auto',
        targetLanguage: 'de',
      };

      const response = await mockProvider.translate(request);

      expect(response.translatedText).toBe('Hallo');
      expect(response.detectedSourceLanguage).toBe('en');
      expect(mockProvider['client'].translate).toHaveBeenCalledTimes(1);
    });

    it('should handle detectLanguage response correctly', async () => {
      const mockProvider = new GoogleTranslateProvider() as GoogleTranslateProviderWithPrivate;

      mockProvider.configure({ apiKey: 'mock-key' });

      mockProvider['client'] = {
        translate: vi.fn(),
        detect: vi.fn().mockResolvedValue([[{ language: 'de' }]]), // Returns array wrapped in array
        getLanguages: vi.fn(),
      } as unknown as (typeof mockProvider)['client'];

      const detectedLang = await mockProvider.detectLanguage('Hallo');

      expect(detectedLang).toBe('de');
      expect(mockProvider['client'].detect).toHaveBeenCalledTimes(1);
    });

    it('should handle getSupportedLanguagePairs response correctly', async () => {
      const mockProvider = new GoogleTranslateProvider() as GoogleTranslateProviderWithPrivate;

      mockProvider.configure({ apiKey: 'mock-key' });

      mockProvider['client'] = {
        translate: vi.fn(),
        detect: vi.fn(),
        getLanguages: vi.fn().mockResolvedValue([
          [
            { code: 'en', name: 'English' },
            { code: 'de', name: 'German' },
            { code: 'fr', name: 'French' },
          ],
        ]),
      } as unknown as (typeof mockProvider)['client'];

      const pairs = await mockProvider.getSupportedLanguagePairs();

      expect(pairs.length).toBe(6); // 3 * 2 (excluding same-language pairs)
      expect(mockProvider['client'].getLanguages).toHaveBeenCalledTimes(1);
    });
  });
});
