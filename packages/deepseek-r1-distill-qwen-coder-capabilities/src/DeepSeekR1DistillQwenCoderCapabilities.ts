import { BaseProviderCapabilities } from '@anyai/core';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

export class DeepSeekR1DistillQwenCoderCapabilities extends BaseProviderCapabilities {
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
      features['codeCompletion']?.supported ? '  - Reasoning-enhanced code completion' : '',
      features['chainOfThought']?.supported
        ? '  - Chain-of-thought reasoning with <think> tokens'
        : '',
      features['instructionTuned']?.supported ? '  - Distilled from DeepSeek-R1' : '',
      features['openAICompatible']?.supported ? '  - OpenAI-compatible API' : '',
      features['multipleModelSizes']?.supported ? '  - Multiple model sizes (1.5B to 70B)' : '',
      features['competitiveProgramming']?.supported
        ? '  - CodeForces 1691 rating on 70B model'
        : '',
      features['contextWindow']?.supported
        ? '  - ' + features['contextWindow']['contextWindow'] + ' token context window'
        : '',
      features['streaming']?.supported ? '  - Real-time streaming with reasoning traces' : '',
      '',
      'Available Models:',
      ...models.models.map(
        (m) =>
          '  - ' +
          m.name +
          ' (' +
          m.id +
          '): ' +
          this.resolveI18nKey('models.' + m.id + '.description', language)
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
        model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
        temperature: 0.3,
        maxTokens: 1000,
        description: 'Reasoning-enhanced code completion',
      },
      'code-generation': {
        model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
        temperature: 0.3,
        maxTokens: 2000,
        description: 'Code generation with chain-of-thought',
      },
      'code-review': {
        model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
        temperature: 0.3,
        maxTokens: 2000,
        description: 'Deep code review with reasoning',
      },
      'code-explanation': {
        model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
        temperature: 0.5,
        maxTokens: 1500,
        description: 'Step-by-step code explanation',
      },
      'competitive-programming': {
        model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-70B',
        temperature: 0.2,
        maxTokens: 4000,
        description: 'Competition-level problem solving',
      },
      'edge-deployment': {
        model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B',
        temperature: 0.3,
        maxTokens: 500,
        description: 'Compact model for edge deployment',
      },
    };
    return (
      recs[useCase] ||
      recs['code-completion'] || {
        model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
        temperature: 0.3,
        maxTokens: 1000,
        description: 'Default',
      }
    );
  }
}
