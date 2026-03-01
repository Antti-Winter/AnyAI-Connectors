import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * DeepL Provider Capabilities
 * Extends BaseProviderCapabilities with DeepL-specific functionality
 */
export class DeepLCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new DeepLCapabilities instance
   */
  constructor() {
    // Get the path to the capabilities directory
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const capabilitiesPath = join(__dirname, '..', 'capabilities');

    // Initialize with supported languages for i18n
    super(capabilitiesPath, ['en', 'fi', 'sv']);
  }

  /**
   * Get AI-readable description of DeepL capabilities
   * @param language - Language code for translations
   * @returns Description string for AI consumption
   */
  public getAIReadableDescription(language: string = 'en'): string {
    const manifest = this.getManifest();
    const models = this.getModels();
    const features = this.getFeatures();
    const pricing = this.getPricing();

    const description = [
      `Provider: ${manifest.provider.name}`,
      `Version: ${manifest.provider.version} (API: ${manifest.provider.apiVersion})`,
      `Supported Languages: ${manifest.supportedLanguages.length} languages`,
      '',
      'Key Features:',
      features['translation']?.supported
        ? `  - Translation: ${manifest.supportedLanguages.length} languages, ~1860 language pairs`
        : '',
      features['glossary']?.supported
        ? `  - Glossary: Up to ${features['glossary']['maxGlossaries']} custom glossaries`
        : '',
      features['formality']?.supported ? '  - Formality control: 5 levels of formality' : '',
      features['contextAwareness']?.supported
        ? `  - Context-aware: Up to ${features['contextAwareness']['maxContextLength']} chars context`
        : '',
      features['languageDetection']?.supported
        ? `  - Language detection: ${(features['languageDetection']['accuracy'] as number) * 100}% accuracy`
        : '',
      features['batchProcessing']?.supported
        ? `  - Batch processing: Up to ${features['batchProcessing']['maxTextsPerBatch']} texts per batch`
        : '',
      features['nextGenLLM']?.supported
        ? `  - Next-gen LLM: Enhanced translation for ${(features['nextGenLLM']['languages'] as string[]).join(', ')}`
        : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const modelPricing = model.pricing as { inputCharPrice?: number } | undefined;
        const modelDesc = this.resolveI18nKey(`models.${model.id}.description`, language);
        return `  - ${model.name} (${model.id}): ${modelDesc}${modelPricing?.inputCharPrice ? ` | $${modelPricing.inputCharPrice}/char` : ''}`;
      }),
      '',
      'Pricing:',
      `  - Free Plan: ${
        // @ts-expect-error - accessing plans from pricing
        pricing.plans?.free?.charactersPerMonth
          ? // @ts-expect-error - accessing free plan properties
            `${pricing.plans.free.charactersPerMonth.toLocaleString()} chars/month`
          : 'Available'
      }`,
      `  - Pro Plan: $${pricing.models['deepl-translate-v2']?.input}/M chars`,
    ]
      .filter(Boolean)
      .join('\n');

    return description;
  }

  /**
   * Estimate cost for translation
   * @param modelId - Model ID
   * @param characters - Number of characters to translate
   * @returns Cost estimate in USD
   */
  public estimateCost(modelId: string, characters: number): number {
    const model = this.getModel(modelId);
    if (!model?.pricing) {
      throw new Error(`Pricing information not available for model ${modelId}`);
    }

    const inputCharPrice = (model.pricing as { inputCharPrice?: number }).inputCharPrice;
    if (typeof inputCharPrice !== 'number') {
      throw new Error(`Character pricing not available for model ${modelId}`);
    }

    // DeepL pricing is per character
    return characters * inputCharPrice;
  }

  /**
   * Get recommended model for a use case
   * @param useCase - Use case requirements
   * @returns Recommended model ID
   */
  public getRecommendedModel(useCase: {
    requiresEnhancedContext?: boolean;
    requiresLanguagePair?: { source: string; target: string };
    prioritizeCost?: boolean;
  }): string {
    const models = this.getModels().models;

    // Filter by requirements
    let candidates = [...models];

    // Filter by enhanced context (LLM model)
    if (useCase.requiresEnhancedContext) {
      candidates = candidates.filter((model) => model.capabilities?.['enhancedContext'] === true);
    }

    // Filter by language pair support (LLM model only supports specific languages)
    if (useCase.requiresLanguagePair) {
      const { source, target } = useCase.requiresLanguagePair;
      candidates = candidates.filter((model) => {
        // Check if model has supported languages
        const supportedLanguages = (model as { supportedLanguages?: string[] }).supportedLanguages;
        // If model has supportedLanguages, check if both source and target are included
        if (supportedLanguages && Array.isArray(supportedLanguages)) {
          return supportedLanguages.includes(source) && supportedLanguages.includes(target);
        }
        // If no specific language list, assume it supports all DeepL languages
        return true;
      });
    }

    if (candidates.length === 0) {
      throw new Error('No models match the specified requirements');
    }

    // Sort by priority
    if (useCase.prioritizeCost) {
      candidates.sort((a, b) => {
        const aCost = (a.pricing as { inputCharPrice?: number } | undefined)?.inputCharPrice || 0;
        const bCost = (b.pricing as { inputCharPrice?: number } | undefined)?.inputCharPrice || 0;
        return aCost - bCost;
      });
    }

    // Safe to use ! because we checked candidates.length above
    return candidates[0]!.id;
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
          // Consider models with data older than 2 years as potentially deprecated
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
   * Check if a language pair is supported
   * @param sourceLanguage - Source language code
   * @param targetLanguage - Target language code
   * @returns true if supported
   */
  public isLanguagePairSupported(sourceLanguage: string, targetLanguage: string): boolean {
    const manifest = this.getManifest();
    const supportedLanguages = manifest.supportedLanguages;

    // Same language pairs are not supported
    if (sourceLanguage === targetLanguage) {
      return false;
    }

    // Check if both languages are in the supported list
    return (
      supportedLanguages.includes(sourceLanguage) && supportedLanguages.includes(targetLanguage)
    );
  }

  /**
   * Check if character usage is within free plan limits
   * @param characters - Number of characters
   * @returns true if within free plan limits
   */
  public isWithinFreePlanLimits(characters: number): boolean {
    const pricing = this.getPricing();
    // @ts-expect-error - accessing plans from pricing
    const freePlanLimit = pricing.plans?.free?.charactersPerMonth || 500000;
    return characters <= freePlanLimit;
  }
}
