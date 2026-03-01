import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

/**
 * Ollama Provider Capabilities
 * Extends BaseProviderCapabilities with Ollama-specific functionality
 * Provides metadata about Ollama's local LLM execution capabilities
 */
export class OllamaCapabilities extends BaseProviderCapabilities {
  /**
   * Create a new OllamaCapabilities instance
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
   * Get AI-readable description of Ollama capabilities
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
      '',
      'Key Features:',
      features['localExecution']?.supported
        ? '  - Local execution - zero cost, complete privacy'
        : '',
      features['streaming']?.supported ? '  - Real-time streaming' : '',
      features['toolUse']?.supported ? '  - Function calling and tool use' : '',
      features['vision']?.supported ? '  - Image understanding with vision models' : '',
      features['embeddings']?.supported ? '  - Text embeddings for semantic search' : '',
      features['modelManagement']?.supported ? '  - Pull, list, and delete models' : '',
      features['offline']?.supported ? '  - Works completely offline' : '',
      '',
      'Cost:',
      `  - ${pricing.currency} - All models run locally with zero API costs`,
      '',
      'Available Models (Popular):',
      ...models.models.slice(0, 5).map((model) => {
        const modelIdKey = `models.${model.id}.description`;
        return `  - ${model.name} (${model.id}): ${this.resolveI18nKey(modelIdKey, language)}`;
      }),
      '',
      'When to Use:',
      '  - When privacy is critical',
      '  - When API costs are a concern',
      '  - When offline capability is needed',
      '  - For development and testing',
      '',
      'When NOT to Use:',
      '  - If you lack sufficient hardware (RAM, GPU)',
      '  - For very high-throughput production',
      '  - When sub-second latency is critical',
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

    // Ollama is always better at cost (free)
    result.betterAt.push('zero-cost');
    result.betterAt.push('privacy');
    result.betterAt.push('offline');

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

    // Ollama models are open-source and don't typically get deprecated
    // However, we can check for old training data cutoffs
    const models = this.getModels();
    const currentYear = new Date().getFullYear();

    for (const model of models.models) {
      if (model.trainingDataCutoff) {
        const yearStr = model.trainingDataCutoff.split('-')[0];
        if (yearStr) {
          const cutoffYear = parseInt(yearStr, 10);
          if (currentYear - cutoffYear > 2) {
            result.warnings.push(
              `Model ${model.name} has training data from ${model.trainingDataCutoff}. Consider newer models.`
            );
          }
        }
      }
    }

    return result;
  }

  /**
   * Get cost estimate for a given usage
   * Note: Ollama is completely free (local execution)
   * @param _modelId - Model ID (ignored for Ollama)
   * @param _inputTokens - Number of input tokens (ignored)
   * @param _outputTokens - Number of output tokens (ignored)
   * @returns Cost estimate in USD (always 0.0)
   */
  public estimateCost(_modelId: string, _inputTokens: number, _outputTokens: number): number {
    // Ollama is completely free - local execution
    return 0.0;
  }

  /**
   * Get recommended model for a use case
   * @param useCase - Use case description
   * @returns Recommended model ID
   */
  public getRecommendedModel(useCase: {
    requiresVision?: boolean;
    requiresTools?: boolean;
    requiresEmbeddings?: boolean;
    requiresReasoning?: boolean;
    prioritizeCost?: boolean; // Always free, but we can prioritize smaller models
    prioritizeSpeed?: boolean; // Smaller models are faster
    prioritizeQuality?: boolean; // Larger models have better quality
  }): string {
    const models = this.getModels().models;

    // Filter by requirements
    const candidates = models.filter((model) => {
      if (useCase.requiresVision && !model.supportedModalities?.includes('image')) {
        return false;
      }
      if (useCase.requiresEmbeddings && !model.supportedModalities?.includes('embeddings')) {
        return false;
      }
      if (useCase.requiresTools && !model.capabilities?.['toolUse']) {
        return false;
      }
      if (useCase.requiresReasoning && !model.capabilities?.['reasoning']) {
        return false;
      }
      return true;
    });

    if (candidates.length === 0) {
      throw new Error('No models match the specified requirements');
    }

    // Sort by priority
    if (useCase.prioritizeSpeed || useCase.prioritizeCost) {
      // Smaller models are faster and use less resources
      candidates.sort((a, b) => {
        const aSize = this.extractModelSize(a.id);
        const bSize = this.extractModelSize(b.id);
        return aSize - bSize;
      });
    } else if (useCase.prioritizeQuality) {
      // Larger models typically have better quality
      candidates.sort((a, b) => {
        const aSize = this.extractModelSize(a.id);
        const bSize = this.extractModelSize(b.id);
        return bSize - aSize;
      });
    }

    const selected = candidates[0];
    if (!selected) {
      throw new Error('No suitable model found');
    }

    return selected.id;
  }

  /**
   * Extract model size from model ID
   * @param modelId - Model ID (e.g., 'llama3.1:8b', 'deepseek-r1:70b')
   * @returns Model size in billions of parameters
   */
  private extractModelSize(modelId: string): number {
    const match = modelId.match(/(\d+)b/i);
    if (match && match[1]) {
      return parseInt(match[1], 10);
    }
    // Default to medium size if not specified
    return 10;
  }

  /**
   * Get hardware requirements for a model
   * @param modelId - Model ID
   * @returns Hardware requirements description
   */
  public getHardwareRequirements(modelId: string): {
    minRAM: string;
    recommendedRAM: string;
    gpuRequired: boolean;
    storageSize: string;
  } {
    const size = this.extractModelSize(modelId);

    // Estimate based on model size
    if (size <= 7) {
      return {
        minRAM: '8GB',
        recommendedRAM: '16GB',
        gpuRequired: false,
        storageSize: '4-6GB',
      };
    } else if (size <= 13) {
      return {
        minRAM: '16GB',
        recommendedRAM: '32GB',
        gpuRequired: false,
        storageSize: '8-12GB',
      };
    } else if (size <= 70) {
      return {
        minRAM: '64GB',
        recommendedRAM: '128GB',
        gpuRequired: true,
        storageSize: '40-80GB',
      };
    } else {
      // 405B and larger
      return {
        minRAM: '256GB',
        recommendedRAM: '512GB',
        gpuRequired: true,
        storageSize: '200-400GB',
      };
    }
  }

  /**
   * Check if a model is available for embeddings
   * @param modelId - Model ID
   * @returns true if model supports embeddings
   */
  public isEmbeddingModel(modelId: string): boolean {
    const model = this.getModel(modelId);
    return model?.supportedModalities?.includes('embeddings') || false;
  }

  /**
   * Check if a model supports vision
   * @param modelId - Model ID
   * @returns true if model supports vision
   */
  public isVisionModel(modelId: string): boolean {
    const model = this.getModel(modelId);
    return model?.supportedModalities?.includes('image') || false;
  }

  /**
   * Check if a model supports tool use
   * @param modelId - Model ID
   * @returns true if model supports tool use
   */
  public supportsTools(modelId: string): boolean {
    const model = this.getModel(modelId);
    return model?.capabilities?.['toolUse'] === true || false;
  }
}
