import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

export class AmazonNovaReelCapabilities extends BaseProviderCapabilities {
  constructor() {
    super(join(dirname(fileURLToPath(import.meta.url)), '..', 'capabilities'), ['en', 'fi', 'sv']);
  }

  public getAIReadableDescription(_lang: string = 'en'): string {
    const m = this.getManifest(),
      models = this.getModels(),
      f = this.getFeatures();
    return [
      `Provider: ${m.provider.name}`,
      `Version: ${m.provider.version}`,
      '',
      'Features:',
      f['textToVideo']?.supported ? '  - Text-to-video (6s)' : '',
      f['imageToVideo']?.supported ? '  - Image-to-video (6s)' : '',
      f['cameraMotionControl']?.supported ? '  - Camera motion control' : '',
      '',
      'Models:',
      ...models.models.map((mo) => `  - ${mo.name} (${mo.id})`),
    ]
      .filter(Boolean)
      .join('\n');
  }

  public compareTo(other: BaseProviderCapabilities): {
    betterAt: string[];
    worseAt: string[];
    similar: string[];
  } {
    const r = { betterAt: [] as string[], worseAt: [] as string[], similar: [] as string[] },
      our = this.getFeatures(),
      their = other.getFeatures();
    for (const k of Object.keys(our)) {
      const o = our[k],
        t = their[k];
      if (!o) continue;
      if (o.supported && !t?.supported) r.betterAt.push(k);
      else if (!o.supported && t?.supported) r.worseAt.push(k);
      else if (o.supported && t?.supported) r.similar.push(k);
    }
    return r;
  }

  public checkDeprecationStatus(): {
    hasDeprecated: boolean;
    deprecatedModels: string[];
    warnings: string[];
  } {
    return { hasDeprecated: false, deprecatedModels: [], warnings: [] };
  }
  public estimateCost(modelId: string, gens: number = 1): number {
    const m = this.getModel(modelId);
    if (!m) throw new Error(`Model ${modelId} not found`);
    return gens * (m.pricing?.outputTokenPrice || 0.06);
  }
  public getRecommendedModel(): string {
    return 'amazon.nova-reel-v1:0';
  }
}
