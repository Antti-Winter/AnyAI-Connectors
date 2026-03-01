import { describe, it, expect, beforeEach } from 'vitest';
import { StableCodeCapabilities } from '../src/StableCodeCapabilities.js';
import { registry } from '@anyai/core';

describe('StableCodeCapabilities auto-registration', () => {
  it('should auto-register when index is imported', async () => {
    if (registry.has('codegen', 'StableCode')) registry.unregister('codegen', 'StableCode');
    await import('../src/index.js');
    expect(registry.has('codegen', 'StableCode')).toBe(true);
  });
  it('should not double-register', async () => {
    if (!registry.has('codegen', 'StableCode')) {
      registry.register('codegen', new StableCodeCapabilities());
    }
    await import('../src/index.js');
    expect(registry.has('codegen', 'StableCode')).toBe(true);
  });
});

describe('StableCodeCapabilities', () => {
  let capabilities: StableCodeCapabilities;
  beforeEach(() => {
    capabilities = new StableCodeCapabilities();
  });

  describe('basic properties', () => {
    it('should create instance', () => {
      expect(capabilities).toBeDefined();
    });
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('StableCode');
    });
    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
    it('should load manifest', () => {
      expect(capabilities.getManifest().provider.name).toBe('StableCode');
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
    it('should have stable-code-3b', () => {
      const m = capabilities.getModels().models.find((x) => x.id === 'stabilityai/stable-code-3b');
      expect(m).toBeDefined();
      expect(m!.contextWindow).toBe(16384);
    });
    it('should have training cutoff', () => {
      for (const m of capabilities.getModels().models) expect(m.trainingDataCutoff).toBeDefined();
    });
  });

  describe('getPricing', () => {
    it('should be free', () => {
      const p = capabilities.getPricing();
      expect(p.models['stabilityai/stable-code-3b'].input).toBe(0);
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
    it('should support edge deployment', () => {
      expect(capabilities.getFeatures()['edgeDeployment']?.supported).toBe(true);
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
      expect(capabilities.getAIReadableDescription()).toContain('StableCode');
    });
    it('should support fi', () => {
      expect(capabilities.getAIReadableDescription('fi')).toContain('StableCode');
    });
    it('should support sv', () => {
      expect(capabilities.getAIReadableDescription('sv')).toContain('StableCode');
    });
    it('should fallback for unknown', () => {
      expect(capabilities.getAIReadableDescription('xx')).toContain('StableCode');
    });
  });

  describe('compareTo', () => {
    it('should compare with self', () => {
      const c = capabilities.compareTo(new StableCodeCapabilities());
      expect(c.similar.length).toBeGreaterThan(0);
    });
  });

  describe('checkDeprecationStatus', () => {
    it('should return status', () => {
      const s = capabilities.checkDeprecationStatus();
      expect(typeof s.hasDeprecated).toBe('boolean');
    });
  });

  describe('estimateCost', () => {
    it('should return 0 for free model', () => {
      expect(capabilities.estimateCost('stabilityai/stable-code-3b', 1000, 500)).toBe(0);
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
    it('should return code-generation', () => {
      expect(capabilities.getRecommendedSettings('code-generation').model).toContain('stable-code');
    });
    it('should return default for unknown', () => {
      expect(capabilities.getRecommendedSettings('unknown').model).toBeDefined();
    });
  });
});
