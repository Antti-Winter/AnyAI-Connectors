/**
 * LeastLoadedBalancer - Selects provider with least concurrent requests
 */

import { LoadBalancer } from './LoadBalancer.js';
import type { ProviderStats } from '../types/stats.js';

/**
 * Least-loaded load balancer
 * Selects the provider with the least concurrent requests
 */
export class LeastLoadedBalancer extends LoadBalancer {
  /**
   * Select provider with least concurrent requests
   * @param providers - Array of available provider names
   * @param stats - Provider statistics
   * @returns Selected provider name
   */
  public selectProvider(providers: string[], stats: Map<string, ProviderStats>): string {
    this.validateProviders(providers);

    let minLoad = Number.MAX_SAFE_INTEGER;
    let selectedProvider = providers[0];

    for (const provider of providers) {
      const providerStats = stats.get(provider);
      const load = providerStats?.concurrentRequests ?? 0;

      if (load < minLoad) {
        minLoad = load;
        selectedProvider = provider;
      }
    }

    if (!selectedProvider) {
      throw new Error('Failed to select provider');
    }

    return selectedProvider;
  }
}
