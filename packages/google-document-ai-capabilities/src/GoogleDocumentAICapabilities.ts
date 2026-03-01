/**
 * Google Document AI Capabilities
 * @packageDocumentation
 */

import { BaseProviderCapabilities, type CapabilitiesModelInfo } from '@anyai/core';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

/**
 * Extended model info for Document Intelligence providers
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
 * Recommendation criteria for model selection
 */
export interface GoogleDocumentAIRecommendation {
  requiresFormParsing?: boolean;
  requiresTableExtraction?: boolean;
  requiresCustomExtraction?: boolean;
  requiresLLMPowered?: boolean;
  documentType?: 'invoice' | 'receipt' | 'identity' | 'contract' | 'generic';
  prioritizeCost?: boolean;
  prioritizeSpeed?: boolean;
}

/**
 * Google Document AI Capabilities
 * Extends BaseProviderCapabilities with Google-specific functionality
 */
export class GoogleDocumentAICapabilities extends BaseProviderCapabilities {
  /**
   * Create a new GoogleDocumentAICapabilities instance
   */
  constructor() {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const capabilitiesPath = join(__dirname, '..', 'capabilities');

    super(capabilitiesPath, ['en', 'fi', 'sv']);
  }

  /**
   * Get AI-readable description of Google Document AI capabilities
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
      features['enterpriseOCR']?.supported ? '  - Enterprise OCR (200+ languages)' : '',
      features['formParsing']?.supported ? '  - Form parsing without training' : '',
      features['specializedProcessors']?.supported ? '  - Pre-trained specialized processors' : '',
      features['customExtractors']?.supported ? '  - Gemini 2.5-powered custom extraction' : '',
      features['tableExtraction']?.supported ? '  - Table structure and data extraction' : '',
      features['batchProcessing']?.supported ? '  - Batch processing (up to 3000 pages/doc)' : '',
      '',
      'Available Processors:',
      ...models.models.map((model) => {
        const pricing = (model as DocumentIntelligenceModelInfo).pricing;
        const modelKey = `models.${model.id}.description`;
        return `  - ${model.name} (${model.id}): ${this.resolveI18nKey(modelKey, language)}${pricing ? ` | $${pricing.perPage || 0}/page` : ''}`;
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
              `Processor ${model.name} has outdated training data (${model.trainingDataCutoff})`
            );
          }
        }
      }
    }

    return result;
  }

  /**
   * Estimate cost for document processing
   * @param modelId - Model ID
   * @param pages - Number of pages
   * @param _documents - Number of documents (unused for Google, priced per page)
   * @returns Cost estimate in USD
   */
  public estimateCost(modelId: string, pages: number, _documents: number = 0): number {
    const model = this.getModel(modelId) as DocumentIntelligenceModelInfo | undefined;
    if (!model?.pricing) {
      throw new Error(`Pricing information not available for processor ${modelId}`);
    }

    const { perPage } = model.pricing;
    if (!perPage) {
      throw new Error(`Per-page pricing not available for processor ${modelId}`);
    }

    return pages * perPage;
  }

  /**
   * Get recommended processor for a use case
   * @param recommendation - Use case requirements
   * @returns Recommended processor ID
   */
  public getRecommendedModel(recommendation: GoogleDocumentAIRecommendation): string {
    const models = this.getModels().models as DocumentIntelligenceModelInfo[];

    // Filter by document type first
    if (recommendation.documentType) {
      const typeMap: Record<string, string> = {
        invoice: 'invoice-parser',
        receipt: 'receipt-parser',
        identity: 'identity-document-parser',
        contract: 'contract-parser',
        generic: 'form-parser',
      };

      const processorId = typeMap[recommendation.documentType];
      if (processorId) {
        return processorId;
      }
    }

    // Filter by feature requirements
    let candidates = models;

    if (recommendation.requiresCustomExtraction || recommendation.requiresLLMPowered) {
      candidates = models.filter((m) => m.id.startsWith('custom-extractor'));
    }

    if (recommendation.requiresFormParsing) {
      candidates = models.filter(
        (m) => m.id === 'form-parser' || m.id.startsWith('custom-extractor')
      );
    }

    if (recommendation.requiresTableExtraction) {
      candidates = models.filter(
        (m) =>
          m.id === 'form-parser' || m.id.startsWith('custom-extractor') || m.id.includes('parser')
      );
    }

    if (candidates.length === 0) {
      // Default to form parser
      return 'form-parser';
    }

    // Sort by priority
    if (recommendation.prioritizeCost) {
      candidates.sort((a, b) => {
        const aCost = a.pricing?.perPage || 0;
        const bCost = b.pricing?.perPage || 0;
        return aCost - bCost;
      });
    } else if (recommendation.prioritizeSpeed) {
      // Flash is faster than Pro
      candidates.sort((a, b) => {
        if (a.id.includes('flash')) return -1;
        if (b.id.includes('flash')) return 1;
        return 0;
      });
    }

    const selected = candidates[0];
    if (!selected) {
      return 'form-parser'; // Fallback
    }

    return selected.id;
  }
}
