/**
 * AI Provider Selector
 * Selects the best provider for a given task using scoring algorithm
 * @packageDocumentation
 */

import type { IProviderCapabilities } from './IProviderCapabilities.js';

/**
 * AI task definition for provider selection
 */
export interface AITask {
  /** Modality type */
  modality: 'text' | 'image' | 'video' | 'audio' | 'music';
  /** Use case identifier */
  useCase: string;
  /** Required capabilities */
  requiredCapabilities?: string[];
  /** Maximum latency in milliseconds */
  maxLatency?: number;
  /** Maximum cost per request */
  maxCostPerRequest?: number;
  /** Priority: quality, cost, or speed */
  priority?: 'quality' | 'cost' | 'speed';
  /** Include deprecated providers */
  includeDeprecated?: boolean;
}

/**
 * Provider recommendation result
 */
export interface ProviderRecommendation {
  /** Primary recommended provider */
  primary: IProviderCapabilities;
  /** Fallback providers (sorted by score) */
  fallbacks: IProviderCapabilities[];
  /** Selection score (0-100) */
  score: number;
  /** Human-readable reasoning */
  reasoning: string;
}

export { IProviderCapabilities };

/**
 * AI Provider Selector
 * Implements intelligent provider selection based on task requirements
 */
export class AIProviderSelector {
  private providers: IProviderCapabilities[];

  /**
   * Create a new AIProviderSelector
   * @param availableProviders - List of available provider capabilities
   * @throws Error if no providers given
   */
  constructor(availableProviders: IProviderCapabilities[]) {
    if (availableProviders.length === 0) {
      throw new Error('At least one provider is required');
    }
    this.providers = availableProviders;
  }

  /**
   * Select the best provider for a given task
   * @param task - Task definition
   * @returns Provider recommendation
   * @throws Error if no providers match requirements
   */
  public async selectBestProvider(task: AITask): Promise<ProviderRecommendation> {
    // Filter providers by requirements
    const candidates = await this.filterByRequirements(task);

    if (candidates.length === 0) {
      throw new Error('No providers match the specified requirements');
    }

    // Score all candidates
    const scored = await Promise.all(
      candidates.map(async (provider) => ({
        provider,
        score: await this.calculateScore(provider, task),
      }))
    );

    // Sort by score (highest first)
    scored.sort((a, b) => b.score - a.score);

    const primary = scored[0];
    if (!primary) {
      throw new Error('No providers match the specified requirements');
    }

    const fallbacks = scored.slice(1).map((s) => s.provider);

    const reasoning = this.generateReasoning(primary.provider, primary.score, task);

    return {
      primary: primary.provider,
      fallbacks,
      score: primary.score,
      reasoning,
    };
  }

  /**
   * Filter providers by task requirements
   * @param task - Task definition
   * @returns Filtered providers
   */
  private async filterByRequirements(task: AITask): Promise<IProviderCapabilities[]> {
    const filtered: IProviderCapabilities[] = [];

    for (const provider of this.providers) {
      // Filter by deprecation status
      if (!task.includeDeprecated) {
        const deprecationStatus = await provider.checkDeprecationStatus();
        if (
          deprecationStatus.isProviderDeprecated ||
          deprecationStatus.deprecatedCapabilities.length > 0
        ) {
          continue;
        }
      }

      // Filter by required capabilities
      if (task.requiredCapabilities && task.requiredCapabilities.length > 0) {
        const hasAllCapabilities = task.requiredCapabilities.every((cap) =>
          this.providerHasCapability(provider, cap)
        );
        if (!hasAllCapabilities) {
          continue;
        }
      }

      // Filter by max latency
      if (task.maxLatency !== undefined) {
        const latency = this.getProviderLatency(provider);
        if (latency > task.maxLatency) {
          continue;
        }
      }

      // Filter by max cost
      if (task.maxCostPerRequest !== undefined) {
        const cost = this.getProviderCost(provider);
        if (cost > task.maxCostPerRequest) {
          continue;
        }
      }

      filtered.push(provider);
    }

    return filtered;
  }

  /**
   * Calculate score for a provider
   * Scoring weights: use case 40%, perf 20%, cost 20%, features 10%, reliability 10%
   * @param provider - Provider capabilities
   * @param task - Task definition
   * @returns Score (0-100)
   */
  private async calculateScore(provider: IProviderCapabilities, task: AITask): Promise<number> {
    let score = 0;

    // Use case match (40%)
    const useCaseScore = this.scoreUseCase(provider, task);
    score += useCaseScore * 40;

    // Performance/latency (20%)
    const perfScore = this.scorePerformance(provider, task);
    score += perfScore * 20;

    // Cost (20%)
    const costScore = this.scoreCost(provider, task);
    score += costScore * 20;

    // Features/capabilities (10%)
    const featureScore = this.scoreFeatures(provider, task);
    score += featureScore * 10;

    // Reliability/uptime (10%)
    const reliabilityScore = this.scoreReliability(provider);
    score += reliabilityScore * 10;

    return score;
  }

  /**
   * Score use case match (0-1)
   */
  private scoreUseCase(provider: IProviderCapabilities, task: AITask): number {
    // Try to find use case match
    if (
      'useCases' in provider &&
      Array.isArray((provider as unknown as { useCases: unknown[] }).useCases)
    ) {
      const useCases = (
        provider as unknown as { useCases: Array<{ useCase: string; suitability: number }> }
      ).useCases;
      const match = useCases.find((uc) => uc.useCase === task.useCase);
      if (match) {
        return match.suitability;
      }
    }

    // Default score based on description content
    const description = provider.getAIReadableDescription();
    const searchText = [description.summary, description.detailed, ...description.bestFor]
      .join(' ')
      .toLowerCase();
    if (searchText.includes(task.useCase.toLowerCase())) {
      return 0.7;
    }

    return 0.5; // Default score
  }

  /**
   * Score performance/latency (0-1)
   */
  private scorePerformance(provider: IProviderCapabilities, task: AITask): number {
    const latency = this.getProviderLatency(provider);

    // Adjust score based on priority
    if (task.priority === 'speed') {
      // Faster = better score
      if (latency < 200) return 1.0;
      if (latency < 500) return 0.7;
      if (latency < 1000) return 0.4;
      return 0.2;
    }

    // Normal scoring
    if (latency < 300) return 1.0;
    if (latency < 600) return 0.7;
    if (latency < 1000) return 0.5;
    return 0.3;
  }

  /**
   * Score cost (0-1)
   */
  private scoreCost(provider: IProviderCapabilities, task: AITask): number {
    const cost = this.getProviderCost(provider);

    // Adjust score based on priority
    if (task.priority === 'cost') {
      // Cheaper = better score
      if (cost < 0.01) return 1.0;
      if (cost < 0.03) return 0.7;
      if (cost < 0.05) return 0.4;
      return 0.2;
    }

    // Normal scoring (cost less important)
    if (cost < 0.02) return 1.0;
    if (cost < 0.05) return 0.7;
    if (cost < 0.1) return 0.5;
    return 0.3;
  }

  /**
   * Score features/capabilities (0-1)
   */
  private scoreFeatures(provider: IProviderCapabilities, task: AITask): number {
    if (!task.requiredCapabilities || task.requiredCapabilities.length === 0) {
      return 0.8; // Default score if no specific requirements
    }

    const totalCapabilities = this.getProviderCapabilities(provider).length;
    const matchingCapabilities = task.requiredCapabilities.filter((cap) =>
      this.providerHasCapability(provider, cap)
    ).length;

    if (matchingCapabilities === task.requiredCapabilities.length) {
      // Has all required + extra capabilities = better
      return Math.min(1.0, 0.7 + totalCapabilities * 0.05);
    }

    return matchingCapabilities / task.requiredCapabilities.length;
  }

  /**
   * Score reliability/uptime (0-1)
   */
  private scoreReliability(provider: IProviderCapabilities): number {
    const uptime = this.getProviderUptime(provider);

    if (uptime >= 99.9) return 1.0;
    if (uptime >= 99.5) return 0.9;
    if (uptime >= 99.0) return 0.7;
    if (uptime >= 98.0) return 0.5;
    return 0.3;
  }

  /**
   * Generate human-readable reasoning
   */
  private generateReasoning(provider: IProviderCapabilities, score: number, task: AITask): string {
    const reasons: string[] = [];

    const description = provider.getAIReadableDescription();
    const providerName = description.summary.split('.')[0] || provider.providerName;

    reasons.push(`Selected ${providerName} with score ${score.toFixed(1)}/100`);

    // Use case match
    if ('useCases' in provider) {
      const useCases = (
        provider as unknown as { useCases: Array<{ useCase: string; suitability: number }> }
      ).useCases;
      const match = useCases.find((uc) => uc.useCase === task.useCase);
      if (match) {
        reasons.push(
          `High suitability for ${task.useCase} (${(match.suitability * 100).toFixed(0)}%)`
        );
      } else {
        reasons.push(`default match for ${task.useCase}`);
      }
    }

    // Priority-based reasoning
    if (task.priority === 'cost') {
      const cost = this.getProviderCost(provider);
      reasons.push(`Low cost ($${cost.toFixed(3)} per request)`);
    } else if (task.priority === 'speed') {
      const latency = this.getProviderLatency(provider);
      reasons.push(`Fast response time (${latency}ms avg latency)`);
    } else if (task.priority === 'quality') {
      reasons.push('Optimized for quality');
    }

    // Deprecation warning (synchronous check)
    if (task.includeDeprecated) {
      // Note: In real implementation, this would be async
      // For now, we check if provider is marked as deprecated
      if (
        'isDeprecated' in provider &&
        (provider as unknown as { isDeprecated: boolean }).isDeprecated
      ) {
        reasons.push('Warning: Provider is deprecated');
      }
    }

    return reasons.join('. ');
  }

  // Helper methods to extract provider properties
  private providerHasCapability(provider: IProviderCapabilities, capability: string): boolean {
    if (
      'capabilities' in provider &&
      Array.isArray((provider as unknown as { capabilities: string[] }).capabilities)
    ) {
      return (provider as unknown as { capabilities: string[] }).capabilities.includes(capability);
    }
    return false;
  }

  private getProviderCapabilities(provider: IProviderCapabilities): string[] {
    if (
      'capabilities' in provider &&
      Array.isArray((provider as unknown as { capabilities: string[] }).capabilities)
    ) {
      return (provider as unknown as { capabilities: string[] }).capabilities;
    }
    return [];
  }

  private getProviderLatency(provider: IProviderCapabilities): number {
    if (
      'performance' in provider &&
      typeof (provider as unknown as { performance: { averageLatency: number } }).performance ===
        'object'
    ) {
      return (provider as unknown as { performance: { averageLatency: number } }).performance
        .averageLatency;
    }
    return 500; // Default
  }

  private getProviderCost(provider: IProviderCapabilities): number {
    if (
      'pricing' in provider &&
      typeof (provider as unknown as { pricing: { costPerRequest: number } }).pricing === 'object'
    ) {
      return (provider as unknown as { pricing: { costPerRequest: number } }).pricing
        .costPerRequest;
    }
    return 0.05; // Default
  }

  private getProviderUptime(provider: IProviderCapabilities): number {
    if (
      'performance' in provider &&
      typeof (provider as unknown as { performance: { uptime: number } }).performance === 'object'
    ) {
      return (provider as unknown as { performance: { uptime: number } }).performance.uptime;
    }
    return 99.0; // Default
  }
}
