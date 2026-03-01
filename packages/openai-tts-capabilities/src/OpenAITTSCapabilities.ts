import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * OpenAI TTS Provider Capabilities
 * Extends BaseProviderCapabilities with OpenAI-specific functionality
 */
export class OpenAITTSCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new OpenAITTSCapabilities instance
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
   * Get AI-readable description of OpenAI TTS capabilities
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
      features['speedControl']?.supported ? '  - Adjustable speech speed (0.25x - 4.0x)' : '',
      features['emotionControl']?.supported ? '  - Emotion control (gpt-4o-mini-tts)' : '',
      features['voiceSelection']?.supported ? '  - 6 high-quality voices' : '',
      features['audioFormats']?.supported ? '  - Multiple audio formats' : '',
      features['multilingualSupport']?.supported ? '  - Support for 15+ languages' : '',
      features['modelVariants']?.supported ? '  - Multiple quality tiers' : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const modelIdKey = `models.${model.id}.description`;
        const description = this.resolveI18nKey(modelIdKey, language);
        const pricing = model.pricing;
        return `  - ${model.name} (${model.id}): ${description}${pricing ? ` | $${pricing.outputTokenPrice} per ${pricing.unit}` : ''}`;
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

    // OpenAI TTS models are relatively new and stable
    // No deprecated models at this time

    return result;
  }

  /**
   * Get cost estimate for a given usage
   * @param modelId - Model ID
   * @param characters - Number of characters
   * @returns Cost estimate in USD
   */
  public estimateCost(modelId: string, characters: number): number {
    const model = this.getModel(modelId);
    if (!model?.pricing) {
      throw new Error(`Pricing information not available for model ${modelId}`);
    }

    const { outputTokenPrice, unit } = model.pricing;

    if (!outputTokenPrice) {
      return 0;
    }

    // Convert pricing based on unit
    if (unit === '1K characters') {
      return (characters / 1000) * outputTokenPrice;
    }

    return characters * outputTokenPrice;
  }

  /**
   * Get recommended model for a use case
   * @param useCase - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedModel(useCase: {
    requiresEmotionControl?: boolean;
    prioritizeCost?: boolean;
    prioritizeSpeed?: boolean;
    prioritizeQuality?: boolean;
  }): string {
    const models = this.getModels().models;

    // Filter by requirements
    const candidates = models.filter((model) => {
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
      candidates.sort((a, b) => {
        const aCost = a.pricing?.outputTokenPrice || 0;
        const bCost = b.pricing?.outputTokenPrice || 0;
        return aCost - bCost;
      });
    } else if (useCase.prioritizeSpeed) {
      // tts-1 is fastest
      const speedRanking = ['tts-1', 'gpt-4o-mini-tts', 'tts-1-hd'];
      candidates.sort((a, b) => {
        const aIndex = speedRanking.indexOf(a.id);
        const bIndex = speedRanking.indexOf(b.id);
        return aIndex - bIndex;
      });
    } else if (useCase.prioritizeQuality) {
      // tts-1-hd and gpt-4o-mini-tts are highest quality
      const qualityRanking = ['tts-1-hd', 'gpt-4o-mini-tts', 'tts-1'];
      candidates.sort((a, b) => {
        const aIndex = qualityRanking.indexOf(a.id);
        const bIndex = qualityRanking.indexOf(b.id);
        return aIndex - bIndex;
      });
    }

    const selected = candidates[0];
    if (!selected) {
      throw new Error('No suitable model found');
    }

    return selected.id;
  }
}
