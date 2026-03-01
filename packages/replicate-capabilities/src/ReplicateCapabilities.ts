import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Replicate Provider Capabilities
 * Extends BaseProviderCapabilities with Replicate-specific functionality
 */
export class ReplicateCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new ReplicateCapabilities instance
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
   * Get AI-readable description of Replicate capabilities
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
      features['streaming']?.supported ? '  - Real-time response streaming' : '',
      features['multiModel']?.supported
        ? `  - Access to ${features['multiModel']?.['modelCount'] || '10,000+'} open-source models`
        : '',
      features['serverlessInference']?.supported ? '  - Auto-scaling serverless inference' : '',
      features['customModels']?.supported ? '  - Deploy custom fine-tuned models' : '',
      features['toolUse']?.supported ? '  - Function calling on compatible models' : '',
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

    // Replicate models are community-maintained, deprecation is rare
    // Could check model update dates if available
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

    const tokenInputPrice = model.pricing.inputTokenPrice ?? 0;
    const tokenOutputPrice = model.pricing.outputTokenPrice ?? 0;

    // Convert per-million-tokens pricing to per-token
    const inputCost = (inputTokens / 1_000_000) * tokenInputPrice;
    const outputCost = (outputTokens / 1_000_000) * tokenOutputPrice;

    return inputCost + outputCost;
  }

  /**
   * Get recommended model for a use case
   * @param useCase - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedModel(useCase: {
    requiresStreaming?: boolean;
    requiresToolUse?: boolean;
    requiresReasoning?: boolean;
    prioritizeCost?: boolean;
    prioritizeContextWindow?: boolean;
    minContextWindow?: number;
  }): string {
    const models = this.getModels().models;

    // Filter by requirements
    const candidates = models.filter((model) => {
      if (useCase.requiresStreaming && !model.capabilities?.['streaming']) {
        return false;
      }
      if (useCase.requiresToolUse && !model.capabilities?.['toolUse']) {
        return false;
      }
      if (useCase.requiresReasoning && !model.capabilities?.['reasoning']) {
        return false;
      }
      if (useCase.minContextWindow && (model.contextWindow ?? 0) < useCase.minContextWindow) {
        return false;
      }
      return true;
    });

    if (candidates.length === 0) {
      throw new Error('No models match the specified requirements');
    }

    // Sort by priority
    if (useCase.prioritizeCost) {
      candidates.sort((a, b) => {
        const aCost = (a.pricing?.inputTokenPrice || 0) + (a.pricing?.outputTokenPrice || 0);
        const bCost = (b.pricing?.inputTokenPrice || 0) + (b.pricing?.outputTokenPrice || 0);
        return aCost - bCost;
      });
    } else if (useCase.prioritizeContextWindow) {
      candidates.sort((a, b) => {
        return (b.contextWindow || 0) - (a.contextWindow || 0);
      });
    }

    // Safe to use ! because we checked candidates.length above
    return candidates[0]!.id;
  }
}
