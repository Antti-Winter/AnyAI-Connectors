/**
 * Latency-Optimized Load Balancer
 *
 * Selects providers based on lowest average latency.
 * Useful for performance-critical applications.
 */

import { LoadBalancer } from './LoadBalancer.js';
import type { ProviderStats } from '../types/stats.js';

export class LatencyOptimizedBalancer extends LoadBalancer {
  /**
   * Selects the provider with the lowest average latency
   *
   * @param providers - List of available provider names
   * @param stats - Provider statistics including latency data
   * @returns Selected provider name
   */
  public selectProvider(providers: string[], stats: Map<string, ProviderStats>): string {
    this.validateProviders(providers);

    let minLatency = Number.MAX_SAFE_INTEGER;
    let selectedProvider = providers[0];

    for (const provider of providers) {
      const providerStats = stats.get(provider);
      // Default to 0 if no stats, treat negative latency as 0
      const latency = Math.max(0, providerStats?.averageLatency ?? 0);

      if (latency < minLatency) {
        minLatency = latency;
        selectedProvider = provider;
      }
    }

    if (!selectedProvider) {
      throw new Error('Failed to select provider');
    }

    return selectedProvider;
  }
}
