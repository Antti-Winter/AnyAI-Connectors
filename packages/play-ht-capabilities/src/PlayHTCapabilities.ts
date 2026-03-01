import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Play.ht Provider Capabilities
 * Extends BaseProviderCapabilities with Play.ht-specific functionality
 */
export class PlayHTCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new PlayHTCapabilities instance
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
   * Sanitize model ID for use in i18n keys
   * @param modelId - Original model ID
   * @returns Sanitized model ID (dots replaced with hyphens)
   */
  private sanitizeModelId(modelId: string): string {
    return modelId.replace(/\./g, '-');
  }

  /**
   * Get AI-readable description of Play.ht capabilities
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
      features['streaming']?.supported ? '  - Real-time audio streaming (HTTP and WebSocket)' : '',
      features['voiceCloning']?.supported
        ? '  - Voice cloning (instant: 30s, professional: 2-3h)'
        : '',
      features['emotionControl']?.supported
        ? '  - Emotion control with temperature and style tags'
        : '',
      features['multilingualSupport']?.supported
        ? '  - Support for 142 languages with auto-detection'
        : '',
      features['multipleVoices']?.supported ? '  - Access to 900+ ultra-realistic AI voices' : '',
      features['multipleFormats']?.supported
        ? '  - Multiple audio formats (MP3, WAV, OGG, FLAC)'
        : '',
      features['speedControl']?.supported ? '  - Adjustable speech speed (0.5x to 2.0x)' : '',
      features['qualityTiers']?.supported
        ? '  - Quality tiers: draft, low, medium, high, premium'
        : '',
      features['httpStreaming']?.supported ? '  - HTTP streaming for real-time playback' : '',
      features['webSocketStreaming']?.supported
        ? '  - WebSocket streaming for low-latency applications'
        : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const sanitizedId = this.sanitizeModelId(model.id);
        const modelIdKey = `models.${sanitizedId}.description`;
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
    // Play.ht models with v1 or PlayHT1.0 are considered deprecated
    for (const model of models.models) {
      if (
        model.id.includes('_v1') ||
        model.id.includes('PlayHT1.0') ||
        model.id.includes('Play1.0')
      ) {
        result.hasDeprecated = true;
        result.deprecatedModels.push(model.id);
        result.warnings.push(
          `Model ${model.name} is using an older version (${model.id}). Consider upgrading to Play3.0 or PlayHT2.0.`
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

    // Get character pricing from model's pricing or default from pricing.json
    let characterPrice = model.pricing?.outputTokenPrice || 0;

    // If not in model pricing, use pricing.json features
    if (characterPrice === 0) {
      const pricing = this.getPricing();
      const features = pricing.features as Record<string, Record<string, number>> | undefined;
      characterPrice = features?.['characterPricing']?.['paid'] || 0.00015; // Default to $0.00015 per character
    }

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
    requiresEmotionControl?: boolean;
    prioritizeSpeed?: boolean;
    prioritizeCost?: boolean;
    prioritizeQuality?: boolean;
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
      if (useCase.requiresEmotionControl && !model.capabilities?.['emotionControl']) {
        return false;
      }
      return true;
    });

    if (candidates.length === 0) {
      throw new Error('No models match the specified requirements');
    }

    // Sort by priority
    if (useCase.prioritizeCost) {
      // Play3.0-mini is the most cost-effective
      const mini = candidates.find((m) => m.id === 'Play3.0-mini');
      if (mini) return mini.id;
    }

    if (useCase.prioritizeSpeed || useCase.requiresLowLatency) {
      // Play3.0-mini is fastest
      const mini = candidates.find((m) => m.id === 'Play3.0-mini');
      if (mini) return mini.id;
    }

    if (useCase.prioritizeQuality) {
      // PlayHT2.0 is highest quality
      const playht20 = candidates.find((m) => m.id === 'PlayHT2.0');
      if (playht20) return playht20.id;
    }

    // Default to PlayHT2.0-turbo for balanced speed and quality
    const turbo = candidates.find((m) => m.id === 'PlayHT2.0-turbo');
    return turbo?.id || candidates[0]!.id;
  }
}
