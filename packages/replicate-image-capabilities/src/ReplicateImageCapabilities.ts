import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Replicate Image Provider Capabilities
 * Extends BaseProviderCapabilities with Replicate-specific functionality
 */
export class ReplicateImageCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new ReplicateImageCapabilities instance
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
   * Get AI-readable description of Replicate Image capabilities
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
      `Modalities: ${manifest.modalities.join(', ')}`,
      '',
      'Key Features:',
      features['textToImage']?.supported ? '  - Text-to-image generation' : '',
      features['asyncGeneration']?.supported
        ? '  - Asynchronous job-based generation (all models)'
        : '',
      features['customDimensions']?.supported ? '  - Custom width/height (FLUX, Recraft)' : '',
      features['textRendering']?.supported ? '  - Accurate text rendering (Ideogram V3)' : '',
      features['vectorGeneration']?.supported ? '  - SVG/vector graphics (Recraft V3)' : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const modelIdKey = `models.${model.id}.description`;
        const capabilities = [];

        if (model.capabilities?.['textToImage']) capabilities.push('text-to-image');
        if (model.capabilities?.['asyncGeneration']) capabilities.push('async');
        if (model.capabilities?.['customDimensions']) capabilities.push('custom-dimensions');
        if (model.capabilities?.['textRendering']) capabilities.push('text-rendering');
        if (model.capabilities?.['vectorGeneration']) capabilities.push('vector/SVG');
        if (model.capabilities?.['imageToImage']) capabilities.push('image-to-image');

        const aspectRatios = model.capabilities?.['aspectRatios'];
        const ratiosStr =
          Array.isArray(aspectRatios) && aspectRatios.length > 0
            ? aspectRatios.join(', ')
            : 'custom';

        const pricing = model.pricing;
        const priceInfo =
          pricing && typeof pricing === 'object' && 'perImage' in pricing
            ? ` | $${(pricing.perImage as number).toFixed(2)}/image`
            : '';

        return `  - ${model.name} (${model.id}): ${this.resolveI18nKey(modelIdKey, language)}\n    Capabilities: ${capabilities.join(', ')}\n    Aspect Ratios: ${ratiosStr}${priceInfo}`;
      }),
    ]
      .filter(Boolean)
      .join('\n');

    return description;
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

    // Currently no deprecated models in Replicate Image
    // All models (FLUX 1.1 Pro, Ideogram V3, Recraft V3, Seedream-3) are current

    return result;
  }

  /**
   * Get cost estimate for image generation
   * @param modelId - Model ID
   * @param imageCount - Number of images to generate
   * @returns Cost estimate in USD
   */
  public estimateCost(modelId: string, imageCount: number): number {
    const pricing = this.getPricing();
    const modelPricing = pricing.models[modelId];

    if (!modelPricing) {
      throw new Error(`Pricing information not available for model ${modelId}`);
    }

    const pricePerImage =
      typeof modelPricing === 'object' && 'perImage' in modelPricing
        ? (modelPricing.perImage as number)
        : 0;

    return pricePerImage * imageCount;
  }

  /**
   * Get recommended model for a use case
   * @param useCase - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedModel(useCase: {
    requiresAsync?: boolean;
    requiresTextRendering?: boolean;
    requiresVectorGeneration?: boolean;
    requiresCustomDimensions?: boolean;
    requiresImageToImage?: boolean;
    requiresStylePresets?: boolean;
    prioritizeCost?: boolean;
    prioritizeQuality?: boolean;
    prioritizeSpeed?: boolean;
  }): string {
    const models = this.getModels().models;

    // Filter by requirements
    const candidates = models.filter((model) => {
      if (useCase.requiresTextRendering && !model.capabilities?.['textRendering']) {
        return false;
      }
      if (useCase.requiresVectorGeneration && !model.capabilities?.['vectorGeneration']) {
        return false;
      }
      if (useCase.requiresImageToImage && !model.capabilities?.['imageToImage']) {
        return false;
      }
      if (useCase.requiresCustomDimensions && !model.capabilities?.['customDimensions']) {
        return false;
      }
      return true;
    });

    if (candidates.length === 0) {
      throw new Error('No models match the specified requirements');
    }

    // Sort by priority
    if (useCase.requiresTextRendering) {
      // Ideogram V3 is the specialist for text rendering
      const ideogram = candidates.find((m) => m.id === 'ideogram-v3');
      if (ideogram) return ideogram.id;
    } else if (useCase.requiresVectorGeneration) {
      // Recraft V3 is the specialist for vector/SVG generation
      const recraft = candidates.find((m) => m.id === 'recraft-v3');
      if (recraft) return recraft.id;
    } else if (useCase.requiresImageToImage) {
      // FLUX 1.1 Pro supports FLUX Redux (image-to-image)
      const flux = candidates.find((m) => m.id === 'flux-1.1-pro');
      if (flux) return flux.id;
    } else if (useCase.prioritizeCost) {
      // FLUX 1.1 Pro is the most cost-effective at $0.04/image
      const flux = candidates.find((m) => m.id === 'flux-1.1-pro');
      if (flux) return flux.id;
    } else if (useCase.prioritizeQuality) {
      // FLUX 1.1 Pro for highest quality general-purpose generation
      const flux = candidates.find((m) => m.id === 'flux-1.1-pro');
      if (flux) return flux.id;
    } else if (useCase.requiresStylePresets) {
      // Ideogram V3 has 60+ style presets
      const ideogram = candidates.find((m) => m.id === 'ideogram-v3');
      if (ideogram) return ideogram.id;
    }

    // Default to FLUX 1.1 Pro (best general-purpose model)
    const flux = candidates.find((m) => m.id === 'flux-1.1-pro');
    if (flux) return flux.id;

    const selected = candidates[0];
    if (!selected) {
      throw new Error('No suitable model found');
    }

    return selected.id;
  }
}
