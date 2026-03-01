import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * ElevenLabs Provider Capabilities
 * Extends BaseProviderCapabilities with ElevenLabs-specific functionality
 */
export class ElevenLabsCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new ElevenLabsCapabilities instance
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
   * Get AI-readable description of ElevenLabs capabilities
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
      features['streaming']?.supported ? '  - Real-time audio streaming' : '',
      features['voiceCloning']?.supported ? '  - Voice cloning (instant and professional)' : '',
      features['emotionControl']?.supported ? '  - Fine-tuned emotion control' : '',
      features['ssml']?.supported ? '  - SSML support for advanced speech control' : '',
      features['multilingualSupport']?.supported ? '  - Support for 70+ languages' : '',
      features['lowLatency']?.supported ? '  - Ultra-low latency (<75ms with Turbo)' : '',
      features['multipleFormats']?.supported ? '  - Multiple audio formats (MP3, WAV, OGG)' : '',
      features['speakerBoost']?.supported ? '  - Speaker boost for clarity' : '',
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

    // Check for deprecated models based on version
    // ElevenLabs models with v1 or older versions are considered deprecated
    for (const model of models.models) {
      if (model.id.includes('_v1') || model.id.includes('_v1_')) {
        result.hasDeprecated = true;
        result.deprecatedModels.push(model.id);
        result.warnings.push(
          `Model ${model.name} is using an older version (${model.id}). Consider upgrading to v2 or v2.5.`
        );
      }
    }

    return result;
  }

  /**
   * Get cost estimate for a given usage
   * @param modelId - Model ID
   * @param characters - Number of characters to synthesize
   * @returns Cost estimate in USD
   */
  public estimateCost(modelId: string, characters: number): number {
    const model = this.getModel(modelId);
    if (!model) {
      throw new Error(`Model ${modelId} not found`);
    }

    // Get character pricing from pricing.json features
    const pricing = this.getPricing();
    const features = pricing.features as Record<string, Record<string, number>> | undefined;
    const characterPrice = features?.['characterPricing']?.['paid'] || 0.0001; // Default to $0.0001 per character

    // Calculate cost
    const cost = characters * characterPrice;

    return cost;
  }

  /**
   * Get recommended model for a use case
   * @param useCase - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedModel(useCase: {
    requiresLowLatency?: boolean;
    requiresVoiceCloning?: boolean;
    requiresMultilingual?: boolean;
    prioritizeSpeed?: boolean;
    prioritizeCost?: boolean;
  }): string {
    const models = this.getModels().models;

    // Filter by requirements
    const candidates = models.filter((model) => {
      if (useCase.requiresLowLatency && !model.capabilities?.['lowLatency']) {
        return false;
      }
      if (useCase.requiresVoiceCloning && !model.capabilities?.['voiceCloning']) {
        return false;
      }
      if (useCase.requiresMultilingual && !model.capabilities?.['multilingualSupport']) {
        return false;
      }
      return true;
    });

    if (candidates.length === 0) {
      throw new Error('No models match the specified requirements');
    }

    // Sort by priority
    if (useCase.prioritizeSpeed || useCase.requiresLowLatency) {
      // Turbo is fastest with lowest latency
      const turbo = candidates.find((m) => m.id === 'eleven_turbo_v2_5');
      if (turbo) return turbo.id;
    }

    // Return first candidate or default model (eleven_multilingual_v2 is default)
    const defaultModel = candidates.find((m) => m.id === 'eleven_multilingual_v2');
    return defaultModel?.id || candidates[0]!.id;
  }
}
