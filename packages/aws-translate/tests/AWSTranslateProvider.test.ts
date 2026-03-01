import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AWSTranslateProvider } from '../src/AWSTranslateProvider.js';
import type { TranslationProviderConfig, TranslationRequest, SupportedLanguage } from '@anyai/core';
import { TranslateClient } from '@aws-sdk/client-translate';

vi.mock('@aws-sdk/client-translate');

describe('Index exports', () => {
  it('should export AWSTranslateProvider', async () => {
    const module = await import('../src/index.js');
    expect(module.AWSTranslateProvider).toBeDefined();
    expect(typeof module.AWSTranslateProvider).toBe('function');
  });
});

describe('AWSTranslateProvider', () => {
  let provider: AWSTranslateProvider;

  beforeEach(() => {
    provider = new AWSTranslateProvider();
  });

  describe('Provider Metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('AWS Translate');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support 75+ languages', () => {
      expect(provider.supportedLanguages.length).toBeGreaterThanOrEqual(75);
    });

    it('should include common languages', () => {
      const languages = provider.supportedLanguages;
      expect(languages).toContain('en');
      expect(languages).toContain('es');
      expect(languages).toContain('fr');
      expect(languages).toContain('de');
      expect(languages).toContain('zh');
      expect(languages).toContain('ja');
      expect(languages).toContain('ar');
    });

    it('should include European languages', () => {
      const languages = provider.supportedLanguages;
      expect(languages).toContain('en'); // English
      expect(languages).toContain('de'); // German
      expect(languages).toContain('fr'); // French
      expect(languages).toContain('es'); // Spanish
      expect(languages).toContain('it'); // Italian
      expect(languages).toContain('pt'); // Portuguese
      expect(languages).toContain('nl'); // Dutch
      expect(languages).toContain('pl'); // Polish
      expect(languages).toContain('ru'); // Russian
      expect(languages).toContain('sv'); // Swedish
    });

    it('should include Asian languages', () => {
      const languages = provider.supportedLanguages;
      expect(languages).toContain('ja'); // Japanese
      expect(languages).toContain('ko'); // Korean
      expect(languages).toContain('zh'); // Chinese (Simplified)
      expect(languages).toContain('zh-TW'); // Chinese (Traditional)
      expect(languages).toContain('hi'); // Hindi
      expect(languages).toContain('th'); // Thai
      expect(languages).toContain('vi'); // Vietnamese
      expect(languages).toContain('id'); // Indonesian
    });

    it('should include Middle Eastern and African languages', () => {
      const languages = provider.supportedLanguages;
      expect(languages).toContain('ar'); // Arabic
      expect(languages).toContain('he'); // Hebrew
      expect(languages).toContain('fa'); // Farsi (Persian)
      expect(languages).toContain('tr'); // Turkish
      expect(languages).toContain('ur'); // Urdu
      expect(languages).toContain('sw'); // Swahili
      expect(languages).toContain('af'); // Afrikaans
    });

    it('should include South Asian languages', () => {
      const languages = provider.supportedLanguages;
      expect(languages).toContain('hi'); // Hindi
      expect(languages).toContain('bn'); // Bengali
      expect(languages).toContain('pa'); // Punjabi
      expect(languages).toContain('gu'); // Gujarati
      expect(languages).toContain('ta'); // Tamil
      expect(languages).toContain('te'); // Telugu
      expect(languages).toContain('kn'); // Kannada
      expect(languages).toContain('ml'); // Malayalam
    });

    it('should include language variants', () => {
      const languages = provider.supportedLanguages;
      expect(languages).toContain('zh-TW'); // Chinese (Traditional)
      expect(languages).toContain('fr-CA'); // French (Canada)
      expect(languages).toContain('pt-PT'); // Portuguese (Portugal)
      expect(languages).toContain('es-MX'); // Spanish (Mexico)
      expect(languages).toContain('fa-AF'); // Dari
    });

    it('should have exactly 75 languages', () => {
      expect(provider.supportedLanguages.length).toBe(75);
    });
  });

  describe('Configuration', () => {
    it('should validate correct configuration with access keys', () => {
      const config: TranslationProviderConfig = {
        apiKey: 'test-access-key-id',
        apiSecret: 'test-secret-access-key',
        region: 'us-east-1',
      };

      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should validate correct configuration with default region', () => {
      const config: TranslationProviderConfig = {
        apiKey: 'test-access-key-id',
        apiSecret: 'test-secret-access-key',
      };

      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should reject configuration without apiKey (access key ID)', () => {
      const config: TranslationProviderConfig = {
        apiSecret: 'test-secret-access-key',
        region: 'us-east-1',
      };

      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject configuration without apiSecret (secret access key)', () => {
      const config: TranslationProviderConfig = {
        apiKey: 'test-access-key-id',
        region: 'us-east-1',
      };

      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should accept configuration and set defaults', () => {
      const config: TranslationProviderConfig = {
        apiKey: 'test-access-key-id',
        apiSecret: 'test-secret-access-key',
        region: 'us-west-2',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should throw error when configuring with invalid config', () => {
      const config: TranslationProviderConfig = {
        apiKey: 'test-access-key-id',
      };

      expect(() => provider.configure(config)).toThrow();
    });
  });

  describe('Health Check', () => {
    it('should return false when not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should check AWS Translate service availability', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping health check test - AWS credentials not configured
        return;
      }

      provider.configure({
        apiKey: process.env.AWS_ACCESS_KEY_ID,
        apiSecret: process.env.AWS_SECRET_ACCESS_KEY,
        region: process.env.AWS_REGION || 'us-east-1',
      });

      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });
  });

  describe('Translation', () => {
    beforeEach(() => {
      if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
        provider.configure({
          apiKey: process.env.AWS_ACCESS_KEY_ID,
          apiSecret: process.env.AWS_SECRET_ACCESS_KEY,
          region: process.env.AWS_REGION || 'us-east-1',
        });
      }
    });

    it('should translate text from English to Spanish', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping translation test - AWS credentials not configured
        return;
      }

      const request: TranslationRequest = {
        text: 'Hello, world!',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      };

      const response = await provider.translate(request);

      expect(response.translatedText).toBeTruthy();
      expect(response.translatedText.toLowerCase()).toContain('hola');
      expect(response.sourceLanguage).toBe('en');
      expect(response.targetLanguage).toBe('es');
    });

    it('should translate text from English to French', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping translation test - AWS credentials not configured
        return;
      }

      const request: TranslationRequest = {
        text: 'Good morning',
        sourceLanguage: 'en',
        targetLanguage: 'fr',
      };

      const response = await provider.translate(request);

      expect(response.translatedText).toBeTruthy();
      expect(response.translatedText.toLowerCase()).toContain('bonjour');
      expect(response.sourceLanguage).toBe('en');
      expect(response.targetLanguage).toBe('fr');
    });

    it('should translate text from English to German', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping translation test - AWS credentials not configured
        return;
      }

      const request: TranslationRequest = {
        text: 'Thank you',
        sourceLanguage: 'en',
        targetLanguage: 'de',
      };

      const response = await provider.translate(request);

      expect(response.translatedText).toBeTruthy();
      expect(response.translatedText.toLowerCase()).toContain('danke');
      expect(response.sourceLanguage).toBe('en');
      expect(response.targetLanguage).toBe('de');
    });

    it('should translate text from English to Japanese', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping translation test - AWS credentials not configured
        return;
      }

      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'ja',
      };

      const response = await provider.translate(request);

      expect(response.translatedText).toBeTruthy();
      expect(response.translatedText).toContain('こんにちは');
      expect(response.sourceLanguage).toBe('en');
      expect(response.targetLanguage).toBe('ja');
    });

    it('should translate text from English to Chinese (Simplified)', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping translation test - AWS credentials not configured
        return;
      }

      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'zh',
      };

      const response = await provider.translate(request);

      expect(response.translatedText).toBeTruthy();
      expect(response.sourceLanguage).toBe('en');
      expect(response.targetLanguage).toBe('zh');
    });

    it('should translate text from English to Arabic', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping translation test - AWS credentials not configured
        return;
      }

      const request: TranslationRequest = {
        text: 'Peace',
        sourceLanguage: 'en',
        targetLanguage: 'ar',
      };

      const response = await provider.translate(request);

      expect(response.translatedText).toBeTruthy();
      expect(response.sourceLanguage).toBe('en');
      expect(response.targetLanguage).toBe('ar');
    });

    it('should handle long text translation', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping translation test - AWS credentials not configured
        return;
      }

      const longText =
        'This is a longer text that needs to be translated. It contains multiple sentences. ' +
        'The purpose is to test how AWS Translate handles longer input texts. ' +
        'AWS Translate can handle up to 10,000 bytes of text in a single request.';

      const request: TranslationRequest = {
        text: longText,
        sourceLanguage: 'en',
        targetLanguage: 'es',
      };

      const response = await provider.translate(request);

      expect(response.translatedText).toBeTruthy();
      expect(response.translatedText.length).toBeGreaterThan(50);
      expect(response.sourceLanguage).toBe('en');
      expect(response.targetLanguage).toBe('es');
    });

    it('should throw error for unsupported language pair', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping translation test - AWS credentials not configured
        return;
      }

      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'xx' as SupportedLanguage, // Invalid language code for testing
      };

      await expect(provider.translate(request)).rejects.toThrow();
    });
  });

  describe('Auto Language Detection', () => {
    beforeEach(() => {
      if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
        provider.configure({
          apiKey: process.env.AWS_ACCESS_KEY_ID,
          apiSecret: process.env.AWS_SECRET_ACCESS_KEY,
          region: process.env.AWS_REGION || 'us-east-1',
        });
      }
    });

    it('should auto-detect source language when set to "auto"', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping auto-detection test - AWS credentials not configured
        return;
      }

      const request: TranslationRequest = {
        text: 'Bonjour le monde',
        sourceLanguage: 'auto',
        targetLanguage: 'en',
      };

      const response = await provider.translate(request);

      expect(response.translatedText).toBeTruthy();
      expect(response.translatedText.toLowerCase()).toContain('hello');
      expect(response.detectedSourceLanguage).toBe('fr');
      expect(response.targetLanguage).toBe('en');
    });

    it('should auto-detect Spanish text', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping auto-detection test - AWS credentials not configured
        return;
      }

      const request: TranslationRequest = {
        text: 'Hola, ¿cómo estás?',
        sourceLanguage: 'auto',
        targetLanguage: 'en',
      };

      const response = await provider.translate(request);

      expect(response.translatedText).toBeTruthy();
      expect(response.detectedSourceLanguage).toBe('es');
      expect(response.targetLanguage).toBe('en');
    });

    it('should auto-detect German text', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping auto-detection test - AWS credentials not configured
        return;
      }

      const request: TranslationRequest = {
        text: 'Guten Morgen, wie geht es Ihnen?',
        sourceLanguage: 'auto',
        targetLanguage: 'en',
      };

      const response = await provider.translate(request);

      expect(response.translatedText).toBeTruthy();
      expect(response.detectedSourceLanguage).toBe('de');
      expect(response.targetLanguage).toBe('en');
    });
  });

  describe('Language Detection', () => {
    beforeEach(() => {
      if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
        provider.configure({
          apiKey: process.env.AWS_ACCESS_KEY_ID,
          apiSecret: process.env.AWS_SECRET_ACCESS_KEY,
          region: process.env.AWS_REGION || 'us-east-1',
        });
      }
    });

    it('should detect English language', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping language detection test - AWS credentials not configured
        return;
      }

      const language = await provider.detectLanguage('Hello, how are you?');
      expect(language).toBe('en');
    });

    it('should detect French language', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping language detection test - AWS credentials not configured
        return;
      }

      const language = await provider.detectLanguage('Bonjour, comment allez-vous?');
      expect(language).toBe('fr');
    });

    it('should detect Spanish language', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping language detection test - AWS credentials not configured
        return;
      }

      const language = await provider.detectLanguage('Hola, ¿cómo estás?');
      expect(language).toBe('es');
    });

    it('should detect German language', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping language detection test - AWS credentials not configured
        return;
      }

      const language = await provider.detectLanguage('Guten Morgen, wie geht es dir?');
      expect(language).toBe('de');
    });

    it('should detect Japanese language', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping language detection test - AWS credentials not configured
        return;
      }

      const language = await provider.detectLanguage('こんにちは、お元気ですか？');
      expect(language).toBe('ja');
    });
  });

  describe('Language Pairs', () => {
    it('should return supported language pairs', async () => {
      const pairs = await provider.getSupportedLanguagePairs();

      expect(pairs.length).toBeGreaterThan(0);
      expect(pairs.every((pair) => pair.supported)).toBe(true);
    });

    it('should include common language pairs', async () => {
      const pairs = await provider.getSupportedLanguagePairs();

      const enToEs = pairs.find((p) => p.source === 'en' && p.target === 'es');
      expect(enToEs).toBeDefined();
      expect(enToEs?.supported).toBe(true);

      const enToFr = pairs.find((p) => p.source === 'en' && p.target === 'fr');
      expect(enToFr).toBeDefined();
      expect(enToFr?.supported).toBe(true);

      const enToDe = pairs.find((p) => p.source === 'en' && p.target === 'de');
      expect(enToDe).toBeDefined();
      expect(enToDe?.supported).toBe(true);
    });

    it('should not include pairs from language to itself', async () => {
      const pairs = await provider.getSupportedLanguagePairs();

      const selfPairs = pairs.filter((p) => p.source === p.target);
      expect(selfPairs.length).toBe(0);
    });

    it('should have approximately N*(N-1) pairs where N is number of languages', async () => {
      const pairs = await provider.getSupportedLanguagePairs();
      const numLanguages = provider.supportedLanguages.length;
      const expectedPairs = numLanguages * (numLanguages - 1);

      expect(pairs.length).toBe(expectedPairs);
    });
  });

  describe('AWS-Specific Features', () => {
    describe('Formality Setting', () => {
      beforeEach(() => {
        if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
          provider.configure({
            apiKey: process.env.AWS_ACCESS_KEY_ID,
            apiSecret: process.env.AWS_SECRET_ACCESS_KEY,
            region: process.env.AWS_REGION || 'us-east-1',
          });
        }
      });

      it('should translate with formal tone', async () => {
        if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
          // Skipping formality test - AWS credentials not configured
          return;
        }

        const request: TranslationRequest = {
          text: 'How are you?',
          sourceLanguage: 'en',
          targetLanguage: 'de',
          formality: 'formal',
        };

        const response = await provider.translate(request);

        expect(response.translatedText).toBeTruthy();
        expect(response.appliedSettings?.formality).toBe('FORMAL');
      });

      it('should translate with informal tone', async () => {
        if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
          // Skipping formality test - AWS credentials not configured
          return;
        }

        const request: TranslationRequest = {
          text: 'How are you?',
          sourceLanguage: 'en',
          targetLanguage: 'de',
          formality: 'informal',
        };

        const response = await provider.translate(request);

        expect(response.translatedText).toBeTruthy();
        expect(response.appliedSettings?.formality).toBe('INFORMAL');
      });
    });

    describe('Brevity Setting', () => {
      beforeEach(() => {
        if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
          provider.configure({
            apiKey: process.env.AWS_ACCESS_KEY_ID,
            apiSecret: process.env.AWS_SECRET_ACCESS_KEY,
            region: process.env.AWS_REGION || 'us-east-1',
          });
        }
      });

      it('should translate with brevity enabled', async () => {
        if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
          // Skipping brevity test - AWS credentials not configured
          return;
        }

        const request: TranslationRequest = {
          text: 'I would like to know how you are doing today.',
          sourceLanguage: 'en',
          targetLanguage: 'es',
          brevity: true,
        };

        const response = await provider.translate(request);

        expect(response.translatedText).toBeTruthy();
        expect(response.appliedSettings?.brevity).toBe('ON');
      });

      it('should translate without brevity when not specified', async () => {
        if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
          // Skipping brevity test - AWS credentials not configured
          return;
        }

        const request: TranslationRequest = {
          text: 'I would like to know how you are doing today.',
          sourceLanguage: 'en',
          targetLanguage: 'es',
        };

        const response = await provider.translate(request);

        expect(response.translatedText).toBeTruthy();
        expect(response.appliedSettings?.brevity).toBeUndefined();
      });
    });

    describe('Profanity Masking', () => {
      beforeEach(() => {
        if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
          provider.configure({
            apiKey: process.env.AWS_ACCESS_KEY_ID,
            apiSecret: process.env.AWS_SECRET_ACCESS_KEY,
            region: process.env.AWS_REGION || 'us-east-1',
          });
        }
      });

      it('should mask profanity when enabled', async () => {
        if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
          // Skipping profanity test - AWS credentials not configured
          return;
        }

        const request: TranslationRequest = {
          text: 'This is a test text',
          sourceLanguage: 'en',
          targetLanguage: 'es',
          profanity: true,
        };

        const response = await provider.translate(request);

        expect(response.translatedText).toBeTruthy();
        expect(response.appliedSettings?.profanity).toBe('MASK');
      });

      it('should not mask profanity when not enabled', async () => {
        if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
          // Skipping profanity test - AWS credentials not configured
          return;
        }

        const request: TranslationRequest = {
          text: 'This is a test text',
          sourceLanguage: 'en',
          targetLanguage: 'es',
        };

        const response = await provider.translate(request);

        expect(response.translatedText).toBeTruthy();
        expect(response.appliedSettings?.profanity).toBeUndefined();
      });
    });

    describe('Custom Terminology', () => {
      beforeEach(() => {
        if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
          provider.configure({
            apiKey: process.env.AWS_ACCESS_KEY_ID,
            apiSecret: process.env.AWS_SECRET_ACCESS_KEY,
            region: process.env.AWS_REGION || 'us-east-1',
          });
        }
      });

      it('should accept custom terminology names', async () => {
        if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
          // Skipping custom terminology test - AWS credentials not configured
          return;
        }

        const request: TranslationRequest = {
          text: 'Hello world',
          sourceLanguage: 'en',
          targetLanguage: 'es',
          terminologyNames: ['test-terminology'],
        };

        // This test will fail if the terminology doesn't exist, which is expected
        // In a real scenario, you would need to create the terminology first
        await expect(provider.translate(request)).rejects.toThrow();
      });
    });

    describe('Combined Settings', () => {
      beforeEach(() => {
        if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
          provider.configure({
            apiKey: process.env.AWS_ACCESS_KEY_ID,
            apiSecret: process.env.AWS_SECRET_ACCESS_KEY,
            region: process.env.AWS_REGION || 'us-east-1',
          });
        }
      });

      it('should apply multiple settings together', async () => {
        if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
          // Skipping combined settings test - AWS credentials not configured
          return;
        }

        const request: TranslationRequest = {
          text: 'I would like to know how you are doing today.',
          sourceLanguage: 'en',
          targetLanguage: 'de',
          formality: 'formal',
          brevity: true,
          profanity: true,
        };

        const response = await provider.translate(request);

        expect(response.translatedText).toBeTruthy();
        expect(response.appliedSettings?.formality).toBe('FORMAL');
        expect(response.appliedSettings?.brevity).toBe('ON');
        expect(response.appliedSettings?.profanity).toBe('MASK');
      });
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
        provider.configure({
          apiKey: process.env.AWS_ACCESS_KEY_ID,
          apiSecret: process.env.AWS_SECRET_ACCESS_KEY,
          region: process.env.AWS_REGION || 'us-east-1',
        });
      }
    });

    it('should throw error when translating without configuration', async () => {
      const unconfiguredProvider = new AWSTranslateProvider();

      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      };

      await expect(unconfiguredProvider.translate(request)).rejects.toThrow();
    });

    it('should throw error for empty text', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping error handling test - AWS credentials not configured
        return;
      }

      const request: TranslationRequest = {
        text: '',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      };

      await expect(provider.translate(request)).rejects.toThrow();
    });

    it('should throw error for text exceeding size limit', async () => {
      if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
        // Skipping error handling test - AWS credentials not configured
        return;
      }

      // Generate text larger than 10,000 bytes
      const largeText = 'a'.repeat(10001);

      const request: TranslationRequest = {
        text: largeText,
        sourceLanguage: 'en',
        targetLanguage: 'es',
      };

      await expect(provider.translate(request)).rejects.toThrow();
    });

    it('should handle invalid region gracefully', () => {
      const config: TranslationProviderConfig = {
        apiKey: 'test-access-key-id',
        apiSecret: 'test-secret-access-key',
        region: 'invalid-region',
      };

      // Configuration should succeed, but actual API calls will fail
      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should throw error when detecting language without configuration', async () => {
      const unconfiguredProvider = new AWSTranslateProvider();

      await expect(unconfiguredProvider.detectLanguage('Hello')).rejects.toThrow();
    });
  });

  describe('Mocked Unit Tests', () => {
    let mockedProvider: AWSTranslateProvider;
    let mockSend: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      vi.clearAllMocks();
      mockedProvider = new AWSTranslateProvider();

      mockSend = vi.fn();
      vi.mocked(TranslateClient).mockImplementation(
        () =>
          ({
            send: mockSend,
          }) as unknown as InstanceType<typeof TranslateClient>
      );

      mockedProvider.configure({
        apiKey: 'mock-access-key-id',
        apiSecret: 'mock-secret-access-key',
        region: 'us-east-1',
      });
    });

    describe('Translation with Mocked AWS SDK', () => {
      it('should translate text successfully', async () => {
        mockSend.mockResolvedValueOnce({
          TranslatedText: 'Hola, mundo',
          SourceLanguageCode: 'en',
          TargetLanguageCode: 'es',
        });

        const response = await mockedProvider.translate({
          text: 'Hello, world',
          sourceLanguage: 'en',
          targetLanguage: 'es',
        });

        expect(response.translatedText).toBe('Hola, mundo');
        expect(response.sourceLanguage).toBe('en');
        expect(response.targetLanguage).toBe('es');
        expect(mockSend).toHaveBeenCalledTimes(1);
      });

      it('should handle auto language detection', async () => {
        mockSend.mockResolvedValueOnce({
          TranslatedText: 'Hello, world',
          SourceLanguageCode: 'fr',
          TargetLanguageCode: 'en',
        });

        const response = await mockedProvider.translate({
          text: 'Bonjour le monde',
          sourceLanguage: 'auto',
          targetLanguage: 'en',
        });

        expect(response.translatedText).toBe('Hello, world');
        expect(response.detectedSourceLanguage).toBe('fr');
        expect(mockSend).toHaveBeenCalledTimes(1);
      });

      it('should include formality settings in response', async () => {
        mockSend.mockResolvedValueOnce({
          TranslatedText: 'Wie geht es Ihnen?',
          SourceLanguageCode: 'en',
          TargetLanguageCode: 'de',
          AppliedSettings: {
            Formality: 'FORMAL',
          },
        });

        const response = await mockedProvider.translate({
          text: 'How are you?',
          sourceLanguage: 'en',
          targetLanguage: 'de',
          formality: 'formal',
        });

        expect(response.appliedSettings?.formality).toBe('FORMAL');
        expect(mockSend).toHaveBeenCalledTimes(1);
      });

      it('should include brevity settings in response', async () => {
        mockSend.mockResolvedValueOnce({
          TranslatedText: '¿Cómo estás?',
          SourceLanguageCode: 'en',
          TargetLanguageCode: 'es',
          AppliedSettings: {
            Brevity: 'ON',
          },
        });

        const response = await mockedProvider.translate({
          text: 'I would like to know how you are doing',
          sourceLanguage: 'en',
          targetLanguage: 'es',
          brevity: true,
        });

        expect(response.appliedSettings?.brevity).toBe('ON');
        expect(mockSend).toHaveBeenCalledTimes(1);
      });

      it('should include profanity settings in response', async () => {
        mockSend.mockResolvedValueOnce({
          TranslatedText: 'Este es un texto de prueba',
          SourceLanguageCode: 'en',
          TargetLanguageCode: 'es',
          AppliedSettings: {
            Profanity: 'MASK',
          },
        });

        const response = await mockedProvider.translate({
          text: 'This is a test text',
          sourceLanguage: 'en',
          targetLanguage: 'es',
          profanity: true,
        });

        expect(response.appliedSettings?.profanity).toBe('MASK');
        expect(mockSend).toHaveBeenCalledTimes(1);
      });

      it('should include applied terminologies in response', async () => {
        mockSend.mockResolvedValueOnce({
          TranslatedText: 'Texto traducido con terminología',
          SourceLanguageCode: 'en',
          TargetLanguageCode: 'es',
          AppliedTerminologies: [
            {
              Name: 'test-terminology',
              Terms: [
                {
                  SourceText: 'cloud',
                  TargetText: 'nube',
                },
              ],
            },
          ],
        });

        const response = await mockedProvider.translate({
          text: 'Cloud computing',
          sourceLanguage: 'en',
          targetLanguage: 'es',
          terminologyNames: ['test-terminology'],
        });

        expect(response.appliedTerminologies).toBeDefined();
        expect(response.appliedTerminologies![0].name).toBe('test-terminology');
        expect(response.appliedTerminologies![0].terms[0].sourceText).toBe('cloud');
        expect(mockSend).toHaveBeenCalledTimes(1);
      });

      it('should handle UnsupportedLanguagePairException', async () => {
        const error = new Error('Unsupported language pair');
        error.name = 'UnsupportedLanguagePairException';
        mockSend.mockRejectedValueOnce(error);

        await expect(
          mockedProvider.translate({
            text: 'Test',
            sourceLanguage: 'en',
            targetLanguage: 'xx' as SupportedLanguage,
          })
        ).rejects.toThrow('Unsupported language pair');
      });

      it('should handle DetectedLanguageLowConfidenceException', async () => {
        const error = new Error('Low confidence detection');
        error.name = 'DetectedLanguageLowConfidenceException';
        mockSend.mockRejectedValueOnce(error);

        await expect(
          mockedProvider.translate({
            text: 'ambiguous',
            sourceLanguage: 'auto',
            targetLanguage: 'en',
          })
        ).rejects.toThrow('Could not detect source language');
      });

      it('should handle TextSizeLimitExceededException', async () => {
        const error = new Error('Text size limit exceeded');
        error.name = 'TextSizeLimitExceededException';
        mockSend.mockRejectedValueOnce(error);

        await expect(
          mockedProvider.translate({
            text: 'a'.repeat(10001),
            sourceLanguage: 'en',
            targetLanguage: 'es',
          })
        ).rejects.toThrow('Text size exceeds AWS Translate limit');
      });

      it('should handle TooManyRequestsException', async () => {
        const error = new Error('Rate limit exceeded');
        error.name = 'TooManyRequestsException';
        mockSend.mockRejectedValueOnce(error);

        await expect(
          mockedProvider.translate({
            text: 'Test',
            sourceLanguage: 'en',
            targetLanguage: 'es',
          })
        ).rejects.toThrow('Rate limit exceeded');
      });

      it('should handle ResourceNotFoundException', async () => {
        const error = new Error('Resource not found');
        error.name = 'ResourceNotFoundException';
        mockSend.mockRejectedValueOnce(error);

        await expect(
          mockedProvider.translate({
            text: 'Test',
            sourceLanguage: 'en',
            targetLanguage: 'es',
            terminologyNames: ['nonexistent'],
          })
        ).rejects.toThrow('Resource not found');
      });

      it('should handle ServiceUnavailableException', async () => {
        const error = new Error('Service unavailable');
        error.name = 'ServiceUnavailableException';
        mockSend.mockRejectedValueOnce(error);

        await expect(
          mockedProvider.translate({
            text: 'Test',
            sourceLanguage: 'en',
            targetLanguage: 'es',
          })
        ).rejects.toThrow('AWS Translate service is temporarily unavailable');
      });

      it('should handle InternalServerException', async () => {
        const error = new Error('Internal server error');
        error.name = 'InternalServerException';
        mockSend.mockRejectedValueOnce(error);

        await expect(
          mockedProvider.translate({
            text: 'Test',
            sourceLanguage: 'en',
            targetLanguage: 'es',
          })
        ).rejects.toThrow('AWS Translate internal server error');
      });

      it('should handle InvalidRequestException', async () => {
        const error = new Error('Invalid request');
        error.name = 'InvalidRequestException';
        mockSend.mockRejectedValueOnce(error);

        await expect(
          mockedProvider.translate({
            text: 'Test',
            sourceLanguage: 'en',
            targetLanguage: 'es',
          })
        ).rejects.toThrow('Invalid translation request');
      });

      it('should handle generic errors', async () => {
        const error = new Error('Generic error');
        mockSend.mockRejectedValueOnce(error);

        await expect(
          mockedProvider.translate({
            text: 'Test',
            sourceLanguage: 'en',
            targetLanguage: 'es',
          })
        ).rejects.toThrow('Generic error');
      });
    });

    describe('Language Detection with Mocked AWS SDK', () => {
      it('should detect language successfully', async () => {
        mockSend.mockResolvedValueOnce({
          TranslatedText: 'Hello',
          SourceLanguageCode: 'fr',
          TargetLanguageCode: 'en',
        });

        const language = await mockedProvider.detectLanguage('Bonjour');

        expect(language).toBe('fr');
        expect(mockSend).toHaveBeenCalledTimes(1);
      });

      it('should throw error when language detection fails', async () => {
        mockSend.mockResolvedValueOnce({
          TranslatedText: 'Test',
          TargetLanguageCode: 'en',
        });

        await expect(mockedProvider.detectLanguage('Test')).rejects.toThrow(
          'Could not detect language'
        );
      });

      it('should handle DetectedLanguageLowConfidenceException during detection', async () => {
        const error = new Error('Low confidence');
        error.name = 'DetectedLanguageLowConfidenceException';
        mockSend.mockRejectedValueOnce(error);

        await expect(mockedProvider.detectLanguage('ambiguous')).rejects.toThrow(
          'Could not detect language with sufficient confidence'
        );
      });

      it('should handle generic errors during detection', async () => {
        const error = new Error('Detection failed');
        mockSend.mockRejectedValueOnce(error);

        await expect(mockedProvider.detectLanguage('Test')).rejects.toThrow('Detection failed');
      });

      it('should throw error for empty text in detection', async () => {
        await expect(mockedProvider.detectLanguage('')).rejects.toThrow('Text cannot be empty');
      });
    });

    describe('Health Check with Mocked AWS SDK', () => {
      it('should return true when service is available', async () => {
        mockSend.mockResolvedValueOnce({
          TranslatedText: 'prueba',
          SourceLanguageCode: 'en',
          TargetLanguageCode: 'es',
        });

        const isHealthy = await mockedProvider.healthCheck();

        expect(isHealthy).toBe(true);
        expect(mockSend).toHaveBeenCalledTimes(1);
      });

      it('should return false when service is unavailable', async () => {
        mockSend.mockRejectedValueOnce(new Error('Service unavailable'));

        const isHealthy = await mockedProvider.healthCheck();

        expect(isHealthy).toBe(false);
        expect(mockSend).toHaveBeenCalledTimes(1);
      });
    });

    describe('Edge Cases with Mocked AWS SDK', () => {
      it('should handle translation with all settings combined', async () => {
        mockSend.mockResolvedValueOnce({
          TranslatedText: 'Wie geht es Ihnen?',
          SourceLanguageCode: 'en',
          TargetLanguageCode: 'de',
          AppliedSettings: {
            Formality: 'FORMAL',
            Brevity: 'ON',
            Profanity: 'MASK',
          },
        });

        const response = await mockedProvider.translate({
          text: 'How are you doing?',
          sourceLanguage: 'en',
          targetLanguage: 'de',
          formality: 'formal',
          brevity: true,
          profanity: true,
        });

        expect(response.appliedSettings?.formality).toBe('FORMAL');
        expect(response.appliedSettings?.brevity).toBe('ON');
        expect(response.appliedSettings?.profanity).toBe('MASK');
      });

      it('should handle translation with informal formality', async () => {
        mockSend.mockResolvedValueOnce({
          TranslatedText: 'Wie geht es dir?',
          SourceLanguageCode: 'en',
          TargetLanguageCode: 'de',
          AppliedSettings: {
            Formality: 'INFORMAL',
          },
        });

        const response = await mockedProvider.translate({
          text: 'How are you?',
          sourceLanguage: 'en',
          targetLanguage: 'de',
          formality: 'informal',
        });

        expect(response.appliedSettings?.formality).toBe('INFORMAL');
      });

      it('should handle text size validation', async () => {
        const largeText = 'a'.repeat(10001);

        await expect(
          mockedProvider.translate({
            text: largeText,
            sourceLanguage: 'en',
            targetLanguage: 'es',
          })
        ).rejects.toThrow('Text size exceeds AWS Translate limit of 10,000 bytes');
      });

      it('should handle empty terminologies array', async () => {
        mockSend.mockResolvedValueOnce({
          TranslatedText: 'Hola',
          SourceLanguageCode: 'en',
          TargetLanguageCode: 'es',
          AppliedTerminologies: [],
        });

        const response = await mockedProvider.translate({
          text: 'Hello',
          sourceLanguage: 'en',
          targetLanguage: 'es',
        });

        expect(response.translatedText).toBe('Hola');
      });
    });
  });
});
