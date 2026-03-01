import { describe, it, expect, beforeEach } from 'vitest';
import { PolyCoderCapabilities } from '../src/PolyCoderCapabilities.js';
import { registry } from '@anyai/core';

describe('PolyCoderCapabilities auto-registration', () => {
  it('should auto-register when index is imported', async () => {
    if (registry.has('codegen', 'PolyCoder')) registry.unregister('codegen', 'PolyCoder');
    await import('../src/index.js');
    expect(registry.has('codegen', 'PolyCoder')).toBe(true);
  });
  it('should not double-register', async () => {
    if (!registry.has('codegen', 'PolyCoder')) {
      registry.register('codegen', new PolyCoderCapabilities());
    }
    await import('../src/index.js');
    expect(registry.has('codegen', 'PolyCoder')).toBe(true);
  });
});

describe('PolyCoderCapabilities', () => {
  let capabilities: PolyCoderCapabilities;
  beforeEach(() => {
    capabilities = new PolyCoderCapabilities();
  });

  describe('basic properties', () => {
    it('should create instance', () => {
      expect(capabilities).toBeDefined();
    });
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('PolyCoder');
    });
    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
    it('should load manifest', () => {
      expect(capabilities.getManifest().provider.name).toBe('PolyCoder');
    });
    it('should load models', () => {
      expect(capabilities.getModels().models.length).toBe(1);
    });
    it('should load pricing', () => {
      expect(capabilities.getPricing().currency).toBe('USD');
    });
    it('should load features', () => {
      expect(capabilities.getFeatures()['codeCompletion']).toBeDefined();
    });
  });

  describe('getManifest', () => {
    it('should have correct metadata', () => {
      const m = capabilities.getManifest();
      expect(m.provider.apiVersion).toBe('v1');
    });
    it('should include modalities', () => {
      expect(capabilities.getManifest().modalities).toContain('code');
    });
    it('should include auth', () => {
      expect(capabilities.getManifest().authentication).toBeDefined();
    });
    it('should include rate limits', () => {
      expect(capabilities.getManifest().rateLimits).toBeDefined();
    });
  });

  describe('getModels', () => {
    it('should have polycoder-2.7b', () => {
      const m = capabilities.getModels().models.find((x) => x.id === 'NinedayWang/PolyCoder-2.7B');
      expect(m).toBeDefined();
      expect(m!.contextWindow).toBe(2048);
    });
    it('should have training cutoff', () => {
      for (const m of capabilities.getModels().models) expect(m.trainingDataCutoff).toBeDefined();
    });
  });

  describe('getPricing', () => {
    it('should be free', () => {
      const p = capabilities.getPricing();
      expect(p.models['NinedayWang/PolyCoder-2.7B'].input).toBe(0);
    });
    it('should have notes', () => {
      expect(capabilities.getPricing().notes!.length).toBeGreaterThan(0);
    });
  });

  describe('getFeatures', () => {
    it('should support completion', () => {
      expect(capabilities.getFeatures()['codeCompletion']?.supported).toBe(true);
    });
    it('should support local deployment', () => {
      expect(capabilities.getFeatures()['localDeployment']?.supported).toBe(true);
    });
    it('should support MIT license', () => {
      expect(capabilities.getFeatures()['mitLicense']?.supported).toBe(true);
    });
    it('should support containerizable', () => {
      expect(capabilities.getFeatures()['containerizable']?.supported).toBe(true);
    });
    it('should have context window', () => {
      expect(capabilities.getFeatures()['contextWindow']['contextWindow']).toBe(2048);
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return non-empty', () => {
      expect(capabilities.getAIReadableDescription().length).toBeGreaterThan(50);
    });
    it('should include provider name', () => {
      expect(capabilities.getAIReadableDescription()).toContain('PolyCoder');
    });
    it('should support fi', () => {
      expect(capabilities.getAIReadableDescription('fi')).toContain('PolyCoder');
    });
    it('should support sv', () => {
      expect(capabilities.getAIReadableDescription('sv')).toContain('PolyCoder');
    });
    it('should fallback for unknown', () => {
      expect(capabilities.getAIReadableDescription('xx')).toContain('PolyCoder');
    });
  });

  describe('compareTo', () => {
    it('should compare with self', () => {
      const c = capabilities.compareTo(new PolyCoderCapabilities());
      expect(c.similar.length).toBeGreaterThan(0);
    });
  });

  describe('checkDeprecationStatus', () => {
    it('should return status', () => {
      const s = capabilities.checkDeprecationStatus();
      expect(typeof s.hasDeprecated).toBe('boolean');
    });
    it('should detect old training data', () => {
      const s = capabilities.checkDeprecationStatus();
      // PolyCoder has 2022-06 cutoff which is >2 years old in 2026
      expect(s.hasDeprecated).toBe(true);
      expect(s.deprecatedModels).toContain('NinedayWang/PolyCoder-2.7B');
    });
  });

  describe('estimateCost', () => {
    it('should return 0 for free model', () => {
      expect(capabilities.estimateCost('NinedayWang/PolyCoder-2.7B', 1000, 500)).toBe(0);
    });
    it('should throw for unknown', () => {
      expect(() => capabilities.estimateCost('unknown', 1, 1)).toThrow();
    });
  });

  describe('getRecommendedSettings', () => {
    it('should return code-completion', () => {
      const s = capabilities.getRecommendedSettings('code-completion');
      expect(s.model).toBeDefined();
    });
    it('should return batch-processing', () => {
      expect(capabilities.getRecommendedSettings('batch-processing').model).toContain('PolyCoder');
    });
    it('should return default for unknown', () => {
      expect(capabilities.getRecommendedSettings('unknown').model).toBeDefined();
    });
  });
});
