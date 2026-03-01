import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

export class GoogleVeoCapabilities extends BaseProviderCapabilities {
  constructor() {
    super(join(dirname(fileURLToPath(import.meta.url)), '..', 'capabilities'), ['en', 'fi', 'sv']);
  }

  public getAIReadableDescription(language: string = 'en'): string {
    const m = this.getManifest(),
      models = this.getModels(),
      f = this.getFeatures();
    return [
      `Provider: ${m.provider.name}`,
      `Version: ${m.provider.version} (API: ${m.provider.apiVersion})`,
      '',
      'Key Features:',
      f['textToVideo']?.supported ? '  - Text-to-video (up to 60s)' : '',
      f['cinematicQuality']?.supported ? '  - Cinematic quality' : '',
      f['highResolution']?.supported ? '  - High-resolution output' : '',
      '',
      'Available Models:',
      ...models.models.map(
        (mo) =>
          `  - ${mo.name} (${mo.id}): ${this.resolveI18nKey(`models.${mo.id}.description`, language)}`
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
    const result = { betterAt: [] as string[], worseAt: [] as string[], similar: [] as string[] },
      our = this.getFeatures(),
      their = other.getFeatures();
    for (const k of Object.keys(our)) {
      const o = our[k],
        t = their[k];
      if (!o) continue;
      if (o.supported && !t?.supported) result.betterAt.push(k);
      else if (!o.supported && t?.supported) result.worseAt.push(k);
      else if (o.supported && t?.supported) result.similar.push(k);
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

  public estimateCost(modelId: string, durationSeconds: number): number {
    const m = this.getModel(modelId);
    if (!m) throw new Error(`Model ${modelId} not found`);
    return durationSeconds * (m.pricing?.outputTokenPrice || 0.08);
  }

  public getRecommendedModel(): string {
    return 'veo-001';
  }
}
