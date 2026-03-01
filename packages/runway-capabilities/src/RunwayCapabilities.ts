import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Runway ML Provider Capabilities
 * Extends BaseProviderCapabilities with Runway-specific functionality
 */
export class RunwayCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new RunwayCapabilities instance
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
   * Get AI-readable description of Runway capabilities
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
      features['imageToVideo']?.supported ? '  - Image-to-video generation' : '',
      features['textToVideo']?.supported ? '  - Text-to-video generation' : '',
      features['asyncGeneration']?.supported ? '  - Asynchronous job management' : '',
      features['highResolution']?.supported ? '  - 720p and 1080p resolution support' : '',
      features['seedControl']?.supported ? '  - Reproducible results with seed parameter' : '',
      features['flexibleDuration']?.supported ? '  - Flexible video duration (2-10s)' : '',
      features['fastProcessing']?.supported ? '  - Fast processing with Turbo models' : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const modelIdKey = `models.${model.id}.description`;
        const description = this.resolveI18nKey(modelIdKey, language);
        return `  - ${model.name} (${model.id}): ${description}`;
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

    // Check for deprecated models (Gen-1 or Gen-2 would be deprecated)
    for (const model of models.models) {
      if (model.id.includes('gen1') || model.id.includes('gen2')) {
        result.hasDeprecated = true;
        result.deprecatedModels.push(model.id);
        result.warnings.push(
          `Model ${model.name} is deprecated. Consider upgrading to Gen-3 or Gen-4.`
        );
      }
    }

    return result;
  }

  /**
   * Get cost estimate for video generation
   * @param modelId - Model ID
   * @param durationSeconds - Video duration in seconds
   * @returns Cost estimate in USD
   */
  public estimateCost(modelId: string, durationSeconds: number): number {
    const model = this.getModel(modelId);
    if (!model) {
      throw new Error(`Model ${modelId} not found`);
    }

    // Get per-second pricing from model pricing
    const pricePerSecond = model.pricing?.outputTokenPrice || 0.05; // Default to $0.05 per second

    // Calculate cost
    const cost = durationSeconds * pricePerSecond;

    return cost;
  }

  /**
   * Get recommended model for a use case
   * @param useCase - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedModel(useCase: {
    requiresImageToVideo?: boolean;
    requiresTextToVideo?: boolean;
    prioritizeSpeed?: boolean;
    prioritizeCost?: boolean;
    prioritizeQuality?: boolean;
  }): string {
    const models = this.getModels().models;

    // Filter by requirements
    const candidates = models.filter((model) => {
      if (useCase.requiresImageToVideo && !model.capabilities?.['imageToVideo']) {
        return false;
      }
      if (useCase.requiresTextToVideo && !model.capabilities?.['textToVideo']) {
        return false;
      }
      return true;
    });

    if (candidates.length === 0) {
      throw new Error('No models match the specified requirements');
    }

    // Sort by priority
    if (useCase.prioritizeSpeed) {
      // Gen-4 Turbo or Veo3.1 Fast are fastest
      const turbo = candidates.find((m) => m.id === 'gen4_turbo');
      if (turbo) return turbo.id;
      const veoFast = candidates.find((m) => m.id === 'veo3.1_fast');
      if (veoFast) return veoFast.id;
    }

    if (useCase.prioritizeCost) {
      // Veo3.1 Fast has lowest cost
      const veoFast = candidates.find((m) => m.id === 'veo3.1_fast');
      if (veoFast) return veoFast.id;
    }

    if (useCase.prioritizeQuality) {
      // Gen-3a Turbo or Veo3.1 for quality
      const gen3a = candidates.find((m) => m.id === 'gen3a_turbo');
      if (gen3a) return gen3a.id;
      const veo31 = candidates.find((m) => m.id === 'veo3.1');
      if (veo31) return veo31.id;
    }

    // Return first candidate (default: gen4_turbo for image-to-video, veo3.1_fast for text-to-video)
    const gen4 = candidates.find((m) => m.id === 'gen4_turbo');
    if (gen4) return gen4.id;

    return candidates[0]!.id;
  }
}
