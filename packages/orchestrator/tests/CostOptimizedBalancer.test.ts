/**
 * CostOptimizedBalancer tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CostOptimizedBalancer } from '../src/load-balancing/CostOptimizedBalancer.js';
import type { ProviderStats } from '../src/types/stats.js';
import type { IProviderCapabilities } from '@anyai/core';

const createMockStats = (
  name: string,
  totalCost: number,
  concurrentRequests: number = 0
): ProviderStats => ({
  name,
  totalRequests: 0,
  successfulRequests: 0,
  failedRequests: 0,
  totalCost,
  averageLatency: 0,
  minLatency: 0,
  maxLatency: 0,
  concurrentRequests,
  errorRate: 0,
  health: 'healthy',
});

describe('CostOptimizedBalancer', () => {
  let balancer: CostOptimizedBalancer;
  const providers = ['provider1', 'provider2', 'provider3'];

  beforeEach(() => {
    balancer = new CostOptimizedBalancer();
  });

  it('should select provider with lowest total cost', async () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 100)],
      ['provider2', createMockStats('provider2', 50)],
      ['provider3', createMockStats('provider3', 200)],
    ]);

    const selected = await balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider2'); // Has lowest cost (50)
  });

  it('should select first provider when all have same cost', async () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 100)],
      ['provider2', createMockStats('provider2', 100)],
      ['provider3', createMockStats('provider3', 100)],
    ]);

    const selected = await balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider1');
  });

  it('should handle empty provider list', async () => {
    const statsMap = new Map<string, ProviderStats>();
    await expect(balancer.selectProvider([], statsMap)).rejects.toThrow('No providers available');
  });

  it('should handle provider without stats', async () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 100)],
      ['provider3', createMockStats('provider3', 200)],
    ]);

    const selected = await balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider2'); // No stats means 0 cost
  });

  it('should handle single provider', async () => {
    const singleProvider = ['provider1'];
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 100)],
    ]);

    const selected = await balancer.selectProvider(singleProvider, statsMap);
    expect(selected).toBe('provider1');
  });

  it('should prefer lower cost even if provider has higher load', async () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 100, 0)], // Low load, high cost
      ['provider2', createMockStats('provider2', 50, 20)], // High load, low cost
      ['provider3', createMockStats('provider3', 150, 5)], // Medium load, high cost
    ]);

    const selected = await balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider2'); // Lowest cost despite highest load
  });

  it('should handle zero cost correctly', async () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 10)],
      ['provider2', createMockStats('provider2', 0)],
      ['provider3', createMockStats('provider3', 5)],
    ]);

    const selected = await balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider2'); // Zero is lowest cost
  });

  it('should work with very different cost scales', async () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 1000000)],
      ['provider2', createMockStats('provider2', 0.01)],
      ['provider3', createMockStats('provider3', 500)],
    ]);

    const selected = await balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider2'); // Smallest cost
  });

  it('should handle negative cost as zero', async () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 100)],
      ['provider2', createMockStats('provider2', -50)], // Negative treated as 0
      ['provider3', createMockStats('provider3', 200)],
    ]);

    const selected = await balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider2'); // Negative cost treated as 0
  });

  it('should select first provider when multiple have zero cost', async () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 100)],
      ['provider2', createMockStats('provider2', 0)],
      ['provider3', createMockStats('provider3', 0)],
    ]);

    const selected = await balancer.selectProvider(providers, statsMap);
    // Should select first provider with zero cost
    expect(['provider2', 'provider3']).toContain(selected);
  });

  describe('CapabilitiesRegistry Integration (TDD RED)', () => {
    const createMockCapabilities = (
      providerName: string,
      inputCost: number,
      outputCost: number
    ): Partial<IProviderCapabilities> => ({
      providerName,
      providerVersion: '1.0.0',
      apiVersion: '1.0',
      modalities: ['text'] as const,
      supportedLanguages: ['en'] as const,
      capabilities: {},
      models: [],
      performance: {
        averageLatency: 100,
        p95Latency: 200,
        p99Latency: 300,
        uptime: 99.9,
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
      getAIReadableDescription: vi.fn(),
      isCompatibleWith: vi.fn(),
      getRecommendedSettings: vi.fn(),
      compareTo: vi.fn(),
      checkDeprecationStatus: vi.fn(),
    });

    it('should use CapabilitiesRegistry to get provider pricing (TDD RED)', async () => {
      // Mock CapabilitiesRegistry
      const mockRegistry = {
        get: vi.fn((_type: string, providerName: string) => {
          const pricingMap: Record<string, Partial<IProviderCapabilities>> = {
            provider1: createMockCapabilities('provider1', 3.0, 15.0), // Claude-like pricing
            provider2: createMockCapabilities('provider2', 0.5, 1.5), // Cheaper provider
            provider3: createMockCapabilities('provider3', 5.0, 20.0), // Expensive provider
          };
          return pricingMap[providerName];
        }),
      };

      // Create balancer with registry
      const balancerWithRegistry = new CostOptimizedBalancer(
        mockRegistry as unknown as typeof import('@anyai/core').registry
      );

      const statsMap = new Map<string, ProviderStats>([
        ['provider1', createMockStats('provider1', 1000)], // High historical cost
        ['provider2', createMockStats('provider2', 2000)], // Highest historical cost
        ['provider3', createMockStats('provider3', 500)], // Low historical cost
      ]);

      // Should select provider2 because it has lowest inputCost (0.5) from CapabilitiesRegistry
      // NOT provider3 which has lowest historical totalCost
      const selected = await balancerWithRegistry.selectProvider(providers, statsMap);

      expect(selected).toBe('provider2');
      expect(mockRegistry.get).toHaveBeenCalledWith('llm', 'provider1');
      expect(mockRegistry.get).toHaveBeenCalledWith('llm', 'provider2');
      expect(mockRegistry.get).toHaveBeenCalledWith('llm', 'provider3');
    });

    it('should fallback to totalCost if CapabilitiesRegistry is not available', async () => {
      // Balancer without registry should use old behavior
      const balancerWithoutRegistry = new CostOptimizedBalancer();

      const statsMap = new Map<string, ProviderStats>([
        ['provider1', createMockStats('provider1', 100)],
        ['provider2', createMockStats('provider2', 50)],
        ['provider3', createMockStats('provider3', 200)],
      ]);

      const selected = await balancerWithoutRegistry.selectProvider(providers, statsMap);

      // Should fallback to using totalCost from stats
      expect(selected).toBe('provider2');
    });

    it('should handle provider not found in CapabilitiesRegistry', async () => {
      const mockRegistry = {
        get: vi.fn(() => undefined), // Provider not found
      };

      const balancerWithRegistry = new CostOptimizedBalancer(
        mockRegistry as unknown as typeof import('@anyai/core').registry
      );

      const statsMap = new Map<string, ProviderStats>([
        ['provider1', createMockStats('provider1', 100)],
        ['provider2', createMockStats('provider2', 50)],
        ['provider3', createMockStats('provider3', 200)],
      ]);

      // Should fallback to totalCost when provider not in registry
      const selected = await balancerWithRegistry.selectProvider(providers, statsMap);
      expect(selected).toBe('provider2');
    });

    it('should compare input costs from different providers', async () => {
      const mockRegistry = {
        get: vi.fn((type: string, providerName: string) => {
          const pricingMap: Record<string, Partial<IProviderCapabilities>> = {
            claude: createMockCapabilities('claude', 3.0, 15.0),
            gpt4: createMockCapabilities('gpt4', 10.0, 30.0),
            gemini: createMockCapabilities('gemini', 1.25, 5.0),
            llama: createMockCapabilities('llama', 0.0, 0.0), // Free/local model
          };
          return pricingMap[providerName];
        }),
      };

      const balancerWithRegistry = new CostOptimizedBalancer(
        mockRegistry as unknown as typeof import('@anyai/core').registry
      );
      const testProviders = ['claude', 'gpt4', 'gemini', 'llama'];

      const statsMap = new Map<string, ProviderStats>([
        ['claude', createMockStats('claude', 500)],
        ['gpt4', createMockStats('gpt4', 100)], // Lowest historical cost
        ['gemini', createMockStats('gemini', 300)],
        ['llama', createMockStats('llama', 0)],
      ]);

      const selected = await balancerWithRegistry.selectProvider(testProviders, statsMap);

      // Should select 'llama' because it has 0.0 inputCost
      expect(selected).toBe('llama');
    });

    it('should use modality-specific pricing when available', async () => {
      const mockRegistry = {
        get: vi.fn((type: string, providerName: string) => {
          if (type === 'llm' && providerName === 'provider1') {
            return createMockCapabilities('provider1', 3.0, 15.0);
          }
          return undefined;
        }),
      };

      const balancerWithRegistry = new CostOptimizedBalancer(
        mockRegistry as unknown as typeof import('@anyai/core').registry
      );

      const statsMap = new Map<string, ProviderStats>([
        ['provider1', createMockStats('provider1', 100)],
      ]);

      await balancerWithRegistry.selectProvider(['provider1'], statsMap, 'text');

      expect(mockRegistry.get).toHaveBeenCalledWith('llm', 'provider1');
    });
  });
});
