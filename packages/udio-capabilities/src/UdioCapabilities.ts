/**
 * Udio AI Provider Capabilities
 * @packageDocumentation
 */

import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Udio AI Provider Capabilities
 * Extends BaseProviderCapabilities with Udio-specific functionality
 */
export class UdioCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new UdioCapabilities instance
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
   * Get AI-readable description of Udio AI capabilities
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
  }): string {
    const models = this.getModels().models;

    if (models.length === 0) {
      throw new Error('No models available');
    }

    // Sort by priority
    if (useCase.prioritizeSpeed) {
      // udio-v1.5-allegro is fastest
      return 'udio-v1.5-allegro';
    } else if (useCase.prioritizeCost) {
      // udio-v1.5 has lower cost
      const sorted = [...models].sort((a, b) => {
        const aCost = a.pricing?.perGeneration || Infinity;
        const bCost = b.pricing?.perGeneration || Infinity;
        return aCost - bCost;
      });
      const selected = sorted[0];
      if (!selected) {
        throw new Error('No suitable model found');
      }
      return selected.id;
    } else {
      // Default to quality (udio-v1.5)
      return 'udio-v1.5';
    }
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
    // Currently no models are marked as deprecated
    // Future deprecation logic can be added here

    return result;
  }
}
