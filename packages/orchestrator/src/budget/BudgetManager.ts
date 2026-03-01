/**
 * Budget Manager
 *
 * Tracks costs, enforces budget limits, and triggers alerts.
 */

import type { BudgetConfig, BudgetAlert } from '../types/config.js';
import type { BudgetStats } from '../types/stats.js';

export class BudgetManager {
  private config: BudgetConfig;
  private totalCost: number = 0;
  private dailyCost: number = 0;
  private monthlyCost: number = 0;
  private providerCosts: Map<string, number> = new Map();
  private triggeredAlerts: Set<number> = new Set();

  constructor(config?: BudgetConfig) {
    this.config = config || {};
  }

  /**
   * Records cost for a provider
   *
   * @param providerName - Name of the provider
   * @param modality - Modality type (text, image, video, audio, music)
   * @param cost - Cost to record (negative values treated as 0)
   * @throws Error if budget limits exceeded
   */
  public recordCost(providerName: string, modality: string, cost: number): void {
    const actualCost = Math.max(0, cost);

    // Check if this would exceed any limits
    this.checkLimits(providerName, actualCost);

    // Record the cost
    this.totalCost += actualCost;
    this.dailyCost += actualCost;
    this.monthlyCost += actualCost;

    const providerTotal = (this.providerCosts.get(providerName) || 0) + actualCost;
    this.providerCosts.set(providerName, providerTotal);

    // Check alert thresholds
    this.checkAlertThresholds();
  }

  /**
   * Gets total cost across all providers
   */
  public getTotalCost(): number {
    return this.totalCost;
  }

  /**
   * Gets daily cost
   */
  public getDailyCost(): number {
    return this.dailyCost;
  }

  /**
   * Gets monthly cost
   */
  public getMonthlyCost(): number {
    return this.monthlyCost;
  }

  /**
   * Gets cost for a specific provider
   */
  public getProviderCost(providerName: string): number {
    return this.providerCosts.get(providerName) || 0;
  }

  /**
   * Resets daily cost counter (typically called at midnight)
   */
  public resetDailyCost(): void {
    this.dailyCost = 0;
  }

  /**
   * Resets monthly cost counter (typically called at month change)
   */
  public resetMonthlyCost(): void {
    this.monthlyCost = 0;
    this.triggeredAlerts.clear();
  }

  /**
   * Checks if a cost can be afforded within budget limits
   */
  public canAfford(cost: number): boolean {
    // Check total limit
    if (this.config.totalLimit) {
      if (this.totalCost + cost > this.config.totalLimit) {
        return false;
      }
    }

    // Check daily limit
    if (this.config.dailyLimit) {
      if (this.dailyCost + cost > this.config.dailyLimit) {
        return false;
      }
    }

    // Check monthly limit
    if (this.config.monthlyLimit) {
      if (this.monthlyCost + cost > this.config.monthlyLimit) {
        return false;
      }
    }

    return true;
  }

  /**
   * Gets current spending breakdown
   */
  public getCurrentSpending(): { daily: number; monthly: number } {
    return {
      daily: this.dailyCost,
      monthly: this.monthlyCost,
    };
  }

  /**
   * Gets budget limits
   */
  public getLimits(): { daily?: number; monthly?: number; total?: number } {
    return {
      daily: this.config.dailyLimit,
      monthly: this.config.monthlyLimit,
      total: this.config.totalLimit,
    };
  }

  /**
   * Gets spending breakdown by provider
   */
  public getSpendingByProvider(): Record<string, number> {
    const result: Record<string, number> = {};
    this.providerCosts.forEach((cost, provider) => {
      result[provider] = cost;
    });
    return result;
  }

  /**
   * Resets daily budget (typically called at midnight)
   */
  public resetDaily(): void {
    this.resetDailyCost();
  }

  /**
   * Checks if a cost can be afforded for a specific provider
   */
  public canAffordProvider(providerName: string, cost: number): boolean {
    const providerLimit = this.config.perProviderLimits?.[providerName];

    if (!providerLimit) {
      return true;
    }

    const currentCost = this.getProviderCost(providerName);
    return currentCost + cost <= providerLimit;
  }

  /**
   * Gets comprehensive budget statistics
   */
  public getBudgetStats(): BudgetStats {
    const perProviderSpending: Record<string, number> = {};
    this.providerCosts.forEach((cost, provider) => {
      perProviderSpending[provider] = cost;
    });

    const usagePercentage = this.config.totalLimit
      ? this.totalCost / this.config.totalLimit
      : undefined;

    return {
      totalSpending: this.totalCost,
      totalLimit: this.config.totalLimit,
      dailySpending: this.dailyCost,
      dailyLimit: this.config.dailyLimit,
      monthlySpending: this.monthlyCost,
      monthlyLimit: this.config.monthlyLimit,
      perProviderSpending,
      remaining: this.config.totalLimit ? this.config.totalLimit - this.totalCost : undefined,
      usagePercentage,
    };
  }

  /**
   * Checks if any budget limits would be exceeded
   */
  private checkLimits(providerName: string, cost: number): void {
    // Check total limit
    if (this.config.totalLimit) {
      if (this.totalCost + cost > this.config.totalLimit) {
        throw new Error(
          `Total budget limit exceeded: ${this.totalCost + cost} > ${this.config.totalLimit}`
        );
      }
    }

    // Check daily limit
    if (this.config.dailyLimit) {
      if (this.dailyCost + cost > this.config.dailyLimit) {
        throw new Error(
          `Daily budget limit exceeded: ${this.dailyCost + cost} > ${this.config.dailyLimit}`
        );
      }
    }

    // Check monthly limit
    if (this.config.monthlyLimit) {
      if (this.monthlyCost + cost > this.config.monthlyLimit) {
        throw new Error(
          `Monthly budget limit exceeded: ${this.monthlyCost + cost} > ${this.config.monthlyLimit}`
        );
      }
    }

    // Check per-provider limit
    const providerLimit = this.config.perProviderLimits?.[providerName];
    if (providerLimit) {
      const currentCost = this.getProviderCost(providerName);
      if (currentCost + cost > providerLimit) {
        throw new Error(`Budget limit exceeded for provider: ${providerName}`);
      }
    }
  }

  /**
   * Checks and triggers budget alert thresholds
   */
  private checkAlertThresholds(): void {
    if (!this.config.alertThresholds || !this.config.totalLimit) {
      return;
    }

    const currentPercentage = (this.totalCost / this.config.totalLimit) * 100;

    for (const threshold of this.config.alertThresholds) {
      // Don't trigger same alert twice
      if (this.triggeredAlerts.has(threshold)) {
        continue;
      }

      if (currentPercentage >= threshold) {
        this.triggeredAlerts.add(threshold);

        if (this.config.onBudgetAlert) {
          const alert: BudgetAlert = {
            type: this.getAlertType(threshold),
            currentSpending: this.totalCost,
            limit: this.config.totalLimit,
            threshold,
            timestamp: new Date(),
          };

          this.config.onBudgetAlert(alert);
        }
      }
    }
  }

  /**
   * Determines alert type based on threshold
   */
  private getAlertType(threshold: number): 'warning' | 'critical' | 'exceeded' {
    if (threshold >= 100) {
      return 'exceeded';
    } else if (threshold >= 90) {
      return 'critical';
    } else {
      return 'warning';
    }
  }
}
