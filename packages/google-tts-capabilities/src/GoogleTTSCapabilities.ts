import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Google Cloud Text-to-Speech Provider Capabilities
 * Extends BaseProviderCapabilities with Google TTS-specific functionality
 */
export class GoogleTTSCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new GoogleTTSCapabilities instance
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
   * Get AI-readable description of Google Cloud TTS capabilities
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
      features['ssml']?.supported ? '  - Advanced SSML support for prosody and pronunciation' : '',
      features['multilingualSupport']?.supported
        ? '  - Support for 100+ languages and locales'
        : '',
      features['audioProfiles']?.supported
        ? '  - Audio profiles for different playback scenarios'
        : '',
      features['voiceEffects']?.supported ? '  - Voice effects and transformations' : '',
      features['customPronunciation']?.supported
        ? '  - Custom pronunciation with phonemes and IPA'
        : '',
      features['timepoint']?.supported ? '  - Word-level timing information' : '',
      features['audioFormats']?.supported ? '  - Multiple audio formats (WAV, MP3, OGG)' : '',
      features['customSampleRates']?.supported ? '  - Flexible sample rates (8-48kHz)' : '',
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

    // Google Cloud TTS maintains active models
    // No known deprecated models as of 2025-01-27

    return result;
  }

  /**
   * Get cost estimate for TTS usage
   * @param modelId - Model ID (neural2, wavenet, standard, studio)
   * @param characters - Number of characters to synthesize
   * @returns Cost estimate in USD
   */
  public estimateCost(modelId: string, characters: number): number {
    const model = this.getModel(modelId);
    if (!model) {
      throw new Error(`Model ${modelId} not found`);
    }

    if (!model.pricing) {
      throw new Error(`Pricing information not available for model ${modelId}`);
    }

    const { outputTokenPrice, unit } = model.pricing;

    if (!outputTokenPrice) {
      return 0;
    }

    if (unit === '1M characters') {
      // Calculate cost per character
      return (characters / 1_000_000) * outputTokenPrice;
    }

    return 0;
  }

  /**
   * Get recommended model for a TTS use case
   * @param useCase - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedModel(useCase: {
    prioritizeQuality?: boolean;
    prioritizeCost?: boolean;
    requiresLongForm?: boolean;
  }): string {
    if (useCase.requiresLongForm) {
      return 'studio';
    }

    if (useCase.prioritizeCost) {
      return 'standard';
    }

    // Default to neural2 for best quality
    return 'neural2';
  }
}
