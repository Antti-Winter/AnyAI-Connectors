import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

export class StarCoderCapabilities extends BaseProviderCapabilities {
  constructor() {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    super(join(__dirname, '..', 'capabilities'), ['en', 'fi', 'sv']);
  }

  public getAIReadableDescription(language: string = 'en'): string {
    const manifest = this.getManifest();
    const models = this.getModels();
    const features = this.getFeatures();
    const lines = [
      'Provider: ' + manifest.provider.name,
      'Version: ' + manifest.provider.version + ' (API: ' + manifest.provider.apiVersion + ')',
      '',
      'Key Features:',
      features['codeCompletion']?.supported ? '  - Code completion with FIM support' : '',
      features['codeGeneration']?.supported ? '  - Code generation across 600+ languages' : '',
      features['fillInTheMiddle']?.supported
        ? '  - Fill-in-the-Middle (FIM) with StarCoder tokens'
        : '',
      features['multiLanguageSupport']?.supported
        ? '  - 80+ programming languages from The Stack'
        : '',
      features['groupedQueryAttention']?.supported
        ? '  - Grouped Query Attention in StarCoder2'
        : '',
      features['multipleModelSizes']?.supported
        ? '  - Multiple model sizes (3B, 7B, 15B, 15.5B)'
        : '',
      features['contextWindow']?.supported
        ? '  - ' + features['contextWindow']['contextWindow'] + ' token context window'
        : '',
      features['streaming']?.supported ? '  - Real-time streaming' : '',
      '',
      'Available Models:',
      ...models.models.map(
        (m) =>
          '  - ' +
          m.name +
          ' (' +
          m.id +
          '): ' +
          this.resolveI18nKey('models.' + m.id + '.description', language) +
          ' | Free'
      ),
      '',
      'Supported Languages: ' + manifest.supportedLanguages.join(', '),
    ].filter(Boolean);
    return lines.join('\n');
  }

  public compareTo(other: BaseProviderCapabilities): {
    betterAt: string[];
    worseAt: string[];
    similar: string[];
  } {
    const result = { betterAt: [] as string[], worseAt: [] as string[], similar: [] as string[] };
    const ourFeatures = this.getFeatures();
    const theirFeatures = other.getFeatures();
    for (const name of Object.keys(ourFeatures)) {
      const ours = ourFeatures[name];
      const theirs = theirFeatures[name];
      if (!ours) continue;
      if (ours.supported && !theirs?.supported) result.betterAt.push(name);
      else if (!ours.supported && theirs?.supported) result.worseAt.push(name);
      else if (ours.supported && theirs?.supported) result.similar.push(name);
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
              'Model ' +
                model.name +
                ' has outdated training data (' +
                model.trainingDataCutoff +
                ')'
            );
          }
        }
      }
    }
    return result;
  }

  public estimateCost(modelId: string, inputTokens: number, outputTokens: number): number {
    const pricing = this.getPricing();
    const modelPricing = pricing.models[modelId];
    if (!modelPricing) throw new Error('Pricing not available for model ' + modelId);
    return (
      (inputTokens / 1_000_000) * (modelPricing.input ?? 0) +
      (outputTokens / 1_000_000) * (modelPricing.output ?? 0)
    );
  }

  public getRecommendedSettings(useCase: string): Record<string, string | number | boolean> {
    const recs: Record<string, Record<string, string | number | boolean> | undefined> = {
      'code-completion': {
        model: 'bigcode/starcoder2-15b',
        temperature: 0.2,
        maxTokens: 512,
        description: 'Fast code completion',
      },
      'code-generation': {
        model: 'bigcode/starcoder2-15b',
        temperature: 0.3,
        maxTokens: 1024,
        description: 'Code generation with FIM',
      },
      'code-review': {
        model: 'bigcode/starcoder2-15b',
        temperature: 0.3,
        maxTokens: 1024,
        description: 'Code review',
      },
      'code-explanation': {
        model: 'bigcode/starcoder2-15b',
        temperature: 0.5,
        maxTokens: 512,
        description: 'Code explanation',
      },
      'edge-deployment': {
        model: 'bigcode/starcoder2-3b',
        temperature: 0.2,
        maxTokens: 256,
        description: 'Edge deployment with compact 3B model',
      },
    };
    return (
      recs[useCase] ||
      recs['code-completion'] || {
        model: 'bigcode/starcoder2-15b',
        temperature: 0.2,
        maxTokens: 512,
        description: 'Default',
      }
    );
  }
}
