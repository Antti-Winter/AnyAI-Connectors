/**
 * Random Load Balancer
 *
 * Selects providers randomly, ignoring load statistics.
 * Useful for simple load distribution without tracking overhead.
 */

import { LoadBalancer } from './LoadBalancer.js';
import type { ProviderStats } from '../types/stats.js';

export class RandomBalancer extends LoadBalancer {
  /**
   * Selects a random provider from the available list
   *
   * @param providers - List of available provider names
   * @param _stats - Provider statistics (unused, but required by interface)
   * @returns Selected provider name
   */
  public selectProvider(providers: string[], _stats: Map<string, ProviderStats>): string {
    this.validateProviders(providers);

    const randomIndex = Math.floor(Math.random() * providers.length);
    const selected = providers[randomIndex];

    if (!selected) {
      throw new Error('Failed to select provider');
    }

    return selected;
  }
}
