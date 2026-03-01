/**
 * ReplicateProvider Integration Tests
 * Tests the Replicate provider implementation
 *
 * NOTE: These tests require a valid REPLICATE_API_TOKEN environment variable
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ReplicateProvider } from '../src/ReplicateProvider.js';
import type { LLMRequest } from '@anyai/core';
import { AIProviderError } from '@anyai/core';

describe('Index exports', () => {
  it('should export ReplicateProvider', async () => {
    const module = await import('../src/index.js');
    expect(module.ReplicateProvider).toBeDefined();
    expect(typeof module.ReplicateProvider).toBe('function');
  });
});

describe('ReplicateProvider', () => {
  let provider: ReplicateProvider;
  const apiToken = process.env.REPLICATE_API_TOKEN;

  beforeEach(() => {
    provider = new ReplicateProvider();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Replicate');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support text modality', () => {
      expect(provider.supportedModalities).toContain('text');
    });

    it('should support streaming', () => {
      expect(provider.supportsStreaming).toBe(true);
    });

    it('should support tool use', () => {
      expect(provider.supportsToolUse).toBe(true);
    });
  });

  describe('Configuration', () => {
    it('should validate config with valid API token', () => {
      const config = { apiKey: 'r8_test-token-here' };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should reject config without API token', () => {
      const config = {};
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config with empty API token', () => {
      const config = { apiKey: '' };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should configure provider with valid config', () => {
      if (!apiToken) {
        console.warn('Skipping test: REPLICATE_API_TOKEN not set');
        return;
      }

      expect(() => {
        provider.configure({
          apiKey: apiToken,
          model: 'meta/meta-llama-3.1-405b-instruct',
          maxTokens: 1024,
          temperature: 0.7,
        });
      }).not.toThrow();
    });

    it('should throw error when configuring with invalid config', () => {
      expect(() => {
        provider.configure({ apiKey: '' });
      }).toThrow();
    });
  });

  describe('sendMessage', () => {
    beforeEach(() => {
      if (!apiToken) {
        console.warn('Skipping test: REPLICATE_API_TOKEN not set');
        return;
      }
      provider.configure({
        apiKey: apiToken,
        model: 'meta/meta-llama-3.1-405b-instruct',
        maxTokens: 100,
      });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new ReplicateProvider();
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      await expect(unconfiguredProvider.sendMessage(request)).rejects.toThrow();
    });

    it('should send simple text message and receive response', async () => {
      if (!apiToken) return;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Say "test" and nothing else.' }],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
      expect(response.usage).toBeDefined();
      expect(response.usage.inputTokens).toBeGreaterThanOrEqual(0);
      expect(response.usage.outputTokens).toBeGreaterThan(0);
      expect(response.model).toBeTruthy();
      expect(response.finishReason).toBeTruthy();
    });

    it('should handle system messages correctly', async () => {
      if (!apiToken) return;

      const request: LLMRequest = {
        messages: [
          { role: 'system', content: 'You are a helpful assistant.' },
          { role: 'user', content: 'Hello' },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
    });

    it('should handle conversation with multiple messages', async () => {
      if (!apiToken) return;

      const request: LLMRequest = {
        messages: [
          { role: 'user', content: 'What is 2+2?' },
          { role: 'assistant', content: '4' },
          { role: 'user', content: 'What about 3+3?' },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
    });
  });

  describe('sendMessageStream', () => {
    beforeEach(() => {
      if (!apiToken) {
        console.warn('Skipping test: REPLICATE_API_TOKEN not set');
        return;
      }
      provider.configure({
        apiKey: apiToken,
        model: 'meta/meta-llama-3.1-405b-instruct',
        maxTokens: 50,
      });
    });

    it('should stream responses', async () => {
      if (!apiToken) return;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Count to 5.' }],
      };

      const chunks: string[] = [];
      const stream = provider.sendMessageStream(request);

      for await (const chunk of stream) {
        if (chunk.type === 'content' && chunk.content) {
          chunks.push(chunk.content);
        }
      }

      expect(chunks.length).toBeGreaterThan(0);
    });
  });

  describe('listModels', () => {
    it('should return list of available models without configuration', async () => {
      const models = await provider.listModels();

      expect(Array.isArray(models)).toBe(true);
      expect(models.length).toBeGreaterThan(0);

      const firstModel = models[0];
      expect(firstModel).toBeDefined();
      expect(firstModel.id).toBeTruthy();
      expect(firstModel.name).toBeTruthy();
      expect(firstModel.description).toBeTruthy();
      expect(firstModel.contextWindow).toBeGreaterThan(0);
      expect(firstModel.maxOutputTokens).toBeGreaterThan(0);
      expect(firstModel.supportedModalities).toContain('text');
    });

    it('should return models with correct structure', async () => {
      const models = await provider.listModels();

      // Check that all models have the required structure
      models.forEach((model) => {
        expect(model).toHaveProperty('id');
        expect(model).toHaveProperty('name');
        expect(model).toHaveProperty('description');
        expect(model).toHaveProperty('contextWindow');
        expect(model).toHaveProperty('maxOutputTokens');
        expect(model).toHaveProperty('supportedModalities');
        expect(typeof model.id).toBe('string');
        expect(typeof model.name).toBe('string');
        expect(typeof model.description).toBe('string');
        expect(typeof model.contextWindow).toBe('number');
        expect(typeof model.maxOutputTokens).toBe('number');
        expect(Array.isArray(model.supportedModalities)).toBe(true);
      });
    });

    it('should return popular Replicate models', async () => {
      const models = await provider.listModels();

      const modelIds = models.map((m) => m.id);

      // Should include popular models
      expect(modelIds).toContain('meta/meta-llama-3.1-405b-instruct');
      expect(modelIds).toContain('deepseek-ai/deepseek-r1');
    });

    it('should return list with API token configured', async () => {
      if (!apiToken) {
        console.warn('Skipping test: REPLICATE_API_TOKEN not set');
        return;
      }
      provider.configure({ apiKey: apiToken });

      const models = await provider.listModels();

      expect(Array.isArray(models)).toBe(true);
      expect(models.length).toBeGreaterThan(0);

      const firstModel = models[0];
      expect(firstModel).toBeDefined();
      expect(firstModel.id).toBeTruthy();
      expect(firstModel.name).toBeTruthy();
      expect(firstModel.contextWindow).toBeGreaterThan(0);
      expect(firstModel.maxOutputTokens).toBeGreaterThan(0);
    });
  });

  describe('healthCheck', () => {
    it('should return false when not configured', async () => {
      const unconfiguredProvider = new ReplicateProvider();
      const isHealthy = await unconfiguredProvider.healthCheck();
      expect(isHealthy).toBe(false);
    });

    it('should return true when properly configured', async () => {
      if (!apiToken) {
        console.warn('Skipping test: REPLICATE_API_TOKEN not set');
        return;
      }

      provider.configure({
        apiKey: apiToken,
        model: 'meta/meta-llama-3.1-405b-instruct',
      });

      const isHealthy = await provider.healthCheck();
      expect(isHealthy).toBe(true);
    });
  });

  describe('Tool Use', () => {
    beforeEach(() => {
      if (!apiToken) {
        console.warn('Skipping test: REPLICATE_API_TOKEN not set');
        return;
      }
      provider.configure({
        apiKey: apiToken,
        model: 'meta/meta-llama-3.1-405b-instruct',
        maxTokens: 150,
      });
    });

    it('should support tool/function calling', async () => {
      if (!apiToken) return;

      const tools = [
        {
          name: 'get_weather',
          description: 'Get current weather for a location',
          inputSchema: {
            type: 'object' as const,
            properties: {
              location: { type: 'string', description: 'City name' },
            },
            required: ['location'],
          },
        },
      ];

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'What is the weather in Paris?' }],
        tools,
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      // Tool calls might be in content or toolCalls depending on model
      expect(response.content || response.toolCalls).toBeTruthy();
    });
  });

  describe('Error Handling', () => {
    it('should throw AIProviderError with invalid API token', async () => {
      provider.configure({
        apiKey: 'r8_invalid-token',
        model: 'meta/meta-llama-3.1-405b-instruct',
      });

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      try {
        await provider.sendMessage(request);
        expect.fail('Should have thrown AIProviderError');
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        expect((error as AIProviderError).provider).toBe('Replicate');
        expect((error as AIProviderError).message).toBeDefined();
        expect((error as AIProviderError).code).toBeDefined();
      }
    });

    it('should handle invalid model gracefully', async () => {
      if (!apiToken) {
        console.warn('Skipping test: REPLICATE_API_TOKEN not set');
        return;
      }

      provider.configure({
        apiKey: apiToken,
        model: 'invalid/model-name',
      });

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      await expect(provider.sendMessage(request)).rejects.toThrow();
    });
  });

  describe('Private method unit tests', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'r8_test-token',
        model: 'meta/meta-llama-3.1-405b-instruct',
      });
    });

    it('should have ensureConfigured method', async () => {
      // Test via public method that uses it
      const unconfigured = new ReplicateProvider();
      await expect(unconfigured.sendMessage({ messages: [] })).rejects.toThrow();
    });
  });

  describe('Mocked API Tests', () => {
    it('should handle successful API response', async () => {
      const mockClient = {
        run: vi.fn().mockResolvedValue('Mocked response'),
      };

      provider.configure({
        apiKey: 'r8_test-token',
        model: 'meta/meta-llama-3.1-405b-instruct',
      });

      // Mock the client
      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      const response = await provider.sendMessage(request);

      expect(response.content).toBe('Mocked response');
      expect(response.model).toBe('meta/meta-llama-3.1-405b-instruct');
    });

    it('should handle API errors', async () => {
      const mockClient = {
        run: vi.fn().mockRejectedValue(new Error('API Error')),
      };

      provider.configure({
        apiKey: 'r8_test-token',
        model: 'meta/meta-llama-3.1-405b-instruct',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      await expect(provider.sendMessage(request)).rejects.toThrow();
    });

    it('should handle streaming', async () => {
      const mockClient = {
        stream: vi.fn().mockImplementation(async function* () {
          yield 'Hello';
          yield ' world';
        }),
      };

      provider.configure({
        apiKey: 'r8_test-token',
        model: 'meta/meta-llama-3.1-405b-instruct',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hi' }],
      };

      const chunks: string[] = [];
      let done = false;

      for await (const chunk of provider.sendMessageStream(request)) {
        if (chunk.type === 'content' && chunk.content) {
          chunks.push(chunk.content);
        }
        if (chunk.type === 'done') {
          done = true;
        }
      }

      expect(chunks).toEqual(['Hello', ' world']);
      expect(done).toBe(true);
    });

    it('should handle streaming errors', async () => {
      const mockClient = {
        stream: vi.fn().mockImplementation(async function () {
          throw new Error('Streaming error');
        }),
      };

      provider.configure({
        apiKey: 'r8_test-token',
        model: 'meta/meta-llama-3.1-405b-instruct',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hi' }],
      };

      const stream = provider.sendMessageStream(request);

      await expect(async () => {
        for await (const _ of stream) {
          // Should throw
        }
      }).rejects.toThrow();
    });

    it('should handle non-Error exceptions', async () => {
      const mockClient = {
        run: vi.fn().mockRejectedValue('String error'),
      };

      provider.configure({
        apiKey: 'r8_test-token',
        model: 'meta/meta-llama-3.1-405b-instruct',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hi' }],
      };

      await expect(provider.sendMessage(request)).rejects.toThrow();
    });

    it('should handle healthCheck success with mocked client', async () => {
      const mockClient = {
        run: vi.fn().mockResolvedValue('Hi'),
      };

      provider.configure({
        apiKey: 'r8_test-token',
        model: 'meta/meta-llama-3.1-405b-instruct',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const isHealthy = await provider.healthCheck();

      expect(isHealthy).toBe(true);
    });

    it('should handle healthCheck failure with mocked client', async () => {
      const mockClient = {
        run: vi.fn().mockRejectedValue(new Error('API Error')),
      };

      provider.configure({
        apiKey: 'r8_test-token',
        model: 'meta/meta-llama-3.1-405b-instruct',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const isHealthy = await provider.healthCheck();

      expect(isHealthy).toBe(false);
    });
  });
});
