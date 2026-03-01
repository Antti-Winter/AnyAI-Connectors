/**
 * GoogleTranslateCapabilities Tests
 * Tests the Google Translate capabilities implementation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { GoogleTranslateCapabilities } from '../src/GoogleTranslateCapabilities.js';

describe('GoogleTranslateCapabilities', () => {
  let capabilities: GoogleTranslateCapabilities;

  beforeEach(() => {
    capabilities = new GoogleTranslateCapabilities();
  });

  describe('Initialization', () => {
    it('should create instance successfully', () => {
      expect(capabilities).toBeInstanceOf(GoogleTranslateCapabilities);
    });
  });

  describe('Manifest', () => {
    it('should have correct provider name', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.name).toBe('Google Translate');
    });

    it('should have correct version', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.version).toBe('1.0.0');
    });

    it('should have 132 languages', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.languageCount).toBe(132);
      expect(manifest.supportedLanguages.length).toBe(132);
    });

    it('should include translation modality', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.modalities).toContain('translation');
    });
  });

  describe('Models', () => {
    it('should have google-translate-v2 model', () => {
      const model = capabilities.getModel('google-translate-v2');
      expect(model).toBeDefined();
      expect(model.id).toBe('google-translate-v2');
    });

    it('should have NMT capabilities', () => {
      const model = capabilities.getModel('google-translate-v2');
      expect(model.capabilities).toBeDefined();
      expect(model.capabilities.neuralMachineTranslation).toBe(true);
    });
  });

  describe('Pricing', () => {
    it('should have free plan with 500K chars/month', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.plans).toBeDefined();
      // @ts-expect-error - accessing free plan
      expect(pricing.plans.free.charactersPerMonth).toBe(500000);
    });

    it('should have standard plan at $20/M chars', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.models['google-translate-v2'].input).toBe(20.0);
    });

    it('should estimate cost correctly', () => {
      const cost = capabilities.estimateCost('google-translate-v2', 1000000);
      expect(cost).toBe(20.0); // $20 for 1M characters
    });
  });

  describe('Features', () => {
    it('should support translation', () => {
      const features = capabilities.getFeatures();
      expect(features['translation'].supported).toBe(true);
      expect(features['translation'].languages).toBe(132);
    });

    it('should support language detection', () => {
      const features = capabilities.getFeatures();
      expect(features['languageDetection'].supported).toBe(true);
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
      expect(desc).toContain('Google Translate');
      expect(desc).toContain('132 languages');
      expect(desc).toContain('Neural Machine Translation');
    });

    it('should generate Finnish description', () => {
      const desc = capabilities.getAIReadableDescription('fi');
      expect(desc).toContain('Google Translate');
    });

    it('should generate Swedish description', () => {
      const desc = capabilities.getAIReadableDescription('sv');
      expect(desc).toContain('Google Translate');
    });
  });

  describe('Model Recommendation', () => {
    it('should recommend google-translate-v2 for any use case', () => {
      const model = capabilities.getRecommendedModel({ languages: ['en', 'de'], budget: 'low' });
      expect(model).toBe('google-translate-v2');
    });
  });

  describe('Comparison', () => {
    it('should compare with another provider', () => {
      const otherCaps = new GoogleTranslateCapabilities();
      const comparison = capabilities.compareTo(otherCaps);

      expect(comparison.languageSupport).toBe('same');
      expect(comparison.pricing).toBe('same');
      expect(comparison.features).toContain('130+ language support');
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

    it('should not support same language pair', () => {
      const supported = capabilities.isLanguagePairSupported('en', 'en');
      expect(supported).toBe(false);
    });
  });

  describe('Free Plan Limits', () => {
    it('should be within limits for 100K chars', () => {
      const within = capabilities.isWithinFreePlanLimits(100000);
      expect(within).toBe(true);
    });

    it('should exceed limits for 1M chars', () => {
      const within = capabilities.isWithinFreePlanLimits(1000000);
      expect(within).toBe(false);
    });
  });
});
