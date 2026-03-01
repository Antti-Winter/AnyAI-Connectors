/**
 * MicrosoftTranslatorCapabilities Tests
 * Tests the Microsoft Translator capabilities implementation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { MicrosoftTranslatorCapabilities } from '../src/MicrosoftTranslatorCapabilities.js';

describe('MicrosoftTranslatorCapabilities', () => {
  let capabilities: MicrosoftTranslatorCapabilities;

  beforeEach(() => {
    capabilities = new MicrosoftTranslatorCapabilities();
  });

  describe('Initialization', () => {
    it('should create instance successfully', () => {
      expect(capabilities).toBeInstanceOf(MicrosoftTranslatorCapabilities);
    });
  });

  describe('Manifest', () => {
    it('should have correct provider name', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.name).toBe('Microsoft Translator');
    });

    it('should have correct version', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.version).toBe('1.0.0');
    });

    it('should have 135 languages', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.languageCount).toBe(135);
      expect(manifest.supportedLanguages.length).toBe(135);
    });

    it('should include translation modality', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.modalities).toContain('translation');
    });
  });

  describe('Models', () => {
    it('should have microsoft-translator-v3 model', () => {
      const model = capabilities.getModel('microsoft-translator-v3');
      expect(model).toBeDefined();
      expect(model.id).toBe('microsoft-translator-v3');
    });

    it('should have NMT capabilities', () => {
      const model = capabilities.getModel('microsoft-translator-v3');
      expect(model.capabilities).toBeDefined();
      expect(model.capabilities.neuralMachineTranslation).toBe(true);
    });

    it('should support custom translation', () => {
      const model = capabilities.getModel('microsoft-translator-v3');
      expect(model.capabilities.customTranslation).toBe(true);
    });
  });

  describe('Pricing', () => {
    it('should have free plan with 2M chars/month', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.plans).toBeDefined();
      // @ts-expect-error - accessing free plan
      expect(pricing.plans.free.charactersPerMonth).toBe(2000000);
    });

    it('should have standard plan at $10/M chars', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.models['microsoft-translator-v3'].input).toBe(10.0);
    });

    it('should estimate cost correctly', () => {
      const cost = capabilities.estimateCost('microsoft-translator-v3', 1000000);
      expect(cost).toBe(10.0); // $10 for 1M characters
    });

    it('should estimate cost for 5M characters', () => {
      const cost = capabilities.estimateCost('microsoft-translator-v3', 5000000);
      expect(cost).toBeCloseTo(50.0, 2); // $50 for 5M characters
    });
  });

  describe('Features', () => {
    it('should support translation', () => {
      const features = capabilities.getFeatures();
      expect(features['translation'].supported).toBe(true);
      expect(features['translation'].languages).toBe(135);
    });

    it('should support language detection', () => {
      const features = capabilities.getFeatures();
      expect(features['languageDetection'].supported).toBe(true);
    });

    it('should support glossary', () => {
      const features = capabilities.getFeatures();
      expect(features['glossary'].supported).toBe(true);
    });

    it('should not support formality', () => {
      const features = capabilities.getFeatures();
      expect(features['formality'].supported).toBe(false);
    });

    it('should not support context awareness', () => {
      const features = capabilities.getFeatures();
      expect(features['contextAwareness'].supported).toBe(false);
    });
  });

  describe('AI-Readable Description', () => {
    it('should generate English description', () => {
      const desc = capabilities.getAIReadableDescription('en');
      expect(desc).toContain('Microsoft Translator');
      expect(desc).toContain('135 languages');
      expect(desc).toContain('Neural Machine Translation');
    });

    it('should generate Finnish description', () => {
      const desc = capabilities.getAIReadableDescription('fi');
      expect(desc).toContain('Microsoft Translator');
    });

    it('should generate Swedish description', () => {
      const desc = capabilities.getAIReadableDescription('sv');
      expect(desc).toContain('Microsoft Translator');
    });
  });

  describe('Model Recommendation', () => {
    it('should recommend microsoft-translator-v3 for any use case', () => {
      const model = capabilities.getRecommendedModel({ languages: ['en', 'de'], budget: 'low' });
      expect(model).toBe('microsoft-translator-v3');
    });

    it('should recommend microsoft-translator-v3 for high budget', () => {
      const model = capabilities.getRecommendedModel({ languages: ['en', 'de'], budget: 'high' });
      expect(model).toBe('microsoft-translator-v3');
    });
  });

  describe('Comparison', () => {
    it('should compare with another provider', () => {
      const otherCaps = new MicrosoftTranslatorCapabilities();
      const comparison = capabilities.compareTo(otherCaps);

      expect(comparison.languageSupport).toBe('same');
      expect(comparison.pricing).toBe('same');
      expect(comparison.features).toContain('113+ language support');
    });
  });

  describe('Deprecation', () => {
    it('should not be deprecated', () => {
      const status = capabilities.checkDeprecationStatus();
      expect(status.isDeprecated).toBe(false);
    });
  });

  describe('Language Pair Support', () => {
    it('should support en-de pair', () => {
      const supported = capabilities.isLanguagePairSupported('en', 'de');
      expect(supported).toBe(true);
    });

    it('should support ja-en pair', () => {
      const supported = capabilities.isLanguagePairSupported('ja', 'en');
      expect(supported).toBe(true);
    });

    it('should not support same language pair', () => {
      const supported = capabilities.isLanguagePairSupported('en', 'en');
      expect(supported).toBe(false);
    });

    it('should not support unsupported language pair', () => {
      const supported = capabilities.isLanguagePairSupported('xyz', 'abc');
      expect(supported).toBe(false);
    });
  });

  describe('Free Plan Limits', () => {
    it('should be within limits for 100K chars', () => {
      const within = capabilities.isWithinFreePlanLimits(100000);
      expect(within).toBe(true);
    });

    it('should be within limits for 1M chars', () => {
      const within = capabilities.isWithinFreePlanLimits(1000000);
      expect(within).toBe(true);
    });

    it('should exceed limits for 3M chars', () => {
      const within = capabilities.isWithinFreePlanLimits(3000000);
      expect(within).toBe(false);
    });
  });
});
