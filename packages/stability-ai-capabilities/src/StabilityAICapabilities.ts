import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Stability AI Provider Capabilities
 * Extends BaseProviderCapabilities with Stability AI-specific functionality
 */
export class StabilityAICapabilities extends BaseProviderCapabilities {
  /**
   * Create a new StabilityAICapabilities instance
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
   * Get AI-readable description of Stability AI capabilities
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
      features['img2img']?.supported ? '  - Image-to-image transformation' : '',
      features['inpainting']?.supported ? '  - Inpainting (fill masked areas)' : '',
      features['controlSketch']?.supported ? '  - Control via sketch' : '',
      features['controlStructure']?.supported ? '  - Control via structure' : '',
      features['controlStyle']?.supported ? '  - Control via style reference' : '',
      features['upscaling']?.supported ? '  - Upscaling (conservative, fast, creative modes)' : '',
      features['stylePresets']?.supported
        ? `  - ${features['stylePresets']['count']} style presets`
        : '',
      features['negativePrompts']?.supported ? '  - Negative prompts' : '',
      features['removeBackground']?.supported ? '  - Remove background' : '',
      features['searchAndReplace']?.supported ? '  - Search and replace' : '',
      features['erase']?.supported ? '  - Erase objects' : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const modelIdKey = `models.${model.id}.description`;
        const capabilities = [];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const modelAny = model as any;

        if (model.capabilities?.['textToImage']) capabilities.push('text-to-image');
        if (model.capabilities?.['img2img']) capabilities.push('img2img');
        if (model.capabilities?.['highQuality']) capabilities.push('high-quality');
        if (model.capabilities?.['cfgScale']) capabilities.push('CFG-scale');
        if (model.capabilities?.['stylePresets']) capabilities.push('style-presets');
        if (model.capabilities?.['fastGeneration']) capabilities.push('fast');

        const sizes = (modelAny.supportedSizes as string[] | undefined)?.join(', ') || 'N/A';
        const pricing = model.pricing;
        let priceInfo = '';

        if (pricing && typeof pricing === 'object' && 'pricePerImage' in pricing) {
          const price = pricing.pricePerImage as number;
          priceInfo = ` | $${price.toFixed(3)}/image`;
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

    // Currently, all Stability AI v2beta models are current
    // This method can be updated when models are deprecated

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

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const modelPricingAny = modelPricing as any;
    let pricePerImage = 0;

    if ('pricePerImage' in modelPricingAny && typeof modelPricingAny.pricePerImage === 'number') {
      pricePerImage = modelPricingAny.pricePerImage;
    }

    return pricePerImage * imageCount;
  }

  /**
   * Get recommended model for a use case
   * @param useCase - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedModel(useCase: {
    requiresControlNet?: boolean;
    requiresUpscaling?: boolean;
    requiresInpainting?: boolean;
    requiresStylePresets?: boolean;
    prioritizeCost?: boolean;
    prioritizeQuality?: boolean;
    prioritizeSpeed?: boolean;
  }): string {
    const models = this.getModels().models;

    // Filter by requirements
    const candidates = models.filter((model) => {
      // ControlNet is available for all models
      if (useCase.requiresControlNet) {
        // All models support control features
      }

      // Upscaling is a separate feature, not model-specific
      if (useCase.requiresUpscaling) {
        // All models can be used with upscaling
      }

      // Inpainting is available for all models
      if (useCase.requiresInpainting) {
        // All models support inpainting
      }

      // Style presets are only for non-SD3 models
      if (useCase.requiresStylePresets) {
        if (model.id.startsWith('sd3')) {
          return false;
        }
      }

      return true;
    });

    if (candidates.length === 0) {
      throw new Error('No models match the specified requirements');
    }

    // Sort by priority
    if (useCase.prioritizeQuality) {
      // Ultra is highest quality
      const ultra = candidates.find((m) => m.id === 'stable-image-ultra');
      if (ultra) return ultra.id;
    } else if (useCase.prioritizeCost) {
      // Core is most cost-effective
      const core = candidates.find((m) => m.id === 'stable-image-core');
      if (core) return core.id;
    } else if (useCase.prioritizeSpeed) {
      // SD3 Large Turbo is fastest
      const turbo = candidates.find((m) => m.id === 'sd3-large-turbo');
      if (turbo) return turbo.id;
    }

    const selected = candidates[0];
    if (!selected) {
      throw new Error('No suitable model found');
    }

    return selected.id;
  }
}
