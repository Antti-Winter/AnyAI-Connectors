/**
 * Algolia Capabilities
 * @packageDocumentation
 */

import { BaseProviderCapabilities, type CapabilitiesModelInfo } from '@anyai/core';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

/**
 * Extended model info for Algolia AI Search
 */
export interface AlgoliaModelInfo extends Omit<CapabilitiesModelInfo, 'pricing'> {
  pricing?: {
    currency: string;
    type?: string;
    unit: string;
    cost?: number;
    searches?: {
      included?: number;
      perThousand?: number;
      unit: string;
    };
    records?: {
      included?: number;
      perThousand?: number;
      unit: string;
    };
    notes?: string;
  };
}

/**
 * Recommendation criteria for Algolia plan selection
 */
export interface AlgoliaRecommendation {
  isDevelopment?: boolean;
  requiresNeuralSearch?: boolean;
  requiresSemanticSearch?: boolean;
  requiresEnterprise?: boolean;
  requiresSLA?: boolean;
  expectedSearches?: number;
  expectedRecords?: number;
  prioritizeCost?: boolean;
  prioritizePerformance?: boolean;
}

/**
 * Algolia Capabilities
 * Extends BaseProviderCapabilities with Algolia-specific functionality
 */
export class AlgoliaCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new AlgoliaCapabilities instance
   */
  constructor() {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const capabilitiesPath = join(__dirname, '..', 'capabilities');

    super(capabilitiesPath, ['en', 'fi', 'sv']);
  }

  /**
   * Get AI-readable description of Algolia capabilities
   * @param language - Language code for translations
   * @returns Description string for AI consumption
   */
  public getAIReadableDescription(language: string = 'en'): string {
    const manifest = this.getManifest();
    const models = this.getModels();
    const features = this.getFeatures();

    const description = [
      `Provider: ${manifest.provider.name}`,
      `Version: ${manifest.provider.version} (API: ${manifest.provider.apiVersion})`,
      '',
      'Key Features:',
      features['neuralsearch']?.supported
        ? '  - NeuralSearch: Hybrid vector + keyword in single API'
        : '',
      features['neural-hashing']?.supported ? '  - Neural hashing: 10x compression, no GPU' : '',
      features['instant-search']?.supported ? '  - Instant search: <1ms latency' : '',
      features['typo-tolerance']?.supported ? '  - Typo tolerance: Legendary accuracy' : '',
      features['faceting']?.supported ? '  - Faceting: Advanced filtering' : '',
      features['multilingual']?.supported ? '  - Multilingual: 45+ languages' : '',
      features['personalization']?.supported ? '  - Personalization: Real-time' : '',
      features['geo-search']?.supported ? '  - Geo-search: Location-based' : '',
      '',
      'Available Plans:',
      ...models.models.map((model) => {
        const pricing = (model as AlgoliaModelInfo).pricing;
        const modelKey = `models.${model.id}.description`;
        let priceInfo = '';
        if (pricing?.type === 'free') {
          priceInfo = ' | FREE';
        } else if (pricing?.searches?.perThousand) {
          priceInfo = ` | $${pricing.searches.perThousand}/1K searches`;
        } else if (pricing?.type === 'contact_sales' || pricing?.type === 'annual_contract') {
          priceInfo = ' | Contact sales';
        }
        return `  - ${model.name} (${model.id}): ${this.resolveI18nKey(modelKey, language)}${priceInfo}`;
      }),
    ]
      .filter(Boolean)
      .join('\n');

    return description;
  }

  /**
   * Estimate cost for Algolia usage
   * @param modelId - Plan ID
   * @param searches - Number of searches per month
   * @param records - Number of records
   * @returns Estimated monthly cost in USD
   */
  public estimateCost(modelId: string, searches: number = 0, records: number = 0): number {
    const models = this.getModels();
    const model = models.models.find((m) => m.id === modelId) as AlgoliaModelInfo | undefined;

    if (!model || !model.pricing) {
      throw new Error(`Unknown model ID: ${modelId}`);
    }

    const pricing = model.pricing;

    // Free plan
    if (pricing.type === 'free') {
      return 0;
    }

    // Contact sales plans
    if (pricing.type === 'contact_sales' || pricing.type === 'annual_contract') {
      return 0;
    }

    // Pay-as-you-go pricing
    if (pricing.type === 'payg' && pricing.searches && pricing.records) {
      let cost = 0;

      // Calculate search cost
      const searchesIncluded = pricing.searches.included || 0;
      const paidSearches = Math.max(0, searches - searchesIncluded);
      if (paidSearches > 0 && pricing.searches.perThousand) {
        cost += (paidSearches / 1000) * pricing.searches.perThousand;
      }

      // Calculate record cost
      const recordsIncluded = pricing.records.included || 0;
      const paidRecords = Math.max(0, records - recordsIncluded);
      if (paidRecords > 0 && pricing.records.perThousand) {
        cost += (paidRecords / 1000) * pricing.records.perThousand;
      }

      return cost;
    }

    return 0;
  }

  /**
   * Get recommended plan based on requirements
   * @param recommendation - Requirements and priorities
   * @returns Recommended model ID
   */
  public getRecommendedModel(recommendation: AlgoliaRecommendation): string {
    // Development/testing
    if (recommendation.isDevelopment) {
      return 'build-free';
    }

    // Enterprise requirements
    if (recommendation.requiresEnterprise || recommendation.requiresSLA) {
      return 'elevate';
    }

    // AI/Semantic search requirements
    if (recommendation.requiresNeuralSearch || recommendation.requiresSemanticSearch) {
      return 'grow-plus';
    }

    // Scale-based recommendations
    const searches = recommendation.expectedSearches || 0;
    const records = recommendation.expectedRecords || 0;

    // Very large scale
    if (searches > 5000000 || records > 50000000) {
      return 'elevate';
    }

    // Cost priority with moderate scale
    if (recommendation.prioritizeCost) {
      return 'grow-payg';
    }

    // Small scale (within free tier) - only if explicitly specified
    if (searches > 0 && records > 0 && searches <= 10000 && records <= 1000000) {
      return 'build-free';
    }

    // Default: Pay-as-you-go for flexibility
    return 'grow-payg';
  }

  /**
   * Compare this provider's capabilities with another
   * @param other - Another provider's capabilities
   * @returns Comparison result
   */
  public compareTo(other: BaseProviderCapabilities): {
    betterAt: string[];
    worseAt: string[];
    similar: string[];
  } {
    const result = {
      betterAt: [] as string[],
      worseAt: [] as string[],
      similar: [] as string[],
    };

    const thisFeatures = this.getFeatures();
    const otherFeatures = other.getFeatures();

    // Compare feature support
    for (const [feature, details] of Object.entries(thisFeatures)) {
      const thisSupported = details.supported === true;
      const otherSupported = otherFeatures[feature]?.supported === true;

      if (thisSupported && !otherSupported) {
        result.betterAt.push(feature);
      } else if (!thisSupported && otherSupported) {
        result.worseAt.push(feature);
      } else if (thisSupported && otherSupported) {
        result.similar.push(feature);
      }
    }

    return result;
  }

  /**
   * Check for deprecated models or features
   * @returns Deprecation status
   */
  public checkDeprecationStatus(): {
    hasDeprecated: boolean;
    deprecatedModels: string[];
    warnings: string[];
  } {
    // Algolia does not currently have deprecated plans
    // All plans are actively supported
    return {
      hasDeprecated: false,
      deprecatedModels: [],
      warnings: [],
    };
  }
}
