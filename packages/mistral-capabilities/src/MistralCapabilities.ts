import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Mistral AI Provider Capabilities
 * Extends BaseProviderCapabilities with Mistral-specific functionality
 */
export class MistralCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new MistralCapabilities instance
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
   * Get AI-readable description of Mistral capabilities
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
      features['streaming']?.supported ? '  - Real-time streaming' : '',
      features['toolUse']?.supported ? '  - Function calling and tool use' : '',
      features['vision']?.supported ? '  - Image understanding and analysis' : '',
      features['agentsAPI']?.supported ? '  - Agents API with built-in connectors' : '',
      features['codestral']?.supported ? '  - Codestral Fill-in-the-Middle code completion' : '',
      features['voxtral']?.supported ? '  - Voxtral audio transcription' : '',
      features['mistralOCR']?.supported ? '  - Mistral OCR for text extraction' : '',
      features['contextWindow']?.supported ? '  - Large context window (up to 128K tokens)' : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const pricing = model.pricing;
        const modelIdKey = `models.${model.id}.description`;
        return `  - ${model.name} (${model.id}): ${this.resolveI18nKey(modelIdKey, language)}${pricing ? ` | $${pricing.inputTokenPrice}/$${pricing.outputTokenPrice} per ${pricing.unit}` : ''}`;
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

    // Check for deprecated models (example: models with old dates)
    const currentYear = new Date().getFullYear();
    for (const model of models.models) {
      if (model.trainingDataCutoff) {
        const yearStr = model.trainingDataCutoff.split('-')[0];
        if (yearStr) {
          const cutoffYear = parseInt(yearStr, 10);
          if (currentYear - cutoffYear > 2) {
            result.hasDeprecated = true;
            result.deprecatedModels.push(model.id);
            result.warnings.push(
              `Model ${model.name} has outdated training data (${model.trainingDataCutoff})`
            );
          }
        }
      }
    }

    return result;
  }

  /**
   * Get cost estimate for a given usage
   * @param modelId - Model ID
   * @param inputTokens - Number of input tokens
   * @param outputTokens - Number of output tokens
   * @returns Cost estimate in USD
   */
  public estimateCost(modelId: string, inputTokens: number, outputTokens: number): number {
    const model = this.getModel(modelId);
    if (!model?.pricing) {
      throw new Error(`Pricing information not available for model ${modelId}`);
    }

    const { inputTokenPrice, outputTokenPrice } = model.pricing;

    if (!inputTokenPrice || !outputTokenPrice) {
      return 0;
    }

    // Convert per-million-tokens pricing to per-token
    const inputCost = (inputTokens / 1_000_000) * inputTokenPrice;
    const outputCost = (outputTokens / 1_000_000) * outputTokenPrice;

    return inputCost + outputCost;
  }

  /**
   * Get recommended model for a use case
   * @param useCase - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedModel(useCase: {
    requiresVision?: boolean;
    requiresTools?: boolean;
    requiresAgentsAPI?: boolean;
    requiresCodeGeneration?: boolean;
    requiresAudioTranscription?: boolean;
    requiresOCR?: boolean;
    prioritizeCost?: boolean;
    prioritizeSpeed?: boolean;
  }): string {
    const models = this.getModels().models;

    // Filter by requirements
    const candidates = models.filter((model) => {
      // Exclude specialized models unless explicitly requested
      if (!useCase.requiresAudioTranscription && model.capabilities?.['transcription']) {
        return false;
      }
      if (!useCase.requiresOCR && model.capabilities?.['ocr']) {
        return false;
      }

      if (useCase.requiresVision && !model.supportedModalities?.includes('image')) {
        return false;
      }
      if (useCase.requiresTools && !model.capabilities?.['toolUse']) {
        return false;
      }
      if (useCase.requiresAgentsAPI && !model.capabilities?.['agentsAPI']) {
        return false;
      }
      if (useCase.requiresCodeGeneration && !model.capabilities?.['fillInMiddle']) {
        return false;
      }
      if (useCase.requiresAudioTranscription && !model.capabilities?.['transcription']) {
        return false;
      }
      if (useCase.requiresOCR && !model.capabilities?.['ocr']) {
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
        const aCost = (a.pricing?.inputTokenPrice || 0) + (a.pricing?.outputTokenPrice || 0);
        const bCost = (b.pricing?.inputTokenPrice || 0) + (b.pricing?.outputTokenPrice || 0);
        return aCost - bCost;
      });
    } else if (useCase.prioritizeSpeed) {
      // Ministral is fastest, then Mistral Small, then others
      candidates.sort((a, b) => {
        const order = ['ministral', 'small', 'large'];
        let aIndex = order.findIndex((o) => a.id.toLowerCase().includes(o));
        let bIndex = order.findIndex((o) => b.id.toLowerCase().includes(o));

        // If not found in order, place at end
        if (aIndex === -1) aIndex = 999;
        if (bIndex === -1) bIndex = 999;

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
