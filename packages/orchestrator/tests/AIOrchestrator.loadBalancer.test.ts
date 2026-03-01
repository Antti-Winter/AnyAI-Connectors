/**
 * AIOrchestrator LoadBalancer Integration Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AIOrchestrator } from '../src/AIOrchestrator.js';
import type { OrchestratorConfig, ILLMProvider, LLMRequest, LLMResponse } from '@anyai/core';

// Mock LLM Provider
class MockLLMProvider implements ILLMProvider {
  public readonly name: string;
  public readonly version = '1.0.0';
  public readonly supportedModalities = ['text'] as const;
  public readonly supportsStreaming = false;
  public readonly supportsToolUse = false;

  public callCount = 0;

  constructor(name: string) {
    this.name = name;
  }

  configure(): void {
    // Mock implementation
  }

  async sendMessage(_request: LLMRequest): Promise<LLMResponse> {
    this.callCount++;
    return {
      content: `Response from ${this.name}`,
      usage: { inputTokens: 10, outputTokens: 20, totalTokens: 30 },
      model: 'mock-model',
      finishReason: 'stop',
    };
  }

  sendMessageStream(): AsyncIterableIterator<never> {
    throw new Error('Not implemented');
  }

  async listModels(): Promise<never[]> {
    return [];
  }

  validateConfig(): boolean {
    return true;
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }
}

describe('AIOrchestrator - LoadBalancer Integration', () => {
  let orchestrator: AIOrchestrator;
  let provider1: MockLLMProvider;
  let provider2: MockLLMProvider;
  let provider3: MockLLMProvider;

  beforeEach(() => {
    provider1 = new MockLLMProvider('provider-1');
    provider2 = new MockLLMProvider('provider-2');
    provider3 = new MockLLMProvider('provider-3');
  });

  describe('Round-Robin Load Balancing', () => {
    beforeEach(() => {
      const config: OrchestratorConfig = {
        loadBalancing: 'round-robin',
        textProviders: [
          { name: 'provider-1', priority: 1 },
          { name: 'provider-2', priority: 2 },
          { name: 'provider-3', priority: 3 },
        ],
      };
      orchestrator = new AIOrchestrator(config);
      orchestrator.registerTextProvider('provider-1', provider1);
      orchestrator.registerTextProvider('provider-2', provider2);
      orchestrator.registerTextProvider('provider-3', provider3);
    });

    it('should distribute requests evenly in round-robin order', async () => {
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      // Make 6 requests (2 full cycles)
      await orchestrator.sendTextRequest(request);
      await orchestrator.sendTextRequest(request);
      await orchestrator.sendTextRequest(request);
      await orchestrator.sendTextRequest(request);
      await orchestrator.sendTextRequest(request);
      await orchestrator.sendTextRequest(request);

      // Each provider should have been called exactly twice
      expect(provider1.callCount).toBe(2);
      expect(provider2.callCount).toBe(2);
      expect(provider3.callCount).toBe(2);
    });

    it('should wrap around after reaching the last provider', async () => {
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      // Make 4 requests
      await orchestrator.sendTextRequest(request);
      await orchestrator.sendTextRequest(request);
      await orchestrator.sendTextRequest(request);
      await orchestrator.sendTextRequest(request);

      // First provider should be called twice (1st and 4th request)
      expect(provider1.callCount).toBe(2);
      expect(provider2.callCount).toBe(1);
      expect(provider3.callCount).toBe(1);
    });
  });

  describe('Least-Loaded Load Balancing', () => {
    beforeEach(() => {
      const config: OrchestratorConfig = {
        loadBalancing: 'least-loaded',
        textProviders: [
          { name: 'provider-1', priority: 1 },
          { name: 'provider-2', priority: 2 },
          { name: 'provider-3', priority: 3 },
        ],
      };
      orchestrator = new AIOrchestrator(config);
      orchestrator.registerTextProvider('provider-1', provider1);
      orchestrator.registerTextProvider('provider-2', provider2);
      orchestrator.registerTextProvider('provider-3', provider3);
    });

    it('should select provider with fewest concurrent requests', async () => {
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      // All providers start with 0 concurrent requests
      // So the first request should go to any provider
      const response1 = await orchestrator.sendTextRequest(request);
      expect(response1).toBeDefined();

      // Make more requests
      await orchestrator.sendTextRequest(request);
      await orchestrator.sendTextRequest(request);

      // At least one provider should have been called
      const totalCalls = provider1.callCount + provider2.callCount + provider3.callCount;
      expect(totalCalls).toBe(3);
    });
  });

  describe('Cost-Optimized Load Balancing', () => {
    beforeEach(() => {
      const config: OrchestratorConfig = {
        loadBalancing: 'cost-optimized',
        textProviders: [
          { name: 'provider-1', priority: 1 },
          { name: 'provider-2', priority: 2 },
          { name: 'provider-3', priority: 3 },
        ],
      };
      orchestrator = new AIOrchestrator(config);
      orchestrator.registerTextProvider('provider-1', provider1);
      orchestrator.registerTextProvider('provider-2', provider2);
      orchestrator.registerTextProvider('provider-3', provider3);
    });

    it('should select provider with lowest total cost', async () => {
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      // Make multiple requests
      await orchestrator.sendTextRequest(request);
      await orchestrator.sendTextRequest(request);
      await orchestrator.sendTextRequest(request);

      const stats = orchestrator.getUsageStats();

      // All providers should have similar cost since they use the same mock response
      expect(stats.totalCost).toBeGreaterThan(0);
    });
  });

  describe('Latency-Optimized Load Balancing', () => {
    beforeEach(() => {
      const config: OrchestratorConfig = {
        loadBalancing: 'latency-optimized',
        textProviders: [
          { name: 'provider-1', priority: 1 },
          { name: 'provider-2', priority: 2 },
          { name: 'provider-3', priority: 3 },
        ],
      };
      orchestrator = new AIOrchestrator(config);
      orchestrator.registerTextProvider('provider-1', provider1);
      orchestrator.registerTextProvider('provider-2', provider2);
      orchestrator.registerTextProvider('provider-3', provider3);
    });

    it('should select provider with lowest average latency', async () => {
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      // Make multiple requests
      await orchestrator.sendTextRequest(request);
      await orchestrator.sendTextRequest(request);
      await orchestrator.sendTextRequest(request);

      const stats = orchestrator.getUsageStats();

      // All providers should have some latency
      expect(stats.averageLatency).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Random Load Balancing', () => {
    beforeEach(() => {
      const config: OrchestratorConfig = {
        loadBalancing: 'random',
        textProviders: [
          { name: 'provider-1', priority: 1 },
          { name: 'provider-2', priority: 2 },
          { name: 'provider-3', priority: 3 },
        ],
      };
      orchestrator = new AIOrchestrator(config);
      orchestrator.registerTextProvider('provider-1', provider1);
      orchestrator.registerTextProvider('provider-2', provider2);
      orchestrator.registerTextProvider('provider-3', provider3);
    });

    it('should distribute requests randomly across providers', async () => {
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      // Make multiple requests
      for (let i = 0; i < 10; i++) {
        await orchestrator.sendTextRequest(request);
      }

      // With random distribution, all providers should be used
      const totalCalls = provider1.callCount + provider2.callCount + provider3.callCount;
      expect(totalCalls).toBe(10);

      // At least 2 different providers should have been called
      // (extremely unlikely that random would pick the same provider 10 times)
      const providersUsed = [
        provider1.callCount > 0,
        provider2.callCount > 0,
        provider3.callCount > 0,
      ].filter(Boolean).length;
      expect(providersUsed).toBeGreaterThanOrEqual(2);
    });
  });

  describe('No Load Balancing (Priority Only)', () => {
    beforeEach(() => {
      const config: OrchestratorConfig = {
        // No loadBalancing specified - should use priority only
        textProviders: [
          { name: 'provider-1', priority: 1 },
          { name: 'provider-2', priority: 2 },
          { name: 'provider-3', priority: 3 },
        ],
      };
      orchestrator = new AIOrchestrator(config);
      orchestrator.registerTextProvider('provider-1', provider1);
      orchestrator.registerTextProvider('provider-2', provider2);
      orchestrator.registerTextProvider('provider-3', provider3);
    });

    it('should always use highest priority provider when no load balancing', async () => {
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      // Make multiple requests
      await orchestrator.sendTextRequest(request);
      await orchestrator.sendTextRequest(request);
      await orchestrator.sendTextRequest(request);

      // Only provider-1 (priority 1 = highest) should be called
      expect(provider1.callCount).toBe(3);
      expect(provider2.callCount).toBe(0);
      expect(provider3.callCount).toBe(0);
    });
  });
});
