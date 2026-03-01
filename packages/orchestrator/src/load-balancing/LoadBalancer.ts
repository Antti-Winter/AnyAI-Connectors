/**
 * LoadBalancer - Abstract base class for load balancing strategies
 */

import type { ProviderStats } from '../types/stats.js';

/**
 * Abstract base class for load balancing strategies
 */
export abstract class LoadBalancer {
  /**
   * Select a provider from the available providers based on the balancing strategy
   * @param providers - Array of available provider names
   * @param stats - Map of provider statistics
   * @returns Promise resolving to selected provider name
   */
  abstract selectProvider(
    providers: string[],
    stats: Map<string, ProviderStats>
  ): Promise<string> | string;

  /**
   * Validate that providers array is not empty
   * @param providers - Array of provider names
   * @throws Error if no providers available
   */
  protected validateProviders(providers: string[]): void {
    if (providers.length === 0) {
      throw new Error('No providers available');
    }
  }
}
