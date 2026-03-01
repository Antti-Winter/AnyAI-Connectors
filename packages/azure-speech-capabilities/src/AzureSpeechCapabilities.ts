import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Azure Speech Services Provider Capabilities
 * Extends BaseProviderCapabilities with Azure Speech-specific functionality
 */
export class AzureSpeechCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new AzureSpeechCapabilities instance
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
   * Get AI-readable description of Azure Speech capabilities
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
      features['streaming']?.supported ? '  - Real-time audio streaming (TTS + STT)' : '',
      features['voiceCloning']?.supported ? '  - Custom neural voice creation' : '',
      features['ssml']?.supported ? '  - Advanced SSML support' : '',
      features['multilingualSupport']?.supported ? '  - Support for 100+ languages' : '',
      features['emotionControl']?.supported ? '  - Speaking style and emotion control' : '',
      features['realTimeTranscription']?.supported ? '  - Low-latency real-time transcription' : '',
      features['speakerDiarization']?.supported ? '  - Speaker identification and separation' : '',
      features['customModels']?.supported ? '  - Custom speech models with domain data' : '',
      features['neuralVoices']?.supported ? '  - High-quality neural voices' : '',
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

    // Azure Speech Services maintains backwards compatibility
    // No known deprecated models as of 2025-01-27

    return result;
  }

  /**
   * Get cost estimate for TTS usage
   * @param modelId - Model ID (neural-tts or custom-neural-tts)
   * @param characters - Number of characters to synthesize
   * @returns Cost estimate in USD
   */
  public estimateTTSCost(modelId: string, characters: number): number {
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
      // Neural TTS: $15 per 1M characters
      return (characters / 1_000_000) * outputTokenPrice;
    } else if (unit === '1000 synthesis requests') {
      // Custom Neural TTS: $6 per 1000 requests
      // Assume 1 request per synthesize call
      return (1 / 1000) * outputTokenPrice;
    }

    return 0;
  }

  /**
   * Get cost estimate for STT usage
   * @param modelId - Model ID (standard-stt or custom-stt)
   * @param audioHours - Audio duration in hours
   * @returns Cost estimate in USD
   */
  public estimateSTTCost(modelId: string, audioHours: number): number {
    const model = this.getModel(modelId);
    if (!model) {
      throw new Error(`Model ${modelId} not found`);
    }

    if (!model.pricing) {
      throw new Error(`Pricing information not available for model ${modelId}`);
    }

    const { inputTokenPrice, unit } = model.pricing;

    if (!inputTokenPrice) {
      return 0;
    }

    if (unit === 'audio hour') {
      // Standard STT: $1/hour, Custom STT: $1.40/hour
      return audioHours * inputTokenPrice;
    }

    return 0;
  }

  /**
   * Get recommended model for a TTS use case
   * @param useCase - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedTTSModel(useCase: {
    requiresCustomVoice?: boolean;
    requiresEmotionControl?: boolean;
    prioritizeCost?: boolean;
  }): string {
    if (useCase.requiresCustomVoice) {
      return 'custom-neural-tts';
    }

    // Default to neural-tts for general use
    return 'neural-tts';
  }

  /**
   * Get recommended model for an STT use case
   * @param useCase - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedSTTModel(useCase: {
    requiresCustomModel?: boolean;
    requiresSpeakerDiarization?: boolean;
    requiresDomainSpecificVocabulary?: boolean;
  }): string {
    if (
      useCase.requiresCustomModel ||
      useCase.requiresSpeakerDiarization ||
      useCase.requiresDomainSpecificVocabulary
    ) {
      return 'custom-stt';
    }

    // Default to standard-stt for general use
    return 'standard-stt';
  }
}
