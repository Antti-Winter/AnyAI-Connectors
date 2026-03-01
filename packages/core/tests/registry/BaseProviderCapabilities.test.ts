/**
 * Tests for BaseProviderCapabilities
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { BaseProviderCapabilities } from '../../src/registry/BaseProviderCapabilities.js';
import type {
  CapabilitiesManifest,
  ModelsData,
  PricingData,
  FeaturesData,
} from '../../src/registry/BaseProviderCapabilities.js';
import { mkdirSync, writeFileSync, rmSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

// Test implementation of BaseProviderCapabilities
class TestProviderCapabilities extends BaseProviderCapabilities {
  constructor(capabilitiesPath: string, supportedLanguages: string[] = ['en']) {
    super(capabilitiesPath, supportedLanguages);
  }
}

describe('BaseProviderCapabilities', () => {
  let tempDir: string;
  let capabilities: TestProviderCapabilities;

  const mockManifest: CapabilitiesManifest = {
    provider: {
      name: 'Test Provider',
      version: '1.0.0',
      apiVersion: '2023-01-01',
    },
    modalities: ['text', 'image'],
    supportedLanguages: ['en', 'fi'],
    metadata: {
      lastManualUpdate: '2025-01-01T00:00:00Z',
      autoUpdateEnabled: true,
      homepage: 'https://test.com',
      documentation: 'https://docs.test.com',
    },
  };

  const mockModels: ModelsData = {
    lastUpdated: '2025-01-01T00:00:00Z',
    source: 'test-api',
    models: [
      {
        id: 'test-model-1',
        name: 'Test Model 1',
        description: 'A test model',
        contextWindow: 100000,
        maxOutputTokens: 4096,
        supportedModalities: ['text'],
        pricing: {
          currency: 'USD',
          inputTokenPrice: 1.0,
          outputTokenPrice: 3.0,
          unit: '1M tokens',
        },
      },
    ],
  };

  const mockPricing: PricingData = {
    currency: 'USD',
    unit: '1M tokens',
    models: {
      'test-model-1': {
        input: 1.0,
        output: 3.0,
        description: 'Test model pricing',
      },
    },
  };

  const mockFeatures: FeaturesData = {
    streaming: {
      supported: true,
      description: 'Real-time streaming',
    },
    toolUse: {
      supported: false,
      description: 'Function calling',
    },
  };

  const mockI18nEn = {
    provider: {
      name: 'Test Provider',
      description: 'A test provider for testing',
    },
    models: {
      'test-model-1': {
        name: 'Test Model 1',
        description: 'First test model',
      },
    },
  };

  const mockI18nFi = {
    provider: {
      name: 'Testipalvelu',
      description: 'Testipalvelu testausta varten',
    },
    models: {
      'test-model-1': {
        name: 'Testimalli 1',
        description: 'Ensimmäinen testimalli',
      },
    },
  };

  beforeEach(() => {
    // Create temporary directory for test capabilities
    tempDir = join(tmpdir(), `test-capabilities-${Date.now()}`);
    mkdirSync(tempDir, { recursive: true });
    mkdirSync(join(tempDir, 'i18n'), { recursive: true });

    // Write test JSON files
    writeFileSync(join(tempDir, 'manifest.json'), JSON.stringify(mockManifest, null, 2));
    writeFileSync(join(tempDir, 'models.json'), JSON.stringify(mockModels, null, 2));
    writeFileSync(join(tempDir, 'pricing.json'), JSON.stringify(mockPricing, null, 2));
    writeFileSync(join(tempDir, 'features.json'), JSON.stringify(mockFeatures, null, 2));
    writeFileSync(join(tempDir, 'i18n', 'en.json'), JSON.stringify(mockI18nEn, null, 2));
    writeFileSync(join(tempDir, 'i18n', 'fi.json'), JSON.stringify(mockI18nFi, null, 2));

    // Create capabilities instance
    capabilities = new TestProviderCapabilities(tempDir, ['en', 'fi']);
  });

  afterEach(() => {
    // Clean up temporary directory
    rmSync(tempDir, { recursive: true, force: true });
  });

  describe('Constructor', () => {
    it('should load manifest correctly', () => {
      expect(capabilities.providerName).toBe('Test Provider');
      expect(capabilities.providerVersion).toBe('1.0.0');
    });

    it('should load i18n translations for all supported languages', () => {
      const descEn = capabilities.resolveI18nKey('provider.description', 'en');
      const descFi = capabilities.resolveI18nKey('provider.description', 'fi');

      expect(descEn).toBe('A test provider for testing');
      expect(descFi).toBe('Testipalvelu testausta varten');
    });

    it('should return default language when language not found', () => {
      const desc = capabilities.resolveI18nKey('provider.description', 'de');
      expect(desc).toBe('A test provider for testing'); // Falls back to 'en'
    });
  });

  describe('getManifest', () => {
    it('should return the loaded manifest', () => {
      const manifest = capabilities.getManifest();
      expect(manifest.provider.name).toBe('Test Provider');
      expect(manifest.provider.version).toBe('1.0.0');
      expect(manifest.modalities).toContain('text');
      expect(manifest.modalities).toContain('image');
    });
  });

  describe('getModels', () => {
    it('should return the loaded models data', () => {
      const models = capabilities.getModels();
      expect(models.models).toHaveLength(1);
      expect(models.models[0]?.id).toBe('test-model-1');
      expect(models.models[0]?.contextWindow).toBe(100000);
    });
  });

  describe('getPricing', () => {
    it('should return the loaded pricing data', () => {
      const pricing = capabilities.getPricing();
      expect(pricing.currency).toBe('USD');
      expect(pricing.models['test-model-1']?.input).toBe(1.0);
      expect(pricing.models['test-model-1']?.output).toBe(3.0);
    });
  });

  describe('getFeatures', () => {
    it('should return the loaded features data', () => {
      const features = capabilities.getFeatures();
      expect(features.streaming?.supported).toBe(true);
      expect(features.toolUse?.supported).toBe(false);
    });
  });

  describe('getSupportedLanguages', () => {
    it('should return the list of supported languages', () => {
      const languages = capabilities.getSupportedLanguages();
      expect(languages).toEqual(['en', 'fi']);
    });
  });

  describe('hasFeature', () => {
    it('should return true for supported features', () => {
      expect(capabilities.hasFeature('streaming')).toBe(true);
    });

    it('should return false for unsupported features', () => {
      expect(capabilities.hasFeature('toolUse')).toBe(false);
    });

    it('should return false for non-existent features', () => {
      expect(capabilities.hasFeature('nonExistent')).toBe(false);
    });
  });

  describe('getModel', () => {
    it('should return model by ID', () => {
      const model = capabilities.getModel('test-model-1');
      expect(model).toBeDefined();
      expect(model?.name).toBe('Test Model 1');
      expect(model?.contextWindow).toBe(100000);
    });

    it('should return undefined for non-existent model', () => {
      const model = capabilities.getModel('non-existent-model');
      expect(model).toBeUndefined();
    });
  });

  describe('resolveI18nKey', () => {
    it('should resolve nested keys with dot notation', () => {
      const name = capabilities.resolveI18nKey('models.test-model-1.name', 'en');
      expect(name).toBe('Test Model 1');
    });

    it('should resolve keys in different languages', () => {
      const nameEn = capabilities.resolveI18nKey('models.test-model-1.name', 'en');
      const nameFi = capabilities.resolveI18nKey('models.test-model-1.name', 'fi');

      expect(nameEn).toBe('Test Model 1');
      expect(nameFi).toBe('Testimalli 1');
    });

    it('should return the key itself when translation not found', () => {
      const result = capabilities.resolveI18nKey('non.existent.key', 'en');
      expect(result).toBe('non.existent.key');
    });

    it('should handle deep nested keys', () => {
      const desc = capabilities.resolveI18nKey('provider.description', 'fi');
      expect(desc).toBe('Testipalvelu testausta varten');
    });
  });
});
