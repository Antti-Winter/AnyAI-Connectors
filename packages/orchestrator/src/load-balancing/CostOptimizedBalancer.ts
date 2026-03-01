/**
 * Cost-Optimized Load Balancer
 *
 * Selects providers based on lowest per-request cost from CapabilitiesRegistry.
 * Falls back to historical total cost if registry is not available.
 * Useful for budget-conscious applications.
 */

import { LoadBalancer } from './LoadBalancer.js';
import type { ProviderStats } from '../types/stats.js';
import type { CapabilitiesRegistry, ProviderType } from '@anyai/core';
import type { Modality } from '../types/config.js';

/**
 * Modality to CapabilitiesRegistry type mapping
 */
const MODALITY_TO_REGISTRY_TYPE: Record<Modality, ProviderType> = {
  text: 'llm',
  image: 'imagegen',
  video: 'videogen',
  audio: 'tts',
  music: 'musicgen',
};

export class CostOptimizedBalancer extends LoadBalancer {
  private registry?: CapabilitiesRegistry;

  /**
   * Creates a new CostOptimizedBalancer
   *
   * @param registry - Optional CapabilitiesRegistry for pricing lookups
   */
  constructor(registry?: CapabilitiesRegistry) {
    super();
    this.registry = registry;
  }

  /**
   * Selects the provider with the lowest per-request cost
   *
   * Uses CapabilitiesRegistry to get real-time pricing if available,
   * otherwise falls back to historical totalCost from stats.
   *
   * @param providers - List of available provider names
   * @param stats - Provider statistics including historical cost data
   * @param modality - Optional modality for registry type mapping (default: 'text')
   * @returns Selected provider name
   */
  public async selectProvider(
    providers: string[],
    stats: Map<string, ProviderStats>,
    modality: Modality = 'text'
  ): Promise<string> {
    this.validateProviders(providers);

    let minCost = Number.MAX_SAFE_INTEGER;
    let selectedProvider = providers[0];

    for (const provider of providers) {
      let cost: number;

      // Try to get cost from CapabilitiesRegistry first
      if (this.registry) {
        const registryType = MODALITY_TO_REGISTRY_TYPE[modality];
        const capabilities = this.registry.get(registryType, provider);

        if (capabilities && 'pricing' in capabilities) {
          // Use inputCost from capabilities
          const pricing = capabilities.pricing as { inputCost?: number };
          cost = Math.max(0, pricing.inputCost ?? 0);
        } else {
          // Fallback to historical totalCost if provider not in registry
          const providerStats = stats.get(provider);
          cost = Math.max(0, providerStats?.totalCost ?? 0);
        }
      } else {
        // Fallback to historical totalCost if registry not available
        const providerStats = stats.get(provider);
        cost = Math.max(0, providerStats?.totalCost ?? 0);
      }

      if (cost < minCost) {
        minCost = cost;
        selectedProvider = provider;
      }
    }

    if (!selectedProvider) {
      throw new Error('Failed to select provider');
    }

    return selectedProvider;
  }
}
