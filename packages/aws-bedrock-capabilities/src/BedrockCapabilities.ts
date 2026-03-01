import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * AWS Bedrock Provider Capabilities
 * Extends BaseProviderCapabilities with AWS Bedrock-specific functionality
 *
 * AWS Bedrock provides access to multiple foundation models:
 * - Anthropic Claude (3.5 Sonnet, 3 Opus, 3 Sonnet, 3 Haiku)
 * - Amazon Nova (Micro, Lite, Pro)
 * - Amazon Titan (Text, Embeddings)
 * - Meta Llama, Mistral AI, and others
 *
 * Enterprise features:
 * - VPC integration and private endpoints
 * - IAM-based access control
 * - AWS CloudWatch and CloudTrail integration
 * - Guardrails for content filtering
 * - Batch inference with 50% discount
 * - Model customization and fine-tuning
 */
export class BedrockCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new BedrockCapabilities instance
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
   * Get AI-readable description of AWS Bedrock capabilities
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
      features['streaming']?.supported ? '  - Real-time streaming' : '',
      features['toolUse']?.supported ? '  - Function calling and tool use (Claude models)' : '',
      features['vision']?.supported ? '  - Image understanding (Claude 3, Nova models)' : '',
      features['video']?.supported ? '  - Video understanding (Nova models)' : '',
      features['contextWindow']?.supported ? '  - Large context window up to 300K tokens' : '',
      features['batchInference']?.supported ? '  - Batch inference with 50% discount' : '',
      features['guardrails']?.supported ? '  - AWS Bedrock Guardrails for content safety' : '',
      features['enterpriseFeatures']?.supported
        ? '  - Enterprise security (VPC, IAM, CloudWatch, model customization)'
        : '',
      features['modelCustomization']?.supported ? '  - Fine-tuning and continued pre-training' : '',
      features['crossRegion']?.supported ? '  - Cross-region inference for high availability' : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const pricing = model.pricing;
        const modelIdKey = `models.${model.id}.description`;
        return `  - ${model.name} (${model.id}): ${this.resolveI18nKey(modelIdKey, language)}${pricing ? ` | $${pricing.inputTokenPrice}/$${pricing.outputTokenPrice} per ${pricing.unit}` : ''}`;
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

    // Check for deprecated models (example: models with old dates)
    const currentYear = new Date().getFullYear();
    for (const model of models.models) {
      if (model.trainingDataCutoff) {
        const yearStr = model.trainingDataCutoff.split('-')[0];
        if (yearStr) {
          const cutoffYear = parseInt(yearStr, 10);
          if (currentYear - cutoffYear > 3) {
            // AWS typically deprecates models older than 3 years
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
   * Get cost estimate for a given usage
   * @param modelId - Model ID
   * @param inputTokens - Number of input tokens
   * @param outputTokens - Number of output tokens
   * @returns Cost estimate in USD
   */
  public estimateCost(modelId: string, inputTokens: number, outputTokens: number): number {
    const model = this.getModel(modelId);
    if (!model?.pricing) {
      throw new Error(`Pricing information not available for model ${modelId}`);
    }

    const { inputTokenPrice, outputTokenPrice } = model.pricing;

    if (!inputTokenPrice || !outputTokenPrice) {
      return 0;
    }

    // Convert per-million-tokens pricing to per-token
    const inputCost = (inputTokens / 1_000_000) * inputTokenPrice;
    const outputCost = (outputTokens / 1_000_000) * outputTokenPrice;

    return inputCost + outputCost;
  }

  /**
   * Get recommended model for a use case
   * AWS Bedrock specific: considers multiple model families (Claude, Nova, Titan)
   * @param useCase - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedModel(useCase: {
    requiresVision?: boolean;
    requiresTools?: boolean;
    requiresEmbeddings?: boolean;
    prioritizeCost?: boolean;
    prioritizeSpeed?: boolean;
    prioritizeLatestModel?: boolean;
  }): string {
    const models = this.getModels().models;

    // Filter by requirements
    const candidates = models.filter((model) => {
      // Embeddings models are separate
      if (useCase.requiresEmbeddings) {
        return model.capabilities?.['embeddings'] === true;
      }

      // Filter out embedding models for non-embedding use cases
      if (!useCase.requiresEmbeddings && model.id.includes('embed')) {
        return false;
      }

      if (useCase.requiresVision && !model.supportedModalities?.includes('image')) {
        return false;
      }
      if (useCase.requiresTools && !model.capabilities?.['toolUse']) {
        return false;
      }
      return true;
    });

    if (candidates.length === 0) {
      throw new Error('No models match the specified requirements');
    }

    // Sort by priority
    if (useCase.prioritizeCost) {
      // Sort by cost (cheapest first)
      candidates.sort((a, b) => {
        const aCost = (a.pricing?.inputTokenPrice || 0) + (a.pricing?.outputTokenPrice || 0);
        const bCost = (b.pricing?.inputTokenPrice || 0) + (b.pricing?.outputTokenPrice || 0);
        return aCost - bCost;
      });
    } else if (useCase.prioritizeSpeed) {
      // Claude 3 Haiku and Nova Micro are fastest
      candidates.sort((a, b) => {
        const speedOrder = ['haiku', 'nova-micro', 'nova-lite', 'titan-lite'];
        const aIndex = speedOrder.findIndex((s) => a.id.includes(s));
        const bIndex = speedOrder.findIndex((s) => b.id.includes(s));
        // Handle -1 (not found) by putting them at the end
        const aPos = aIndex === -1 ? 999 : aIndex;
        const bPos = bIndex === -1 ? 999 : bIndex;
        return aPos - bPos;
      });
    } else if (useCase.prioritizeLatestModel) {
      // Claude 3.5 Sonnet and Nova models are latest
      candidates.sort((a, b) => {
        if (a.id.includes('3-5-sonnet')) return -1;
        if (b.id.includes('3-5-sonnet')) return 1;
        if (a.id.includes('nova')) return -1;
        if (b.id.includes('nova')) return 1;
        return 0;
      });
    } else {
      // Default: balance between capability and cost
      // Prefer Claude 3.5 Sonnet for most tasks
      candidates.sort((a, b) => {
        const preferenceOrder = [
          'anthropic.claude-3-5-sonnet-20240620-v1:0',
          'anthropic.claude-3-sonnet-20240229-v1:0',
          'anthropic.claude-3-haiku-20240307-v1:0',
          'amazon.nova-pro-v1:0',
          'amazon.nova-lite-v1:0',
          'amazon.nova-micro-v1:0',
        ];
        const aIndex = preferenceOrder.indexOf(a.id);
        const bIndex = preferenceOrder.indexOf(b.id);
        return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex);
      });
    }

    const selected = candidates[0];
    if (!selected) {
      throw new Error('No suitable model found');
    }

    return selected.id;
  }

  /**
   * Get embedding model recommendation
   * @param useCase - Embedding use case
   * @returns Recommended embedding model ID
   */
  public getRecommendedEmbeddingModel(useCase: {
    prioritizeCost?: boolean;
    requiresHighDimension?: boolean;
  }): string {
    const models = this.getModels().models;
    const embeddingModels = models.filter((m) => m.id.includes('embed'));

    if (embeddingModels.length === 0) {
      throw new Error('No embedding models available');
    }

    if (useCase.prioritizeCost) {
      // titan-embed-text-v2:0 is cheapest
      const v2 = embeddingModels.find((m) => m.id === 'amazon.titan-embed-text-v2:0');
      if (v2) return v2.id;
    }

    // Default: titan-embed-text-v2:0 (latest and cheapest)
    const v2 = embeddingModels.find((m) => m.id === 'amazon.titan-embed-text-v2:0');
    if (v2) return v2.id;

    // Fallback: titan-embed-text-v1
    const v1 = embeddingModels.find((m) => m.id === 'amazon.titan-embed-text-v1');
    if (v1) return v1.id;

    // Final fallback: return first available embedding model
    return embeddingModels[0]!.id;
  }
}
