import { describe, it, expect, beforeEach } from 'vitest';
import { StarCoderCapabilities } from '../src/StarCoderCapabilities.js';
import { registry } from '@anyai/core';

describe('StarCoderCapabilities auto-registration', () => {
  it('should auto-register when index is imported', async () => {
    if (registry.has('codegen', 'StarCoder')) registry.unregister('codegen', 'StarCoder');
    await import('../src/index.js');
    expect(registry.has('codegen', 'StarCoder')).toBe(true);
  });
  it('should not double-register', async () => {
    if (!registry.has('codegen', 'StarCoder')) {
      registry.register('codegen', new StarCoderCapabilities());
    }
    await import('../src/index.js');
    expect(registry.has('codegen', 'StarCoder')).toBe(true);
  });
});

describe('StarCoderCapabilities', () => {
  let capabilities: StarCoderCapabilities;
  beforeEach(() => {
    capabilities = new StarCoderCapabilities();
  });

  describe('basic properties', () => {
    it('should create instance', () => {
      expect(capabilities).toBeDefined();
    });
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('StarCoder');
    });
    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
    it('should load manifest', () => {
      expect(capabilities.getManifest().provider.name).toBe('StarCoder');
    });
    it('should load models', () => {
      expect(capabilities.getModels().models.length).toBe(4);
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
    it('should have starcoder2-15b', () => {
      const m = capabilities.getModels().models.find((x) => x.id === 'bigcode/starcoder2-15b');
      expect(m).toBeDefined();
      expect(m!.contextWindow).toBe(16384);
    });
    it('should have starcoder original', () => {
      const m = capabilities.getModels().models.find((x) => x.id === 'bigcode/starcoder');
      expect(m).toBeDefined();
      expect(m!.contextWindow).toBe(8192);
    });
    it('should have starcoder2-3b', () => {
      const m = capabilities.getModels().models.find((x) => x.id === 'bigcode/starcoder2-3b');
      expect(m).toBeDefined();
    });
    it('should have starcoder2-7b', () => {
      const m = capabilities.getModels().models.find((x) => x.id === 'bigcode/starcoder2-7b');
      expect(m).toBeDefined();
    });
    it('should have training cutoff', () => {
      for (const m of capabilities.getModels().models) expect(m.trainingDataCutoff).toBeDefined();
    });
  });

  describe('getPricing', () => {
    it('should be free for all models', () => {
      const p = capabilities.getPricing();
      expect(p.models['bigcode/starcoder2-15b'].input).toBe(0);
      expect(p.models['bigcode/starcoder'].input).toBe(0);
    });
    it('should have notes', () => {
      expect(capabilities.getPricing().notes!.length).toBeGreaterThan(0);
    });
  });

  describe('getFeatures', () => {
    it('should support completion', () => {
      expect(capabilities.getFeatures()['codeCompletion']?.supported).toBe(true);
    });
    it('should support FIM', () => {
      expect(capabilities.getFeatures()['fillInTheMiddle']?.supported).toBe(true);
    });
    it('should support multiple sizes', () => {
      expect(capabilities.getFeatures()['multipleModelSizes']?.supported).toBe(true);
    });
    it('should support GQA', () => {
      expect(capabilities.getFeatures()['groupedQueryAttention']?.supported).toBe(true);
    });
    it('should have context window', () => {
      expect(capabilities.getFeatures()['contextWindow']['contextWindow']).toBe(16384);
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return non-empty', () => {
      expect(capabilities.getAIReadableDescription().length).toBeGreaterThan(50);
    });
    it('should include provider name', () => {
      expect(capabilities.getAIReadableDescription()).toContain('StarCoder');
    });
    it('should support fi', () => {
      expect(capabilities.getAIReadableDescription('fi')).toContain('StarCoder');
    });
    it('should support sv', () => {
      expect(capabilities.getAIReadableDescription('sv')).toContain('StarCoder');
    });
    it('should fallback for unknown', () => {
      expect(capabilities.getAIReadableDescription('xx')).toContain('StarCoder');
    });
  });

  describe('compareTo', () => {
    it('should compare with self', () => {
      const c = capabilities.compareTo(new StarCoderCapabilities());
      expect(c.similar.length).toBeGreaterThan(0);
    });
  });

  describe('checkDeprecationStatus', () => {
    it('should return status', () => {
      const s = capabilities.checkDeprecationStatus();
      expect(typeof s.hasDeprecated).toBe('boolean');
    });
    it('should detect old models', () => {
      const s = capabilities.checkDeprecationStatus();
      // starcoder has 2023-05 cutoff which is >2 years old in 2026
      expect(s.deprecatedModels).toContain('bigcode/starcoder');
    });
  });

  describe('estimateCost', () => {
    it('should return 0 for free model', () => {
      expect(capabilities.estimateCost('bigcode/starcoder2-15b', 1000, 500)).toBe(0);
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
    it('should return edge-deployment', () => {
      expect(capabilities.getRecommendedSettings('edge-deployment').model).toContain(
        'starcoder2-3b'
      );
    });
    it('should return default for unknown', () => {
      expect(capabilities.getRecommendedSettings('unknown').model).toBeDefined();
    });
  });
});
