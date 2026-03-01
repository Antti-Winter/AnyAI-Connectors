/**
 * Soundverse AI Provider Capabilities
 * @packageDocumentation
 */

import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Soundverse AI Provider Capabilities
 * Extends BaseProviderCapabilities with Soundverse-specific functionality
 */
export class SoundverseCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new SoundverseCapabilities instance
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
   * Get AI-readable description of Soundverse AI capabilities
   * @param language - Language code for translations
   * @returns Description string for AI consumption
   */
  public getAIReadableDescription(language: string = 'en'): string {
    const manifest = this.getManifest();
    const models = this.getModels();
    const features = this.getFeatures();

    const supportedFeatures = Object.entries(features)
      .filter(([_, feature]) => feature?.supported === true)
      .map(([featureName]) => {
        const translation = this.resolveI18nKey(`features.${featureName}`, language);
        return `  - ${translation}`;
      })
      .filter((line) => !line.includes('features.'));

    const modelDescriptions = models.models.map((model) => {
      const modelKey = `models.${model.id}.description`;
      const description = this.resolveI18nKey(modelKey, language);
      const pricingData = model.pricing as unknown as { tiers?: { starter?: number } };
      const tierStr =
        pricingData?.tiers?.starter !== undefined
          ? ` | Starting at $${pricingData.tiers.starter}/month`
          : '';
      return `  - ${model.name} (${model.id}): ${description}${tierStr}`;
    });

    const description = [
      `Provider: ${manifest.provider.name}`,
      `Version: ${manifest.provider.version} (API: ${manifest.provider.apiVersion})`,
      '',
      'Key Features:',
      ...supportedFeatures,
      '',
      'Available Models:',
      ...modelDescriptions,
    ].join('\n');

    return description;
  }

  /**
   * Estimate cost for subscription
   * @param tier - Subscription tier (starter, growth, scale)
   * @param months - Number of months
   * @returns Cost estimate in USD
   */
  public estimateCost(tier: string, months: number): number {
    const pricing = this.getPricing() as unknown as {
      tiers?: Record<string, { monthly?: number }>;
    };

    if (!pricing.tiers) {
      throw new Error('Pricing information not available');
    }

    const tierPricing = pricing.tiers[tier];

    if (!tierPricing?.monthly) {
      throw new Error(`Pricing information not available for tier ${tier}`);
    }

    return tierPricing.monthly * months;
  }

  /**
   * Get recommended tier for a use case
   * @param useCase - Use case requirements
   * @returns Recommended tier
   */
  public getRecommendedTier(useCase: {
    userType?: 'individual' | 'team' | 'enterprise';
    needsAPI?: boolean;
    needsAdvancedFeatures?: boolean;
  }): string {
    // Enterprise users always get scale
    if (useCase.userType === 'enterprise') {
      return 'scale';
    }

    // Teams with advanced feature needs get growth
    if (useCase.userType === 'team' || useCase.needsAdvancedFeatures) {
      return 'growth';
    }

    // Default to starter for individuals and basic use cases
    return 'starter';
  }

  /**
   * Get supported genres
   * @returns Array of supported genres
   */
  public getSupportedGenres(): string[] {
    const models = this.getModels();
    const model = models.models[0] as unknown as { supportedGenres?: string[] };

    if (!model?.supportedGenres) {
      return [];
    }

    return model.supportedGenres;
  }

  /**
   * Get supported license types
   * @returns Array of supported license types
   */
  public getSupportedLicenseTypes(): string[] {
    const pricing = this.getPricing() as unknown as {
      licenseTypes?: Record<string, unknown>;
    };

    if (!pricing.licenseTypes) {
      return [];
    }

    return Object.keys(pricing.licenseTypes);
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

    // Reserved for future deprecation logic
    // const _models = this.getModels();

    // Check for deprecated models
    // Currently no models are marked as deprecated
    // Future deprecation logic can be added here

    return result;
  }
}
