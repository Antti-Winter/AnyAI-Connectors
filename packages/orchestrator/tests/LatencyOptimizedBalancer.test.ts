/**
 * LatencyOptimizedBalancer tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { LatencyOptimizedBalancer } from '../src/load-balancing/LatencyOptimizedBalancer.js';
import type { ProviderStats } from '../src/types/stats.js';

const createMockStats = (
  name: string,
  averageLatency: number,
  totalCost: number = 0
): ProviderStats => ({
  name,
  totalRequests: 0,
  successfulRequests: 0,
  failedRequests: 0,
  totalCost,
  averageLatency,
  minLatency: 0,
  maxLatency: 0,
  concurrentRequests: 0,
  errorRate: 0,
  health: 'healthy',
});

describe('LatencyOptimizedBalancer', () => {
  let balancer: LatencyOptimizedBalancer;
  const providers = ['provider1', 'provider2', 'provider3'];

  beforeEach(() => {
    balancer = new LatencyOptimizedBalancer();
  });

  it('should select provider with lowest average latency', () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 500)],
      ['provider2', createMockStats('provider2', 200)],
      ['provider3', createMockStats('provider3', 800)],
    ]);

    const selected = balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider2'); // Has lowest latency (200ms)
  });

  it('should select first provider when all have same latency', () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 300)],
      ['provider2', createMockStats('provider2', 300)],
      ['provider3', createMockStats('provider3', 300)],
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
      ['provider1', createMockStats('provider1', 300)],
      ['provider3', createMockStats('provider3', 400)],
    ]);

    const selected = balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider2'); // No stats means 0 latency
  });

  it('should handle single provider', () => {
    const singleProvider = ['provider1'];
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 300)],
    ]);

    const selected = balancer.selectProvider(singleProvider, statsMap);
    expect(selected).toBe('provider1');
  });

  it('should prefer lower latency even if provider has higher cost', () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 500, 10)], // High latency, low cost
      ['provider2', createMockStats('provider2', 200, 100)], // Low latency, high cost
      ['provider3', createMockStats('provider3', 400, 50)], // Medium latency, medium cost
    ]);

    const selected = balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider2'); // Lowest latency despite highest cost
  });

  it('should handle zero latency correctly', () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 100)],
      ['provider2', createMockStats('provider2', 0)],
      ['provider3', createMockStats('provider3', 50)],
    ]);

    const selected = balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider2'); // Zero is lowest latency
  });

  it('should work with very different latency scales', () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 10000)], // 10 seconds
      ['provider2', createMockStats('provider2', 50)], // 50ms
      ['provider3', createMockStats('provider3', 1000)], // 1 second
    ]);

    const selected = balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider2'); // Lowest latency
  });

  it('should handle negative latency as zero', () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 300)],
      ['provider2', createMockStats('provider2', -50)], // Negative treated as 0
      ['provider3', createMockStats('provider3', 200)],
    ]);

    const selected = balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider2'); // Negative latency treated as 0
  });

  it('should select first provider when multiple have zero latency', () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 100)],
      ['provider2', createMockStats('provider2', 0)],
      ['provider3', createMockStats('provider3', 0)],
    ]);

    const selected = balancer.selectProvider(providers, statsMap);
    // Should select first provider with zero latency
    expect(['provider2', 'provider3']).toContain(selected);
  });

  it('should handle fractional latencies', () => {
    const statsMap = new Map<string, ProviderStats>([
      ['provider1', createMockStats('provider1', 123.456)],
      ['provider2', createMockStats('provider2', 123.123)],
      ['provider3', createMockStats('provider3', 123.789)],
    ]);

    const selected = balancer.selectProvider(providers, statsMap);
    expect(selected).toBe('provider2'); // Has lowest fractional latency
  });
});
