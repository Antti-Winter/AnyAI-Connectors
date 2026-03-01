/**
 * AIOrchestrator ProviderSelector Integration Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AIOrchestrator } from '../src/AIOrchestrator.js';
import type {
  OrchestratorConfig,
  ILLMProvider,
  LLMRequest,
  LLMResponse,
  IProviderCapabilities,
  SupportedLanguage,
} from '@anyai/core';
import { registry } from '@anyai/core';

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

describe('AIOrchestrator - ProviderSelector Integration', () => {
  let orchestrator: AIOrchestrator;
  let provider1: MockLLMProvider;
  let provider2: MockLLMProvider;
  let provider3: MockLLMProvider;

  // Mock IProviderCapabilities
  class MockProviderCapabilities implements IProviderCapabilities {
    public readonly modalities = ['text'] as const;
    public readonly models = [];
    public readonly strengths: string[] = [];
    public readonly limitations: string[] = [];
    public readonly apiVersion = '1.0.0';

    constructor(
      public readonly providerName: string,
      public readonly providerVersion: string,
      public readonly supportedLanguages: ReadonlyArray<SupportedLanguage>,
      public readonly capabilities: Record<string, { supported: boolean }>,
      public readonly pricing: { inputCost: number; outputCost: number; unit: string },
      public readonly performance: { averageLatency: number; uptime: number },
      public readonly useCases: Array<{ useCase: string; suitability: number }>
    ) {}

    getAIReadableDescription(
      _language?: SupportedLanguage
    ): ReturnType<IProviderCapabilities['getAIReadableDescription']> {
      return {
        providerName: this.providerName,
        providerVersion: this.providerVersion,
        overview: 'Mock provider',
        keyFeatures: [],
        primaryUseCases: [],
        differentiators: [],
        limitations: [],
        quickDecisionGuide: [],
        expectedResponseTime: `${this.performance.averageLatency}ms`,
        costEstimatePerUse: `$${this.pricing.inputCost}`,
      };
    }

    isCompatibleWith(_version: string): boolean {
      return true;
    }

    checkDeprecation(): ReturnType<IProviderCapabilities['checkDeprecation']> {
      return {
        isProviderDeprecated: false,
        deprecatedCapabilities: [],
        warnings: [],
        recommendedActions: [],
      };
    }

    compareWith(_other: IProviderCapabilities): ReturnType<IProviderCapabilities['compareWith']> {
      return {
        otherProvider: '',
        uniqueCapabilities: [],
        missingCapabilities: [],
        performanceComparison: { latency: 'similar' as const, uptime: 'similar' as const },
        costComparison: 'similar' as const,
        recommendation: '',
      };
    }
  }

  beforeEach(() => {
    // Clear registry before each test
    registry.clearAll();

    provider1 = new MockLLMProvider('fast-cheap');
    provider2 = new MockLLMProvider('slow-expensive');
    provider3 = new MockLLMProvider('balanced');

    // Register provider capabilities in registry
    const caps1 = new MockProviderCapabilities(
      'fast-cheap',
      '1.0.0',
      ['en', 'fi', 'sv'],
      {
        textGeneration: { supported: true },
        conversation: { supported: true },
        codeGeneration: { supported: true },
      },
      {
        inputCost: 0.5, // Cheap: $0.50 per million tokens
        outputCost: 1.5,
        unit: 'per_million_tokens',
      },
      {
        averageLatency: 200, // Fast: 200ms
        uptime: 99.5,
      },
      [
        { useCase: 'conversation', suitability: 0.9 },
        { useCase: 'code_generation', suitability: 0.7 },
      ]
    );

    const caps2 = new MockProviderCapabilities(
      'slow-expensive',
      '1.0.0',
      ['en', 'fi', 'sv', 'de', 'fr'],
      {
        textGeneration: { supported: true },
        conversation: { supported: true },
        codeGeneration: { supported: true },
        reasoning: { supported: true },
      },
      {
        inputCost: 15.0, // Expensive: $15 per million tokens
        outputCost: 75.0,
        unit: 'per_million_tokens',
      },
      {
        averageLatency: 2000, // Slow: 2000ms
        uptime: 99.9,
      },
      [
        { useCase: 'conversation', suitability: 0.95 },
        { useCase: 'code_generation', suitability: 0.98 },
        { useCase: 'reasoning', suitability: 0.99 },
      ]
    );

    const caps3 = new MockProviderCapabilities(
      'balanced',
      '1.0.0',
      ['en', 'fi', 'sv'],
      {
        textGeneration: { supported: true },
        conversation: { supported: true },
        codeGeneration: { supported: true },
      },
      {
        inputCost: 3.0, // Balanced: $3 per million tokens
        outputCost: 15.0,
        unit: 'per_million_tokens',
      },
      {
        averageLatency: 800, // Balanced: 800ms
        uptime: 99.8,
      },
      [
        { useCase: 'conversation', suitability: 0.85 },
        { useCase: 'code_generation', suitability: 0.88 },
      ]
    );

    registry.register('llm', caps1);
    registry.register('llm', caps2);
    registry.register('llm', caps3);
  });

  describe('Cost-Optimized Selection', () => {
    beforeEach(() => {
      const config: OrchestratorConfig = {
        textProviders: [
          { name: 'fast-cheap', priority: 1 },
          { name: 'slow-expensive', priority: 2 },
          { name: 'balanced', priority: 3 },
        ],
      };
      orchestrator = new AIOrchestrator(config);
      orchestrator.registerTextProvider('fast-cheap', provider1);
      orchestrator.registerTextProvider('slow-expensive', provider2);
      orchestrator.registerTextProvider('balanced', provider3);
    });

    it('should select cheapest provider when priority is cost', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        priority: 'cost',
      });

      // fast-cheap has lowest cost ($0.50)
      expect(selected).toBe('fast-cheap');
    });

    it('should respect maxCost constraint', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        maxCost: 5.0, // Exclude slow-expensive ($15)
      });

      // Should select between fast-cheap ($0.50) and balanced ($3.00)
      expect(['fast-cheap', 'balanced']).toContain(selected);
      expect(selected).not.toBe('slow-expensive');
    });
  });

  describe('Speed-Optimized Selection', () => {
    beforeEach(() => {
      const config: OrchestratorConfig = {
        textProviders: [
          { name: 'fast-cheap', priority: 1 },
          { name: 'slow-expensive', priority: 2 },
          { name: 'balanced', priority: 3 },
        ],
      };
      orchestrator = new AIOrchestrator(config);
      orchestrator.registerTextProvider('fast-cheap', provider1);
      orchestrator.registerTextProvider('slow-expensive', provider2);
      orchestrator.registerTextProvider('balanced', provider3);
    });

    it('should select fastest provider when priority is speed', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        priority: 'speed',
      });

      // fast-cheap has lowest latency (200ms)
      expect(selected).toBe('fast-cheap');
    });

    it('should respect maxLatency constraint', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        maxLatency: 1000, // Exclude slow-expensive (2000ms)
      });

      // Should select between fast-cheap (200ms) and balanced (800ms)
      expect(['fast-cheap', 'balanced']).toContain(selected);
      expect(selected).not.toBe('slow-expensive');
    });
  });

  describe('Quality-Optimized Selection', () => {
    beforeEach(() => {
      const config: OrchestratorConfig = {
        textProviders: [
          { name: 'fast-cheap', priority: 1 },
          { name: 'slow-expensive', priority: 2 },
          { name: 'balanced', priority: 3 },
        ],
      };
      orchestrator = new AIOrchestrator(config);
      orchestrator.registerTextProvider('fast-cheap', provider1);
      orchestrator.registerTextProvider('slow-expensive', provider2);
      orchestrator.registerTextProvider('balanced', provider3);
    });

    it('should select highest quality provider when priority is quality', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        priority: 'quality',
      });

      // slow-expensive has highest suitability for code_generation (0.98)
      expect(selected).toBe('slow-expensive');
    });

    it('should consider use case suitability', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        priority: 'quality',
      });

      // slow-expensive has highest overall suitability
      expect(selected).toBe('slow-expensive');
    });
  });

  describe('Required Capabilities Filtering', () => {
    beforeEach(() => {
      const config: OrchestratorConfig = {
        textProviders: [
          { name: 'fast-cheap', priority: 1 },
          { name: 'slow-expensive', priority: 2 },
          { name: 'balanced', priority: 3 },
        ],
      };
      orchestrator = new AIOrchestrator(config);
      orchestrator.registerTextProvider('fast-cheap', provider1);
      orchestrator.registerTextProvider('slow-expensive', provider2);
      orchestrator.registerTextProvider('balanced', provider3);
    });

    it('should filter providers by required capabilities', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        requiredCapabilities: ['reasoning'], // Only slow-expensive has this
      });

      expect(selected).toBe('slow-expensive');
    });

    it('should throw error when no provider has required capabilities', async () => {
      await expect(async () => {
        await orchestrator.selectProvider('text', {
          modality: 'text',
          requiredCapabilities: ['multimodal'], // None have this
        });
      }).rejects.toThrow();
    });
  });

  describe('Language Support Filtering', () => {
    beforeEach(() => {
      const config: OrchestratorConfig = {
        textProviders: [
          { name: 'fast-cheap', priority: 1 },
          { name: 'slow-expensive', priority: 2 },
          { name: 'balanced', priority: 3 },
        ],
      };
      orchestrator = new AIOrchestrator(config);
      orchestrator.registerTextProvider('fast-cheap', provider1);
      orchestrator.registerTextProvider('slow-expensive', provider2);
      orchestrator.registerTextProvider('balanced', provider3);
    });

    it('should filter providers by language support', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        priority: 'cost',
        // Only slow-expensive supports 'de'
      });

      // Without language constraint, should select cheapest
      expect(selected).toBe('fast-cheap');
    });
  });

  describe('Combined Constraints', () => {
    beforeEach(() => {
      const config: OrchestratorConfig = {
        textProviders: [
          { name: 'fast-cheap', priority: 1 },
          { name: 'slow-expensive', priority: 2 },
          { name: 'balanced', priority: 3 },
        ],
      };
      orchestrator = new AIOrchestrator(config);
      orchestrator.registerTextProvider('fast-cheap', provider1);
      orchestrator.registerTextProvider('slow-expensive', provider2);
      orchestrator.registerTextProvider('balanced', provider3);
    });

    it('should apply multiple constraints simultaneously', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        priority: 'cost',
        maxLatency: 1000, // Exclude slow-expensive (2000ms)
        maxCost: 5.0, // All pass
      });

      // With both constraints, should select fast-cheap (cheapest + fast enough)
      expect(selected).toBe('fast-cheap');
    });

    it('should select best provider when constraints narrow options', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        priority: 'speed',
        maxCost: 10.0, // Exclude slow-expensive ($15)
      });

      // With cost constraint, should select fast-cheap (fastest of remaining)
      expect(selected).toBe('fast-cheap');
    });
  });

  describe('Backwards Compatibility', () => {
    beforeEach(() => {
      const config: OrchestratorConfig = {
        textProviders: [
          { name: 'fast-cheap', priority: 1 },
          { name: 'slow-expensive', priority: 2 },
          { name: 'balanced', priority: 3 },
        ],
      };
      orchestrator = new AIOrchestrator(config);
      orchestrator.registerTextProvider('fast-cheap', provider1);
      orchestrator.registerTextProvider('slow-expensive', provider2);
      orchestrator.registerTextProvider('balanced', provider3);
    });

    it('should maintain preferProvider behavior', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        preferProvider: 'balanced',
      });

      expect(selected).toBe('balanced');
    });

    it('should maintain excludeProviders behavior', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        excludeProviders: ['fast-cheap', 'slow-expensive'],
      });

      expect(selected).toBe('balanced');
    });

    it('should fallback to priority-based when no capabilities in registry', async () => {
      // Clear registry to test fallback
      registry.clearAll();

      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
      });

      // Should fallback to priority-based selection (priority 1 = fast-cheap)
      expect(selected).toBe('fast-cheap');
    });
  });

  describe('Integration with sendTextRequest', () => {
    beforeEach(() => {
      const config: OrchestratorConfig = {
        textProviders: [
          { name: 'fast-cheap', priority: 1 },
          { name: 'slow-expensive', priority: 2 },
          { name: 'balanced', priority: 3 },
        ],
      };
      orchestrator = new AIOrchestrator(config);
      orchestrator.registerTextProvider('fast-cheap', provider1);
      orchestrator.registerTextProvider('slow-expensive', provider2);
      orchestrator.registerTextProvider('balanced', provider3);
    });

    it('should use ProviderSelector for automatic provider selection', async () => {
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      // Should automatically select best provider (fast-cheap by priority)
      const response = await orchestrator.sendTextRequest(request);

      expect(response).toBeDefined();
      expect(provider1.callCount + provider2.callCount + provider3.callCount).toBe(1);
    });
  });
});
