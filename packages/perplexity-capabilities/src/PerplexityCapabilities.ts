import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Perplexity Provider Capabilities
 * Extends BaseProviderCapabilities with Perplexity-specific functionality
 */
export class PerplexityCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new PerplexityCapabilities instance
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
   * Get AI-readable description of Perplexity capabilities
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
      features['webSearch']?.supported ? '  - Real-time web search with grounding' : '',
      features['citations']?.supported ? '  - Automatic citations for all results' : '',
      features['domainFiltering']?.supported
        ? '  - Domain filtering (academic sources, SEC filings, trusted domains)'
        : '',
      features['recencyFiltering']?.supported
        ? '  - Recency filtering (hour, day, week, month, year)'
        : '',
      features['streaming']?.supported ? '  - Real-time streaming responses' : '',
      features['relatedQuestions']?.supported ? '  - Related questions generation' : '',
      features['returnImages']?.supported ? '  - Image results from search' : '',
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

    // Check for deprecated models (models with old training data)
    const currentYear = new Date().getFullYear();
    for (const model of models.models) {
      if (model.trainingDataCutoff) {
        const yearStr = model.trainingDataCutoff.split('-')[0];
        if (yearStr) {
          const cutoffYear = parseInt(yearStr, 10);
          if (currentYear - cutoffYear > 1) {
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
   * @returns Cost estimate in USD (excluding search cost)
   */
  public estimateCost(modelId: string, inputTokens: number, outputTokens: number): number {
    const model = this.getModel(modelId);
    if (!model?.pricing) {
      throw new Error(`Pricing information not available for model ${modelId}`);
    }

    const tokenInputPrice = model.pricing.inputTokenPrice ?? 0;
    const tokenOutputPrice = model.pricing.outputTokenPrice ?? 0;

    // Convert per-million-tokens pricing to per-token
    const inputCost = (inputTokens / 1_000_000) * tokenInputPrice;
    const outputCost = (outputTokens / 1_000_000) * tokenOutputPrice;

    // Note: This does not include search cost ($5 per 1000 searches)
    return inputCost + outputCost;
  }

  /**
   * Get recommended model for a use case
   * @param useCase - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedModel(useCase: {
    requiresCitations?: boolean;
    requiresEnhancedCitations?: boolean;
    requiresDomainFiltering?: boolean;
    requiresRecencyFiltering?: boolean;
    prioritizeCost?: boolean;
    prioritizeSpeed?: boolean;
    prioritizeLatestModel?: boolean;
  }): string {
    const models = this.getModels().models;

    // If enhanced citations are required, only sonar-pro can provide them
    if (useCase.requiresEnhancedCitations) {
      return 'sonar-pro';
    }

    // Filter by requirements
    const candidates = models.filter((model) => {
      if (useCase.requiresCitations && !model.capabilities?.['citations']) {
        return false;
      }
      if (useCase.requiresDomainFiltering && !model.capabilities?.['domainFiltering']) {
        return false;
      }
      if (useCase.requiresRecencyFiltering && !model.capabilities?.['recencyFiltering']) {
        return false;
      }
      return true;
    });

    if (candidates.length === 0) {
      throw new Error('No models match the specified requirements');
    }

    // Sort by priority
    if (useCase.prioritizeCost || useCase.prioritizeSpeed) {
      // Sonar is cheaper and faster
      candidates.sort((a, b) => {
        const aCost = (a.pricing?.inputTokenPrice || 0) + (a.pricing?.outputTokenPrice || 0);
        const bCost = (b.pricing?.inputTokenPrice || 0) + (b.pricing?.outputTokenPrice || 0);
        return aCost - bCost;
      });
    } else if (useCase.prioritizeLatestModel) {
      // Sonar Pro has larger context and more features
      candidates.sort((a, b) => (b.contextWindow ?? 0) - (a.contextWindow ?? 0));
    }

    const selected = candidates[0];
    if (!selected) {
      throw new Error('No suitable model found');
    }

    return selected.id;
  }
}
