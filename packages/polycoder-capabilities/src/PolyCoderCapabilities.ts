import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * PolyCoder Provider Capabilities
 * Extends BaseProviderCapabilities with PolyCoder-specific functionality
 */
export class PolyCoderCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new PolyCoderCapabilities instance
   */
  constructor() {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const capabilitiesPath = join(__dirname, '..', 'capabilities');

    super(capabilitiesPath, ['en', 'fi', 'sv']);
  }

  /**
   * Get AI-readable description of PolyCoder capabilities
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
        ? '  - Code completion using GPT-2 architecture trained on 249GB of code'
        : '',
      features['codeGeneration']?.supported
        ? '  - Code generation across 12 programming languages'
        : '',
      features['codeReview']?.supported ? '  - Basic code review with pattern-based detection' : '',
      features['codeExplanation']?.supported
        ? '  - Code explanation based on learned patterns'
        : '',
      features['localDeployment']?.supported
        ? '  - Full local deployment with MIT-licensed open-source weights'
        : '',
      features['mitLicense']?.supported
        ? '  - MIT license for free commercial and non-commercial use'
        : '',
      features['containerizable']?.supported ? '  - Deployable in Docker containers' : '',
      features['contextWindow']?.supported
        ? '  - ' + features['contextWindow']['contextWindow'] + ' token context window'
        : '',
      features['batchProcessing']?.supported ? '  - Batch processing support' : '',
      features['streaming']?.supported ? '  - Real-time streaming responses' : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const modelIdKey = 'models.' + model.id + '.description';
        return (
          '  - ' +
          model.name +
          ' (' +
          model.id +
          '): ' +
          this.resolveI18nKey(modelIdKey, language) +
          ' | Free via Hugging Face'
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
   * Note: PolyCoder is free via Hugging Face Inference API (with rate limits)
   * @param modelId - Model ID
   * @param inputTokens - Number of input tokens
   * @param outputTokens - Number of output tokens
   * @returns Cost estimate in USD (always 0 for free tier)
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
        model: 'NinedayWang/PolyCoder-2.7B',
        temperature: 0.2,
        maxTokens: 256,
        description: 'Fast code completion with open-source 2.7B model',
      },
      'code-generation': {
        model: 'NinedayWang/PolyCoder-2.7B',
        temperature: 0.3,
        maxTokens: 512,
        description: 'Code generation across 12 programming languages',
      },
      'code-review': {
        model: 'NinedayWang/PolyCoder-2.7B',
        temperature: 0.3,
        maxTokens: 512,
        description: 'Basic code review with pattern-based detection',
      },
      'code-explanation': {
        model: 'NinedayWang/PolyCoder-2.7B',
        temperature: 0.5,
        maxTokens: 512,
        description: 'Code explanation based on learned patterns',
      },
      'batch-processing': {
        model: 'NinedayWang/PolyCoder-2.7B',
        temperature: 0.2,
        maxTokens: 256,
        description: 'Batch processing multiple code generation requests',
      },
    };

    return (
      recommendations[useCase] ||
      recommendations['code-completion'] || {
        model: 'NinedayWang/PolyCoder-2.7B',
        temperature: 0.2,
        maxTokens: 256,
        description: 'Default settings for fast responses',
      }
    );
  }
}
