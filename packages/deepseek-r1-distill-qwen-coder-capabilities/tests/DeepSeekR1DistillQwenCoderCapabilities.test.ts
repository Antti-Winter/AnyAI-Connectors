import { describe, it, expect, beforeEach } from 'vitest';
import { DeepSeekR1DistillQwenCoderCapabilities } from '../src/DeepSeekR1DistillQwenCoderCapabilities.js';
import { registry } from '@anyai/core';

describe('DeepSeekR1DistillQwenCoderCapabilities auto-registration', () => {
  it('should auto-register when index is imported', async () => {
    if (registry.has('codegen', 'DeepSeekR1DistillQwenCoder'))
      registry.unregister('codegen', 'DeepSeekR1DistillQwenCoder');
    await import('../src/index.js');
    expect(registry.has('codegen', 'DeepSeekR1DistillQwenCoder')).toBe(true);
  });
  it('should not double-register', async () => {
    if (!registry.has('codegen', 'DeepSeekR1DistillQwenCoder')) {
      registry.register('codegen', new DeepSeekR1DistillQwenCoderCapabilities());
    }
    await import('../src/index.js');
    expect(registry.has('codegen', 'DeepSeekR1DistillQwenCoder')).toBe(true);
  });
});

describe('DeepSeekR1DistillQwenCoderCapabilities', () => {
  let capabilities: DeepSeekR1DistillQwenCoderCapabilities;
  beforeEach(() => {
    capabilities = new DeepSeekR1DistillQwenCoderCapabilities();
  });

  describe('basic properties', () => {
    it('should create instance', () => {
      expect(capabilities).toBeDefined();
    });
    it('should have correct provider name', () => {
      expect(capabilities.providerName).toBe('DeepSeekR1DistillQwenCoder');
    });
    it('should have correct version', () => {
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
    it('should load manifest', () => {
      expect(capabilities.getManifest().provider.name).toBe('DeepSeekR1DistillQwenCoder');
    });
    it('should load models', () => {
      expect(capabilities.getModels().models.length).toBe(5);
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
    it('should have 32B model', () => {
      const m = capabilities
        .getModels()
        .models.find((x) => x.id === 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B');
      expect(m).toBeDefined();
      expect(m!.contextWindow).toBe(131072);
    });
    it('should have 70B model', () => {
      const m = capabilities
        .getModels()
        .models.find((x) => x.id === 'deepseek-ai/DeepSeek-R1-Distill-Qwen-70B');
      expect(m).toBeDefined();
    });
    it('should have 1.5B model', () => {
      const m = capabilities
        .getModels()
        .models.find((x) => x.id === 'deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B');
      expect(m).toBeDefined();
    });
    it('should have training cutoff', () => {
      for (const m of capabilities.getModels().models) expect(m.trainingDataCutoff).toBeDefined();
    });
  });

  describe('getPricing', () => {
    it('should have pricing for 32B', () => {
      const p = capabilities.getPricing();
      expect(p.models['deepseek-ai/DeepSeek-R1-Distill-Qwen-32B'].input).toBe(0.27);
    });
    it('should have premium pricing for 70B', () => {
      const p = capabilities.getPricing();
      expect(p.models['deepseek-ai/DeepSeek-R1-Distill-Qwen-70B'].input).toBe(0.72);
    });
    it('should have notes', () => {
      expect(capabilities.getPricing().notes!.length).toBeGreaterThan(0);
    });
  });

  describe('getFeatures', () => {
    it('should support completion', () => {
      expect(capabilities.getFeatures()['codeCompletion']?.supported).toBe(true);
    });
    it('should support chain-of-thought', () => {
      expect(capabilities.getFeatures()['chainOfThought']?.supported).toBe(true);
    });
    it('should support OpenAI compatible', () => {
      expect(capabilities.getFeatures()['openAICompatible']?.supported).toBe(true);
    });
    it('should support competitive programming', () => {
      expect(capabilities.getFeatures()['competitiveProgramming']?.supported).toBe(true);
    });
    it('should have context window', () => {
      expect(capabilities.getFeatures()['contextWindow']['contextWindow']).toBe(131072);
    });
    it('should support multiple sizes', () => {
      expect(capabilities.getFeatures()['multipleModelSizes']?.supported).toBe(true);
    });
  });

  describe('getAIReadableDescription', () => {
    it('should return non-empty', () => {
      expect(capabilities.getAIReadableDescription().length).toBeGreaterThan(50);
    });
    it('should include provider name', () => {
      expect(capabilities.getAIReadableDescription()).toContain('DeepSeekR1DistillQwenCoder');
    });
    it('should support fi', () => {
      expect(capabilities.getAIReadableDescription('fi')).toContain('DeepSeekR1DistillQwenCoder');
    });
    it('should support sv', () => {
      expect(capabilities.getAIReadableDescription('sv')).toContain('DeepSeekR1DistillQwenCoder');
    });
    it('should fallback for unknown', () => {
      expect(capabilities.getAIReadableDescription('xx')).toContain('DeepSeekR1DistillQwenCoder');
    });
  });

  describe('compareTo', () => {
    it('should compare with self', () => {
      const c = capabilities.compareTo(new DeepSeekR1DistillQwenCoderCapabilities());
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
    it('should calculate cost for paid model', () => {
      const cost = capabilities.estimateCost(
        'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
        1000000,
        500000
      );
      expect(cost).toBeGreaterThan(0);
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
    it('should return competitive-programming', () => {
      expect(capabilities.getRecommendedSettings('competitive-programming').model).toContain('70B');
    });
    it('should return edge-deployment', () => {
      expect(capabilities.getRecommendedSettings('edge-deployment').model).toContain('1.5B');
    });
    it('should return default for unknown', () => {
      expect(capabilities.getRecommendedSettings('unknown').model).toBeDefined();
    });
  });
});
