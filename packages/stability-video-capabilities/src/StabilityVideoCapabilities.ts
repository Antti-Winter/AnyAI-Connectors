import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

export class StabilityVideoCapabilities extends BaseProviderCapabilities {
  constructor() {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    super(join(__dirname, '..', 'capabilities'), ['en', 'fi', 'sv']);
  }

  public getAIReadableDescription(language: string = 'en'): string {
    const manifest = this.getManifest();
    const models = this.getModels();
    const features = this.getFeatures();

    return [
      `Provider: ${manifest.provider.name}`,
      `Version: ${manifest.provider.version} (API: ${manifest.provider.apiVersion})`,
      '',
      'Key Features:',
      features['imageToVideo']?.supported ? '  - Image-to-video generation (4s, 768x512)' : '',
      features['seedControl']?.supported ? '  - Reproducible with seed' : '',
      features['cfgScale']?.supported ? '  - CFG scale control' : '',
      features['motionBucketId']?.supported ? '  - Motion intensity control' : '',
      '',
      'Available Models:',
      ...models.models.map(
        (m) =>
          `  - ${m.name} (${m.id}): ${this.resolveI18nKey(`models.${m.id}.description`, language)}`
      ),
    ]
      .filter(Boolean)
      .join('\n');
  }

  public compareTo(other: BaseProviderCapabilities): {
    betterAt: string[];
    worseAt: string[];
    similar: string[];
  } {
    const result = { betterAt: [] as string[], worseAt: [] as string[], similar: [] as string[] };
    const ourFeatures = this.getFeatures();
    const theirFeatures = other.getFeatures();

    for (const key of Object.keys(ourFeatures)) {
      const our = ourFeatures[key];
      const their = theirFeatures[key];
      if (!our) continue;

      if (our.supported && !their?.supported) result.betterAt.push(key);
      else if (!our.supported && their?.supported) result.worseAt.push(key);
      else if (our.supported && their?.supported) result.similar.push(key);
    }

    return result;
  }

  public checkDeprecationStatus(): {
    hasDeprecated: boolean;
    deprecatedModels: string[];
    warnings: string[];
  } {
    return { hasDeprecated: false, deprecatedModels: [], warnings: [] };
  }

  public estimateCost(modelId: string, generations: number = 1): number {
    const model = this.getModel(modelId);
    if (!model) throw new Error(`Model ${modelId} not found`);
    return generations * (model.pricing?.outputTokenPrice || 0.05);
  }

  public getRecommendedModel(): string {
    return 'stable-video-diffusion-img2vid-xt';
  }
}
