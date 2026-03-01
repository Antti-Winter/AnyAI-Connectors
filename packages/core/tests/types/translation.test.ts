/**
 * Tests for Translation types
 */

import { describe, it, expect } from 'vitest';
import type {
  ITranslationProvider,
  TranslationProviderConfig,
  TranslationRequest,
  TranslationResponse,
  LanguagePair,
} from '../../src/types/translation.js';
import type { SupportedLanguage } from '../../src/types/common.js';

describe('Translation Types', () => {
  describe('ITranslationProvider interface', () => {
    it('should enforce required properties', () => {
      const mockProvider: ITranslationProvider = {
        name: 'TestTranslationProvider',
        version: '1.0.0',
        supportedLanguages: ['en', 'fi', 'sv', 'ja'],
        configure: () => {},
        translate: async () => ({
          translatedText: 'Translated text',
          sourceLanguage: 'en',
          targetLanguage: 'fi',
        }),
        detectLanguage: async () => 'en',
        getSupportedLanguagePairs: async () => [{ source: 'en', target: 'fi', supported: true }],
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      expect(mockProvider.name).toBe('TestTranslationProvider');
      expect(mockProvider.version).toBe('1.0.0');
      expect(mockProvider.supportedLanguages).toHaveLength(4);
    });

    it('should support multiple languages', () => {
      const languages: SupportedLanguage[] = [
        'en',
        'fi',
        'sv',
        'de',
        'fr',
        'es',
        'it',
        'ja',
        'ko',
        'zh',
      ];

      expect(languages).toContain('en');
      expect(languages).toContain('fi');
      expect(languages).toContain('ja');
    });
  });

  describe('TranslationProviderConfig', () => {
    it('should extend AIProviderConfig with translation-specific options', () => {
      const config: TranslationProviderConfig = {
        apiKey: 'test-key',
        model: 'translation-v1',
        defaultSourceLanguage: 'en',
        defaultTargetLanguage: 'fi',
      };

      expect(config.apiKey).toBe('test-key');
      expect(config.model).toBe('translation-v1');
      expect(config.defaultSourceLanguage).toBe('en');
      expect(config.defaultTargetLanguage).toBe('fi');
    });

    it('should allow minimal config with just apiKey', () => {
      const minimalConfig: TranslationProviderConfig = {
        apiKey: 'test-key',
      };

      expect(minimalConfig.apiKey).toBe('test-key');
      expect(minimalConfig.model).toBeUndefined();
      expect(minimalConfig.defaultSourceLanguage).toBeUndefined();
    });
  });

  describe('TranslationRequest', () => {
    it('should require text, sourceLanguage, and targetLanguage', () => {
      const request: TranslationRequest = {
        text: 'Hello, world!',
        sourceLanguage: 'en',
        targetLanguage: 'fi',
      };

      expect(request.text).toBe('Hello, world!');
      expect(request.sourceLanguage).toBe('en');
      expect(request.targetLanguage).toBe('fi');
    });

    it('should support optional context field', () => {
      const request: TranslationRequest = {
        text: 'Bank',
        sourceLanguage: 'en',
        targetLanguage: 'fi',
        context: 'financial institution',
      };

      expect(request.context).toBe('financial institution');
    });

    it('should support formality levels', () => {
      const formalRequest: TranslationRequest = {
        text: 'How are you?',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        formality: 'formal',
      };

      const informalRequest: TranslationRequest = {
        text: 'How are you?',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        formality: 'informal',
      };

      expect(formalRequest.formality).toBe('formal');
      expect(informalRequest.formality).toBe('informal');
    });

    it('should support multi-paragraph text', () => {
      const request: TranslationRequest = {
        text: 'Paragraph one.\n\nParagraph two.\n\nParagraph three.',
        sourceLanguage: 'en',
        targetLanguage: 'fi',
      };

      expect(request.text).toContain('\n\n');
      expect(request.text.split('\n\n')).toHaveLength(3);
    });

    it('should support empty text edge case', () => {
      const request: TranslationRequest = {
        text: '',
        sourceLanguage: 'en',
        targetLanguage: 'fi',
      };

      expect(request.text).toBe('');
    });

    it('should support very long text', () => {
      const longText = 'This is a long text. '.repeat(100);
      const request: TranslationRequest = {
        text: longText,
        sourceLanguage: 'en',
        targetLanguage: 'fi',
      };

      expect(request.text.length).toBeGreaterThan(1000);
    });
  });

  describe('TranslationResponse', () => {
    it('should require translatedText, sourceLanguage, and targetLanguage', () => {
      const response: TranslationResponse = {
        translatedText: 'Hei, maailma!',
        sourceLanguage: 'en',
        targetLanguage: 'fi',
      };

      expect(response.translatedText).toBe('Hei, maailma!');
      expect(response.sourceLanguage).toBe('en');
      expect(response.targetLanguage).toBe('fi');
    });

    it('should support optional detectedSourceLanguage', () => {
      const response: TranslationResponse = {
        translatedText: 'Bonjour le monde!',
        sourceLanguage: 'en',
        targetLanguage: 'fr',
        detectedSourceLanguage: 'en',
      };

      expect(response.detectedSourceLanguage).toBe('en');
    });

    it('should support optional confidence score', () => {
      const response: TranslationResponse = {
        translatedText: 'Hola mundo!',
        sourceLanguage: 'en',
        targetLanguage: 'es',
        confidence: 0.95,
      };

      expect(response.confidence).toBe(0.95);
      expect(response.confidence).toBeGreaterThanOrEqual(0);
      expect(response.confidence).toBeLessThanOrEqual(1);
    });

    it('should support optional alternative translations', () => {
      const response: TranslationResponse = {
        translatedText: 'Hei, maailma!',
        sourceLanguage: 'en',
        targetLanguage: 'fi',
        alternatives: ['Terve, maailma!', 'Hei maailma!', 'Moi, maailma!'],
      };

      expect(response.alternatives).toHaveLength(3);
      expect(response.alternatives).toContain('Terve, maailma!');
    });

    it('should handle all optional fields together', () => {
      const response: TranslationResponse = {
        translatedText: 'こんにちは世界',
        sourceLanguage: 'en',
        targetLanguage: 'ja',
        detectedSourceLanguage: 'en',
        confidence: 0.98,
        alternatives: ['こんにちは、世界', 'ハロー・ワールド'],
      };

      expect(response.translatedText).toBe('こんにちは世界');
      expect(response.detectedSourceLanguage).toBe('en');
      expect(response.confidence).toBe(0.98);
      expect(response.alternatives).toHaveLength(2);
    });
  });

  describe('LanguagePair', () => {
    it('should require source, target, and supported fields', () => {
      const pair: LanguagePair = {
        source: 'en',
        target: 'fi',
        supported: true,
      };

      expect(pair.source).toBe('en');
      expect(pair.target).toBe('fi');
      expect(pair.supported).toBe(true);
    });

    it('should support unsupported language pairs', () => {
      const unsupportedPair: LanguagePair = {
        source: 'en',
        target: 'xx',
        supported: false,
      };

      expect(unsupportedPair.supported).toBe(false);
    });

    it('should represent bidirectional pairs separately', () => {
      const enToFi: LanguagePair = {
        source: 'en',
        target: 'fi',
        supported: true,
      };

      const fiToEn: LanguagePair = {
        source: 'fi',
        target: 'en',
        supported: true,
      };

      expect(enToFi.source).toBe('en');
      expect(enToFi.target).toBe('fi');
      expect(fiToEn.source).toBe('fi');
      expect(fiToEn.target).toBe('en');
    });
  });

  describe('Type Guards and Validation', () => {
    it('should validate formality types', () => {
      type Formality = TranslationRequest['formality'];
      const validFormalities: Formality[] = ['formal', 'informal', undefined];

      validFormalities.forEach((formality) => {
        expect(['formal', 'informal', undefined]).toContain(formality);
      });
    });

    it('should validate confidence is between 0 and 1', () => {
      const responses: TranslationResponse[] = [
        {
          translatedText: 'test1',
          sourceLanguage: 'en',
          targetLanguage: 'fi',
          confidence: 0.0,
        },
        {
          translatedText: 'test2',
          sourceLanguage: 'en',
          targetLanguage: 'fi',
          confidence: 0.5,
        },
        {
          translatedText: 'test3',
          sourceLanguage: 'en',
          targetLanguage: 'fi',
          confidence: 1.0,
        },
      ];

      responses.forEach((response) => {
        if (response.confidence !== undefined) {
          expect(response.confidence).toBeGreaterThanOrEqual(0);
          expect(response.confidence).toBeLessThanOrEqual(1);
        }
      });
    });
  });

  describe('ITranslationProvider methods', () => {
    it('should validate configure method signature', () => {
      const mockProvider: ITranslationProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['en', 'fi'],
        configure: (config: TranslationProviderConfig) => {
          expect(config).toBeDefined();
          expect(config.apiKey).toBe('test-key');
        },
        translate: async () => ({
          translatedText: 'test',
          sourceLanguage: 'en',
          targetLanguage: 'fi',
        }),
        detectLanguage: async () => 'en',
        getSupportedLanguagePairs: async () => [],
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      mockProvider.configure({ apiKey: 'test-key' });
    });

    it('should validate translate returns Promise<TranslationResponse>', async () => {
      const mockProvider: ITranslationProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['en', 'fi'],
        configure: () => {},
        translate: async (request: TranslationRequest) => {
          expect(request.text).toBe('Hello');
          expect(request.sourceLanguage).toBe('en');
          expect(request.targetLanguage).toBe('fi');
          return {
            translatedText: 'Hei',
            sourceLanguage: 'en',
            targetLanguage: 'fi',
            confidence: 0.99,
          };
        },
        detectLanguage: async () => 'en',
        getSupportedLanguagePairs: async () => [],
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const response = await mockProvider.translate({
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'fi',
      });

      expect(response.translatedText).toBe('Hei');
      expect(response.confidence).toBe(0.99);
    });

    it('should validate detectLanguage returns Promise<SupportedLanguage>', async () => {
      const mockProvider: ITranslationProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['en', 'fi', 'sv'],
        configure: () => {},
        translate: async () => ({
          translatedText: 'test',
          sourceLanguage: 'en',
          targetLanguage: 'fi',
        }),
        detectLanguage: async (text: string) => {
          if (text.includes('Hello')) return 'en';
          if (text.includes('Hei')) return 'fi';
          if (text.includes('Hej')) return 'sv';
          return 'en';
        },
        getSupportedLanguagePairs: async () => [],
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      expect(await mockProvider.detectLanguage('Hello world')).toBe('en');
      expect(await mockProvider.detectLanguage('Hei maailma')).toBe('fi');
      expect(await mockProvider.detectLanguage('Hej världen')).toBe('sv');
    });

    it('should validate getSupportedLanguagePairs returns Promise<LanguagePair[]>', async () => {
      const mockProvider: ITranslationProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['en', 'fi', 'sv'],
        configure: () => {},
        translate: async () => ({
          translatedText: 'test',
          sourceLanguage: 'en',
          targetLanguage: 'fi',
        }),
        detectLanguage: async () => 'en',
        getSupportedLanguagePairs: async () => {
          return [
            { source: 'en', target: 'fi', supported: true },
            { source: 'en', target: 'sv', supported: true },
            { source: 'fi', target: 'en', supported: true },
            { source: 'fi', target: 'sv', supported: true },
            { source: 'sv', target: 'en', supported: true },
            { source: 'sv', target: 'fi', supported: true },
          ];
        },
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const pairs = await mockProvider.getSupportedLanguagePairs();
      expect(pairs).toHaveLength(6);
      expect(pairs[0]?.source).toBe('en');
      expect(pairs[0]?.target).toBe('fi');
      expect(pairs[0]?.supported).toBe(true);
    });

    it('should validate validateConfig returns boolean', () => {
      const mockProvider: ITranslationProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['en', 'fi'],
        configure: () => {},
        translate: async () => ({
          translatedText: 'test',
          sourceLanguage: 'en',
          targetLanguage: 'fi',
        }),
        detectLanguage: async () => 'en',
        getSupportedLanguagePairs: async () => [],
        validateConfig: (config: TranslationProviderConfig) => {
          return config.apiKey !== undefined && config.apiKey.length > 0;
        },
        healthCheck: async () => true,
      };

      expect(mockProvider.validateConfig({ apiKey: 'valid-key' })).toBe(true);
      expect(mockProvider.validateConfig({ apiKey: '' })).toBe(false);
    });

    it('should validate healthCheck returns Promise<boolean>', async () => {
      const mockProvider: ITranslationProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['en', 'fi'],
        configure: () => {},
        translate: async () => ({
          translatedText: 'test',
          sourceLanguage: 'en',
          targetLanguage: 'fi',
        }),
        detectLanguage: async () => 'en',
        getSupportedLanguagePairs: async () => [],
        validateConfig: () => true,
        healthCheck: async () => {
          // Simulate health check
          return true;
        },
      };

      const isHealthy = await mockProvider.healthCheck();
      expect(isHealthy).toBe(true);
    });
  });

  describe('Real-world scenarios', () => {
    it('should handle simple English to Finnish translation', async () => {
      const request: TranslationRequest = {
        text: 'Hello, how are you?',
        sourceLanguage: 'en',
        targetLanguage: 'fi',
      };

      expect(request.text).toBe('Hello, how are you?');
      expect(request.sourceLanguage).toBe('en');
      expect(request.targetLanguage).toBe('fi');
    });

    it('should handle formal translation with context', () => {
      const request: TranslationRequest = {
        text: 'I would like to open an account',
        sourceLanguage: 'en',
        targetLanguage: 'de',
        context: 'banking',
        formality: 'formal',
      };

      expect(request.context).toBe('banking');
      expect(request.formality).toBe('formal');
    });

    it('should handle technical documentation translation', () => {
      const request: TranslationRequest = {
        text:
          'The API returns a JSON response with the following structure:\n\n' +
          '```json\n' +
          '{ "status": "success", "data": {...} }\n' +
          '```',
        sourceLanguage: 'en',
        targetLanguage: 'ja',
        context: 'technical documentation',
      };

      expect(request.text).toContain('```json');
      expect(request.context).toBe('technical documentation');
    });

    it('should handle response with high confidence and alternatives', () => {
      const response: TranslationResponse = {
        translatedText: 'こんにちは、お元気ですか？',
        sourceLanguage: 'en',
        targetLanguage: 'ja',
        detectedSourceLanguage: 'en',
        confidence: 0.96,
        alternatives: ['こんにちは。元気ですか？', 'やあ、調子はどう？'],
      };

      expect(response.confidence).toBeGreaterThan(0.9);
      expect(response.alternatives).toHaveLength(2);
    });

    it('should handle language detection scenario', async () => {
      const texts = [
        { text: 'Hello world', expected: 'en' },
        { text: 'Hei maailma', expected: 'fi' },
        { text: 'Bonjour le monde', expected: 'fr' },
      ];

      // Mock detection logic
      const detectLanguage = async (text: string): Promise<SupportedLanguage> => {
        if (text.includes('Hello')) return 'en';
        if (text.includes('Hei')) return 'fi';
        if (text.includes('Bonjour')) return 'fr';
        return 'en';
      };

      for (const { text, expected } of texts) {
        const detected = await detectLanguage(text);
        expect(detected).toBe(expected);
      }
    });

    it('should handle special characters and emojis', () => {
      const request: TranslationRequest = {
        text: 'Hello! 👋 How are you? 😊 Cost: $100.50 (50% off)',
        sourceLanguage: 'en',
        targetLanguage: 'fi',
      };

      expect(request.text).toContain('👋');
      expect(request.text).toContain('😊');
      expect(request.text).toContain('$');
      expect(request.text).toContain('%');
    });
  });
});
