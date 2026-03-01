/**
 * Provider Selector
 *
 * Intelligently selects the best AI provider based on task requirements,
 * cost, latency, features, and quality considerations.
 */

import type { IProviderCapabilities } from '@anyai/core';
import type { AITask, ProviderRecommendation } from '../types/selector.js';

/**
 * Scored provider candidate
 */
interface ScoredProvider {
  provider: IProviderCapabilities;
  score: number;
  scoreBreakdown: {
    useCaseSuitability: number;
    performance: number;
    cost: number;
    features: number;
    reliability: number;
  };
  reasoning: string;
}

export class ProviderSelector {
  /**
   * Creates a new ProviderSelector
   *
   * @param availableProviders - Array of available provider capabilities
   */
  constructor(private availableProviders: IProviderCapabilities[]) {}

  /**
   * Selects the best provider for a given task
   *
   * @param task - AI task requirements
   * @returns Provider recommendation with score and reasoning
   */
  public async selectBestProvider(task: AITask): Promise<ProviderRecommendation> {
    if (this.availableProviders.length === 0) {
      throw new Error('No providers available');
    }

    // Filter providers by constraints
    const candidates = this.filterByConstraints(task);

    if (candidates.length === 0) {
      throw new Error('No providers match the given constraints');
    }

    // Score all candidates
    const scoredProviders = candidates.map((provider) => this.scoreProvider(provider, task));

    // Sort by score (descending)
    scoredProviders.sort((a, b) => b.score - a.score);

    // Get best provider
    const best = scoredProviders[0];

    if (!best) {
      throw new Error('No suitable provider found');
    }

    // Get alternatives (top 3 excluding the best)
    const alternatives = scoredProviders.slice(1, 4).map((scored) => ({
      providerName: scored.provider.providerName,
      score: scored.score,
      reasoning: scored.reasoning,
    }));

    return {
      providerName: best.provider.providerName,
      score: best.score,
      reasoning: best.reasoning,
      scoreBreakdown: best.scoreBreakdown,
      alternatives,
    };
  }

  /**
   * Filters providers by task constraints
   *
   * @param task - AI task requirements
   * @returns Filtered providers
   */
  private filterByConstraints(task: AITask): IProviderCapabilities[] {
    return this.availableProviders.filter((provider) => {
      // Check maxCostPerRequest constraint
      if (task.maxCostPerRequest !== undefined) {
        const pricing = provider.pricing;
        if (pricing.inputCost > task.maxCostPerRequest) {
          return false;
        }
      }

      // Check maxLatency constraint
      if (task.maxLatency !== undefined) {
        if (provider.performance.averageLatency > task.maxLatency) {
          return false;
        }
      }

      // Check requiredCapabilities
      if (task.requiredCapabilities && task.requiredCapabilities.length > 0) {
        const providerCapabilities = Object.keys(provider.capabilities);
        const hasAllCapabilities = task.requiredCapabilities.every((cap) =>
          providerCapabilities.includes(cap)
        );
        if (!hasAllCapabilities) {
          return false;
        }
      }

      // Check language support
      if (task.language) {
        if (!provider.supportedLanguages.includes(task.language)) {
          return false;
        }
      }

      return true;
    });
  }

  /**
   * Scores a provider for a given task
   *
   * @param provider - Provider capabilities
   * @param task - AI task requirements
   * @returns Scored provider
   */
  private scoreProvider(provider: IProviderCapabilities, task: AITask): ScoredProvider {
    const scoreBreakdown = {
      useCaseSuitability: this.scoreUseCase(provider, task),
      performance: this.scorePerformance(provider, task),
      cost: this.scoreCost(provider, task),
      features: this.scoreFeatures(provider, task),
      reliability: this.scoreReliability(provider, task),
    };

    let totalScore: number;

    // Apply priority-based weighting
    if (task.priority === 'cost') {
      // Cost priority: cost matters most (60%), others less
      totalScore =
        scoreBreakdown.cost * 3 + // 60% weight (20 * 3 = 60)
        scoreBreakdown.useCaseSuitability * 0.5 + // 20% weight (40 * 0.5 = 20)
        scoreBreakdown.performance * 0.5 + // 10% weight (20 * 0.5 = 10)
        scoreBreakdown.reliability; // 10% weight (10 * 1 = 10)
      // Total max = 100
    } else if (task.priority === 'speed') {
      // Speed priority: performance matters most (70%), others minimal
      totalScore =
        scoreBreakdown.performance * 3.5 + // 70% weight (20 * 3.5 = 70)
        scoreBreakdown.useCaseSuitability * 0.375 + // 15% weight (40 * 0.375 = 15)
        scoreBreakdown.cost * 0.25 + // 5% weight (20 * 0.25 = 5)
        scoreBreakdown.reliability; // 10% weight (10 * 1 = 10)
      // Total max = 100
    } else if (task.priority === 'quality') {
      // Quality priority: use case suitability and features matter most
      totalScore =
        scoreBreakdown.useCaseSuitability * 1.25 + // 50% weight (40 * 1.25 = 50)
        scoreBreakdown.features * 3 + // 30% weight (10 * 3 = 30)
        scoreBreakdown.performance * 0.5 + // 10% weight (20 * 0.5 = 10)
        scoreBreakdown.reliability; // 10% weight (10 * 1 = 10)
      // Total max = 100
    } else {
      // Default: balanced weighting
      totalScore =
        scoreBreakdown.useCaseSuitability +
        scoreBreakdown.performance +
        scoreBreakdown.cost +
        scoreBreakdown.features +
        scoreBreakdown.reliability;
      // Total max = 100
    }

    const reasoning = this.generateReasoning(provider, task, scoreBreakdown);

    return {
      provider,
      score: totalScore,
      scoreBreakdown,
      reasoning,
    };
  }

  /**
   * Scores use case suitability (0-40)
   *
   * @param provider - Provider capabilities
   * @param task - AI task requirements
   * @returns Use case suitability score
   */
  private scoreUseCase(provider: IProviderCapabilities, task: AITask): number {
    // Find matching use case recommendation
    const useCaseMatch = provider.useCases.find((uc) => uc.useCase === task.useCase);

    if (useCaseMatch) {
      return useCaseMatch.suitability * 40; // 0-1 * 40 = 0-40
    }

    // Default to moderate suitability if no specific use case found
    return 20; // 50% suitability
  }

  /**
   * Scores performance/latency (0-20)
   *
   * @param provider - Provider capabilities
   * @param task - AI task requirements
   * @returns Performance score
   */
  private scorePerformance(provider: IProviderCapabilities, task: AITask): number {
    const { averageLatency } = provider.performance;

    // Priority is speed: use granular latency scoring
    if (task.priority === 'speed') {
      // Lower latency = higher score (continuous scale)
      // 0-100ms = 20 points
      // 100-500ms = 18-20 points
      // 500-1000ms = 15-18 points
      // 1000-2000ms = 10-15 points
      // >2000ms = 0-10 points
      if (averageLatency <= 100) {
        return 20;
      } else if (averageLatency <= 500) {
        return 20 - ((averageLatency - 100) / 400) * 2; // 18-20 points
      } else if (averageLatency <= 1000) {
        return 18 - ((averageLatency - 500) / 500) * 3; // 15-18 points
      } else if (averageLatency <= 2000) {
        return 15 - ((averageLatency - 1000) / 1000) * 5; // 10-15 points
      } else {
        return Math.max(0, 10 - ((averageLatency - 2000) / 2000) * 10); // 0-10 points
      }
    }

    // Default performance scoring
    if (averageLatency <= 500) {
      return 20;
    } else if (averageLatency <= 1000) {
      return 15;
    } else if (averageLatency <= 2000) {
      return 10;
    } else {
      return 5;
    }
  }

  /**
   * Scores cost (0-20)
   *
   * @param provider - Provider capabilities
   * @param task - AI task requirements
   * @returns Cost score
   */
  private scoreCost(provider: IProviderCapabilities, task: AITask): number {
    const { inputCost } = provider.pricing;

    // Priority is cost: heavily weight cost
    if (task.priority === 'cost') {
      // Lower cost = higher score
      // Find max cost among candidates for normalization
      const costs = this.availableProviders.map((p) => p.pricing.inputCost);
      const maxCost = Math.max(...costs);

      if (maxCost === 0) {
        return 20; // All free
      }

      // Normalize: 0 cost = 20 points, maxCost = 0 points
      return 20 * (1 - inputCost / maxCost);
    }

    // Default cost scoring
    if (inputCost === 0) {
      return 20; // Free
    } else if (inputCost < 1.0) {
      return 18; // Very cheap
    } else if (inputCost < 3.0) {
      return 15; // Cheap
    } else if (inputCost < 5.0) {
      return 10; // Moderate
    } else if (inputCost < 10.0) {
      return 5; // Expensive
    } else {
      return 2; // Very expensive
    }
  }

  /**
   * Scores features (0-10)
   *
   * @param provider - Provider capabilities
   * @param _task - AI task requirements (reserved for future feature matching)
   * @returns Feature score
   */
  private scoreFeatures(provider: IProviderCapabilities, _task: AITask): number {
    // Count supported capabilities
    const supportedCapabilities = Object.values(provider.capabilities).filter(
      (cap) => cap.supported
    );

    // More capabilities = higher score
    if (supportedCapabilities.length >= 10) {
      return 10;
    } else if (supportedCapabilities.length >= 5) {
      return 7;
    } else if (supportedCapabilities.length >= 3) {
      return 5;
    } else {
      return 3;
    }
  }

  /**
   * Scores reliability/uptime (0-10)
   *
   * @param provider - Provider capabilities
   * @param _task - AI task requirements (reserved for future reliability matching)
   * @returns Reliability score
   */
  private scoreReliability(provider: IProviderCapabilities, _task: AITask): number {
    const { uptime } = provider.performance;

    // Uptime percentage to score (0-100% -> 0-10 points)
    return (uptime / 100) * 10;
  }

  /**
   * Generates reasoning for provider recommendation
   *
   * @param provider - Provider capabilities
   * @param task - AI task requirements
   * @param scoreBreakdown - Score breakdown
   * @returns Reasoning text
   */
  private generateReasoning(
    provider: IProviderCapabilities,
    task: AITask,
    scoreBreakdown: ScoredProvider['scoreBreakdown']
  ): string {
    const reasons: string[] = [];

    // Priority-based reasoning
    if (task.priority === 'cost') {
      reasons.push(
        `Selected for cost optimization (cost score: ${scoreBreakdown.cost.toFixed(1)}/20)`
      );
      if (provider.pricing.inputCost === 0) {
        reasons.push('Provider is free to use');
      } else {
        reasons.push(`Input cost: $${provider.pricing.inputCost} per million tokens`);
      }
    } else if (task.priority === 'speed') {
      reasons.push(
        `Selected for speed optimization (performance score: ${scoreBreakdown.performance.toFixed(1)}/20)`
      );
      reasons.push(`Average latency: ${provider.performance.averageLatency}ms`);
    } else if (task.priority === 'quality') {
      reasons.push('Selected for quality optimization');
      reasons.push(`Use case suitability: ${scoreBreakdown.useCaseSuitability.toFixed(1)}/40`);
    }

    // Reliability
    reasons.push(`Uptime: ${provider.performance.uptime.toFixed(1)}%`);

    // Capabilities
    const capCount = Object.values(provider.capabilities).filter((c) => c.supported).length;
    if (capCount > 0) {
      reasons.push(`Supports ${capCount} capabilities`);
    }

    return reasons.join('. ');
  }
}
