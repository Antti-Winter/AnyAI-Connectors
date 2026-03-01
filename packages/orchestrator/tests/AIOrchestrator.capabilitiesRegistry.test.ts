/**
 * AIOrchestrator CapabilitiesRegistry Integration Tests
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { AIOrchestrator } from '../src/AIOrchestrator.js';
import { registry } from '@anyai/core';
import type {
  OrchestratorConfig,
  ILLMProvider,
  LLMRequest,
  LLMResponse,
  ProviderCapabilities,
} from '@anyai/core';

// Mock Capabilities with pricing
class MockProviderCapabilities implements ProviderCapabilities {
  public readonly providerName: string;
  public readonly providerVersion = '1.0.0';

  constructor(
    name: string,
    private inputPrice: number,
    private outputPrice: number
  ) {
    this.providerName = name;
  }

  public estimateCost(inputTokens: number, outputTokens: number): number {
    // Price per million tokens
    const inputCost = (inputTokens / 1_000_000) * this.inputPrice;
    const outputCost = (outputTokens / 1_000_000) * this.outputPrice;
    return inputCost + outputCost;
  }

  public getModel(
    _modelId: string
  ): { pricing?: { inputTokenPrice: number; outputTokenPrice: number } } | undefined {
    return {
      pricing: {
        inputTokenPrice: this.inputPrice,
        outputTokenPrice: this.outputPrice,
      },
    };
  }
}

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
      usage: { inputTokens: 100, outputTokens: 50, totalTokens: 150 },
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

describe('AIOrchestrator - CapabilitiesRegistry Integration', () => {
  let orchestrator: AIOrchestrator;
  let provider: MockLLMProvider;

  beforeEach(() => {
    // Clear registry before each test
    registry.clearAll();

    const config: OrchestratorConfig = {
      textProviders: [{ name: 'test-provider', priority: 1 }],
    };
    orchestrator = new AIOrchestrator(config);
    provider = new MockLLMProvider('test-provider');
    orchestrator.registerTextProvider('test-provider', provider);
  });

  afterEach(() => {
    // Clean up registry after each test
    registry.clearAll();
  });

  it('should use CapabilitiesRegistry for cost calculation when available', async () => {
    // Register capabilities with specific pricing
    const capabilities = new MockProviderCapabilities('test-provider', 3.0, 15.0);
    registry.register('llm', capabilities);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Test' }],
    };

    await orchestrator.sendTextRequest(request, 'test-provider');

    const stats = orchestrator.getUsageStats();
    const providerStats = stats.providers['test-provider'];

    // Expected cost: (100 input tokens / 1M) * $3 + (50 output tokens / 1M) * $15
    // = 0.0003 + 0.00075 = 0.00105
    expect(providerStats.totalCost).toBeCloseTo(0.00105, 5);
  });

  it('should fall back to default pricing when CapabilitiesRegistry is empty', async () => {
    // No capabilities registered - should use fallback pricing
    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Test' }],
    };

    await orchestrator.sendTextRequest(request, 'test-provider');

    const stats = orchestrator.getUsageStats();
    const providerStats = stats.providers['test-provider'];

    // Default fallback: $0.01 per 1000 tokens
    // 150 tokens = $0.0015
    expect(providerStats.totalCost).toBeCloseTo(0.0015, 5);
  });

  it('should use different pricing for different providers', async () => {
    // Register two providers with different pricing
    const caps1 = new MockProviderCapabilities('provider-1', 1.0, 5.0);
    const caps2 = new MockProviderCapabilities('provider-2', 10.0, 50.0);

    registry.register('llm', caps1);
    registry.register('llm', caps2);

    // Register providers
    const provider1 = new MockLLMProvider('provider-1');
    const provider2 = new MockLLMProvider('provider-2');

    const config: OrchestratorConfig = {
      textProviders: [
        { name: 'provider-1', priority: 1 },
        { name: 'provider-2', priority: 2 },
      ],
    };

    const orch = new AIOrchestrator(config);
    orch.registerTextProvider('provider-1', provider1);
    orch.registerTextProvider('provider-2', provider2);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Test' }],
    };

    // Use provider 1
    await orch.sendTextRequest(request, 'provider-1');

    // Use provider 2
    await orch.sendTextRequest(request, 'provider-2');

    const stats = orch.getUsageStats();

    // Provider 1: (100/1M) * $1 + (50/1M) * $5 = 0.00035
    expect(stats.providers['provider-1'].totalCost).toBeCloseTo(0.00035, 5);

    // Provider 2: (100/1M) * $10 + (50/1M) * $50 = 0.0035
    expect(stats.providers['provider-2'].totalCost).toBeCloseTo(0.0035, 5);
  });

  it('should handle missing pricing information gracefully', async () => {
    // Register capabilities without pricing method
    const capabilities: ProviderCapabilities = {
      providerName: 'test-provider',
      providerVersion: '1.0.0',
    };

    registry.register('llm', capabilities);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Test' }],
    };

    await orchestrator.sendTextRequest(request, 'test-provider');

    const stats = orchestrator.getUsageStats();
    const providerStats = stats.providers['test-provider'];

    // Should fall back to default pricing
    expect(providerStats.totalCost).toBeCloseTo(0.0015, 5);
  });

  it('should update cost calculations as registry changes', async () => {
    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Test' }],
    };

    // First request - no capabilities (fallback pricing)
    await orchestrator.sendTextRequest(request, 'test-provider');

    let stats = orchestrator.getUsageStats();
    let providerStats = stats.providers['test-provider'];
    expect(providerStats.totalCost).toBeCloseTo(0.0015, 5);

    // Register capabilities
    const capabilities = new MockProviderCapabilities('test-provider', 5.0, 10.0);
    registry.register('llm', capabilities);

    // Second request - should use new pricing
    await orchestrator.sendTextRequest(request, 'test-provider');

    stats = orchestrator.getUsageStats();
    providerStats = stats.providers['test-provider'];

    // Total cost = first request (0.0015) + second request (0.001)
    // Second request: (100/1M) * $5 + (50/1M) * $10 = 0.001
    expect(providerStats.totalCost).toBeCloseTo(0.0025, 5);
  });
});
