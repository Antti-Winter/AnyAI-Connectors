/**
 * Azure Document Intelligence Capabilities
 * @packageDocumentation
 */

import { BaseProviderCapabilities, type CapabilitiesModelInfo } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Document Intelligence specific model info with per-page pricing
 */
export interface DocumentIntelligenceModelInfo extends CapabilitiesModelInfo {
  pricing?: {
    currency: string;
    perPage: number;
    unit: string;
  };
}

/**
 * Model recommendation task types
 */
export interface ModelRecommendation {
  taskType?:
    | 'textExtraction'
    | 'tableExtraction'
    | 'invoiceProcessing'
    | 'receiptProcessing'
    | 'idProcessing'
    | 'contractProcessing';
  prioritizeCost?: boolean;
}

/**
 * Azure Document Intelligence Provider Capabilities
 * Extends BaseProviderCapabilities with Azure Document Intelligence-specific functionality
 */
export class AzureDocumentIntelligenceCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new AzureDocumentIntelligenceCapabilities instance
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
   * Get AI-readable description of Azure Document Intelligence capabilities
   * @param language - Language code for translations (default: 'en')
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
      features['ocrExtraction']?.supported
        ? `  - OCR Extraction (GPT-4o, Mistral - 2000+ pages/min)`
        : '',
      features['layoutAnalysis']?.supported
        ? '  - Layout Analysis (tables, structure, paragraphs)'
        : '',
      features['prebuiltModels']?.supported
        ? '  - Prebuilt Models (invoice, receipt, ID, contract, etc.)'
        : '',
      features['customModels']?.supported ? '  - Custom Models (train with 5+ documents)' : '',
      features['multiPageProcessing']?.supported
        ? '  - Multi-page Processing (up to 2000 pages)'
        : '',
      features['multiLanguage']?.supported ? '  - Multi-language Support (100+ languages)' : '',
      features['containerDeployment']?.supported
        ? '  - Container Deployment (on-premises, AKS, ACI)'
        : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const diModel = model as unknown as DocumentIntelligenceModelInfo;
        const modelIdKey = `models.${model.id}.description`;
        const pricing = diModel.pricing;
        return `  - ${model.name} (${model.id}): ${this.resolveI18nKey(modelIdKey, language)}${pricing ? ` | $${pricing.perPage}/${pricing.unit}` : ''}`;
      }),
    ]
      .filter(Boolean)
      .join('\n');

    return description;
  }

  /**
   * Estimate cost for document processing
   * @param modelId - Model ID
   * @param pages - Number of pages to process
   * @returns Cost estimate in USD
   */
  public estimateCost(modelId: string, pages: number): number {
    const model = this.getModel(modelId) as unknown as DocumentIntelligenceModelInfo;
    if (!model?.pricing) {
      throw new Error(`Pricing information not available for model ${modelId}`);
    }

    return pages * model.pricing.perPage;
  }

  /**
   * Get recommended model for a use case
   * @param recommendation - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedModel(recommendation: ModelRecommendation): string {
    const models = this.getModels().models;

    // Task-specific recommendations
    if (recommendation.taskType) {
      const taskModelMap: Record<string, string> = {
        textExtraction: 'prebuilt-read',
        tableExtraction: 'prebuilt-layout',
        invoiceProcessing: 'prebuilt-invoice',
        receiptProcessing: 'prebuilt-receipt',
        idProcessing: 'prebuilt-idDocument',
        contractProcessing: 'prebuilt-contract',
      };

      const recommendedModel = taskModelMap[recommendation.taskType];
      if (recommendedModel) {
        return recommendedModel;
      }
    }

    // Cost-based recommendation
    if (recommendation.prioritizeCost) {
      // Sort by price (lowest first)
      const sortedModels = [...models].sort((a, b) => {
        const aPricing = (a as unknown as DocumentIntelligenceModelInfo).pricing;
        const bPricing = (b as unknown as DocumentIntelligenceModelInfo).pricing;
        const aPrice = aPricing?.perPage || Number.MAX_VALUE;
        const bPrice = bPricing?.perPage || Number.MAX_VALUE;
        return aPrice - bPrice;
      });

      const cheapest = sortedModels[0];
      if (cheapest) {
        return cheapest.id;
      }
    }

    // Default to layout model (most versatile)
    return 'prebuilt-layout';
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

    // Azure Document Intelligence API 2024-11-30 is the latest version
    // No deprecated models at this time
    // This method can be extended in the future to check for deprecations

    return result;
  }
}
