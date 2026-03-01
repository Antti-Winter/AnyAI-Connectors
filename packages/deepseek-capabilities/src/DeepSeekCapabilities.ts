import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * DeepSeek Provider Capabilities
 * Extends BaseProviderCapabilities with DeepSeek-specific functionality
 */
export class DeepSeekCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new DeepSeekCapabilities instance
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
   * Get AI-readable description of DeepSeek capabilities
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
      features['vision']?.supported ? '  - Native image understanding' : '',
      features['reasoning']?.supported
        ? '  - Enhanced reasoning capabilities (deepseek-reasoner)'
        : '',
      features['contextCaching']?.supported
        ? '  - Automatic context caching (90% cost reduction)'
        : '',
      features['contextWindow']?.supported ? '  - 128K token context window' : '',
      features['jsonMode']?.supported ? '  - Force JSON output' : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const pricing = model.pricing;
        const modelIdKey = `models.${model.id}.description`;
        return `  - ${model.name} (${model.id}): ${this.resolveI18nKey(modelIdKey, language)}${pricing ? ` | Input: $${pricing.inputTokenPrice}/${pricing.unit}, Output: $${pricing.outputTokenPrice}/${pricing.unit}` : ''}`;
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

    // Check for deprecated models (example: models with old training data)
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
   * @param cacheHitRate - Cache hit rate (0-1), defaults to 0.5 (50% cache hits)
   * @returns Cost estimate in USD
   */
  public estimateCost(
    modelId: string,
    inputTokens: number,
    outputTokens: number,
    cacheHitRate: number = 0.5
  ): number {
    const pricing = this.getPricing();
    const modelPricing = pricing.models[modelId];

    if (!modelPricing) {
      throw new Error(`Pricing information not available for model ${modelId}`);
    }

    const { input, cachedInput, output } = modelPricing;

    // Calculate input cost based on cache hit rate
    const cacheHitTokens = inputTokens * cacheHitRate;
    const cacheMissTokens = inputTokens * (1 - cacheHitRate);

    // Convert per-million-tokens pricing to per-token
    const cacheHitCost = cachedInput ? (cacheHitTokens / 1_000_000) * cachedInput : 0;
    const cacheMissCost = (cacheMissTokens / 1_000_000) * input;
    const outputCost = (outputTokens / 1_000_000) * output;

    return cacheHitCost + cacheMissCost + outputCost;
  }

  /**
   * Get recommended model for a use case
   * @param useCase - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedModel(useCase: {
    requiresVision?: boolean;
    requiresTools?: boolean;
    requiresLongContext?: boolean;
    requiresReasoning?: boolean;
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
      if (useCase.requiresLongContext && (!model.contextWindow || model.contextWindow < 64000)) {
        return false;
      }
      if (useCase.requiresReasoning && !model.capabilities?.['reasoning']) {
        return false;
      }
      return true;
    });

    if (candidates.length === 0) {
      throw new Error('No models match the specified requirements');
    }

    // Sort by priority
    if (useCase.requiresReasoning) {
      // Prefer deepseek-reasoner for reasoning tasks
      const reasoner = candidates.find((m) => m.id === 'deepseek-reasoner');
      if (reasoner) return reasoner.id;
    } else if (useCase.prioritizeSpeed || useCase.prioritizeCost) {
      // Prefer deepseek-chat for speed/cost (same pricing, but faster without reasoning overhead)
      const chat = candidates.find((m) => m.id === 'deepseek-chat');
      if (chat) return chat.id;
    }

    const selected = candidates[0];
    if (!selected) {
      throw new Error('No suitable model found');
    }

    return selected.id;
  }
}
