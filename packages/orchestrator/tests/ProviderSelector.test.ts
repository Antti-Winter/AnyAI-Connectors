/**
 * ProviderSelector tests (TDD RED phase)
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ProviderSelector } from '../src/selection/ProviderSelector.js';
import type { AITask } from '../src/types/selector.js';
import type { IProviderCapabilities } from '@anyai/core';

const createMockCapabilities = (
  providerName: string,
  inputCost: number,
  outputCost: number,
  averageLatency: number,
  uptime: number,
  capabilities: string[] = []
): IProviderCapabilities => ({
  providerName,
  providerVersion: '1.0.0',
  apiVersion: '1.0',
  modalities: ['text'] as const,
  supportedLanguages: ['en'] as const,
  capabilities: capabilities.reduce(
    (acc, cap) => ({
      ...acc,
      [cap]: {
        name: cap,
        description: `${cap} capability`,
        supported: true,
        status: 'stable' as const,
      },
    }),
    {}
  ),
  models: [],
  performance: {
    averageLatency,
    p95Latency: averageLatency * 1.5,
    p99Latency: averageLatency * 2,
    uptime,
  },
  pricing: {
    currency: 'USD',
    unit: 'per million tokens',
    inputCost,
    outputCost,
  },
  useCases: [],
  strengths: [],
  limitations: [],
  getAIReadableDescription: () => ({
    language: 'en' as const,
    summary: 'Test provider',
    detailed: 'Test provider description',
    whenToUse: [],
    whenNotToUse: [],
    bestFor: [],
    worstFor: [],
    quickDecisionGuide: [],
    expectedResponseTime: '100ms',
    costEstimatePerUse: '$0.01',
  }),
  isCompatibleWith: () => true,
  getRecommendedSettings: () => ({}),
  compareTo: () => ({
    otherProvider: '',
    uniqueCapabilities: [],
    missingCapabilities: [],
    performanceComparison: {
      latency: 'similar' as const,
      uptime: 'similar' as const,
    },
    costComparison: 'similar' as const,
    recommendation: '',
  }),
  checkDeprecationStatus: async () => ({
    isProviderDeprecated: false,
    deprecatedCapabilities: [],
    warnings: [],
    recommendedActions: [],
  }),
});

describe('ProviderSelector - Cost-Based Selection (TDD RED)', () => {
  let selector: ProviderSelector;
  let providers: IProviderCapabilities[];

  beforeEach(() => {
    providers = [
      createMockCapabilities('claude', 3.0, 15.0, 500, 99.9, ['streaming', 'toolUse']),
      createMockCapabilities('gpt4', 10.0, 30.0, 300, 99.5, ['streaming', 'toolUse', 'vision']),
      createMockCapabilities('gemini', 1.25, 5.0, 800, 98.0, ['streaming']),
      createMockCapabilities('llama', 0.0, 0.0, 1200, 95.0, ['streaming']),
    ];
    selector = new ProviderSelector(providers);
  });

  it('should select cheapest provider when priority is cost', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      priority: 'cost',
    };

    const recommendation = await selector.selectBestProvider(task);

    expect(recommendation.providerName).toBe('llama'); // Free
    expect(recommendation.score).toBeGreaterThan(0);
    expect(recommendation.scoreBreakdown.cost).toBeGreaterThan(0);
  });

  it('should consider maxCostPerRequest constraint', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      maxCostPerRequest: 2.0, // Exclude gpt4 (10.0)
      priority: 'cost',
    };

    const recommendation = await selector.selectBestProvider(task);

    expect(recommendation.providerName).not.toBe('gpt4');
    expect(['llama', 'gemini', 'claude']).toContain(recommendation.providerName);
  });

  it('should score cost component correctly', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      priority: 'cost',
    };

    const recommendation = await selector.selectBestProvider(task);

    // Cost score should be 20 (max) for cheapest provider
    expect(recommendation.scoreBreakdown.cost).toBeLessThanOrEqual(20);
    expect(recommendation.scoreBreakdown.cost).toBeGreaterThan(0);
  });

  it('should provide reasoning for cost-based selection', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      priority: 'cost',
    };

    const recommendation = await selector.selectBestProvider(task);

    expect(recommendation.reasoning).toBeTruthy();
    expect(recommendation.reasoning.toLowerCase()).toContain('cost');
  });

  it('should return alternatives sorted by score', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      priority: 'cost',
    };

    const recommendation = await selector.selectBestProvider(task);

    expect(recommendation.alternatives).toBeDefined();
    expect(recommendation.alternatives!.length).toBeGreaterThan(0);

    // Alternatives should be sorted by score (descending)
    for (let i = 1; i < recommendation.alternatives!.length; i++) {
      expect(recommendation.alternatives![i - 1].score).toBeGreaterThanOrEqual(
        recommendation.alternatives![i].score
      );
    }
  });

  it('should handle providers with same cost', async () => {
    const sameCostProviders = [
      createMockCapabilities('provider1', 5.0, 10.0, 500, 99.9),
      createMockCapabilities('provider2', 5.0, 10.0, 300, 99.5),
      createMockCapabilities('provider3', 5.0, 10.0, 800, 98.0),
    ];

    const selectorSameCost = new ProviderSelector(sameCostProviders);

    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      priority: 'cost',
    };

    const recommendation = await selectorSameCost.selectBestProvider(task);

    // Should select based on other factors (e.g., latency, uptime) when cost is equal
    expect(recommendation.providerName).toBeTruthy();
    expect(recommendation.score).toBeGreaterThan(0);
  });

  it('should throw error when no providers available', async () => {
    const emptySelector = new ProviderSelector([]);

    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      priority: 'cost',
    };

    await expect(emptySelector.selectBestProvider(task)).rejects.toThrow('No providers available');
  });

  it('should throw error when no providers match constraints', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      maxLatency: 100, // Too low, no provider has latency < 100ms
      priority: 'cost',
    };

    await expect(selector.selectBestProvider(task)).rejects.toThrow(
      'No providers match the given constraints'
    );
  });

  it('should calculate cost score as percentage of max cost', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      priority: 'cost',
    };

    const recommendation = await selector.selectBestProvider(task);

    // llama is free (0.0), should get full cost score (20)
    if (recommendation.providerName === 'llama') {
      expect(recommendation.scoreBreakdown.cost).toBe(20);
    }
  });
});

describe('ProviderSelector - Latency-Based Selection (TDD RED)', () => {
  let selector: ProviderSelector;
  let providers: IProviderCapabilities[];

  beforeEach(() => {
    providers = [
      createMockCapabilities('claude', 3.0, 15.0, 500, 99.9, ['streaming', 'toolUse']),
      createMockCapabilities('gpt4', 10.0, 30.0, 300, 99.5, ['streaming', 'toolUse', 'vision']),
      createMockCapabilities('gemini', 1.25, 5.0, 800, 98.0, ['streaming']),
      createMockCapabilities('llama', 0.0, 0.0, 1200, 95.0, ['streaming']),
    ];
    selector = new ProviderSelector(providers);
  });

  it('should select fastest provider when priority is speed', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      priority: 'speed',
    };

    const recommendation = await selector.selectBestProvider(task);

    expect(recommendation.providerName).toBe('gpt4'); // Fastest at 300ms
    expect(recommendation.score).toBeGreaterThan(0);
    expect(recommendation.scoreBreakdown.performance).toBeGreaterThan(0);
  });

  it('should consider maxLatency constraint', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      maxLatency: 600, // Exclude gemini (800ms) and llama (1200ms)
      priority: 'speed',
    };

    const recommendation = await selector.selectBestProvider(task);

    expect(recommendation.providerName).not.toBe('gemini');
    expect(recommendation.providerName).not.toBe('llama');
    expect(['claude', 'gpt4']).toContain(recommendation.providerName);
  });

  it('should score performance component correctly for speed priority', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      priority: 'speed',
    };

    const recommendation = await selector.selectBestProvider(task);

    // Performance score should be high for fastest provider
    expect(recommendation.scoreBreakdown.performance).toBeGreaterThanOrEqual(15);
  });

  it('should provide reasoning for speed-based selection', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      priority: 'speed',
    };

    const recommendation = await selector.selectBestProvider(task);

    expect(recommendation.reasoning).toBeTruthy();
    expect(recommendation.reasoning.toLowerCase()).toContain('speed');
    expect(recommendation.reasoning.toLowerCase()).toContain('latency');
  });

  it('should prefer faster provider even if more expensive', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      priority: 'speed',
    };

    const recommendation = await selector.selectBestProvider(task);

    // gpt4 is faster (300ms) but more expensive (10.0) than claude (500ms, 3.0)
    // Should prefer gpt4 for speed priority
    expect(recommendation.providerName).toBe('gpt4');
  });

  it('should handle providers with same latency', async () => {
    const sameLatencyProviders = [
      createMockCapabilities('provider1', 5.0, 10.0, 500, 99.9),
      createMockCapabilities('provider2', 3.0, 8.0, 500, 99.5),
      createMockCapabilities('provider3', 1.0, 5.0, 500, 98.0),
    ];

    const selectorSameLatency = new ProviderSelector(sameLatencyProviders);

    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      priority: 'speed',
    };

    const recommendation = await selectorSameLatency.selectBestProvider(task);

    // Should select based on other factors (e.g., cost, uptime) when latency is equal
    expect(recommendation.providerName).toBeTruthy();
    expect(recommendation.score).toBeGreaterThan(0);
  });

  it('should score latency ranges correctly', async () => {
    const latencyRangeProviders = [
      createMockCapabilities('ultra-fast', 5.0, 10.0, 300, 99.9), // Should get 20/20
      createMockCapabilities('fast', 5.0, 10.0, 700, 99.9), // Should get 15-20/20
      createMockCapabilities('medium', 5.0, 10.0, 1500, 99.9), // Should get 10-15/20
      createMockCapabilities('slow', 5.0, 10.0, 3000, 99.9), // Should get 0-10/20
    ];

    const selectorLatencyRange = new ProviderSelector(latencyRangeProviders);

    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      priority: 'speed',
    };

    const recommendation = await selectorLatencyRange.selectBestProvider(task);

    expect(recommendation.providerName).toBe('ultra-fast');
    expect(recommendation.scoreBreakdown.performance).toBeGreaterThanOrEqual(18);
  });

  it('should weight speed heavily when priority is speed', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      priority: 'speed',
    };

    const recommendation = await selector.selectBestProvider(task);

    // gpt4 is fastest (300ms) with score ~20/20 for performance
    // With 3x weight, performance contributes ~60 points to total
    // Should dominate other factors
    expect(recommendation.providerName).toBe('gpt4');
    expect(recommendation.score).toBeGreaterThan(50); // Should get high total score
  });
});

describe('ProviderSelector - Feature/Quality-Based Selection (TDD)', () => {
  let selector: ProviderSelector;
  let providers: IProviderCapabilities[];

  beforeEach(() => {
    providers = [
      createMockCapabilities('claude', 3.0, 15.0, 500, 99.9, ['streaming', 'toolUse']),
      createMockCapabilities('gpt4', 10.0, 30.0, 300, 99.5, ['streaming', 'toolUse', 'vision']),
      createMockCapabilities('gemini', 1.25, 5.0, 800, 98.0, ['streaming']),
      createMockCapabilities('basicLLM', 0.5, 1.0, 400, 97.0, []),
    ];
    selector = new ProviderSelector(providers);
  });

  it('should select provider with most capabilities when priority is quality', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      priority: 'quality',
    };

    const recommendation = await selector.selectBestProvider(task);

    // gpt4 has most capabilities (3)
    expect(recommendation.providerName).toBe('gpt4');
    expect(recommendation.scoreBreakdown.features).toBeGreaterThan(0);
  });

  it('should filter providers by required capabilities', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      requiredCapabilities: ['vision'], // Only gpt4 has vision
    };

    const recommendation = await selector.selectBestProvider(task);

    expect(recommendation.providerName).toBe('gpt4');
  });

  it('should handle multiple required capabilities', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      requiredCapabilities: ['streaming', 'toolUse'], // claude and gpt4 have both
    };

    const recommendation = await selector.selectBestProvider(task);

    expect(['claude', 'gpt4']).toContain(recommendation.providerName);
    expect(['gemini', 'basicLLM']).not.toContain(recommendation.providerName);
  });

  it('should throw error when no provider has required capabilities', async () => {
    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      requiredCapabilities: ['nonexistent-capability'],
    };

    await expect(selector.selectBestProvider(task)).rejects.toThrow(
      'No providers match the given constraints'
    );
  });

  it('should score features component correctly', async () => {
    const featureProviders = [
      createMockCapabilities('many-features', 5.0, 10.0, 500, 99.0, [
        'streaming',
        'toolUse',
        'vision',
        'codeExecution',
        'webSearch',
        'imageGen',
        'voiceOutput',
        'multimodal',
        'reasoning',
        'creativity',
      ]),
      createMockCapabilities('few-features', 5.0, 10.0, 500, 99.0, ['streaming']),
    ];

    const selectorFeatures = new ProviderSelector(featureProviders);

    const task: AITask = {
      modality: 'text',
      useCase: 'conversation',
      priority: 'quality',
    };

    const recommendation = await selectorFeatures.selectBestProvider(task);

    expect(recommendation.providerName).toBe('many-features');
    expect(recommendation.scoreBreakdown.features).toBe(10); // Max features score
  });
});
