/**
 * AIOrchestrator BudgetManager Integration Tests (TDD RED)
 *
 * Nämä testit odottavat että AIOrchestrator integroi BudgetManagerin.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AIOrchestrator } from '../src/AIOrchestrator.js';
import type { OrchestratorConfig } from '../src/types/config.js';
import type { ILLMProvider, LLMRequest, LLMResponse } from '@anyai/core';

// Mock LLM Provider
class MockLLMProvider implements ILLMProvider {
  async sendMessage(_request: LLMRequest): Promise<LLMResponse> {
    return {
      content: 'Mock response',
      model: 'mock-model',
      usage: {
        inputTokens: 100,
        outputTokens: 50,
        totalTokens: 150,
      },
      finishReason: 'stop',
    };
  }
}

describe('AIOrchestrator - BudgetManager Integration (TDD RED)', () => {
  let orchestrator: AIOrchestrator;
  let mockProvider: MockLLMProvider;

  beforeEach(() => {
    mockProvider = new MockLLMProvider();
  });

  it('should initialize BudgetManager from config', () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      budgetLimits: {
        daily: 100.0,
        monthly: 1000.0,
      },
    };

    orchestrator = new AIOrchestrator(config);

    // AIOrchestrator pitäisi sisältää BudgetManager
    // @ts-expect-error - Testaamme private-jäsentä
    expect(orchestrator.budgetManager).toBeDefined();
  });

  it('should track costs when sending text request', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      budgetLimits: {
        daily: 100.0,
      },
    };

    orchestrator = new AIOrchestrator(config);
    orchestrator.registerTextProvider('mock-provider', mockProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    await orchestrator.sendTextRequest(request, 'mock-provider');

    // BudgetManager pitäisi kirjata kustannus
    // @ts-expect-error - Testaamme private-jäsentä
    const spending = orchestrator.budgetManager.getCurrentSpending();
    expect(spending.daily).toBeGreaterThan(0);
  });

  it('should reject request when daily budget exceeded', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      budgetLimits: {
        dailyLimit: 0.005, // Hyvin pieni budjetti (mock-pyyntö maksaa ~0.0015 per request)
      },
    };

    orchestrator = new AIOrchestrator(config);
    orchestrator.registerTextProvider('mock-provider', mockProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Ensimmäinen pyyntö menee läpi
    await orchestrator.sendTextRequest(request, 'mock-provider');

    // Toinen pyyntö menee läpi
    await orchestrator.sendTextRequest(request, 'mock-provider');

    // Kolmas pyyntö menee läpi
    await orchestrator.sendTextRequest(request, 'mock-provider');

    // Neljäs pyyntö ylittää päiväbudjetin (4 * 0.0015 = 0.006 > 0.005)
    await expect(orchestrator.sendTextRequest(request, 'mock-provider')).rejects.toThrow(
      /budget|limit/i
    );
  });

  it('should reject request when monthly budget exceeded', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      budgetLimits: {
        monthlyLimit: 0.005, // Hyvin pieni kuukausibudjetti
      },
    };

    orchestrator = new AIOrchestrator(config);
    orchestrator.registerTextProvider('mock-provider', mockProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Lähetetään useita pyyntöjä kunnes kuukausibudjetti ylittyy
    await orchestrator.sendTextRequest(request, 'mock-provider');
    await orchestrator.sendTextRequest(request, 'mock-provider');
    await orchestrator.sendTextRequest(request, 'mock-provider');

    // Neljäs pyyntö ylittää kuukausibudjetin
    await expect(orchestrator.sendTextRequest(request, 'mock-provider')).rejects.toThrow(
      /budget|limit/i
    );
  });

  it('should include budget information in usage stats', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      budgetLimits: {
        dailyLimit: 100.0,
        monthlyLimit: 1000.0,
      },
    };

    orchestrator = new AIOrchestrator(config);
    orchestrator.registerTextProvider('mock-provider', mockProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    await orchestrator.sendTextRequest(request, 'mock-provider');

    const stats = orchestrator.getUsageStats();

    // Usage stats pitäisi sisältää budjettitiedot
    expect(stats.budget).toBeDefined();
    expect(stats.budget?.dailySpending).toBeGreaterThan(0);
    expect(stats.budget?.dailyLimit).toBe(100.0);
    expect(stats.budget?.monthlyLimit).toBe(1000.0);
    expect(stats.budget?.remaining).toBeDefined();
  });

  it('should work without budget limits (unlimited)', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      // Ei budgetLimits - rajoittamaton
    };

    orchestrator = new AIOrchestrator(config);
    orchestrator.registerTextProvider('mock-provider', mockProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Pitäisi toimia ilman budjettirajoituksia
    await expect(orchestrator.sendTextRequest(request, 'mock-provider')).resolves.toBeDefined();
  });

  it('should reset daily budget at midnight', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      budgetLimits: {
        dailyLimit: 10.0,
      },
    };

    orchestrator = new AIOrchestrator(config);

    // Kirjaa kustannus
    // @ts-expect-error - Testaamme private-jäsentä
    orchestrator.budgetManager.recordCost('mock-provider', 'text', 5.0);

    // @ts-expect-error - Testaamme private-jäsentä
    const spendingBefore = orchestrator.budgetManager.getCurrentSpending();
    expect(spendingBefore.daily).toBe(5.0);

    // Resetoi päiväbudjetti
    // @ts-expect-error - Testaamme private-jäsentä
    orchestrator.budgetManager.resetDaily();

    // @ts-expect-error - Testaamme private-jäsentä
    const spendingAfter = orchestrator.budgetManager.getCurrentSpending();
    expect(spendingAfter.daily).toBe(0);
  });

  it('should trigger alert callback when budget threshold reached', () => {
    let alertEmitted = false;

    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      budgetLimits: {
        totalLimit: 10.0,
        alertThresholds: [80], // 80%
        onBudgetAlert: (alert) => {
          alertEmitted = true;
          expect(alert.type).toBe('warning');
          expect(alert.threshold).toBe(80);
        },
      },
    };

    orchestrator = new AIOrchestrator(config);

    // Kirjaa kustannus joka ylittää 80% budjetista
    // @ts-expect-error - Testaamme private-jäsentä
    orchestrator.budgetManager.recordCost('mock-provider', 'text', 8.5);

    expect(alertEmitted).toBe(true);
  });
});
