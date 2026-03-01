/**
 * Pinecone Capabilities
 * @packageDocumentation
 */

import { BaseProviderCapabilities, type CapabilitiesModelInfo } from '@anyai/core';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

/**
 * Extended model info for Semantic Search providers
 */
export interface SemanticSearchModelInfo extends Omit<CapabilitiesModelInfo, 'pricing'> {
  pricing?: {
    currency: string;
    unit: string;
    storage?: {
      perGBPerMonth?: number;
      unit: string;
    };
    readUnits?: {
      perMillion?: number;
      unit: string;
    };
    writeUnits?: {
      perMillion?: number;
      unit: string;
    };
    perPodPerHour?: number;
    estimatedMonthly?: number;
    minimumMonthly?: number;
  };
}

/**
 * Recommendation criteria for model/index selection
 */
export interface PineconeRecommendation {
  requiresServerless?: boolean;
  requiresPodBased?: boolean;
  requiresHighPerformance?: boolean;
  requiresStorageOptimization?: boolean;
  requiresHybridSearch?: boolean;
  requiresMetadataFiltering?: boolean;
  expectedVectorCount?: number;
  expectedQueriesPerSecond?: number;
  prioritizeCost?: boolean;
  prioritizeLatency?: boolean;
}

/**
 * Pinecone Capabilities
 * Extends BaseProviderCapabilities with Pinecone-specific functionality
 */
export class PineconeCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new PineconeCapabilities instance
   */
  constructor() {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const capabilitiesPath = join(__dirname, '..', 'capabilities');

    super(capabilitiesPath, ['en', 'fi', 'sv']);
  }

  /**
   * Get AI-readable description of Pinecone capabilities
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
      features['serverlessArchitecture']?.supported ? '  - Serverless auto-scaling indexes' : '',
      features['podBasedIndexes']?.supported ? '  - Pod-based dedicated indexes' : '',
      features['hybridSearch']?.supported ? '  - Hybrid search (semantic + keyword)' : '',
      features['metadataFiltering']?.supported ? '  - Advanced metadata filtering' : '',
      features['namespaces']?.supported ? '  - Namespace support for multi-tenancy' : '',
      features['reranking']?.supported ? '  - Reranking for improved relevance' : '',
      features['multiCloudSupport']?.supported ? '  - Multi-cloud (AWS, Azure, GCP)' : '',
      '',
      'Available Index Types:',
      ...models.models.map((model) => {
        const pricing = (model as SemanticSearchModelInfo).pricing;
        const modelKey = `models.${model.id}.description`;
        let priceInfo = '';
        if (pricing?.storage) {
          priceInfo = ` | $${pricing.storage.perGBPerMonth}/GB/mo + $${pricing.readUnits?.perMillion}/M reads`;
        } else if (pricing?.perPodPerHour) {
          priceInfo = ` | $${pricing.perPodPerHour}/hour`;
        }
        return `  - ${model.name} (${model.id}): ${this.resolveI18nKey(modelKey, language)}${priceInfo}`;
      }),
    ]
      .filter(Boolean)
      .join('\n');

    return description;
  }

  /**
   * Estimate cost for Pinecone usage
   * @param modelId - Index type (serverless, serverless-enterprise, pod-*)
   * @param storageGB - Storage in GB
   * @param readUnitsMillions - Read units in millions
   * @param writeUnitsMillions - Write units in millions
   * @returns Estimated monthly cost in USD
   */
  public estimateCost(
    modelId: string,
    storageGB: number = 0,
    readUnitsMillions: number = 0,
    writeUnitsMillions: number = 0
  ): number {
    const models = this.getModels();
    const model = models.models.find((m) => m.id === modelId) as
      | SemanticSearchModelInfo
      | undefined;

    if (!model || !model.pricing) {
      throw new Error(`Unknown model ID: ${modelId}`);
    }

    const pricing = model.pricing;

    // Serverless pricing
    if (pricing.storage && pricing.readUnits && pricing.writeUnits) {
      const storageCost = storageGB * (pricing.storage.perGBPerMonth || 0);
      const readCost = readUnitsMillions * (pricing.readUnits.perMillion || 0);
      const writeCost = writeUnitsMillions * (pricing.writeUnits.perMillion || 0);
      const totalCost = storageCost + readCost + writeCost;

      // Apply minimum monthly charge if applicable
      const minimumMonthly = pricing.minimumMonthly || 0;
      return Math.max(totalCost, minimumMonthly);
    }

    // Pod-based pricing
    if (pricing.estimatedMonthly) {
      return pricing.estimatedMonthly;
    }

    return 0;
  }

  /**
   * Get recommended index type based on requirements
   * @param recommendation - Requirements and priorities
   * @returns Recommended model ID
   */
  public getRecommendedModel(recommendation: PineconeRecommendation): string {
    // Explicit serverless requirement
    if (recommendation.requiresServerless) {
      // If cost is explicitly NOT prioritized, use enterprise
      if (recommendation.prioritizeCost === false) {
        return 'serverless-enterprise';
      }
      // Default to standard serverless
      return 'serverless';
    }

    // Explicit pod-based requirement
    if (recommendation.requiresPodBased) {
      if (recommendation.requiresStorageOptimization) {
        return 'pod-s1-x1';
      }
      if (recommendation.requiresHighPerformance) {
        return 'pod-p1-x1';
      }
      return 'pod-p1-x1';
    }

    // Cost priority
    if (recommendation.prioritizeCost) {
      // Small scale: use free starter (serverless)
      if (
        (recommendation.expectedVectorCount || 0) < 1000000 &&
        (recommendation.expectedQueriesPerSecond || 0) < 10
      ) {
        return 'serverless';
      }

      // Large scale with storage optimization
      if ((recommendation.expectedVectorCount || 0) > 10000000) {
        return 'pod-s1-x1';
      }

      return 'serverless';
    }

    // Latency priority
    if (recommendation.prioritizeLatency) {
      return 'pod-p1-x1';
    }

    // Default: serverless for most use cases
    return 'serverless';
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
   * Check for deprecated models
   * @returns Deprecation status
   */
  public checkDeprecationStatus(): {
    hasDeprecated: boolean;
    deprecatedModels: string[];
    warnings: string[];
  } {
    // Pinecone does not currently have deprecated models
    // This method is kept for future compatibility
    return {
      hasDeprecated: false,
      deprecatedModels: [],
      warnings: [],
    };
  }
}
