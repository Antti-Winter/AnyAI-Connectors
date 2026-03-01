/**
 * AIOrchestrator tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AIOrchestrator } from '../src/AIOrchestrator.js';
import type {
  ILLMProvider,
  LLMProviderConfig,
  LLMRequest,
  LLMResponse,
  ModelInfo,
  LLMStreamChunk,
} from '@anyai/core';

/**
 * Mock LLM Provider for testing
 */
class MockLLMProvider implements ILLMProvider {
  public readonly name = 'Mock LLM Provider';
  public readonly version = '1.0.0';
  public readonly supportedModalities = ['text'] as const;
  public readonly supportsStreaming = false;
  public readonly supportsToolUse = false;

  private configured = false;

  configure(_config: LLMProviderConfig): void {
    this.configured = true;
  }

  async sendMessage(_request: LLMRequest): Promise<LLMResponse> {
    if (!this.configured) {
      throw new Error('Provider not configured');
    }
    return {
      content: 'Mock response',
      usage: {
        inputTokens: 10,
        outputTokens: 5,
        totalTokens: 15,
      },
      model: 'mock-model',
      finishReason: 'stop',
    };
  }

  async *sendMessageStream(_request: LLMRequest): AsyncIterableIterator<LLMStreamChunk> {
    yield { type: 'content', content: 'Mock' };
    yield { type: 'done' };
  }

  async listModels(): Promise<ModelInfo[]> {
    return [
      {
        id: 'mock-model',
        name: 'Mock Model',
        contextWindow: 4096,
        maxOutputTokens: 2048,
        supportedModalities: ['text'],
      },
    ];
  }

  validateConfig(_config: LLMProviderConfig): boolean {
    return true;
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }
}

describe('AIOrchestrator', () => {
  let orchestrator: AIOrchestrator;

  beforeEach(() => {
    orchestrator = new AIOrchestrator({
      textProviders: [{ name: 'mock', priority: 1 }],
    });
  });

  describe('Provider Registration', () => {
    it('should register a text provider', () => {
      const provider = new MockLLMProvider();
      expect(() => {
        orchestrator.registerTextProvider('mock', provider);
      }).not.toThrow();
    });

    it('should throw error when registering duplicate provider', () => {
      const provider = new MockLLMProvider();
      orchestrator.registerTextProvider('mock', provider);
      expect(() => {
        orchestrator.registerTextProvider('mock', provider);
      }).toThrow('Provider mock is already registered for text');
    });

    it('should register multiple providers for the same modality', () => {
      const provider1 = new MockLLMProvider();
      const provider2 = new MockLLMProvider();
      orchestrator.registerTextProvider('mock1', provider1);
      orchestrator.registerTextProvider('mock2', provider2);

      // Should not throw
      expect(() => {
        orchestrator.registerTextProvider('mock1', provider1);
      }).toThrow();
    });
  });

  describe('Provider Selection', () => {
    it('should select registered provider by name', async () => {
      const provider = new MockLLMProvider();
      orchestrator.registerTextProvider('mock', provider);

      const selectedName = await orchestrator.selectProvider('text', {
        modality: 'text',
        preferProvider: 'mock',
      });

      expect(selectedName).toBe('mock');
    });

    it('should throw error when selecting non-existent provider', async () => {
      await expect(async () => {
        await orchestrator.selectProvider('text', {
          modality: 'text',
          preferProvider: 'non-existent',
        });
      }).rejects.toThrow();
    });

    it('should select provider by priority when no preference specified', async () => {
      const provider1 = new MockLLMProvider();
      const provider2 = new MockLLMProvider();

      orchestrator = new AIOrchestrator({
        textProviders: [
          { name: 'mock1', priority: 2 },
          { name: 'mock2', priority: 1 },
        ],
      });

      orchestrator.registerTextProvider('mock1', provider1);
      orchestrator.registerTextProvider('mock2', provider2);

      const selectedName = await orchestrator.selectProvider('text', {
        modality: 'text',
      });

      expect(selectedName).toBe('mock2'); // priority 1 is higher
    });
  });
});
