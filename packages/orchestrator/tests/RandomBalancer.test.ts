/**
 * RandomBalancer tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { RandomBalancer } from '../src/load-balancing/RandomBalancer.js';
import type { ProviderStats } from '../src/types/stats.js';

const createMockStats = (name: string, concurrentRequests: number): ProviderStats => ({
  name,
  totalRequests: 0,
  successfulRequests: 0,
  failedRequests: 0,
  totalCost: 0,
  averageLatency: 0,
  minLatency: 0,
  maxLatency: 0,
  concurrentRequests,
  errorRate: 0,
  health: 'healthy',
});

describe('RandomBalancer', () => {
  let balancer: RandomBalancer;
  const providers = ['provider1', 'provider2', 'provider3'];
  const statsMap = new Map<string, ProviderStats>([
    ['provider1', createMockStats('provider1', 0)],
    ['provider2', createMockStats('provider2', 0)],
    ['provider3', createMockStats('provider3', 0)],
  ]);

  beforeEach(() => {
    balancer = new RandomBalancer();
  });

  it('should select a provider from the available list', () => {
    const selected = balancer.selectProvider(providers, statsMap);
    expect(providers).toContain(selected);
  });

  it('should select different providers over multiple iterations', () => {
    const selections = new Set<string>();

    // Run 100 iterations to statistically ensure randomness
    for (let i = 0; i < 100; i++) {
      const selected = balancer.selectProvider(providers, statsMap);
      selections.add(selected);
    }

    // With 3 providers and 100 iterations, we should see all providers selected
    // Probability of missing even one is astronomically low (< 0.01%)
    expect(selections.size).toBe(3);
    expect(selections).toContain('provider1');
    expect(selections).toContain('provider2');
    expect(selections).toContain('provider3');
  });

  it('should distribute selections somewhat evenly across providers', () => {
    const selectionCounts = new Map<string, number>();
    providers.forEach((p) => selectionCounts.set(p, 0));

    // Run 300 iterations
    for (let i = 0; i < 300; i++) {
      const selected = balancer.selectProvider(providers, statsMap);
      selectionCounts.set(selected, (selectionCounts.get(selected) || 0) + 1);
    }

    // Each provider should get roughly 100 selections (33%)
    // Allow for statistical variance - each should get at least 20% (60) and at most 50% (150)
    providers.forEach((provider) => {
      const count = selectionCounts.get(provider) || 0;
      expect(count).toBeGreaterThanOrEqual(60);
      expect(count).toBeLessThanOrEqual(150);
    });
  });

  it('should handle empty provider list', () => {
    expect(() => balancer.selectProvider([], statsMap)).toThrow('No providers available');
  });

  it('should handle single provider', () => {
    const singleProvider = ['provider1'];
    const selected1 = balancer.selectProvider(singleProvider, statsMap);
    const selected2 = balancer.selectProvider(singleProvider, statsMap);
    const selected3 = balancer.selectProvider(singleProvider, statsMap);

    expect(selected1).toBe('provider1');
    expect(selected2).toBe('provider1');
    expect(selected3).toBe('provider1');
  });

  it('should not always select the first provider', () => {
    const selections = new Set<string>();

    // Run 10 iterations - if it's truly random, we should see at least one non-first provider
    for (let i = 0; i < 10; i++) {
      const selected = balancer.selectProvider(providers, statsMap);
      selections.add(selected);
    }

    // With 10 iterations and 3 providers, probability of only seeing provider1 is (1/3)^10 ≈ 0.0017%
    expect(selections.size).toBeGreaterThan(1);
  });

  it('should work with providers having different stats', () => {
    const statsMapWithLoad = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 5)],
      ['provider2', createMockStats('provider2', 10)],
      ['provider3', createMockStats('provider3', 0)],
    ]);

    const selections = new Set<string>();

    // Random selection should ignore load statistics
    for (let i = 0; i < 50; i++) {
      const selected = balancer.selectProvider(providers, statsMapWithLoad);
      selections.add(selected);
    }

    // All providers should still be selected regardless of load
    expect(selections.size).toBe(3);
  });
});
