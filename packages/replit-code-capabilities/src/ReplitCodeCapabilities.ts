import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Replit Code Provider Capabilities
 * Extends BaseProviderCapabilities with Replit Code-specific functionality
 */
export class ReplitCodeCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new ReplitCodeCapabilities instance
   */
  constructor() {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const capabilitiesPath = join(__dirname, '..', 'capabilities');

    super(capabilitiesPath, ['en', 'fi', 'sv']);
  }

  /**
   * Get AI-readable description of Replit Code capabilities
   * @param language - Language code for translations
   * @returns Description string for AI consumption
   */
  public getAIReadableDescription(language: string = 'en'): string {
    const manifest = this.getManifest();
    const models = this.getModels();
    const features = this.getFeatures();

    const description = [
      'Provider: ' + manifest.provider.name,
      'Version: ' + manifest.provider.version + ' (API: ' + manifest.provider.apiVersion + ')',
      '',
      'Key Features:',
      features['codeCompletion']?.supported
        ? '  - High-accuracy left-to-right code completion'
        : '',
      features['codeGeneration']?.supported ? '  - Code generation from context and comments' : '',
      features['codeReview']?.supported ? '  - Code review via completion-style prompting' : '',
      features['codeExplanation']?.supported
        ? '  - Code explanation via completion-style prompting'
        : '',
      features['groupedQueryAttention']?.supported
        ? '  - GQA architecture with 24 query heads and 8 KV heads'
        : '',
      features['alibiPositions']?.supported
        ? '  - ALiBi positional embeddings for variable-length context'
        : '',
      features['flashAttention']?.supported
        ? '  - Flash Attention support for optimized GPU inference'
        : '',
      features['contextWindow']?.supported
        ? '  - ' + features['contextWindow']['contextWindow'] + ' token context window'
        : '',
      features['localDeployment']?.supported
        ? '  - Compact 3.3B model for local and edge deployment'
        : '',
      features['apacheLicense']?.supported ? '  - Apache-2.0 license for commercial use' : '',
      features['streaming']?.supported ? '  - Real-time streaming responses' : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const modelIdKey = 'models.' + model.id + '.description';
        const pricing =
          model.pricing?.inputTokenPrice === 0
            ? 'Free via self-hosting'
            : '$' + model.pricing?.inputTokenPrice + '/1M tokens';
        return (
          '  - ' +
          model.name +
          ' (' +
          model.id +
          '): ' +
          this.resolveI18nKey(modelIdKey, language) +
          ' | ' +
          pricing
        );
      }),
      '',
      'Supported Languages: ' + manifest.supportedLanguages.join(', '),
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
              'Model ' +
                model.name +
                ' has outdated training data (' +
                model.trainingDataCutoff +
                ')'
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
    const pricingData = this.getPricing();
    const modelPricing = pricingData.models[modelId];

    if (!modelPricing) {
      throw new Error('Pricing not available for model ' + modelId);
    }

    const inputCost = (inputTokens / 1_000_000) * (modelPricing.input ?? 0);
    const outputCost = (outputTokens / 1_000_000) * (modelPricing.output ?? 0);

    return inputCost + outputCost;
  }

  /**
   * Get recommended settings for a specific use case
   * @param useCase - Use case identifier
   * @returns Recommended configuration
   */
  public getRecommendedSettings(useCase: string): Record<string, string | number | boolean> {
    const recommendations: Record<string, Record<string, string | number | boolean> | undefined> = {
      'code-completion': {
        model: 'replit/replit-code-v1_5-3b',
        temperature: 0.2,
        maxTokens: 512,
        topP: 0.95,
        topK: 4,
        description: 'Fast code completion with Replit recommended parameters',
      },
      'code-generation': {
        model: 'replit/replit-code-v1_5-3b',
        temperature: 0.3,
        maxTokens: 1024,
        topP: 0.95,
        topK: 4,
        description: 'Code generation with broad language support',
      },
      'code-review': {
        model: 'replit/replit-code-v1_5-3b',
        temperature: 0.3,
        maxTokens: 1024,
        topP: 0.95,
        topK: 4,
        description: 'Code review via completion-style prompting',
      },
      'code-explanation': {
        model: 'replit/replit-code-v1_5-3b',
        temperature: 0.5,
        maxTokens: 512,
        topP: 0.95,
        topK: 4,
        description: 'Clear explanations via completion-style prompting',
      },
    };

    return (
      recommendations[useCase] ||
      recommendations['code-completion'] || {
        model: 'replit/replit-code-v1_5-3b',
        temperature: 0.2,
        maxTokens: 512,
        description: 'Default settings for fast responses',
      }
    );
  }
}
