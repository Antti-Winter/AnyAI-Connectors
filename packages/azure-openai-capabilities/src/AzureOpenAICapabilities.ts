import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Azure OpenAI Provider Capabilities
 * Extends BaseProviderCapabilities with Azure OpenAI-specific functionality
 *
 * Azure OpenAI provides enterprise-grade features:
 * - Private endpoints and VNet integration
 * - Role-Based Access Control (RBAC)
 * - Data residency and compliance
 * - 99.9% SLA
 * - Azure AD authentication
 */
export class AzureOpenAICapabilities extends BaseProviderCapabilities {
  /**
   * Create a new AzureOpenAICapabilities instance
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
   * Get AI-readable description of Azure OpenAI capabilities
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
      features['toolUse']?.supported ? '  - Function calling and tool use' : '',
      features['vision']?.supported ? '  - Image understanding and analysis' : '',
      features['contextWindow']?.supported ? '  - Large context window (128K tokens)' : '',
      features['jsonMode']?.supported ? '  - JSON mode for constrained outputs' : '',
      features['structuredOutputs']?.supported ? '  - Structured outputs with JSON schema' : '',
      features['embeddings']?.supported ? '  - Text embeddings for semantic search' : '',
      features['enterpriseFeatures']?.supported
        ? '  - Enterprise security (VNet, Private Endpoints, RBAC, 99.9% SLA)'
        : '',
      features['contentFiltering']?.supported ? '  - Azure Content Safety integration' : '',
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
            // Azure typically deprecates models older than 3 years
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
   * Azure OpenAI specific: considers deployment types and enterprise features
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
      if (!useCase.requiresEmbeddings && model.id.includes('embedding')) {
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
      // GPT-4o-mini and GPT-3.5-turbo are fastest
      candidates.sort((a, b) => {
        const speedOrder = ['mini', '35', '4o', '4-turbo', '4'];
        const aIndex = speedOrder.findIndex((s) => a.id.includes(s));
        const bIndex = speedOrder.findIndex((s) => b.id.includes(s));
        return aIndex - bIndex;
      });
    } else if (useCase.prioritizeLatestModel) {
      // GPT-4o is the latest
      candidates.sort((a, b) => {
        if (a.id === 'gpt-4o') return -1;
        if (b.id === 'gpt-4o') return 1;
        if (a.id === 'gpt-4o-mini') return -1;
        if (b.id === 'gpt-4o-mini') return 1;
        return 0;
      });
    } else {
      // Default: balance between capability and cost
      // Prefer GPT-4o for most tasks
      candidates.sort((a, b) => {
        const preferenceOrder = ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-4', 'gpt-35-turbo'];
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
    const embeddingModels = models.filter((m) => m.id.includes('embedding'));

    if (embeddingModels.length === 0) {
      throw new Error('No embedding models available');
    }

    if (useCase.requiresHighDimension) {
      // text-embedding-3-large has 3072 dimensions
      const large = embeddingModels.find((m) => m.id === 'text-embedding-3-large');
      if (large) return large.id;
    }

    if (useCase.prioritizeCost) {
      // text-embedding-3-small is cheapest
      const small = embeddingModels.find((m) => m.id === 'text-embedding-3-small');
      if (small) return small.id;
    }

    // Default: text-embedding-3-small (best balance)
    const small = embeddingModels.find((m) => m.id === 'text-embedding-3-small');
    if (small) return small.id;

    // Fallback: return first available embedding model
    return embeddingModels[0]!.id;
  }
}
