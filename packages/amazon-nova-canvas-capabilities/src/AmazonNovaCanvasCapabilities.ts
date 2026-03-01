import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Amazon Nova Canvas Provider Capabilities
 * Extends BaseProviderCapabilities with Nova Canvas-specific functionality
 */
export class AmazonNovaCanvasCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new AmazonNovaCanvasCapabilities instance
   */
  constructor() {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const capabilitiesPath = join(__dirname, '..', 'capabilities');

    super(capabilitiesPath, ['en', 'fi', 'sv']);
  }

  /**
   * Get AI-readable description of Amazon Nova Canvas capabilities
   * @param language - Language code for translations
   * @returns Description string for AI consumption
   */
  public getAIReadableDescription(language: string = 'en'): string {
    const manifest = this.getManifest();
    const models = this.getModels();
    const features = this.getFeatures();
    const pricing = this.getPricing();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const model = models.models[0] as any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pricingDetails = pricing as any;

    const description = [
      `Provider: ${manifest.provider.name}`,
      `Version: ${manifest.provider.version} (API: ${manifest.provider.apiVersion})`,
      `Modalities: ${manifest.modalities.join(', ')}`,
      `Regions: ${model.regions.join(', ')}`,
      '',
      'Model:',
      `  ${model.name} (${model.id})`,
      `  Max Resolution: ${model.maxResolution}`,
      `  Pricing: $${pricingDetails.details.standard.pricePerImage}/image`,
      '',
      'Key Features:',
      features['textToImage']?.supported
        ? `  - ${this.resolveI18nKey('features.textToImage', language)}`
        : '',
      features['inpainting']?.supported
        ? `  - ${this.resolveI18nKey('features.inpainting', language)}`
        : '',
      features['outpainting']?.supported
        ? `  - ${this.resolveI18nKey('features.outpainting', language)}`
        : '',
      features['backgroundRemoval']?.supported
        ? `  - ${this.resolveI18nKey('features.backgroundRemoval', language)}`
        : '',
      features['virtualTryOn']?.supported
        ? `  - ${this.resolveI18nKey('features.virtualTryOn', language)}`
        : '',
      features['colorGuidedGeneration']?.supported
        ? `  - ${this.resolveI18nKey('features.colorGuidedGeneration', language)}`
        : '',
      features['imageVariation']?.supported
        ? `  - ${this.resolveI18nKey('features.imageVariation', language)}`
        : '',
      features['customDimensions']?.supported
        ? `  - ${this.resolveI18nKey('features.customDimensions', language)}`
        : '',
      features['stylePresets']?.supported
        ? `  - ${this.resolveI18nKey('features.stylePresets', language)}`
        : '',
      features['invisibleWatermarks']?.supported
        ? `  - ${this.resolveI18nKey('features.invisibleWatermarks', language)}`
        : '',
      features['brandCustomization']?.supported
        ? `  - ${this.resolveI18nKey('features.brandCustomization', language)}`
        : '',
      '',
      'Constraints:',
      `  - Dimensions: ${model.constraints.minDimension}-${model.constraints.maxDimension}px`,
      `  - Must be divisible by ${model.constraints.dimensionMultiple}`,
      `  - Max total pixels: ${model.constraints.maxTotalPixels.toLocaleString()}`,
      `  - Aspect ratio: ${model.constraints.minAspectRatio}:1 to ${model.constraints.maxAspectRatio}:1`,
      '',
      'Best For:',
      `  - ${this.resolveI18nKey('useCases.ecommerce', language)}`,
      `  - ${this.resolveI18nKey('useCases.advertising', language)}`,
      `  - ${this.resolveI18nKey('useCases.contentCreation', language)}`,
      `  - ${this.resolveI18nKey('useCases.imageEditing', language)}`,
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

    const featureKeys = new Set([...Object.keys(ourFeatures), ...Object.keys(theirFeatures)]);

    for (const key of featureKeys) {
      const ours = ourFeatures[key]?.supported || false;
      const theirs = theirFeatures[key]?.supported || false;

      if (ours && !theirs) {
        result.betterAt.push(key);
      } else if (!ours && theirs) {
        result.worseAt.push(key);
      } else if (ours && theirs) {
        result.similar.push(key);
      }
    }

    return result;
  }
}
