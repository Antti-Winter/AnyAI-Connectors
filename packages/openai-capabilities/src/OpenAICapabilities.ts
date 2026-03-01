import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * OpenAI Provider Capabilities
 * Extends BaseProviderCapabilities with OpenAI-specific functionality
 */
export class OpenAICapabilities extends BaseProviderCapabilities {
  /**
   * Create a new OpenAICapabilities instance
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
   * Get AI-readable description of OpenAI capabilities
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
      features['contextWindow']?.supported ? '  - Large context window (128K tokens)' : '',
      features['jsonMode']?.supported ? '  - JSON mode for structured outputs' : '',
      features['structuredOutputs']?.supported ? '  - Structured outputs with strict schemas' : '',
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
    requiresJsonMode?: boolean;
    requiresStructuredOutputs?: boolean;
    prioritizeCost?: boolean;
    prioritizeSpeed?: boolean;
  }): string {
    const models = this.getModels().models;

    // Filter by requirements
    const candidates = models.filter((model) => {
      if (useCase.requiresVision && !model.supportedModalities?.includes('image')) {
        return false;
      }
      if (useCase.requiresTools && !model.capabilities?.['toolUse']) {
        return false;
      }
      if (useCase.requiresJsonMode && !model.capabilities?.['jsonMode']) {
        return false;
      }
      if (useCase.requiresStructuredOutputs && !model.capabilities?.['structuredOutputs']) {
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
      // gpt-4o-mini is fastest, then gpt-3.5-turbo, then gpt-4o
      candidates.sort((a, b) => {
        const order = ['gpt-4o-mini', 'gpt-3.5-turbo', 'gpt-4o', 'gpt-4-turbo', 'gpt-4'];
        const aIndex = order.findIndex((o) => a.id.includes(o));
        const bIndex = order.findIndex((o) => b.id.includes(o));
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
