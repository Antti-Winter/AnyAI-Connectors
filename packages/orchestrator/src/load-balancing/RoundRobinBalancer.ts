/**
 * RoundRobinBalancer - Distributes requests evenly across providers
 */

import { LoadBalancer } from './LoadBalancer.js';
import type { ProviderStats } from '../types/stats.js';

/**
 * Round-robin load balancer
 * Distributes requests evenly across all providers by rotating through them
 */
export class RoundRobinBalancer extends LoadBalancer {
  private currentIndex = 0;
  private lastProviderList: string[] = [];

  /**
   * Select next provider in round-robin order
   * @param providers - Array of available provider names
   * @param stats - Provider statistics (unused for round-robin)
   * @returns Selected provider name
   */
  public selectProvider(providers: string[], _stats: Map<string, ProviderStats>): string {
    this.validateProviders(providers);

    // Reset index if provider list has changed
    if (JSON.stringify(providers) !== JSON.stringify(this.lastProviderList)) {
      this.currentIndex = 0;
      this.lastProviderList = [...providers];
    }

    const selected = providers[this.currentIndex];
    this.currentIndex = (this.currentIndex + 1) % providers.length;

    if (!selected) {
      throw new Error('Failed to select provider');
    }

    return selected;
  }
}
