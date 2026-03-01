/**
 * AWS Textract Capabilities
 * @packageDocumentation
 */

import { BaseProviderCapabilities, type CapabilitiesModelInfo } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Document Intelligence specific model info with per-page/per-document pricing
 */
export interface DocumentIntelligenceModelInfo extends CapabilitiesModelInfo {
  pricing?: {
    currency: string;
    perPage?: number;
    perDocument?: number;
    unit: string;
  };
}

/**
 * AWS Textract Model Recommendation Options
 */
export interface AWSTextractRecommendation {
  requiresKeyValues?: boolean;
  requiresTables?: boolean;
  prioritizeCost?: boolean;
}

/**
 * AWS Textract Provider Capabilities
 * Extends BaseProviderCapabilities with AWS Textract-specific functionality
 */
export class AWSTextractCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new AWSTextractCapabilities instance
   */
  constructor() {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const capabilitiesPath = join(__dirname, '..', 'capabilities');

    super(capabilitiesPath, ['en', 'fi', 'sv']);
  }

  /**
   * Get AI-readable description of AWS Textract capabilities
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
      features['textDetection']?.supported ? '  - Text Detection and OCR' : '',
      features['tableExtraction']?.supported ? '  - Table Extraction' : '',
      features['formExtraction']?.supported ? '  - Form and Key-Value Extraction' : '',
      features['expenseAnalysis']?.supported ? '  - Receipt and Invoice Analysis' : '',
      features['identityAnalysis']?.supported ? '  - Identity Document Analysis' : '',
      features['queries']?.supported ? '  - Natural Language Queries' : '',
      features['asyncProcessing']?.supported
        ? '  - Async Processing for Large Documents (via S3)'
        : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const diModel = model as unknown as DocumentIntelligenceModelInfo;
        const modelIdKey = `models.${model.id}.description`;
        const pricing = diModel.pricing;
        return `  - ${model.name} (${model.id}): ${this.resolveI18nKey(modelIdKey, language)}${pricing ? ` | $${pricing.perPage || pricing.perDocument}/${pricing.unit}` : ''}`;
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
   * @param _documents - Number of documents (for ID analysis)
   * @returns Cost estimate in USD
   */
  public estimateCost(modelId: string, pages: number, _documents: number = 0): number {
    const model = this.getModel(modelId) as unknown as DocumentIntelligenceModelInfo;
    if (!model?.pricing) {
      throw new Error(`Pricing information not available for model ${modelId}`);
    }

    if (model.pricing.perPage) {
      return pages * model.pricing.perPage;
    } else if (model.pricing.perDocument) {
      return _documents * model.pricing.perDocument;
    }

    throw new Error(`Invalid pricing structure for model ${modelId}`);
  }

  /**
   * Get recommended model for a use case
   * @param recommendation - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedModel(recommendation: AWSTextractRecommendation): string {
    const models = this.getModels().models;

    if (recommendation.requiresKeyValues) {
      return 'analyze-document-forms';
    } else if (recommendation.requiresTables) {
      return 'analyze-document-tables';
    } else if (recommendation.prioritizeCost) {
      // Return cheapest model
      return 'detect-document-text';
    }

    return models[0]?.id || 'detect-document-text';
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
    return {
      hasDeprecated: false,
      deprecatedModels: [],
      warnings: [],
    };
  }
}
