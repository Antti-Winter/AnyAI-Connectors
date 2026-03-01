/**
 * Weaviate Capabilities
 * @packageDocumentation
 */

import { BaseProviderCapabilities, type CapabilitiesModelInfo } from '@anyai/core';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

/**
 * Extended model info for Weaviate vector database
 */
export interface WeaviateModelInfo extends Omit<CapabilitiesModelInfo, 'pricing'> {
  pricing?: {
    currency: string;
    type?: string;
    unit: string;
    cost?: number;
    dimensions?: {
      perMillion?: number;
      unit: string;
    };
    estimatedAnnual?: number;
    minimumMonthly?: number;
    trialDuration?: string;
    notes?: string;
  };
}

/**
 * Recommendation criteria for Weaviate deployment selection
 */
export interface WeaviateRecommendation {
  requiresSelfHosted?: boolean;
  requiresManaged?: boolean;
  requiresOpenSource?: boolean;
  requiresHighAvailability?: boolean;
  requiresDataResidency?: boolean;
  requiresHybridSearch?: boolean;
  requiresGraphQL?: boolean;
  expectedVectorCount?: number;
  expectedQueriesPerSecond?: number;
  vectorDimensions?: number;
  prioritizeCost?: boolean;
  prioritizeControl?: boolean;
  prioritizeLatency?: boolean;
}

/**
 * Weaviate Capabilities
 * Extends BaseProviderCapabilities with Weaviate-specific functionality
 */
export class WeaviateCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new WeaviateCapabilities instance
   */
  constructor() {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const capabilitiesPath = join(__dirname, '..', 'capabilities');

    super(capabilitiesPath, ['en', 'fi', 'sv']);
  }

  /**
   * Get AI-readable description of Weaviate capabilities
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
      features['open-source']?.supported ? '  - Open source (BSD-3-Clause license)' : '',
      features['self-hosted']?.supported ? '  - Self-hosted deployment option' : '',
      features['managed-cloud']?.supported ? '  - Managed cloud instances' : '',
      features['hybrid-search']?.supported ? '  - Hybrid search (semantic + BM25)' : '',
      features['graphql-api']?.supported ? '  - GraphQL API for flexible queries' : '',
      features['grpc-api']?.supported ? '  - gRPC API for high performance' : '',
      features['metadata-filtering']?.supported ? '  - Advanced metadata filtering' : '',
      features['multi-vectors']?.supported ? '  - Multi-vector support' : '',
      features['multi-tenancy']?.supported ? '  - Multi-tenancy for SaaS' : '',
      features['replication']?.supported ? '  - Replication for high availability' : '',
      features['multi-cloud']?.supported ? '  - Multi-cloud (AWS, GCP, Azure)' : '',
      '',
      'Available Deployment Options:',
      ...models.models.map((model) => {
        const pricing = (model as WeaviateModelInfo).pricing;
        const modelKey = `models.${model.id}.description`;
        let priceInfo = '';
        if (pricing?.type === 'free') {
          priceInfo = ' | FREE';
        } else if (pricing?.dimensions?.perMillion) {
          priceInfo = ` | $${pricing.dimensions.perMillion}/M dimensions`;
        } else if (pricing?.estimatedAnnual) {
          priceInfo = ` | ~$${pricing.estimatedAnnual}/year`;
        } else if (pricing?.type === 'trial') {
          priceInfo = ` | FREE (${pricing.trialDuration})`;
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
   * Estimate cost for Weaviate Serverless usage
   * @param modelId - Deployment type
   * @param objectCount - Number of objects (vectors)
   * @param dimensions - Vector dimensions
   * @returns Estimated monthly cost in USD
   */
  public estimateCost(modelId: string, objectCount: number = 0, dimensions: number = 1536): number {
    const models = this.getModels();
    const model = models.models.find((m) => m.id === modelId) as WeaviateModelInfo | undefined;

    if (!model || !model.pricing) {
      throw new Error(`Unknown model ID: ${modelId}`);
    }

    const pricing = model.pricing;

    // Free options
    if (pricing.type === 'free' || pricing.cost === 0) {
      return 0;
    }

    // Trial/Sandbox
    if (pricing.type === 'trial') {
      return 0;
    }

    // Serverless pricing (dimensions-based)
    if (pricing.dimensions && pricing.dimensions.perMillion) {
      const totalDimensions = objectCount * dimensions;
      const dimensionsInMillions = totalDimensions / 1000000;
      const cost = dimensionsInMillions * pricing.dimensions.perMillion;

      // Apply minimum monthly charge if applicable
      const minimumMonthly = pricing.minimumMonthly || 0;
      return Math.max(cost, minimumMonthly);
    }

    // Annual/Enterprise pricing
    if (pricing.estimatedAnnual) {
      return pricing.estimatedAnnual / 12; // Monthly estimate
    }

    // Contact sales
    if (pricing.type === 'contact_sales' || pricing.type === 'annual_contract') {
      return 0; // Unknown, requires custom quote
    }

    return 0;
  }

  /**
   * Get recommended deployment type based on requirements
   * @param recommendation - Requirements and priorities
   * @returns Recommended model ID
   */
  public getRecommendedModel(recommendation: WeaviateRecommendation): string {
    // Explicit self-hosted requirement
    if (recommendation.requiresSelfHosted || recommendation.requiresOpenSource) {
      return 'self-hosted';
    }

    // Data residency or compliance requirements (BYOC)
    if (recommendation.requiresDataResidency) {
      return 'byoc';
    }

    // High availability and enterprise features
    if (recommendation.requiresHighAvailability) {
      return 'enterprise-dedicated';
    }

    // Control priority (self-hosted or BYOC)
    if (recommendation.prioritizeControl) {
      if (recommendation.requiresManaged) {
        return 'byoc'; // Managed but in your cloud
      }
      return 'self-hosted'; // Full control
    }

    // Cost priority
    if (recommendation.prioritizeCost) {
      // If managed is required, use serverless (cheapest managed option)
      if (recommendation.requiresManaged) {
        return 'serverless-standard';
      }

      // Very small scale: self-hosted can be free
      if (
        (recommendation.expectedVectorCount || 0) < 100000 &&
        (recommendation.expectedQueriesPerSecond || 0) < 5
      ) {
        return 'self-hosted';
      }

      // Default to self-hosted for cost savings
      return 'self-hosted';
    }

    // Latency priority (dedicated resources)
    if (recommendation.prioritizeLatency) {
      return 'enterprise-dedicated';
    }

    // Managed cloud preference
    if (recommendation.requiresManaged) {
      // Large scale enterprise
      if (
        (recommendation.expectedVectorCount || 0) > 10000000 ||
        (recommendation.expectedQueriesPerSecond || 0) > 100
      ) {
        return 'enterprise-dedicated';
      }

      // Default managed option
      return 'serverless-standard';
    }

    // Default: serverless for managed, self-hosted for cost
    return 'serverless-standard';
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
    // Weaviate does not currently have deprecated deployment options
    // v2 client is deprecated but that's handled by the SDK
    return {
      hasDeprecated: false,
      deprecatedModels: [],
      warnings: ['Weaviate TypeScript client v2 is deprecated'],
    };
  }
}
