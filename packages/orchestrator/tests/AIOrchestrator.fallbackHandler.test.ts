/**
 * AIOrchestrator FallbackHandler Integration Tests (TDD RED)
 *
 * Nämä testit odottavat että AIOrchestrator integroi FallbackHandlerin.
 */

import { describe, it, expect } from 'vitest';
import { AIOrchestrator } from '../src/AIOrchestrator.js';
import type { OrchestratorConfig } from '../src/types/config.js';
import type { ILLMProvider, LLMRequest, LLMResponse } from '@anyai/core';

// Mock LLM Provider that fails
class FailingLLMProvider implements ILLMProvider {
  public callCount: number = 0;

  async sendMessage(_request: LLMRequest): Promise<LLMResponse> {
    this.callCount++;
    throw new Error('Provider failed');
  }
}

// Mock LLM Provider that succeeds
class SuccessfulLLMProvider implements ILLMProvider {
  public callCount: number = 0;

  async sendMessage(_request: LLMRequest): Promise<LLMResponse> {
    this.callCount++;
    return {
      content: 'Success response',
      model: 'mock-model',
      usage: {
        promptTokens: 100,
        completionTokens: 50,
        totalTokens: 150,
      },
      finishReason: 'stop',
    };
  }
}

// Mock LLM Provider that fails N times then succeeds
class RetrySucessfulLLMProvider implements ILLMProvider {
  public callCount: number = 0;
  private failuresBeforeSuccess: number;

  constructor(failuresBeforeSuccess: number = 2) {
    this.failuresBeforeSuccess = failuresBeforeSuccess;
  }

  async sendMessage(_request: LLMRequest): Promise<LLMResponse> {
    this.callCount++;
    if (this.callCount <= this.failuresBeforeSuccess) {
      throw new Error('Temporary failure');
    }
    return {
      content: 'Success after retries',
      model: 'mock-model',
      usage: {
        promptTokens: 100,
        completionTokens: 50,
        totalTokens: 150,
      },
      finishReason: 'stop',
    };
  }
}

describe('AIOrchestrator - FallbackHandler Integration (TDD RED)', () => {
  let orchestrator: AIOrchestrator;

  it('should initialize FallbackHandler from config', () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      fallbackStrategy: 'sequential',
    };

    orchestrator = new AIOrchestrator(config);

    // AIOrchestrator pitäisi sisältää FallbackHandler
    // @ts-expect-error - Testaamme private-jäsentä
    expect(orchestrator.fallbackHandler).toBeDefined();
  });

  it('should fallback to secondary provider when primary fails (sequential)', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      fallbackStrategy: 'sequential',
      textProviders: [
        { name: 'failing-provider', priority: 1 },
        { name: 'success-provider', priority: 2 },
      ],
    };

    orchestrator = new AIOrchestrator(config);

    const failingProvider = new FailingLLMProvider();
    const successProvider = new SuccessfulLLMProvider();

    orchestrator.registerTextProvider('failing-provider', failingProvider);
    orchestrator.registerTextProvider('success-provider', successProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Ensisijainen provider failaa, pitäisi käyttää fallbackia
    const response = await orchestrator.sendTextRequest(request);
    expect(response.content).toBe('Success response');
    expect(failingProvider.callCount).toBe(1); // Yritetty kerran
    expect(successProvider.callCount).toBe(1); // Fallback onnistui
  });

  it('should throw error when all providers fail with sequential fallback', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      fallbackStrategy: 'sequential',
      textProviders: [
        { name: 'failing-provider-1', priority: 1 },
        { name: 'failing-provider-2', priority: 2 },
      ],
    };

    orchestrator = new AIOrchestrator(config);

    const failingProvider1 = new FailingLLMProvider();
    const failingProvider2 = new FailingLLMProvider();

    orchestrator.registerTextProvider('failing-provider-1', failingProvider1);
    orchestrator.registerTextProvider('failing-provider-2', failingProvider2);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Kaikki providerit failaavat
    await expect(orchestrator.sendTextRequest(request)).rejects.toThrow();
    expect(failingProvider1.callCount).toBe(1);
    expect(failingProvider2.callCount).toBe(1);
  });

  it('should work without fallback strategy (none)', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      fallbackStrategy: 'none', // Ei fallbackia
      textProviders: [
        { name: 'success-provider', priority: 1 },
        { name: 'backup-provider', priority: 2 },
      ],
    };

    orchestrator = new AIOrchestrator(config);

    const successProvider = new SuccessfulLLMProvider();
    const backupProvider = new SuccessfulLLMProvider();

    orchestrator.registerTextProvider('success-provider', successProvider);
    orchestrator.registerTextProvider('backup-provider', backupProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    const response = await orchestrator.sendTextRequest(request);
    expect(response.content).toBe('Success response');
    expect(successProvider.callCount).toBe(1);
    expect(backupProvider.callCount).toBe(0); // Ei käytetty
  });

  it('should fail immediately with fallback=none when primary provider fails', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      fallbackStrategy: 'none',
      textProviders: [
        { name: 'failing-provider', priority: 1 },
        { name: 'success-provider', priority: 2 },
      ],
    };

    orchestrator = new AIOrchestrator(config);

    const failingProvider = new FailingLLMProvider();
    const successProvider = new SuccessfulLLMProvider();

    orchestrator.registerTextProvider('failing-provider', failingProvider);
    orchestrator.registerTextProvider('success-provider', successProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Pitäisi failata heti ilman fallbackia
    await expect(orchestrator.sendTextRequest(request)).rejects.toThrow();
    expect(failingProvider.callCount).toBe(1);
    expect(successProvider.callCount).toBe(0); // Ei yritetty
  });

  it('should retry failed requests with exponential backoff', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      fallbackStrategy: 'none',
      retry: {
        enabled: true,
        maxRetries: 3,
        initialDelay: 10,
      },
    };

    orchestrator = new AIOrchestrator(config);

    const retryProvider = new RetrySucessfulLLMProvider(2); // Failaa 2 kertaa, sitten onnistuu
    orchestrator.registerTextProvider('retry-provider', retryProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    const response = await orchestrator.sendTextRequest(request, 'retry-provider');
    expect(response.content).toBe('Success after retries');
    expect(retryProvider.callCount).toBe(3); // 2 failausta + 1 onnistunut
  });

  it('should open circuit breaker after threshold failures', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      fallbackStrategy: 'none',
      circuitBreaker: {
        enabled: true,
        failureThreshold: 5, // FallbackHandler default threshold
        resetTimeout: 60000,
      },
    };

    orchestrator = new AIOrchestrator(config);

    const failingProvider = new FailingLLMProvider();
    orchestrator.registerTextProvider('failing-provider', failingProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Failaa 5 kertaa -> circuit breaker aukeaa
    await expect(orchestrator.sendTextRequest(request, 'failing-provider')).rejects.toThrow();
    await expect(orchestrator.sendTextRequest(request, 'failing-provider')).rejects.toThrow();
    await expect(orchestrator.sendTextRequest(request, 'failing-provider')).rejects.toThrow();
    await expect(orchestrator.sendTextRequest(request, 'failing-provider')).rejects.toThrow();
    await expect(orchestrator.sendTextRequest(request, 'failing-provider')).rejects.toThrow();

    expect(failingProvider.callCount).toBe(5);

    // 6. yritys -> circuit breaker on auki, ei edes yritetä
    await expect(orchestrator.sendTextRequest(request, 'failing-provider')).rejects.toThrow(
      /circuit breaker/i
    );

    // Provider ei saa enää kutsua
    expect(failingProvider.callCount).toBe(5);
  });

  it('should track provider failures correctly', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      fallbackStrategy: 'sequential',
      textProviders: [
        { name: 'failing-provider', priority: 1 },
        { name: 'success-provider', priority: 2 },
      ],
    };

    orchestrator = new AIOrchestrator(config);

    const failingProvider = new FailingLLMProvider();
    const successProvider = new SuccessfulLLMProvider();

    orchestrator.registerTextProvider('failing-provider', failingProvider);
    orchestrator.registerTextProvider('success-provider', successProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Ensimmäinen failaa, toinen onnistuu
    await orchestrator.sendTextRequest(request);

    const stats = orchestrator.getUsageStats();

    // Ensimmäisen providerin pitäisi näyttää failuret
    expect(stats.providers['failing-provider'].failedRequests).toBe(1);
    expect(stats.providers['success-provider'].successfulRequests).toBe(1);
  });

  it('should handle parallel-race fallback strategy', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      fallbackStrategy: 'parallel-race',
      textProviders: [
        { name: 'slow-provider', priority: 1 },
        { name: 'fast-provider', priority: 2 },
      ],
    };

    orchestrator = new AIOrchestrator(config);

    // Slow provider with delay
    class SlowProvider implements ILLMProvider {
      public callCount: number = 0;
      async sendMessage(_request: LLMRequest): Promise<LLMResponse> {
        this.callCount++;
        await new Promise((resolve) => setTimeout(resolve, 100));
        return {
          content: 'Slow response',
          model: 'slow-model',
          usage: { promptTokens: 100, completionTokens: 50, totalTokens: 150 },
          finishReason: 'stop',
        };
      }
    }

    const slowProvider = new SlowProvider();
    const fastProvider = new SuccessfulLLMProvider();

    orchestrator.registerTextProvider('slow-provider', slowProvider);
    orchestrator.registerTextProvider('fast-provider', fastProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    const startTime = Date.now();
    const response = await orchestrator.sendTextRequest(request);
    const duration = Date.now() - startTime;

    // Pitäisi palauttaa nopean providerin vastaus
    expect(response.content).toBe('Success response');
    expect(duration).toBeLessThan(100); // Nopeampi kuin slow provider
  });
});
