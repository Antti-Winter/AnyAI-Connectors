/**
 * AIOrchestrator Context-Aware Provider Selection Tests
 *
 * Tests prompt type analysis and multimodal content handling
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

describe('AIOrchestrator - Context-Aware Provider Selection', () => {
  let orchestrator: AIOrchestrator;
  let codeProvider: MockLLMProvider;
  let creativeProvider: MockLLMProvider;
  let conversationProvider: MockLLMProvider;

  beforeEach(() => {
    // Clear registry before each test
    registry.clearAll();

    codeProvider = new MockLLMProvider('code-specialist');
    creativeProvider = new MockLLMProvider('creative-specialist');
    conversationProvider = new MockLLMProvider('conversation-specialist');

    // Register provider capabilities in registry
    const codeCaps = new MockProviderCapabilities(
      'code-specialist',
      '1.0.0',
      ['en', 'fi'],
      {
        textGeneration: { supported: true },
        codeGeneration: { supported: true },
      },
      {
        inputCost: 3.0,
        outputCost: 15.0,
        unit: 'per_million_tokens',
      },
      {
        averageLatency: 500,
        uptime: 99.9,
      },
      [
        { useCase: 'code_generation', suitability: 0.98 },
        { useCase: 'conversation', suitability: 0.6 },
        { useCase: 'creative_writing', suitability: 0.5 },
      ]
    );

    const creativeCaps = new MockProviderCapabilities(
      'creative-specialist',
      '1.0.0',
      ['en', 'fi'],
      {
        textGeneration: { supported: true },
        creativeWriting: { supported: true },
      },
      {
        inputCost: 15.0,
        outputCost: 75.0,
        unit: 'per_million_tokens',
      },
      {
        averageLatency: 2000,
        uptime: 99.5,
      },
      [
        { useCase: 'creative_writing', suitability: 0.99 },
        { useCase: 'conversation', suitability: 0.85 },
        { useCase: 'code_generation', suitability: 0.4 },
      ]
    );

    const conversationCaps = new MockProviderCapabilities(
      'conversation-specialist',
      '1.0.0',
      ['en', 'fi'],
      {
        textGeneration: { supported: true },
        conversation: { supported: true },
      },
      {
        inputCost: 0.5,
        outputCost: 1.5,
        unit: 'per_million_tokens',
      },
      {
        averageLatency: 200,
        uptime: 99.9,
      },
      [
        { useCase: 'conversation', suitability: 0.95 },
        { useCase: 'code_generation', suitability: 0.6 },
        { useCase: 'creative_writing', suitability: 0.6 },
      ]
    );

    registry.register('llm', codeCaps);
    registry.register('llm', creativeCaps);
    registry.register('llm', conversationCaps);

    const config: OrchestratorConfig = {
      textProviders: [
        { name: 'code-specialist', priority: 1 },
        { name: 'creative-specialist', priority: 2 },
        { name: 'conversation-specialist', priority: 3 },
      ],
    };
    orchestrator = new AIOrchestrator(config);
    orchestrator.registerTextProvider('code-specialist', codeProvider);
    orchestrator.registerTextProvider('creative-specialist', creativeProvider);
    orchestrator.registerTextProvider('conversation-specialist', conversationProvider);
  });

  describe('Prompt Type Analysis', () => {
    it('should select code-specialist for code-related prompts', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        priority: 'quality',
        promptMessages: [
          {
            role: 'user',
            content: 'Write a TypeScript function to calculate fibonacci numbers',
          },
        ],
      });

      // Should detect code_generation use case and select code-specialist
      expect(selected).toBe('code-specialist');
    });

    it('should select creative-specialist for creative writing prompts', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        priority: 'quality',
        promptMessages: [
          {
            role: 'user',
            content: 'Write a beautiful poem about autumn leaves falling',
          },
        ],
      });

      // Should detect creative_writing use case and select creative-specialist
      expect(selected).toBe('creative-specialist');
    });

    it('should select conversation-specialist for general conversation', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        priority: 'quality',
        promptMessages: [
          {
            role: 'user',
            content: 'How are you today? What is the weather like?',
          },
        ],
      });

      // Should detect conversation use case and select conversation-specialist
      expect(selected).toBe('conversation-specialist');
    });

    it('should detect code prompts with keywords: function, class, implement', async () => {
      const codePrompts = [
        'Implement a binary search algorithm in Python',
        'Create a class for handling user authentication',
        'Write a function to validate email addresses',
      ];

      for (const prompt of codePrompts) {
        const selected = await orchestrator.selectProvider('text', {
          modality: 'text',
          priority: 'quality',
          promptMessages: [{ role: 'user', content: prompt }],
        });

        expect(selected).toBe('code-specialist');
      }
    });

    it('should detect creative prompts with keywords: story, poem, imagine', async () => {
      const creativePrompts = [
        'Tell me a story about a brave knight',
        'Write a poem about love',
        'Imagine a world where animals could talk',
      ];

      for (const prompt of creativePrompts) {
        const selected = await orchestrator.selectProvider('text', {
          modality: 'text',
          priority: 'quality',
          promptMessages: [{ role: 'user', content: prompt }],
        });

        expect(selected).toBe('creative-specialist');
      }
    });

    it('should fallback to priority-based when prompt type ambiguous', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        promptMessages: [{ role: 'user', content: 'Hello' }],
      });

      // Should use default priority (code-specialist = priority 1)
      expect(selected).toBe('code-specialist');
    });
  });

  describe('Multimodal Content Detection', () => {
    it('should detect image content in messages', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        priority: 'quality',
        promptMessages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: 'What is in this image?' },
              {
                type: 'image',
                source: {
                  type: 'base64',
                  data: 'base64data',
                  mimeType: 'image/jpeg',
                },
              },
            ],
          },
        ],
      });

      // Should still work with multimodal content
      expect(selected).toBeDefined();
      expect(typeof selected).toBe('string');
    });

    it('should handle mixed text and image content', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        priority: 'speed',
        promptMessages: [
          { role: 'user', content: 'First question' },
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Analyze this code screenshot' },
              {
                type: 'image',
                source: {
                  type: 'url',
                  data: 'https://example.com/screenshot.png',
                },
              },
            ],
          },
        ],
      });

      expect(selected).toBeDefined();
    });

    it('should work without promptMessages (backwards compatibility)', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        priority: 'cost',
      });

      // Should fallback to default behavior
      expect(selected).toBeDefined();
    });
  });

  describe('Integration with Priority', () => {
    it('should combine prompt analysis with cost priority', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        priority: 'cost',
        promptMessages: [
          {
            role: 'user',
            content: 'Help me with a general question about weather',
          },
        ],
      });

      // Should prefer cheap conversation-specialist ($0.50) over others
      expect(selected).toBe('conversation-specialist');
    });

    it('should combine prompt analysis with speed priority', async () => {
      const selected = await orchestrator.selectProvider('text', {
        modality: 'text',
        priority: 'speed',
        promptMessages: [
          {
            role: 'user',
            content: 'Quick question about daily tasks',
          },
        ],
      });

      // Should prefer fast conversation-specialist (200ms) over others
      expect(selected).toBe('conversation-specialist');
    });
  });
});
