import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

export class PikaCapabilities extends BaseProviderCapabilities {
  constructor() {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const capabilitiesPath = join(__dirname, '..', 'capabilities');
    super(capabilitiesPath, ['en', 'fi', 'sv']);
  }

  public getAIReadableDescription(language: string = 'en'): string {
    const manifest = this.getManifest();
    const models = this.getModels();
    const features = this.getFeatures();

    const description = [
      `Provider: ${manifest.provider.name}`,
      `Version: ${manifest.provider.version} (API: ${manifest.provider.apiVersion})`,
      '',
      'Key Features:',
      features['textToVideo']?.supported ? '  - Text-to-video generation' : '',
      features['imageToVideo']?.supported ? '  - Image-to-video animation' : '',
      features['cameraControls']?.supported ? '  - Camera control effects' : '',
      features['negativePrompts']?.supported ? '  - Negative prompt support' : '',
      features['seedControl']?.supported ? '  - Seed-based reproducibility' : '',
      features['webhookSupport']?.supported ? '  - Webhook notifications' : '',
      '',
      'Available Models:',
      ...models.models.map((model) => {
        const modelIdKey = `models.${model.id}.description`;
        return `  - ${model.name} (${model.id}): ${this.resolveI18nKey(modelIdKey, language)}`;
      }),
    ]
      .filter(Boolean)
      .join('\n');

    return description;
  }

  public compareTo(other: BaseProviderCapabilities): {
    betterAt: string[];
    worseAt: string[];
    similar: string[];
  } {
    const result = { betterAt: [] as string[], worseAt: [] as string[], similar: [] as string[] };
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

    for (const model of models.models) {
      if (model.id.includes('1.0') || model.id.includes('1.5')) {
        result.hasDeprecated = true;
        result.deprecatedModels.push(model.id);
        result.warnings.push(`Model ${model.name} is deprecated. Upgrade to Pika 2.x`);
      }
    }

    return result;
  }

  public estimateCost(modelId: string, generations: number = 1): number {
    const model = this.getModel(modelId);
    if (!model) throw new Error(`Model ${modelId} not found`);

    const pricePerGeneration = model.pricing?.outputTokenPrice || 0.1;
    return generations * pricePerGeneration;
  }

  public getRecommendedModel(useCase: {
    requiresTextToVideo?: boolean;
    requiresImageToVideo?: boolean;
    requiresCameraControls?: boolean;
  }): string {
    const models = this.getModels().models;
    const candidates = models.filter((model) => {
      if (useCase.requiresTextToVideo && !model.capabilities?.['textToVideo']) return false;
      if (useCase.requiresImageToVideo && !model.capabilities?.['imageToVideo']) return false;
      if (useCase.requiresCameraControls && !model.capabilities?.['cameraControls']) return false;
      return true;
    });

    if (candidates.length === 0) throw new Error('No models match requirements');
    return candidates[0]!.id;
  }
}
