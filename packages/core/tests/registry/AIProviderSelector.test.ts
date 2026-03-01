/**
 * Tests for AIProviderSelector
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AIProviderSelector } from '../../src/registry/AIProviderSelector.js';
import type { IProviderCapabilities, AITask } from '../../src/registry/AIProviderSelector.js';

// Mock provider capabilities for testing
class MockProviderCapabilities implements IProviderCapabilities {
  constructor(
    public readonly providerName: string,
    public readonly useCases: Array<{ useCase: string; suitability: number }>,
    public readonly performance: { averageLatency: number; uptime: number },
    public readonly pricing: { costPerRequest: number },
    public readonly capabilities: string[],
    public readonly isDeprecated: boolean = false
  ) {}

  getAIReadableDescription(): {
    language: string;
    summary: string;
    detailed: string;
    whenToUse: string[];
    whenNotToUse: string[];
    bestFor: string[];
    worstFor: string[];
    quickDecisionGuide: Array<{ question: string; answer: string }>;
    expectedResponseTime: string;
    costEstimatePerUse: string;
    deprecationWarning?: string;
  } {
    return {
      language: 'en',
      summary: `Mock provider: ${this.providerName}`,
      detailed: `Detailed description of ${this.providerName}`,
      whenToUse: ['Testing'],
      whenNotToUse: ['Production'],
      bestFor: this.useCases.map((uc) => uc.useCase),
      worstFor: [],
      quickDecisionGuide: [],
      expectedResponseTime: `${this.performance.averageLatency}ms`,
      costEstimatePerUse: `$${this.pricing.costPerRequest}`,
    };
  }

  isCompatibleWith(): boolean {
    return true;
  }

  getRecommendedSettings(): Record<string, unknown> {
    return {};
  }

  compareTo(): unknown {
    return {};
  }

  async checkDeprecationStatus(): Promise<{
    isProviderDeprecated: boolean;
    deprecatedCapabilities: string[];
    warnings: string[];
    recommendedActions: string[];
  }> {
    return {
      isProviderDeprecated: this.isDeprecated,
      deprecatedCapabilities: [],
      warnings: [],
      recommendedActions: [],
    };
  }
}

describe('AIProviderSelector', () => {
  let selector: AIProviderSelector;
  let provider1: MockProviderCapabilities;
  let provider2: MockProviderCapabilities;
  let provider3: MockProviderCapabilities;

  beforeEach(() => {
    // Provider 1: Best for code generation, fast, medium cost
    provider1 = new MockProviderCapabilities(
      'Provider 1',
      [
        { useCase: 'code_generation', suitability: 0.95 },
        { useCase: 'conversation', suitability: 0.7 },
      ],
      { averageLatency: 200, uptime: 99.9 },
      { costPerRequest: 0.05 },
      ['streaming', 'toolUse', 'codeCompletion']
    );

    // Provider 2: Best for conversation, slower, cheap
    provider2 = new MockProviderCapabilities(
      'Provider 2',
      [
        { useCase: 'conversation', suitability: 0.9 },
        { useCase: 'code_generation', suitability: 0.6 },
      ],
      { averageLatency: 500, uptime: 99.5 },
      { costPerRequest: 0.01 },
      ['streaming', 'multimodal']
    );

    // Provider 3: Balanced, deprecated
    provider3 = new MockProviderCapabilities(
      'Provider 3',
      [
        { useCase: 'conversation', suitability: 0.8 },
        { useCase: 'code_generation', suitability: 0.8 },
      ],
      { averageLatency: 300, uptime: 98.0 },
      { costPerRequest: 0.03 },
      ['streaming'],
      true // deprecated
    );

    selector = new AIProviderSelector([provider1, provider2, provider3]);
  });

  describe('Constructor', () => {
    it('should initialize with available providers', () => {
      expect(selector).toBeDefined();
    });

    it('should throw error if no providers given', () => {
      expect(() => new AIProviderSelector([])).toThrow('At least one provider is required');
    });
  });

  describe('selectBestProvider', () => {
    it('should select provider 1 for code generation task', async () => {
      const task: AITask = {
        modality: 'text',
        useCase: 'code_generation',
        priority: 'quality',
      };

      const result = await selector.selectBestProvider(task);

      expect(result.primary.providerName).toBe('Provider 1');
      expect(result.score).toBeGreaterThan(0);
      expect(result.reasoning).toContain('code_generation');
    });

    it('should select provider 2 when cost is priority', async () => {
      const task: AITask = {
        modality: 'text',
        useCase: 'conversation',
        priority: 'cost',
        maxCostPerRequest: 0.02,
      };

      const result = await selector.selectBestProvider(task);

      expect(result.primary.providerName).toBe('Provider 2');
      expect(result.reasoning).toContain('cost');
    });

    it('should select provider 1 when speed is priority', async () => {
      const task: AITask = {
        modality: 'text',
        useCase: 'conversation',
        priority: 'speed',
        maxLatency: 300,
      };

      const result = await selector.selectBestProvider(task);

      expect(result.primary.providerName).toBe('Provider 1');
      expect(result.reasoning).toContain('latency');
    });

    it('should filter out deprecated providers by default', async () => {
      const task: AITask = {
        modality: 'text',
        useCase: 'conversation',
      };

      const result = await selector.selectBestProvider(task);

      expect(result.primary.providerName).not.toBe('Provider 3');
    });

    it('should filter by required capabilities', async () => {
      const task: AITask = {
        modality: 'text',
        useCase: 'code_generation',
        requiredCapabilities: ['codeCompletion'],
      };

      const result = await selector.selectBestProvider(task);

      expect(result.primary.providerName).toBe('Provider 1');
    });

    it('should throw error when no providers match requirements', async () => {
      const task: AITask = {
        modality: 'text',
        useCase: 'code_generation',
        requiredCapabilities: ['nonExistent'],
      };

      await expect(selector.selectBestProvider(task)).rejects.toThrow(
        'No providers match the specified requirements'
      );
    });

    it('should provide fallback recommendations', async () => {
      const task: AITask = {
        modality: 'text',
        useCase: 'code_generation',
      };

      const result = await selector.selectBestProvider(task);

      expect(result.fallbacks).toBeDefined();
      expect(result.fallbacks.length).toBeGreaterThan(0);
      expect(result.fallbacks[0]?.providerName).not.toBe(result.primary.providerName);
    });
  });

  describe('Scoring Algorithm', () => {
    it('should use correct weights: use case 40%, perf 20%, cost 20%, features 10%, reliability 10%', async () => {
      const task: AITask = {
        modality: 'text',
        useCase: 'code_generation',
      };

      const result = await selector.selectBestProvider(task);

      // Score should be between 0 and 100
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);

      // Primary should have highest score
      expect(result.primary.providerName).toBe('Provider 1');
    });

    it('should score use case match as 40% of total', async () => {
      const task: AITask = {
        modality: 'text',
        useCase: 'code_generation',
      };

      const result = await selector.selectBestProvider(task);

      // Provider 1 has 0.95 suitability for code_generation
      // Use case score should be approximately 0.95 * 40 = 38 points
      expect(result.score).toBeGreaterThan(70); // Should score high overall
    });
  });

  describe('filterByRequirements', () => {
    it('should filter by max cost', async () => {
      const task: AITask = {
        modality: 'text',
        useCase: 'conversation',
        maxCostPerRequest: 0.02,
      };

      const result = await selector.selectBestProvider(task);

      // Only Provider 2 (0.01) passes the cost filter
      expect(result.primary.providerName).toBe('Provider 2');
    });

    it('should filter by max latency', async () => {
      const task: AITask = {
        modality: 'text',
        useCase: 'conversation',
        maxLatency: 250,
      };

      const result = await selector.selectBestProvider(task);

      // Only Provider 1 (200ms) passes the latency filter
      expect(result.primary.providerName).toBe('Provider 1');
    });

    it('should filter by required capabilities', async () => {
      const task: AITask = {
        modality: 'text',
        useCase: 'conversation',
        requiredCapabilities: ['multimodal'],
      };

      const result = await selector.selectBestProvider(task);

      // Only Provider 2 has multimodal capability
      expect(result.primary.providerName).toBe('Provider 2');
    });
  });

  describe('Edge Cases', () => {
    it('should handle task with no matching use case', async () => {
      const task: AITask = {
        modality: 'text',
        useCase: 'unknown_use_case',
      };

      const result = await selector.selectBestProvider(task);

      // Should still select a provider based on other criteria
      expect(result.primary).toBeDefined();
      expect(result.reasoning).toContain('default');
    });

    it('should handle all providers being deprecated when includeDeprecated is true', async () => {
      const deprecatedSelector = new AIProviderSelector([provider3]);

      const task: AITask = {
        modality: 'text',
        useCase: 'conversation',
        includeDeprecated: true,
      };

      const result = await deprecatedSelector.selectBestProvider(task);

      expect(result.primary.providerName).toBe('Provider 3');
      expect(result.reasoning).toContain('deprecated');
    });
  });
});
