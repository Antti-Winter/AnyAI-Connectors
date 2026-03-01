/**
 * HuggingFaceProvider Integration Tests
 * Tests the HuggingFace provider implementation
 *
 * NOTE: These tests require a valid HUGGINGFACE_API_KEY environment variable
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { HuggingFaceProvider } from '../src/HuggingFaceProvider.js';
import type { LLMRequest } from '@anyai/core';
import { AIProviderError } from '@anyai/core';

describe('Index exports', () => {
  it('should export HuggingFaceProvider', async () => {
    const module = await import('../src/index.js');
    expect(module.HuggingFaceProvider).toBeDefined();
    expect(typeof module.HuggingFaceProvider).toBe('function');
  });
});

describe('HuggingFaceProvider', () => {
  let provider: HuggingFaceProvider;
  const apiKey = process.env.HUGGINGFACE_API_KEY;

  beforeEach(() => {
    provider = new HuggingFaceProvider();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('HuggingFace');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support text modality', () => {
      expect(provider.supportedModalities).toEqual(['text']);
    });

    it('should support streaming', () => {
      expect(provider.supportsStreaming).toBe(true);
    });

    it('should support tool use', () => {
      expect(provider.supportsToolUse).toBe(true);
    });
  });

  describe('Configuration', () => {
    it('should validate config with valid API key', () => {
      const config = { apiKey: 'test-key' };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should reject config without API key', () => {
      const config = {};
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config with empty API key', () => {
      const config = { apiKey: '' };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should configure provider with valid config', () => {
      if (!apiKey) {
        console.warn('Skipping test: HUGGINGFACE_API_KEY not set');
        return;
      }

      expect(() => {
        provider.configure({
          apiKey,
          model: 'mistralai/Mistral-7B-Instruct-v0.3',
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
      if (!apiKey) {
        console.warn('Skipping test: HUGGINGFACE_API_KEY not set');
        return;
      }
      provider.configure({
        apiKey,
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
        maxTokens: 100,
      });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new HuggingFaceProvider();
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      await expect(unconfiguredProvider.sendMessage(request)).rejects.toThrow();
    });

    it('should send simple text message and receive response', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Say "test" and nothing else.' }],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
      expect(response.usage).toBeDefined();
      expect(response.usage.inputTokens).toBeGreaterThan(0);
      expect(response.usage.outputTokens).toBeGreaterThan(0);
      expect(response.model).toBeTruthy();
      expect(response.finishReason).toBeTruthy();
    });

    it('should handle system messages correctly', async () => {
      if (!apiKey) return;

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
      if (!apiKey) return;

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
      if (!apiKey) {
        console.warn('Skipping test: HUGGINGFACE_API_KEY not set');
        return;
      }
      provider.configure({
        apiKey,
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
        maxTokens: 50,
      });
    });

    it('should stream responses', async () => {
      if (!apiKey) return;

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
      expect(firstModel.supportedModalities).toEqual(['text']);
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

    it('should return popular HuggingFace models', async () => {
      const models = await provider.listModels();

      const modelIds = models.map((m) => m.id);

      // Should include popular models
      expect(modelIds).toContain('mistralai/Mistral-7B-Instruct-v0.3');
      expect(modelIds).toContain('meta-llama/Meta-Llama-3.1-8B-Instruct');
      expect(modelIds).toContain('meta-llama/Meta-Llama-3.1-70B-Instruct');
      expect(modelIds).toContain('google/gemma-2-9b-it');
      expect(modelIds).toContain('Qwen/Qwen2.5-7B-Instruct');
      expect(modelIds).toContain('microsoft/Phi-3-mini-4k-instruct');
    });

    it('should return list with API key configured', async () => {
      if (!apiKey) {
        console.warn('Skipping test: HUGGINGFACE_API_KEY not set');
        return;
      }
      provider.configure({ apiKey });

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
      const unconfiguredProvider = new HuggingFaceProvider();
      const isHealthy = await unconfiguredProvider.healthCheck();
      expect(isHealthy).toBe(false);
    });

    it('should return true when properly configured', async () => {
      if (!apiKey) {
        console.warn('Skipping test: HUGGINGFACE_API_KEY not set');
        return;
      }

      provider.configure({
        apiKey,
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
      });

      const isHealthy = await provider.healthCheck();
      expect(isHealthy).toBe(true);
    });
  });

  describe('Tool Use', () => {
    beforeEach(() => {
      if (!apiKey) {
        console.warn('Skipping test: HUGGINGFACE_API_KEY not set');
        return;
      }
      provider.configure({
        apiKey,
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
        maxTokens: 150,
      });
    });

    it('should support tool/function calling', async () => {
      if (!apiKey) return;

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
    it('should handle invalid API key gracefully', async () => {
      provider.configure({
        apiKey: 'invalid-key',
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
      });

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      await expect(provider.sendMessage(request)).rejects.toThrow();
    });

    it('should handle timeout', async () => {
      if (!apiKey) {
        console.warn('Skipping test: HUGGINGFACE_API_KEY not set');
        return;
      }

      provider.configure({
        apiKey,
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
        timeout: 1, // Very short timeout
      });

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Write a very long story.' }],
      };

      await expect(provider.sendMessage(request)).rejects.toThrow();
    });
  });

  describe('Private method unit tests', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-key',
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
      });
    });

    it('should have ensureConfigured method', async () => {
      // Test via public method that uses it
      const unconfigured = new HuggingFaceProvider();
      await expect(unconfigured.sendMessage({ messages: [] })).rejects.toThrow();
    });
  });

  describe('Mocked API Tests', () => {
    it('should handle successful API response', async () => {
      const mockClient = {
        chatCompletion: vi.fn().mockResolvedValue({
          choices: [
            {
              message: {
                content: 'Mocked response',
                role: 'assistant',
              },
              finish_reason: 'stop',
            },
          ],
          usage: {
            prompt_tokens: 10,
            completion_tokens: 5,
            total_tokens: 15,
          },
          model: 'mistralai/Mistral-7B-Instruct-v0.3',
        }),
      };

      provider.configure({
        apiKey: 'test-key',
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
      });

      // Mock the client
      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      const response = await provider.sendMessage(request);

      expect(response.content).toBe('Mocked response');
      expect(response.usage.inputTokens).toBe(10);
      expect(response.usage.outputTokens).toBe(5);
      expect(response.finishReason).toBe('stop');
    });

    it('should handle API errors', async () => {
      const mockClient = {
        chatCompletion: vi.fn().mockRejectedValue(new Error('API Error')),
      };

      provider.configure({
        apiKey: 'test-key',
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      await expect(provider.sendMessage(request)).rejects.toThrow();
    });

    it('should handle rate limiting', async () => {
      const mockClient = {
        chatCompletion: vi.fn().mockRejectedValue({
          message: 'Rate limit exceeded',
          statusCode: 429,
        }),
      };

      provider.configure({
        apiKey: 'test-key',
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      await expect(provider.sendMessage(request)).rejects.toThrow();
    });

    it('should handle multimodal content (extract text)', async () => {
      const mockClient = {
        chatCompletion: vi.fn().mockResolvedValue({
          choices: [
            {
              message: {
                content: 'Text extracted',
                role: 'assistant',
              },
              finish_reason: 'stop',
            },
          ],
          usage: {
            prompt_tokens: 5,
            completion_tokens: 2,
            total_tokens: 7,
          },
        }),
      };

      provider.configure({
        apiKey: 'test-key',
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Hello' },
              { type: 'image', source: { type: 'url', data: 'http://example.com/image.jpg' } },
            ],
          },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response.content).toBe('Text extracted');
      expect(mockClient.chatCompletion).toHaveBeenCalled();
    });

    it('should handle streaming with finish reason', async () => {
      const mockClient = {
        chatCompletionStream: vi.fn().mockImplementation(async function* () {
          yield {
            choices: [
              {
                delta: { content: 'Hello' },
              },
            ],
          };
          yield {
            choices: [
              {
                delta: { content: ' world' },
              },
            ],
          };
          yield {
            choices: [
              {
                delta: {},
                finish_reason: 'stop',
              },
            ],
          };
        }),
      };

      provider.configure({
        apiKey: 'test-key',
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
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
          expect(chunk.finishReason).toBe('stop');
        }
      }

      expect(chunks).toEqual(['Hello', ' world']);
      expect(done).toBe(true);
    });

    it('should handle streaming errors', async () => {
      const mockClient = {
        chatCompletionStream: vi.fn().mockImplementation(async function () {
          throw new Error('Streaming error');
        }),
      };

      provider.configure({
        apiKey: 'test-key',
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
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

    it('should handle different finish reasons', async () => {
      const mockClient = {
        chatCompletion: vi.fn().mockResolvedValue({
          choices: [
            {
              message: { content: 'Response', role: 'assistant' },
              finish_reason: 'length',
            },
          ],
          usage: { prompt_tokens: 5, completion_tokens: 2, total_tokens: 7 },
        }),
      };

      provider.configure({
        apiKey: 'test-key',
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hi' }],
      };

      const response = await provider.sendMessage(request);
      expect(response.finishReason).toBe('length');
    });

    it('should handle eos_token finish reason', async () => {
      const mockClient = {
        chatCompletion: vi.fn().mockResolvedValue({
          choices: [
            {
              message: { content: 'Response', role: 'assistant' },
              finish_reason: 'eos_token',
            },
          ],
          usage: { prompt_tokens: 5, completion_tokens: 2, total_tokens: 7 },
        }),
      };

      provider.configure({
        apiKey: 'test-key',
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hi' }],
      };

      const response = await provider.sendMessage(request);
      expect(response.finishReason).toBe('stop');
    });

    it('should handle unknown finish reason', async () => {
      const mockClient = {
        chatCompletion: vi.fn().mockResolvedValue({
          choices: [
            {
              message: { content: 'Response', role: 'assistant' },
              finish_reason: 'unknown_reason',
            },
          ],
          usage: { prompt_tokens: 5, completion_tokens: 2, total_tokens: 7 },
        }),
      };

      provider.configure({
        apiKey: 'test-key',
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hi' }],
      };

      const response = await provider.sendMessage(request);
      expect(response.finishReason).toBe('stop');
    });

    it('should handle response without usage data', async () => {
      const mockClient = {
        chatCompletion: vi.fn().mockResolvedValue({
          choices: [
            {
              message: { content: 'Response', role: 'assistant' },
              finish_reason: 'stop',
            },
          ],
          usage: undefined,
        }),
      };

      provider.configure({
        apiKey: 'test-key',
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hi' }],
      };

      const response = await provider.sendMessage(request);
      expect(response.usage.inputTokens).toBe(0);
      expect(response.usage.outputTokens).toBe(0);
      expect(response.usage.totalTokens).toBe(0);
    });

    it('should handle non-Error exceptions', async () => {
      const mockClient = {
        chatCompletion: vi.fn().mockRejectedValue('String error'),
      };

      provider.configure({
        apiKey: 'test-key',
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hi' }],
      };

      await expect(provider.sendMessage(request)).rejects.toThrow(AIProviderError);
      try {
        await provider.sendMessage(request);
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        expect((error as AIProviderError).code).toBe('API_ERROR');
      }
    });

    it('should pass configuration parameters to streaming API', async () => {
      const mockClient = {
        chatCompletionStream: vi.fn().mockImplementation(async function* () {
          yield {
            choices: [
              {
                delta: { content: 'Test' },
              },
            ],
          };
          yield {
            choices: [
              {
                delta: {},
                finish_reason: 'stop',
              },
            ],
          };
        }),
      };

      provider.configure({
        apiKey: 'test-key',
        model: 'test-model',
        maxTokens: 500,
        temperature: 0.8,
        topP: 0.9,
        stopSequences: ['STOP'],
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      const chunks: string[] = [];
      for await (const chunk of provider.sendMessageStream(request)) {
        if (chunk.type === 'content' && chunk.content) {
          chunks.push(chunk.content);
        }
      }

      expect(chunks).toEqual(['Test']);
      expect(mockClient.chatCompletionStream).toHaveBeenCalledWith({
        model: 'test-model',
        messages: [{ role: 'user', content: 'Test' }],
        max_tokens: 500,
        temperature: 0.8,
        top_p: 0.9,
        stop: ['STOP'],
      });
    });

    it('should handle healthCheck success with mocked client', async () => {
      const mockClient = {
        chatCompletion: vi.fn().mockResolvedValue({
          choices: [
            {
              message: { content: 'Hi', role: 'assistant' },
              finish_reason: 'stop',
            },
          ],
        }),
      };

      provider.configure({
        apiKey: 'test-key',
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const isHealthy = await provider.healthCheck();

      expect(isHealthy).toBe(true);
      expect(mockClient.chatCompletion).toHaveBeenCalledWith({
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
        messages: [{ role: 'user', content: 'Hi' }],
        max_tokens: 5,
      });
    });

    it('should handle healthCheck failure with mocked client', async () => {
      const mockClient = {
        chatCompletion: vi.fn().mockRejectedValue(new Error('API Error')),
      };

      provider.configure({
        apiKey: 'test-key',
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const isHealthy = await provider.healthCheck();

      expect(isHealthy).toBe(false);
    });

    it('should handle streaming with empty choices', async () => {
      const mockClient = {
        chatCompletionStream: vi.fn().mockImplementation(async function* () {
          yield {
            choices: [],
          };
          yield {
            choices: [
              {
                delta: { content: 'Content' },
              },
            ],
          };
        }),
      };

      provider.configure({
        apiKey: 'test-key',
        model: 'mistralai/Mistral-7B-Instruct-v0.3',
      });

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      const chunks: string[] = [];
      for await (const chunk of provider.sendMessageStream(request)) {
        if (chunk.type === 'content' && chunk.content) {
          chunks.push(chunk.content);
        }
      }

      expect(chunks).toEqual(['Content']);
    });
  });
});
