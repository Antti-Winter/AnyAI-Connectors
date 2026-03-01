/**
 * OpenAI Moderation Provider Capabilities
 * @packageDocumentation
 */

import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * OpenAI Moderation Provider Capabilities
 * Extends BaseProviderCapabilities with OpenAI Moderation-specific functionality
 */
export class OpenAIModerationCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new OpenAIModerationCapabilities instance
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
   * Get AI-readable description of OpenAI Moderation capabilities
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
      const pricing = model.pricing as (typeof model.pricing & { perRequest?: number }) | undefined;
      const priceStr =
        pricing?.perRequest !== undefined
          ? pricing.perRequest === 0
            ? ' | Free'
            : ` | $${pricing.perRequest} per request`
          : '';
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
   * Estimate cost for moderation requests
   * @param modelId - Model ID
   * @param requests - Number of moderation requests
   * @returns Cost estimate in USD (always 0 for OpenAI Moderation)
   */
  public estimateCost(modelId: string, requests: number): number {
    const models = this.getModels();
    const model = models.models.find((m) => m.id === modelId);

    if (!model) {
      throw new Error(`Model ${modelId} not found`);
    }

    const pricing = model.pricing as (typeof model.pricing & { perRequest?: number }) | undefined;

    if (pricing?.perRequest === undefined && pricing?.perRequest !== 0) {
      throw new Error(`Pricing information not available for model ${modelId}`);
    }

    return pricing.perRequest * requests;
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
    multimodal?: boolean;
  }): string {
    const models = this.getModels().models;

    if (models.length === 0) {
      throw new Error('No models available');
    }

    // For OpenAI Moderation, all models are free
    // Recommend omni-moderation-latest for best features
    // (multimodal, enhanced accuracy, additional categories)
    if (useCase.multimodal !== false) {
      return 'omni-moderation-latest';
    }

    // If user explicitly doesn't want multimodal, recommend text-only
    if (useCase.multimodal === false) {
      return 'text-moderation-latest';
    }

    // Default to omni-moderation-latest (best model)
    return 'omni-moderation-latest';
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
