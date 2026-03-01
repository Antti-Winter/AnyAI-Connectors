/**
 * Suno AI Provider Capabilities
 * @packageDocumentation
 */

import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Suno AI Provider Capabilities
 * Extends BaseProviderCapabilities with Suno-specific functionality
 */
export class SunoCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new SunoCapabilities instance
   */
  constructor() {
    // Get the path to the capabilities directory
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const capabilitiesPath = join(__dirname, '..', 'capabilities');

    // Initialize with supported languages
    super(capabilitiesPath, ['en', 'fi', 'sv']);
  }

  /**
   * Get AI-readable description of Suno AI capabilities
   * @param language - Language code for translations
   * @returns Description string for AI consumption
   */
  public getAIReadableDescription(language: string = 'en'): string {
    const manifest = this.getManifest();
    const models = this.getModels();
    const features = this.getFeatures();

    const supportedFeatures = Object.entries(features)
      .filter(([_, feature]) => feature?.supported === true)
      .map(([featureName]) => {
        const translation = this.resolveI18nKey(`features.${featureName}`, language);
        return `  - ${translation}`;
      })
      .filter((line) => !line.includes('features.'));

    const modelDescriptions = models.models.map((model) => {
      const modelKey = `models.${model.id}.description`;
      const description = this.resolveI18nKey(modelKey, language);
      const pricing = model.pricing;
      const priceStr = pricing?.perGeneration ? ` | $${pricing.perGeneration} per generation` : '';
      return `  - ${model.name} (${model.id}): ${description}${priceStr}`;
    });

    const description = [
      `Provider: ${manifest.provider.name}`,
      `Version: ${manifest.provider.version} (API: ${manifest.provider.apiVersion})`,
      '',
      'Key Features:',
      ...supportedFeatures,
      '',
      'Available Models:',
      ...modelDescriptions,
    ].join('\n');

    return description;
  }

  /**
   * Estimate cost for music generation
   * @param modelId - Model ID
   * @param generations - Number of generations
   * @returns Cost estimate in USD
   */
  public estimateCost(modelId: string, generations: number): number {
    const models = this.getModels();
    const model = models.models.find((m) => m.id === modelId);

    if (!model?.pricing?.perGeneration) {
      throw new Error(`Pricing information not available for model ${modelId}`);
    }

    return model.pricing.perGeneration * generations;
  }

  /**
   * Get recommended model for a use case
   * @param useCase - Use case requirements
   * @returns Recommended model ID
   */
  public getRecommendedModel(useCase: {
    prioritizeQuality?: boolean;
    prioritizeCost?: boolean;
    prioritizeSpeed?: boolean;
    requiresStemExport?: boolean;
  }): string {
    const models = this.getModels().models;

    // Filter by requirements
    const candidates = models.filter((model) => {
      if (useCase.requiresStemExport && !model.capabilities?.['stemExport']) {
        // Only chirp-v5 supports stem export
        return model.id === 'chirp-v5';
      }
      return true;
    });

    if (candidates.length === 0) {
      throw new Error('No models match the specified requirements');
    }

    // Sort by priority
    if (useCase.prioritizeQuality) {
      // chirp-v5 has highest quality (ELO score 1293)
      return 'chirp-v5';
    } else if (useCase.prioritizeCost) {
      // chirp-v3-5 and chirp-v4 have lowest cost ($0.01)
      // Sort by cost, then by model order (chirp-v3-5 comes before chirp-v4)
      candidates.sort((a, b) => {
        const aCost = a.pricing?.perGeneration || Infinity;
        const bCost = b.pricing?.perGeneration || Infinity;
        if (aCost === bCost) {
          // If costs are equal, prefer chirp-v3-5 over chirp-v4
          const modelOrder = [
            'chirp-v3-5',
            'chirp-v4',
            'chirp-v4-5',
            'chirp-v4-5-plus',
            'chirp-v5',
          ];
          return modelOrder.indexOf(a.id) - modelOrder.indexOf(b.id);
        }
        return aCost - bCost;
      });
    } else if (useCase.prioritizeSpeed) {
      // chirp-v4-5 has fastest generation with excellent prompts
      return 'chirp-v4-5';
    }

    const selected = candidates[0];
    if (!selected) {
      throw new Error('No suitable model found');
    }

    return selected.id;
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

    const ourFeatures = this.getFeatures();
    const theirFeatures = other.getFeatures();

    for (const featureName of Object.keys(ourFeatures)) {
      const ourFeature = ourFeatures[featureName];
      const theirFeature = theirFeatures[featureName];

      if (!ourFeature) continue;

      if (ourFeature.supported && !theirFeature?.supported) {
        result.betterAt.push(featureName);
      } else if (!ourFeature.supported && theirFeature?.supported) {
        result.worseAt.push(featureName);
      } else if (ourFeature.supported && theirFeature?.supported) {
        result.similar.push(featureName);
      }
    }

    return result;
  }

  /**
   * Check if any models or features are deprecated
   * @returns Deprecation information
   */
  public checkDeprecationStatus(): {
    hasDeprecated: boolean;
    deprecatedModels: string[];
    warnings: string[];
  } {
    const result = {
      hasDeprecated: false,
      deprecatedModels: [] as string[],
      warnings: [] as string[],
    };

    // Reserved for future deprecation logic
    // const _models = this.getModels();

    // Check for deprecated models
    // Currently no models are marked as deprecated
    // Future deprecation logic can be added here

    return result;
  }
}
