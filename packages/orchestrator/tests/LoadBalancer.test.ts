/**
 * LoadBalancer tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { RoundRobinBalancer } from '../src/load-balancing/RoundRobinBalancer.js';
import { LeastLoadedBalancer } from '../src/load-balancing/LeastLoadedBalancer.js';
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

describe('RoundRobinBalancer', () => {
  let balancer: RoundRobinBalancer;
  const providers = ['provider1', 'provider2', 'provider3'];
  const statsMap = new Map<string, ProviderStats>([
    ['provider1', createMockStats('provider1', 0)],
    ['provider2', createMockStats('provider2', 0)],
    ['provider3', createMockStats('provider3', 0)],
  ]);

  beforeEach(() => {
    balancer = new RoundRobinBalancer();
  });

  it('should rotate through providers in order', () => {
    const selected1 = balancer.selectProvider(providers, statsMap);
    const selected2 = balancer.selectProvider(providers, statsMap);
    const selected3 = balancer.selectProvider(providers, statsMap);
    const selected4 = balancer.selectProvider(providers, statsMap);

    expect(selected1).toBe('provider1');
    expect(selected2).toBe('provider2');
    expect(selected3).toBe('provider3');
    expect(selected4).toBe('provider1'); // Should wrap around
  });

  it('should handle empty provider list', () => {
    expect(() => balancer.selectProvider([], statsMap)).toThrow('No providers available');
  });

  it('should handle single provider', () => {
    const singleProvider = ['provider1'];
    const selected1 = balancer.selectProvider(singleProvider, statsMap);
    const selected2 = balancer.selectProvider(singleProvider, statsMap);

    expect(selected1).toBe('provider1');
    expect(selected2).toBe('provider1');
  });
});

describe('LeastLoadedBalancer', () => {
  let balancer: LeastLoadedBalancer;
  const providers = ['provider1', 'provider2', 'provider3'];

  beforeEach(() => {
    balancer = new LeastLoadedBalancer();
  });

  it('should select provider with least concurrent requests', () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 5)],
      ['provider2', createMockStats('provider2', 2)],
      ['provider3', createMockStats('provider3', 10)],
    ]);

    const selected = balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider2'); // Has least concurrent requests (2)
  });

  it('should select first provider when all have same load', () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 5)],
      ['provider2', createMockStats('provider2', 5)],
      ['provider3', createMockStats('provider3', 5)],
    ]);

    const selected = balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider1');
  });

  it('should handle empty provider list', () => {
    const statsMap = new Map<string, ProviderStats>();
    expect(() => balancer.selectProvider([], statsMap)).toThrow('No providers available');
  });

  it('should handle provider without stats', () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 5)],
    ]);

    const selected = balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider2'); // No stats means 0 load
  });
});
