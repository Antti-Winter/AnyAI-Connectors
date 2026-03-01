/**
 * CohereProvider Integration Tests
 * Tests the Cohere provider implementation
 *
 * NOTE: These tests require a valid COHERE_API_KEY environment variable
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CohereProvider } from '../src/CohereProvider.js';
import type { LLMRequest, LLMMessage, Tool } from '@anyai/core';
import { AIProviderError } from '@anyai/core';

describe('Index exports', () => {
  it('should export CohereProvider', async () => {
    const module = await import('../src/index.js');
    expect(module.CohereProvider).toBeDefined();
    expect(typeof module.CohereProvider).toBe('function');
  });
});

describe('CohereProvider', () => {
  let provider: CohereProvider;
  const apiKey = process.env.COHERE_API_KEY;

  beforeEach(() => {
    provider = new CohereProvider();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Cohere');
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
        console.warn('Skipping test: COHERE_API_KEY not set');
        return;
      }

      expect(() => {
        provider.configure({
          apiKey,
          model: 'command-r',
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
        console.warn('Skipping test: COHERE_API_KEY not set');
        return;
      }
      provider.configure({
        apiKey,
        model: 'command-r',
        maxTokens: 100,
      });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new CohereProvider();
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
      expect(response.model).toBe('command-r');
      expect(response.finishReason).toBe('stop');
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
          { role: 'user', content: 'My name is John.' },
          { role: 'assistant', content: 'Hello John! How can I help you?' },
          { role: 'user', content: 'What is my name?' },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
      expect(response.content.toLowerCase()).toContain('john');
    });
  });

  describe('sendMessageStream', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
        model: 'command-r',
        maxTokens: 50,
      });
    });

    it('should stream response chunks', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Count from 1 to 5.' }],
      };

      const chunks: string[] = [];
      for await (const chunk of provider.sendMessageStream(request)) {
        if (chunk.type === 'content' && chunk.content) {
          chunks.push(chunk.content);
        }
      }

      expect(chunks.length).toBeGreaterThan(0);
      const fullContent = chunks.join('');
      expect(fullContent).toBeTruthy();
    });

    it('should include done chunk with usage info', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      let foundDone = false;
      for await (const chunk of provider.sendMessageStream(request)) {
        if (chunk.type === 'done') {
          foundDone = true;
          expect(chunk.usage).toBeDefined();
          expect(chunk.usage?.inputTokens).toBeGreaterThan(0);
          expect(chunk.finishReason).toBeDefined();
        }
      }

      expect(foundDone).toBe(true);
    });
  });

  describe('listModels', () => {
    it('should return array of available models', async () => {
      const models = await provider.listModels();

      expect(Array.isArray(models)).toBe(true);
      expect(models.length).toBeGreaterThan(0);

      const firstModel = models[0];
      expect(firstModel).toBeDefined();
      expect(firstModel.id).toBeTruthy();
      expect(firstModel.name).toBeTruthy();
      expect(firstModel.contextWindow).toBeGreaterThan(0);
      expect(firstModel.maxOutputTokens).toBeGreaterThan(0);
      expect(Array.isArray(firstModel.supportedModalities)).toBe(true);
    });

    it('should include Command A model', async () => {
      const models = await provider.listModels();
      const commandA = models.find((m) => m.id === 'command-a-03-2025');

      expect(commandA).toBeDefined();
      expect(commandA?.name).toBe('Command A');
      expect(commandA?.contextWindow).toBe(256000);
    });

    it('should include Command R+ model', async () => {
      const models = await provider.listModels();
      const commandRPlus = models.find((m) => m.id === 'command-r-plus');

      expect(commandRPlus).toBeDefined();
      expect(commandRPlus?.name).toBe('Command R+');
    });

    it('should include Command R model', async () => {
      const models = await provider.listModels();
      const commandR = models.find((m) => m.id === 'command-r');

      expect(commandR).toBeDefined();
      expect(commandR?.name).toBe('Command R');
    });
  });

  describe('healthCheck', () => {
    it('should return false if not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true if configured with valid API key', async () => {
      if (!apiKey) return;

      provider.configure({ apiKey });
      const result = await provider.healthCheck();

      expect(result).toBe(true);
    });
  });

  describe('countTokens', () => {
    it('should approximate token count', () => {
      const text = 'Hello world, this is a test message.';
      const count = provider.countTokens(text);

      expect(count).toBeGreaterThan(0);
      // Should be roughly text.length / 4
      expect(count).toBeCloseTo(text.length / 4, 0);
    });

    it('should handle empty string', () => {
      const count = provider.countTokens('');
      expect(count).toBe(0);
    });

    it('should handle long text', () => {
      const longText = 'word '.repeat(1000);
      const count = provider.countTokens(longText);
      expect(count).toBeGreaterThan(1000);
    });
  });

  describe('createEmbeddings', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey });
    });

    it('should create embedding for single text', async () => {
      if (!apiKey) return;

      const result = await provider.createEmbeddings('Hello world');

      expect(result).toBeDefined();
      expect(result.embeddings).toBeDefined();
      expect(Array.isArray(result.embeddings)).toBe(true);
      expect(result.embeddings.length).toBe(1);
      expect(result.embeddings[0].length).toBeGreaterThan(0);
      expect(result.usage).toBeDefined();
      expect(result.usage.totalTokens).toBeGreaterThan(0);
    });

    it('should create embeddings for multiple texts', async () => {
      if (!apiKey) return;

      const texts = ['Hello world', 'Goodbye world', 'Another sentence'];
      const result = await provider.createEmbeddings(texts);

      expect(result.embeddings.length).toBe(3);
      expect(result.embeddings[0].length).toBe(result.embeddings[1].length);
    });

    it('should support different embedding models', async () => {
      if (!apiKey) return;

      const result = await provider.createEmbeddings('Test text', {
        model: 'embed-multilingual-v4.0',
      });

      expect(result.embeddings).toBeDefined();
      expect(result.embeddings.length).toBe(1);
    });

    it('should support different input types', async () => {
      if (!apiKey) return;

      const result = await provider.createEmbeddings('Search query', {
        inputType: 'search_query',
      });

      expect(result.embeddings).toBeDefined();
      expect(result.embeddings.length).toBe(1);
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new CohereProvider();
      await expect(unconfiguredProvider.createEmbeddings('test')).rejects.toThrow();
    });
  });

  describe('rerank', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({ apiKey });
    });

    it('should rerank documents based on query relevance', async () => {
      if (!apiKey) return;

      const query = 'What is the capital of France?';
      const documents = [
        'Paris is the capital of France.',
        'London is the capital of England.',
        'Berlin is the capital of Germany.',
        'The Eiffel Tower is in Paris.',
      ];

      const result = await provider.rerank(query, documents);

      expect(result).toBeDefined();
      expect(result.results).toBeDefined();
      expect(Array.isArray(result.results)).toBe(true);
      expect(result.results.length).toBeGreaterThan(0);

      // Results should be sorted by relevance
      for (let i = 1; i < result.results.length; i++) {
        expect(result.results[i - 1].relevanceScore).toBeGreaterThanOrEqual(
          result.results[i].relevanceScore
        );
      }

      // Most relevant should be about Paris being capital of France
      expect(result.results[0].index).toBe(0);
      expect(result.results[0].relevanceScore).toBeGreaterThan(0);
      expect(result.usage.totalTokens).toBeGreaterThan(0);
    });

    it('should support topN parameter', async () => {
      if (!apiKey) return;

      const query = 'capital of France';
      const documents = [
        'Paris is the capital of France.',
        'London is the capital of England.',
        'Berlin is the capital of Germany.',
        'Madrid is the capital of Spain.',
      ];

      const result = await provider.rerank(query, documents, { topN: 2 });

      expect(result.results.length).toBeLessThanOrEqual(2);
    });

    it('should support returnDocuments parameter', async () => {
      if (!apiKey) return;

      const query = 'Paris';
      const documents = ['Paris is the capital of France.', 'London is in England.'];

      const result = await provider.rerank(query, documents, {
        returnDocuments: true,
      });

      expect(result.results[0].document).toBeDefined();
      expect(typeof result.results[0].document).toBe('string');
    });

    it('should not return documents if returnDocuments is false', async () => {
      if (!apiKey) return;

      const query = 'Paris';
      const documents = ['Paris is the capital of France.'];

      const result = await provider.rerank(query, documents, {
        returnDocuments: false,
      });

      expect(result.results[0].document).toBeUndefined();
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new CohereProvider();
      await expect(unconfiguredProvider.rerank('query', ['doc1', 'doc2'])).rejects.toThrow();
    });
  });

  describe('Tool Use', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
        model: 'command-r',
        maxTokens: 200,
      });
    });

    it('should handle tool calls', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content: 'What is the weather in London? Use the get_weather tool.',
          },
        ],
        tools: [
          {
            name: 'get_weather',
            description: 'Get the current weather in a given location',
            inputSchema: {
              type: 'object',
              properties: {
                location: {
                  type: 'string',
                  description: 'The city and country, e.g. London, UK',
                },
              },
              required: ['location'],
            },
          },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      // Tool calls might not always be triggered depending on the model
      if (response.toolCalls && response.toolCalls.length > 0) {
        expect(response.toolCalls[0].name).toBe('get_weather');
        expect(response.toolCalls[0].input).toHaveProperty('location');
        expect(response.finishReason).toBe('tool_calls');
      }
    });
  });

  describe('Unit Tests for Helper Methods', () => {
    interface CohereProviderWithPrivateMethods {
      convertMessages(
        messages: import('@anyai/core').LLMMessage[]
      ): Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
      convertTools(tools: import('@anyai/core').Tool[]): Array<{
        type: 'function';
        function: {
          name: string;
          description: string;
          parameters?: Record<string, unknown>;
        };
      }>;
      convertResponse(response: unknown): import('@anyai/core').LLMResponse;
      convertFinishReason(reason: string): 'stop' | 'length' | 'content_filter' | 'tool_calls';
      handleError(error: Error | AIProviderError): AIProviderError;
      ensureConfigured(): void;
    }

    it('should test convertMessages with text content', () => {
      provider.configure({ apiKey: 'test-key' });
      const messages: LLMMessage[] = [
        { role: 'system', content: 'You are helpful.' },
        { role: 'user', content: 'Hello' },
        { role: 'assistant', content: 'Hi!' },
      ];

      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertMessages(
        messages
      );

      expect(result).toHaveLength(3);
      expect(result[0]).toEqual({ role: 'system', content: 'You are helpful.' });
      expect(result[1]).toEqual({ role: 'user', content: 'Hello' });
      expect(result[2]).toEqual({ role: 'assistant', content: 'Hi!' });
    });

    it('should test convertMessages with multimodal content (text only)', () => {
      provider.configure({ apiKey: 'test-key' });
      const messages: LLMMessage[] = [
        {
          role: 'user',
          content: [
            { type: 'text', text: 'First part' },
            { type: 'text', text: 'Second part' },
          ],
        },
      ];

      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertMessages(
        messages
      );

      expect(result).toHaveLength(1);
      expect(result[0].content).toBe('First part\nSecond part');
    });

    it('should test convertTools', () => {
      provider.configure({ apiKey: 'test-key' });
      const tools: Tool[] = [
        {
          name: 'get_weather',
          description: 'Get weather',
          inputSchema: {
            type: 'object',
            properties: { location: { type: 'string' } },
            required: ['location'],
          },
        },
      ];

      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertTools(tools);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        type: 'function',
        function: {
          name: 'get_weather',
          description: 'Get weather',
          parameters: {
            type: 'object',
            properties: { location: { type: 'string' } },
            required: ['location'],
          },
        },
      });
    });

    it('should test convertFinishReason for COMPLETE', () => {
      provider.configure({ apiKey: 'test-key' });
      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertFinishReason(
        'COMPLETE'
      );
      expect(result).toBe('stop');
    });

    it('should test convertFinishReason for MAX_TOKENS', () => {
      provider.configure({ apiKey: 'test-key' });
      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertFinishReason(
        'MAX_TOKENS'
      );
      expect(result).toBe('length');
    });

    it('should test convertFinishReason for TOOL_CALL', () => {
      provider.configure({ apiKey: 'test-key' });
      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertFinishReason(
        'TOOL_CALL'
      );
      expect(result).toBe('tool_calls');
    });

    it('should test convertFinishReason for unknown reason', () => {
      provider.configure({ apiKey: 'test-key' });
      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertFinishReason(
        'UNKNOWN'
      );
      expect(result).toBe('stop');
    });

    it('should test handleError with Error object', () => {
      provider.configure({ apiKey: 'test-key' });
      const error = new Error('Test error');
      const result = (provider as unknown as CohereProviderWithPrivateMethods).handleError(error);

      expect(result.message).toBe('Test error');
      expect(result.code).toBe('API_ERROR');
    });

    it('should test handleError with regular Error', () => {
      provider.configure({ apiKey: 'test-key' });
      const error = new Error('Something went wrong');
      const result = (provider as unknown as CohereProviderWithPrivateMethods).handleError(error);

      expect(result.message).toBe('Something went wrong');
      expect(result.code).toBe('API_ERROR');
    });

    it('should test handleError with AIProviderError passthrough', () => {
      provider.configure({ apiKey: 'test-key' });
      const error = new AIProviderError('Custom error', 'CUSTOM_CODE', 500, 'Cohere');
      const result = (provider as unknown as CohereProviderWithPrivateMethods).handleError(error);

      expect(result.message).toBe('Custom error');
      expect(result.code).toBe('CUSTOM_CODE');
      expect(result.statusCode).toBe(500);
    });

    it('should test ensureConfigured throws when not configured', () => {
      expect(() => {
        (provider as unknown as CohereProviderWithPrivateMethods).ensureConfigured();
      }).toThrow('Provider not configured');
    });

    it('should test ensureConfigured does not throw when configured', () => {
      provider.configure({ apiKey: 'test-key' });
      expect(() => {
        (provider as unknown as CohereProviderWithPrivateMethods).ensureConfigured();
      }).not.toThrow();
    });

    it('should test convertResponse with text content', () => {
      provider.configure({ apiKey: 'test-key' });
      const response = {
        message: {
          content: [{ type: 'text', text: 'Hello world' }],
        },
        usage: {
          tokens: {
            inputTokens: 10,
            outputTokens: 5,
          },
        },
        finishReason: 'COMPLETE',
      };

      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertResponse(
        response
      );

      expect(result.content).toBe('Hello world');
      expect(result.usage.inputTokens).toBe(10);
      expect(result.usage.outputTokens).toBe(5);
      expect(result.usage.totalTokens).toBe(15);
      expect(result.finishReason).toBe('stop');
    });

    it('should test convertResponse with tool calls', () => {
      provider.configure({ apiKey: 'test-key' });
      const response = {
        message: {
          content: [],
          toolCalls: [
            {
              id: 'tool_123',
              function: {
                name: 'get_weather',
                arguments: '{"location":"London"}',
              },
            },
          ],
        },
        usage: {
          tokens: {
            inputTokens: 20,
            outputTokens: 10,
          },
        },
        finishReason: 'TOOL_CALL',
      };

      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertResponse(
        response
      );

      expect(result.toolCalls).toBeDefined();
      expect(result.toolCalls).toHaveLength(1);
      expect(result.toolCalls?.[0]).toEqual({
        id: 'tool_123',
        name: 'get_weather',
        input: { location: 'London' },
      });
      expect(result.finishReason).toBe('tool_calls');
    });

    it('should test convertResponse with empty content', () => {
      provider.configure({ apiKey: 'test-key' });
      const response = {
        usage: {
          tokens: {
            inputTokens: 5,
            outputTokens: 0,
          },
        },
        finishReason: 'COMPLETE',
      };

      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertResponse(
        response
      );

      expect(result.content).toBe('');
      expect(result.usage.totalTokens).toBe(5);
    });

    it('should test convertTools with empty inputSchema', () => {
      provider.configure({ apiKey: 'test-key' });
      const tools: Tool[] = [
        {
          name: 'simple_tool',
          description: 'A tool without schema',
          inputSchema: {
            type: 'object' as const,
            properties: {},
            required: [],
          },
        },
      ];

      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertTools(tools);

      expect(result).toHaveLength(1);
      expect(result[0].function.parameters).toEqual({
        type: 'object',
        properties: {},
        required: [],
      });
    });

    it('should test convertMessages with empty message array', () => {
      provider.configure({ apiKey: 'test-key' });
      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertMessages([]);

      expect(result).toHaveLength(0);
    });

    it('should test convertMessages with content parts containing non-text', () => {
      provider.configure({ apiKey: 'test-key' });
      const messages: LLMMessage[] = [
        {
          role: 'user' as const,
          content: [
            { type: 'text' as const, text: 'Hello' },
            {
              type: 'image' as const,
              source: { type: 'url' as const, data: 'http://example.com/image.jpg' },
            },
          ],
        },
      ];

      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertMessages(
        messages
      );

      expect(result).toHaveLength(1);
      // Should only extract text parts
      expect(result[0].content).toBe('Hello');
    });

    it('should test convertResponse with multiple text content blocks', () => {
      provider.configure({ apiKey: 'test-key' });
      const response = {
        message: {
          content: [
            { type: 'text', text: 'First part. ' },
            { type: 'text', text: 'Second part.' },
          ],
        },
        usage: {
          tokens: {
            inputTokens: 10,
            outputTokens: 5,
          },
        },
        finishReason: 'COMPLETE',
      };

      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertResponse(
        response
      );

      expect(result.content).toBe('First part. Second part.');
    });

    it('should test convertResponse with missing usage info', () => {
      provider.configure({ apiKey: 'test-key' });
      const response = {
        message: {
          content: [{ type: 'text', text: 'Hello' }],
        },
        finishReason: 'COMPLETE',
      };

      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertResponse(
        response
      );

      expect(result.usage.inputTokens).toBe(0);
      expect(result.usage.outputTokens).toBe(0);
      expect(result.usage.totalTokens).toBe(0);
    });

    it('should test convertResponse with no finishReason', () => {
      provider.configure({ apiKey: 'test-key' });
      const response = {
        message: {
          content: [{ type: 'text', text: 'Text' }],
        },
        usage: {
          tokens: {
            inputTokens: 5,
            outputTokens: 3,
          },
        },
      };

      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertResponse(
        response
      );

      expect(result.finishReason).toBe('stop'); // Default
    });

    it('should test convertResponse with tool call without arguments', () => {
      provider.configure({ apiKey: 'test-key' });
      const response = {
        message: {
          content: [],
          toolCalls: [
            {
              id: 'tool_456',
              function: {
                name: 'no_args_tool',
              },
            },
          ],
        },
        usage: {
          tokens: {
            inputTokens: 10,
            outputTokens: 5,
          },
        },
        finishReason: 'TOOL_CALL',
      };

      const result = (provider as unknown as CohereProviderWithPrivateMethods).convertResponse(
        response
      );

      expect(result.toolCalls).toBeDefined();
      expect(result.toolCalls).toHaveLength(1);
      expect(result.toolCalls?.[0].input).toEqual({});
    });
  });

  describe('Mocked API Tests', () => {
    interface CohereProviderWithClient {
      client: {
        chat: (params: unknown) => Promise<unknown>;
        chatStream: (params: unknown) => Promise<AsyncIterable<unknown>>;
        embed: (params: unknown) => Promise<unknown>;
        rerank: (params: unknown) => Promise<unknown>;
      };
    }

    it('should test sendMessage with mocked client', async () => {
      provider.configure({ apiKey: 'mock-key' });

      const mockResponse = {
        message: {
          content: [{ type: 'text', text: 'Mocked response' }],
        },
        usage: {
          tokens: {
            inputTokens: 10,
            outputTokens: 5,
          },
        },
        finishReason: 'COMPLETE',
      };

      (provider as unknown as CohereProviderWithClient).client = {
        chat: vi.fn().mockResolvedValue(mockResponse),
        chatStream: vi.fn(),
        embed: vi.fn(),
        rerank: vi.fn(),
      };

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBe('Mocked response');
      expect(response.usage.inputTokens).toBe(10);
      expect(response.usage.outputTokens).toBe(5);
    });

    it('should test sendMessage with tools', async () => {
      provider.configure({ apiKey: 'mock-key' });

      const mockResponse = {
        message: {
          content: [],
          toolCalls: [
            {
              id: 'call_123',
              function: {
                name: 'test_tool',
                arguments: '{"param":"value"}',
              },
            },
          ],
        },
        usage: {
          tokens: {
            inputTokens: 15,
            outputTokens: 8,
          },
        },
        finishReason: 'TOOL_CALL',
      };

      (provider as unknown as CohereProviderWithClient).client = {
        chat: vi.fn().mockResolvedValue(mockResponse),
        chatStream: vi.fn(),
        embed: vi.fn(),
        rerank: vi.fn(),
      };

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Use tool' }],
        tools: [
          {
            name: 'test_tool',
            description: 'Test',
            inputSchema: { type: 'object', properties: {}, required: [] },
          },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response.toolCalls).toBeDefined();
      expect(response.toolCalls).toHaveLength(1);
      expect(response.finishReason).toBe('tool_calls');
    });

    it('should test sendMessageStream with mocked client', async () => {
      provider.configure({ apiKey: 'mock-key' });

      const mockStream = {
        async *[Symbol.asyncIterator](): AsyncIterableIterator<unknown> {
          yield {
            type: 'content-delta',
            delta: { message: { content: { text: 'Part 1 ' } } },
          };
          yield {
            type: 'content-delta',
            delta: { message: { content: { text: 'Part 2' } } },
          };
          yield {
            type: 'message-end',
            delta: {
              usage: { tokens: { inputTokens: 10, outputTokens: 5 } },
              finishReason: 'COMPLETE',
            },
          };
        },
      };

      (provider as unknown as CohereProviderWithClient).client = {
        chat: vi.fn(),
        chatStream: vi.fn().mockResolvedValue(mockStream),
        embed: vi.fn(),
        rerank: vi.fn(),
      };

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test stream' }],
      };

      const chunks: string[] = [];
      let foundDone = false;

      for await (const chunk of provider.sendMessageStream(request)) {
        if (chunk.type === 'content' && chunk.content) {
          chunks.push(chunk.content);
        }
        if (chunk.type === 'done') {
          foundDone = true;
          expect(chunk.usage).toBeDefined();
        }
      }

      expect(chunks.length).toBeGreaterThan(0);
      expect(foundDone).toBe(true);
    });

    it('should test createEmbeddings with mocked client', async () => {
      provider.configure({ apiKey: 'mock-key' });

      const mockResponse = {
        embeddings: {
          float: [
            [0.1, 0.2, 0.3],
            [0.4, 0.5, 0.6],
          ],
        },
        meta: {
          billedUnits: {
            inputTokens: 10,
          },
        },
      };

      (provider as unknown as CohereProviderWithClient).client = {
        chat: vi.fn(),
        chatStream: vi.fn(),
        embed: vi.fn().mockResolvedValue(mockResponse),
        rerank: vi.fn(),
      };

      const result = await provider.createEmbeddings(['Text 1', 'Text 2']);

      expect(result.embeddings).toBeDefined();
      expect(result.embeddings.length).toBe(2);
      expect(result.embeddings[0]).toEqual([0.1, 0.2, 0.3]);
      expect(result.usage.totalTokens).toBe(10);
    });

    it('should test rerank with mocked client', async () => {
      provider.configure({ apiKey: 'mock-key' });

      const mockResponse = {
        results: [
          { index: 0, relevanceScore: 0.95 },
          { index: 2, relevanceScore: 0.75 },
          { index: 1, relevanceScore: 0.5 },
        ],
        meta: {
          billedUnits: {
            searchUnits: 3,
          },
        },
      };

      (provider as unknown as CohereProviderWithClient).client = {
        chat: vi.fn(),
        chatStream: vi.fn(),
        embed: vi.fn(),
        rerank: vi.fn().mockResolvedValue(mockResponse),
      };

      const result = await provider.rerank('query', ['Doc 1', 'Doc 2', 'Doc 3']);

      expect(result.results).toBeDefined();
      expect(result.results.length).toBe(3);
      expect(result.results[0].index).toBe(0);
      expect(result.results[0].relevanceScore).toBe(0.95);
      expect(result.usage.totalTokens).toBe(3);
    });

    it('should test rerank with returnDocuments', async () => {
      provider.configure({ apiKey: 'mock-key' });

      const mockResponse = {
        results: [
          { index: 0, relevanceScore: 0.95 },
          { index: 1, relevanceScore: 0.5 },
        ],
        meta: {
          billedUnits: {
            searchUnits: 2,
          },
        },
      };

      (provider as unknown as CohereProviderWithClient).client = {
        chat: vi.fn(),
        chatStream: vi.fn(),
        embed: vi.fn(),
        rerank: vi.fn().mockResolvedValue(mockResponse),
      };

      const docs = ['First document', 'Second document'];
      const result = await provider.rerank('query', docs, { returnDocuments: true });

      expect(result.results[0].document).toBe('First document');
      expect(result.results[1].document).toBe('Second document');
    });

    it('should test sendMessage error handling', async () => {
      provider.configure({ apiKey: 'mock-key' });

      (provider as unknown as CohereProviderWithClient).client = {
        chat: vi.fn().mockRejectedValue(new Error('API Error')),
        chatStream: vi.fn(),
        embed: vi.fn(),
        rerank: vi.fn(),
      };

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      await expect(provider.sendMessage(request)).rejects.toThrow();
    });

    it('should test sendMessageStream error handling', async () => {
      provider.configure({ apiKey: 'mock-key' });

      (provider as unknown as CohereProviderWithClient).client = {
        chat: vi.fn(),
        chatStream: vi.fn().mockRejectedValue(new Error('Stream Error')),
        embed: vi.fn(),
        rerank: vi.fn(),
      };

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      await expect(async () => {
        for await (const _ of provider.sendMessageStream(request)) {
          // Should throw before iteration
        }
      }).rejects.toThrow();
    });

    it('should test createEmbeddings error handling', async () => {
      provider.configure({ apiKey: 'mock-key' });

      (provider as unknown as CohereProviderWithClient).client = {
        chat: vi.fn(),
        chatStream: vi.fn(),
        embed: vi.fn().mockRejectedValue(new Error('Embed Error')),
        rerank: vi.fn(),
      };

      await expect(provider.createEmbeddings('Test')).rejects.toThrow();
    });

    it('should test rerank error handling', async () => {
      provider.configure({ apiKey: 'mock-key' });

      (provider as unknown as CohereProviderWithClient).client = {
        chat: vi.fn(),
        chatStream: vi.fn(),
        embed: vi.fn(),
        rerank: vi.fn().mockRejectedValue(new Error('Rerank Error')),
      };

      await expect(provider.rerank('query', ['doc'])).rejects.toThrow();
    });
  });
});
