import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * WizardCoder Provider Capabilities
 * Extends BaseProviderCapabilities with WizardCoder-specific functionality
 */
export class WizardCoderCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new WizardCoderCapabilities instance
   */
  constructor() {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const capabilitiesPath = join(__dirname, '..', 'capabilities');

    super(capabilitiesPath, ['en', 'fi', 'sv']);
  }

  /**
   * Get AI-readable description of WizardCoder capabilities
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
        ? '  - Intelligent code completion with instruction-tuned accuracy'
        : '',
      features['codeGeneration']?.supported ? '  - Natural language to code generation' : '',
      features['codeReview']?.supported ? '  - Automated code review' : '',
      features['codeExplanation']?.supported ? '  - Code explanation in natural language' : '',
      features['instructionTuned']?.supported
        ? '  - Evol-Instruct training for superior instruction following'
        : '',
      features['fillInTheMiddle']?.supported ? '  - Fill-in-the-Middle (FIM) support' : '',
      features['multipleModelSizes']?.supported ? '  - Multiple model sizes (15B, 33B, 34B)' : '',
      features['contextWindow']?.supported
        ? '  - ' + features['contextWindow']['contextWindow'] + ' token context window'
        : '',
      features['automatedBoilerplate']?.supported
        ? '  - Automated boilerplate code generation'
        : '',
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
   * Note: WizardCoder is free via Hugging Face Inference API (with rate limits)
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
        model: 'WizardLM/WizardCoder-15B-V1.0',
        temperature: 0.2,
        maxTokens: 512,
        description: 'Fast code completion with instruction-tuned 15B model',
      },
      'code-generation': {
        model: 'WizardLM/WizardCoder-33B-V1.1',
        temperature: 0.3,
        maxTokens: 1024,
        description: 'High-quality code generation with latest 33B model',
      },
      'code-review': {
        model: 'WizardLM/WizardCoder-33B-V1.1',
        temperature: 0.3,
        maxTokens: 2048,
        description: 'Comprehensive code review with largest general model',
      },
      'complex-tasks': {
        model: 'WizardLM/WizardCoder-Python-34B-V1.0',
        temperature: 0.4,
        maxTokens: 4096,
        description: 'Complex Python tasks with specialized 34B model',
      },
      'code-explanation': {
        model: 'WizardLM/WizardCoder-15B-V1.0',
        temperature: 0.5,
        maxTokens: 1024,
        description: 'Clear explanations with fast 15B model',
      },
    };

    return (
      recommendations[useCase] ||
      recommendations['code-completion'] || {
        model: 'WizardLM/WizardCoder-15B-V1.0',
        temperature: 0.2,
        maxTokens: 512,
        description: 'Default settings for fast responses',
      }
    );
  }
}
