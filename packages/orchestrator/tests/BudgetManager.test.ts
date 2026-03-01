/**
 * BudgetManager tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BudgetManager } from '../src/budget/BudgetManager.js';
import type { BudgetConfig } from '../src/types/config.js';

describe('BudgetManager', () => {
  let manager: BudgetManager;
  let alertCallback: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    alertCallback = vi.fn();
  });

  describe('Total Limit Tracking', () => {
    it('should track total cost across all providers', () => {
      const config: BudgetConfig = { totalLimit: 1000 };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 100);
      manager.recordCost('provider2', 'text', 200);
      manager.recordCost('provider1', 'text', 150);

      expect(manager.getTotalCost()).toBe(450);
    });

    it('should throw when total limit exceeded', () => {
      const config: BudgetConfig = { totalLimit: 500 };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 300);

      expect(() => {
        manager.recordCost('provider2', 'text', 250);
      }).toThrow('Total budget limit exceeded');
    });

    it('should allow costs up to the limit', () => {
      const config: BudgetConfig = { totalLimit: 500 };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 300);
      manager.recordCost('provider2', 'text', 200);

      expect(manager.getTotalCost()).toBe(500);
    });
  });

  describe('Daily Limit Tracking', () => {
    it('should track daily cost', () => {
      const config: BudgetConfig = { dailyLimit: 100 };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 40);
      manager.recordCost('provider2', 'text', 35);

      expect(manager.getDailyCost()).toBe(75);
    });

    it('should throw when daily limit exceeded', () => {
      const config: BudgetConfig = { dailyLimit: 100 };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 60);

      expect(() => {
        manager.recordCost('provider2', 'text', 50);
      }).toThrow('Daily budget limit exceeded');
    });

    it('should reset daily cost at midnight', () => {
      const config: BudgetConfig = { dailyLimit: 100 };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 80);
      expect(manager.getDailyCost()).toBe(80);

      // Simulate day change
      manager.resetDailyCost();
      expect(manager.getDailyCost()).toBe(0);

      manager.recordCost('provider1', 'text', 50);
      expect(manager.getDailyCost()).toBe(50);
    });
  });

  describe('Monthly Limit Tracking', () => {
    it('should track monthly cost', () => {
      const config: BudgetConfig = { monthlyLimit: 1000 };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 400);
      manager.recordCost('provider2', 'text', 350);

      expect(manager.getMonthlyCost()).toBe(750);
    });

    it('should throw when monthly limit exceeded', () => {
      const config: BudgetConfig = { monthlyLimit: 1000 };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 600);

      expect(() => {
        manager.recordCost('provider2', 'text', 450);
      }).toThrow('Monthly budget limit exceeded');
    });

    it('should reset monthly cost at month change', () => {
      const config: BudgetConfig = { monthlyLimit: 1000 };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 800);
      expect(manager.getMonthlyCost()).toBe(800);

      // Simulate month change
      manager.resetMonthlyCost();
      expect(manager.getMonthlyCost()).toBe(0);

      manager.recordCost('provider1', 'text', 500);
      expect(manager.getMonthlyCost()).toBe(500);
    });
  });

  describe('Per-Provider Limits', () => {
    it('should track cost per provider', () => {
      const config: BudgetConfig = {
        perProviderLimits: {
          provider1: 300,
          provider2: 200,
        },
      };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 150);
      manager.recordCost('provider2', 'text', 100);

      expect(manager.getProviderCost('provider1')).toBe(150);
      expect(manager.getProviderCost('provider2')).toBe(100);
    });

    it('should throw when provider limit exceeded', () => {
      const config: BudgetConfig = {
        perProviderLimits: {
          provider1: 200,
        },
      };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 150);

      expect(() => {
        manager.recordCost('provider1', 'text', 100);
      }).toThrow('Budget limit exceeded for provider: provider1');
    });

    it('should allow providers without limits', () => {
      const config: BudgetConfig = {
        perProviderLimits: {
          provider1: 100,
        },
      };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 50);
      manager.recordCost('provider2', 'text', 500); // No limit for provider2

      expect(manager.getProviderCost('provider2')).toBe(500);
    });
  });

  describe('Alert Thresholds', () => {
    it('should trigger alert at threshold percentage', () => {
      const config: BudgetConfig = {
        totalLimit: 1000,
        alertThresholds: [50, 75, 90],
        onBudgetAlert: alertCallback,
      };
      manager = new BudgetManager(config);

      // Reach 50% threshold
      manager.recordCost('provider1', 'text', 500);

      expect(alertCallback).toHaveBeenCalledTimes(1);
      expect(alertCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          threshold: 50,
          currentSpending: 500,
          limit: 1000,
          type: 'warning',
        })
      );
    });

    it('should trigger multiple alerts as thresholds crossed', () => {
      const config: BudgetConfig = {
        totalLimit: 1000,
        alertThresholds: [50, 75, 90],
        onBudgetAlert: alertCallback,
      };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 500); // 50%
      manager.recordCost('provider2', 'text', 300); // 80% (crosses 75%)
      manager.recordCost('provider3', 'text', 150); // 95% (crosses 90%)

      expect(alertCallback).toHaveBeenCalledTimes(3);
    });

    it('should not trigger same alert twice', () => {
      const config: BudgetConfig = {
        totalLimit: 1000,
        alertThresholds: [50],
        onBudgetAlert: alertCallback,
      };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 500); // Trigger 50%
      manager.recordCost('provider2', 'text', 100); // Still above 50%

      expect(alertCallback).toHaveBeenCalledTimes(1);
    });

    it('should work without alert callback', () => {
      const config: BudgetConfig = {
        totalLimit: 1000,
        alertThresholds: [50],
      };
      manager = new BudgetManager(config);

      expect(() => {
        manager.recordCost('provider1', 'text', 500);
      }).not.toThrow();
    });
  });

  describe('Budget Checking', () => {
    it('should check if cost is within budget', () => {
      const config: BudgetConfig = { totalLimit: 1000 };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 500);

      expect(manager.canAfford(400)).toBe(true);
      expect(manager.canAfford(600)).toBe(false);
    });

    it('should return true when no limits configured', () => {
      const config: BudgetConfig = {};
      manager = new BudgetManager(config);

      expect(manager.canAfford(999999)).toBe(true);
    });

    it('should check provider-specific budget', () => {
      const config: BudgetConfig = {
        perProviderLimits: {
          provider1: 200,
        },
      };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 100);

      expect(manager.canAffordProvider('provider1', 50)).toBe(true);
      expect(manager.canAffordProvider('provider1', 150)).toBe(false);
      expect(manager.canAffordProvider('provider2', 500)).toBe(true); // No limit
    });
  });

  describe('Budget Stats', () => {
    it('should return comprehensive budget statistics', () => {
      const config: BudgetConfig = {
        totalLimit: 1000,
        dailyLimit: 500,
        perProviderLimits: {
          provider1: 500,
        },
      };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 300);
      manager.recordCost('provider2', 'text', 150);

      const stats = manager.getBudgetStats();

      expect(stats.totalSpending).toBe(450);
      expect(stats.totalLimit).toBe(1000);
      expect(stats.dailySpending).toBe(450);
      expect(stats.dailyLimit).toBe(500);
      expect(stats.perProviderSpending).toEqual({
        provider1: 300,
        provider2: 150,
      });
    });

    it('should handle undefined limits in stats', () => {
      const config: BudgetConfig = {};
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 100);

      const stats = manager.getBudgetStats();

      expect(stats.totalSpending).toBe(100);
      expect(stats.totalLimit).toBeUndefined();
      expect(stats.dailyLimit).toBeUndefined();
      expect(stats.monthlyLimit).toBeUndefined();
    });
  });

  describe('Edge Cases', () => {
    it('should handle zero cost', () => {
      const config: BudgetConfig = { totalLimit: 1000 };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 0);

      expect(manager.getTotalCost()).toBe(0);
    });

    it('should handle negative cost as zero', () => {
      const config: BudgetConfig = { totalLimit: 1000 };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', -50);

      expect(manager.getTotalCost()).toBe(0);
    });

    it('should handle very small fractional costs', () => {
      const config: BudgetConfig = { totalLimit: 1 };
      manager = new BudgetManager(config);

      manager.recordCost('provider1', 'text', 0.0001);
      manager.recordCost('provider2', 'text', 0.0002);

      expect(manager.getTotalCost()).toBeCloseTo(0.0003, 4);
    });
  });
});
