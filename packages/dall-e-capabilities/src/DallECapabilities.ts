import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * DALL-E Provider Capabilities
 * Extends BaseProviderCapabilities with DALL-E-specific functionality
 */
export class DallECapabilities extends BaseProviderCapabilities {
  /**
   * Create a new DallECapabilities instance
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
   * Get AI-readable description of DALL-E capabilities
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
      features['imageEditing']?.supported ? '  - Image editing with masks' : '',
      features['inpainting']?.supported ? '  - Inpainting (fill masked areas)' : '',
      features['textRendering']?.supported ? '  - Accurate text rendering (GPT-Image-1)' : '',
      features['hdQuality']?.supported ? '  - HD quality image generation' : '',
      features['styles']?.supported ? '  - Style options: natural, vivid (DALL-E 3)' : '',
      features['sizes']?.supported ? '  - Multiple sizes: square, landscape, portrait' : '',
      features['batchGeneration']?.supported ? '  - Batch generation (DALL-E 2, GPT-Image-1)' : '',
      features['safetyFilters']?.supported ? '  - Content moderation with C2PA metadata' : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const modelIdKey = `models.${model.id}.description`;
        const capabilities = [];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const modelAny = model as any;

        if (model.capabilities?.['textToImage']) capabilities.push('text-to-image');
        if (model.capabilities?.['imageEditing']) capabilities.push('editing');
        if (model.capabilities?.['inpainting']) capabilities.push('inpainting');
        if (model.capabilities?.['hdQuality']) capabilities.push('HD');
        if (model.capabilities?.['textRendering']) capabilities.push('text-rendering');

        const sizes = (modelAny.supportedSizes as string[] | undefined)?.join(', ') || 'N/A';
        const pricing = model.pricing;
        let priceInfo = '';

        if (pricing && typeof pricing === 'object') {
          // For DALL-E 3
          if ('standard' in pricing && typeof pricing.standard === 'object') {
            const stdPrices = Object.values(pricing.standard as Record<string, number>);
            const hdPrices =
              'hd' in pricing && typeof pricing.hd === 'object'
                ? Object.values(pricing.hd as Record<string, number>)
                : [];
            const minPrice = Math.min(...stdPrices);
            const maxPrice = Math.max(...stdPrices, ...hdPrices);
            priceInfo = ` | $${minPrice.toFixed(2)}-$${maxPrice.toFixed(2)}/image`;
          }
          // For GPT-Image-1
          else if ('low' in pricing || 'medium' in pricing || 'high' in pricing) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const pricingAny = pricing as any;
            const prices = [
              typeof pricingAny.low === 'number' ? pricingAny.low : 0,
              typeof pricingAny.medium === 'number' ? pricingAny.medium : 0,
              typeof pricingAny.high === 'number' ? pricingAny.high : 0,
            ].filter((p) => p > 0);
            const minPrice = Math.min(...prices);
            const maxPrice = Math.max(...prices);
            priceInfo = ` | $${minPrice.toFixed(2)}-$${maxPrice.toFixed(2)}/image`;
          }
        }

        return `  - ${model.name} (${model.id}): ${this.resolveI18nKey(modelIdKey, language)}\n    Capabilities: ${capabilities.join(', ')}\n    Sizes: ${sizes}${priceInfo}`;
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

    const models = this.getModels();

    // DALL-E 2 is considered legacy (DALL-E 3 is the current generation)
    for (const model of models.models) {
      if (model.id === 'dall-e-2') {
        result.warnings.push(
          `Model ${model.name} is a legacy version. Consider using DALL-E 3 or GPT-Image-1 for better quality.`
        );
      }
    }

    return result;
  }

  /**
   * Get cost estimate for image generation
   * @param modelId - Model ID
   * @param imageCount - Number of images to generate
   * @param size - Image size (e.g., '1024x1024', '1024x1792')
   * @param quality - Quality setting ('standard', 'hd', 'low', 'medium', 'high')
   * @returns Cost estimate in USD
   */
  public estimateCost(
    modelId: string,
    imageCount: number,
    size?: string,
    quality?: string
  ): number {
    const pricing = this.getPricing();
    const modelPricing = pricing.models[modelId];

    if (!modelPricing) {
      throw new Error(`Pricing information not available for model ${modelId}`);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const modelPricingAny = modelPricing as any;
    let pricePerImage = 0;

    // DALL-E 3 pricing
    if (modelId === 'dall-e-3' && typeof modelPricingAny === 'object') {
      const qualityKey = quality || 'standard';
      const sizeKey = size || '1024x1024';

      if (
        qualityKey in modelPricingAny &&
        typeof modelPricingAny[qualityKey] === 'object' &&
        modelPricingAny[qualityKey] !== null
      ) {
        const qualityPricing = modelPricingAny[qualityKey] as Record<string, unknown>;
        if (sizeKey in qualityPricing && typeof qualityPricing[sizeKey] === 'number') {
          pricePerImage = qualityPricing[sizeKey];
        } else {
          // Default to first available size
          const firstPrice = Object.values(qualityPricing).find((p) => typeof p === 'number');
          pricePerImage = typeof firstPrice === 'number' ? firstPrice : 0;
        }
      }
    }
    // DALL-E 2 pricing
    else if (modelId === 'dall-e-2' && typeof modelPricingAny === 'object') {
      if ('standard' in modelPricingAny && typeof modelPricingAny.standard === 'object') {
        const standardPricing = modelPricingAny.standard as Record<string, unknown>;
        const sizeKey = size || '1024x1024';
        if (sizeKey in standardPricing && typeof standardPricing[sizeKey] === 'number') {
          pricePerImage = standardPricing[sizeKey];
        } else {
          const firstPrice = Object.values(standardPricing).find((p) => typeof p === 'number');
          pricePerImage = typeof firstPrice === 'number' ? firstPrice : 0;
        }
      }
    }
    // GPT-Image-1 pricing
    else if (modelId === 'gpt-image-1' && typeof modelPricingAny === 'object') {
      const qualityKey = quality || 'medium';
      if (qualityKey in modelPricingAny && typeof modelPricingAny[qualityKey] === 'number') {
        pricePerImage = modelPricingAny[qualityKey];
      } else {
        // Default to medium quality
        pricePerImage = typeof modelPricingAny.medium === 'number' ? modelPricingAny.medium : 0.04;
      }
    }

    return pricePerImage * imageCount;
  }

  /**
   * Get recommended model for a use case
   * @param useCase - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedModel(useCase: {
    requiresHD?: boolean;
    requiresEditing?: boolean;
    requiresInpainting?: boolean;
    requiresTextRendering?: boolean;
    requiresBatch?: boolean;
    requiresStyle?: boolean;
    prioritizeCost?: boolean;
    prioritizeQuality?: boolean;
  }): string {
    const models = this.getModels().models;

    // Filter by requirements
    const candidates = models.filter((model) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const modelAny = model as any;
      if (useCase.requiresEditing && !model.capabilities?.['imageEditing']) {
        return false;
      }
      if (useCase.requiresInpainting && !model.capabilities?.['inpainting']) {
        return false;
      }
      if (useCase.requiresTextRendering && !model.capabilities?.['textRendering']) {
        return false;
      }
      if (useCase.requiresBatch && modelAny.maxImagesPerRequest === 1) {
        return false;
      }
      if (useCase.requiresStyle) {
        const styles = model.capabilities?.['styles'];
        if (!styles || (Array.isArray(styles) && styles.length === 0)) {
          return false;
        }
      }
      return true;
    });

    if (candidates.length === 0) {
      throw new Error('No models match the specified requirements');
    }

    // Sort by priority
    if (useCase.requiresTextRendering) {
      // GPT-Image-1 is the only model with accurate text rendering
      const gptImage = candidates.find((m) => m.id === 'gpt-image-1');
      if (gptImage) return gptImage.id;
    } else if (useCase.requiresInpainting || useCase.requiresEditing) {
      // Prefer GPT-Image-1 for advanced editing, fall back to DALL-E 2
      const gptImage = candidates.find((m) => m.id === 'gpt-image-1');
      if (gptImage) return gptImage.id;
      const dalle2 = candidates.find((m) => m.id === 'dall-e-2');
      if (dalle2) return dalle2.id;
    } else if (useCase.prioritizeQuality || useCase.requiresHD || useCase.requiresStyle) {
      // DALL-E 3 for highest quality and style options
      const dalle3 = candidates.find((m) => m.id === 'dall-e-3');
      if (dalle3) return dalle3.id;
    } else if (useCase.prioritizeCost) {
      // DALL-E 2 is the most cost-effective
      const dalle2 = candidates.find((m) => m.id === 'dall-e-2');
      if (dalle2) return dalle2.id;
    }

    const selected = candidates[0];
    if (!selected) {
      throw new Error('No suitable model found');
    }

    return selected.id;
  }
}
