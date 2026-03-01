import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * DeepSeek Coder Provider Capabilities
 * Extends BaseProviderCapabilities with DeepSeek Coder-specific functionality
 */
export class DeepSeekCoderCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new DeepSeekCoderCapabilities instance
   */
  constructor() {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const capabilitiesPath = join(__dirname, '..', 'capabilities');

    super(capabilitiesPath, ['en', 'fi', 'sv']);
  }

  /**
   * Get AI-readable description of DeepSeek Coder capabilities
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
      features['codeCompletion']?.supported ? '  - Intelligent code completion with FIM' : '',
      features['codeGeneration']?.supported ? '  - Natural language to code generation' : '',
      features['codeReview']?.supported ? '  - Automated code review' : '',
      features['codeExplanation']?.supported ? '  - Code explanation in natural language' : '',
      features['contextCaching']?.supported
        ? `  - Context caching (${features['contextCaching']['costReduction']} cost reduction)`
        : '',
      features['longContext']?.supported
        ? `  - ${features['longContext']['contextWindow']} token context window`
        : '',
      features['offPeakDiscounts']?.supported ? '  - Off-peak discounts (50-75%)' : '',
      features['openaiCompatible']?.supported ? '  - OpenAI-compatible API' : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const pricing = model.pricing;
        const modelIdKey = `models.${model.id}.description`;
        if (pricing) {
          return `  - ${model.name} (${model.id}): ${this.resolveI18nKey(modelIdKey, language)} | Input: $${pricing.inputTokenPrice || 0}/${pricing.unit}, Output: $${pricing.outputTokenPrice || 0}/${pricing.unit}`;
        }
        return `  - ${model.name} (${model.id}): ${this.resolveI18nKey(modelIdKey, language)}`;
      }),
      '',
      `Supported Languages: ${manifest.supportedLanguages.join(', ')}`,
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
    const pricingData = this.getPricing();
    const modelPricing = pricingData.models[modelId];

    if (!modelPricing) {
      throw new Error(`Pricing not available for model ${modelId}`);
    }

    // Calculate input cost with cache hit rate
    const cachedInputPrice = modelPricing.cachedInput || modelPricing.input;
    const cachedInputCost = (inputTokens * cacheHitRate * cachedInputPrice) / 1_000_000;
    const uncachedInputCost = (inputTokens * (1 - cacheHitRate) * modelPricing.input) / 1_000_000;
    const totalInputCost = cachedInputCost + uncachedInputCost;

    // Calculate output cost
    const outputCost = (outputTokens * modelPricing.output) / 1_000_000;

    return totalInputCost + outputCost;
  }

  /**
   * Get recommended settings for a specific use case
   * @param useCase - Use case identifier
   * @returns Recommended configuration
   */
  public getRecommendedSettings(useCase: string): Record<string, string | number | boolean> {
    const recommendations: Record<string, Record<string, string | number | boolean> | undefined> = {
      'code-completion': {
        model: 'deepseek-chat',
        temperature: 0.3,
        maxTokens: 500,
        description: 'Fast code completion with low temperature for deterministic results',
      },
      'code-generation': {
        model: 'deepseek-chat',
        temperature: 0.5,
        maxTokens: 2000,
        description: 'Balanced creativity for generating new code',
      },
      'code-review': {
        model: 'deepseek-chat',
        temperature: 0.3,
        maxTokens: 2000,
        description: 'Consistent code review with structured output',
      },
      'complex-reasoning': {
        model: 'deepseek-reasoner',
        temperature: 0.6,
        maxTokens: 4000,
        description: 'Advanced reasoning for complex algorithmic problems',
      },
      'code-explanation': {
        model: 'deepseek-chat',
        temperature: 0.5,
        maxTokens: 1500,
        description: 'Clear explanations with moderate creativity',
      },
    };

    return (
      recommendations[useCase] ||
      recommendations['code-completion'] || {
        model: 'deepseek-chat',
        temperature: 0.3,
        maxTokens: 500,
        description: 'Default settings',
      }
    );
  }
}
