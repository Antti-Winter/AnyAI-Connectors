import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Google Translate Provider Capabilities
 * Extends BaseProviderCapabilities with Google Translate-specific functionality
 */
export class GoogleTranslateCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new GoogleTranslateCapabilities instance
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
   * Get AI-readable description of Google Translate capabilities
   * @param language - Language code for translations
   * @returns Description string for AI consumption
   */
  public getAIReadableDescription(_language: string = 'en'): string {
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
        ? `  - Translation: ${manifest.supportedLanguages.length} languages, ~17,292 language pairs`
        : '',
      features['languageDetection']?.supported
        ? `  - Language detection: ${(features['languageDetection']['accuracy'] as number) * 100}% accuracy`
        : '',
      features['translation']?.['neuralMachineTranslation']
        ? '  - Neural Machine Translation (NMT)'
        : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const modelPricing = model.pricing as { inputCharPrice?: number } | undefined;
        const modelDesc = model.description || model.name;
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
      `  - Standard Plan: $${pricing.models['google-translate-v2']?.input}/M chars`,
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

    // Google Translate pricing is per character
    return characters * inputCharPrice;
  }

  /**
   * Get recommended model for use case
   * @param useCase - Use case parameters
   * @returns Recommended model ID
   */
  public getRecommendedModel(_useCase: {
    languages?: string[];
    budget?: 'low' | 'medium' | 'high';
  }): string {
    // Google Translate only has one model in v2
    return 'google-translate-v2';
  }

  /**
   * Compare Google Translate with another provider
   * @param other - Other provider capabilities
   * @returns Comparison object
   */
  public compareTo(other: BaseProviderCapabilities): {
    languageSupport: 'better' | 'same' | 'worse';
    pricing: 'cheaper' | 'same' | 'expensive';
    features: string[];
  } {
    const thisManifest = this.getManifest();
    const otherManifest = other.getManifest();
    const thisPricing = this.getPricing();
    const otherPricing = other.getPricing();

    // Language support comparison
    const thisLangCount = thisManifest.languageCount || thisManifest.supportedLanguages.length;
    const otherLangCount = otherManifest.languageCount || otherManifest.supportedLanguages.length;

    const languageSupport =
      thisLangCount > otherLangCount ? 'better' : thisLangCount < otherLangCount ? 'worse' : 'same';

    // Pricing comparison (per million characters)
    const thisPrice = thisPricing.models['google-translate-v2']?.input || 0;
    const otherModelKey = Object.keys(otherPricing.models)[0];
    const otherPrice = otherModelKey
      ? (otherPricing.models[otherModelKey] as { input?: number }).input || 0
      : 0;

    const pricing =
      thisPrice < otherPrice ? 'cheaper' : thisPrice > otherPrice ? 'expensive' : 'same';

    // Unique features
    const features: string[] = [
      '130+ language support',
      'Neural Machine Translation',
      'Simple API integration',
      'Free tier available',
    ];

    return {
      languageSupport,
      pricing,
      features,
    };
  }

  /**
   * Check for deprecation warnings
   * @returns Deprecation status
   */
  public checkDeprecationStatus(): {
    isDeprecated: boolean;
    message?: string;
    migrationPath?: string;
  } {
    // Google Translate v2 is stable, no deprecation
    return {
      isDeprecated: false,
    };
  }

  /**
   * Check if language pair is supported
   * @param sourceLanguage - Source language code
   * @param targetLanguage - Target language code
   * @returns true if supported
   */
  public isLanguagePairSupported(sourceLanguage: string, targetLanguage: string): boolean {
    const manifest = this.getManifest();
    return (
      manifest.supportedLanguages.includes(sourceLanguage) &&
      manifest.supportedLanguages.includes(targetLanguage) &&
      sourceLanguage !== targetLanguage
    );
  }

  /**
   * Check if within free plan limits
   * @param characters - Number of characters
   * @returns true if within limits
   */
  public isWithinFreePlanLimits(characters: number): boolean {
    const pricing = this.getPricing();
    // @ts-expect-error - accessing plans from pricing
    const freeLimit = pricing.plans?.free?.charactersPerMonth || 0;
    return characters <= freeLimit;
  }
}
