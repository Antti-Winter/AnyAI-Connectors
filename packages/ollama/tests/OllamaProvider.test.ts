/**
 * OllamaProvider Integration Tests
 * Tests the Ollama provider implementation
 *
 * NOTE: These tests require Ollama running locally on http://localhost:11434
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { OllamaProvider } from '../src/OllamaProvider.js';
import type { LLMRequest } from '@anyai/core';
import { AIProviderError } from '@anyai/core';

describe('Index exports', () => {
  it('should export OllamaProvider', async () => {
    const module = await import('../src/index.js');
    expect(module.OllamaProvider).toBeDefined();
    expect(typeof module.OllamaProvider).toBe('function');
  });
});

describe('OllamaProvider', () => {
  let provider: OllamaProvider;
  const ollamaRunning = process.env.OLLAMA_RUNNING === 'true';

  beforeEach(() => {
    provider = new OllamaProvider();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Ollama');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support text and image modalities', () => {
      expect(provider.supportedModalities).toEqual(['text', 'image']);
    });

    it('should support streaming', () => {
      expect(provider.supportsStreaming).toBe(true);
    });

    it('should support tool use', () => {
      expect(provider.supportsToolUse).toBe(true);
    });
  });

  describe('Configuration', () => {
    it('should validate config without model (model is optional)', () => {
      const config = {};
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should validate config with valid model', () => {
      const config = { model: 'llama3.1' };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should reject config with empty model string', () => {
      const config = { model: '' };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should configure provider with valid config', () => {
      expect(() => {
        provider.configure({
          model: 'llama3.1',
          maxTokens: 1024,
          temperature: 0.7,
        });
      }).not.toThrow();
    });

    it('should configure provider with custom baseURL', () => {
      expect(() => {
        provider.configure({
          baseURL: 'http://custom-host:11434',
          model: 'llama3.1',
        });
      }).not.toThrow();
    });

    it('should throw error when configuring with invalid config', () => {
      expect(() => {
        provider.configure({ model: '' });
      }).toThrow();
    });
  });

  describe('sendMessage', () => {
    beforeEach(() => {
      if (!ollamaRunning) {
        console.warn('Skipping test: Ollama not running');
        return;
      }
      provider.configure({
        model: 'llama3.1',
        maxTokens: 100,
      });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new OllamaProvider();
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      await expect(unconfiguredProvider.sendMessage(request)).rejects.toThrow();
    });

    it('should send simple text message and receive response', async () => {
      if (!ollamaRunning) return;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Say "test" and nothing else.' }],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
      expect(response.usage).toBeDefined();
      expect(response.usage.inputTokens).toBeGreaterThan(0);
      expect(response.usage.outputTokens).toBeGreaterThan(0);
      expect(response.model).toBe('llama3.1');
      expect(response.finishReason).toBe('stop');
    });

    it('should handle system messages correctly', async () => {
      if (!ollamaRunning) return;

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
      if (!ollamaRunning) return;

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
      if (!ollamaRunning) return;
      provider.configure({
        model: 'llama3.1',
        maxTokens: 50,
      });
    });

    it('should stream response chunks', async () => {
      if (!ollamaRunning) return;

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
      if (!ollamaRunning) return;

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
    beforeEach(() => {
      if (!ollamaRunning) return;
      provider.configure({});
    });

    it('should return array of available models', async () => {
      if (!ollamaRunning) return;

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
  });

  describe('healthCheck', () => {
    it('should return false if not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true if configured and Ollama is running', async () => {
      if (!ollamaRunning) return;

      provider.configure({});
      const result = await provider.healthCheck();

      expect(result).toBe(true);
    });
  });

  describe('createEmbeddings', () => {
    beforeEach(() => {
      if (!ollamaRunning) return;
      provider.configure({});
    });

    it('should create embedding for single text', async () => {
      if (!ollamaRunning) return;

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
      if (!ollamaRunning) return;

      const texts = ['Hello world', 'Goodbye world', 'Another sentence'];
      const result = await provider.createEmbeddings(texts);

      expect(result.embeddings.length).toBe(3);
      expect(result.embeddings[0].length).toBe(result.embeddings[1].length);
    });

    it('should support different embedding models', async () => {
      if (!ollamaRunning) return;

      const result = await provider.createEmbeddings('Test text', {
        model: 'nomic-embed-text',
      });

      expect(result.embeddings).toBeDefined();
      expect(result.embeddings.length).toBe(1);
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new OllamaProvider();
      await expect(unconfiguredProvider.createEmbeddings('test')).rejects.toThrow();
    });
  });

  describe('Model Management', () => {
    beforeEach(() => {
      if (!ollamaRunning) return;
      provider.configure({});
    });

    it('should pull a model', async () => {
      if (!ollamaRunning) return;

      // Note: This test requires a small model. Skip in CI/CD
      if (process.env.CI === 'true') return;

      await expect(provider.pullModel('qwen2.5:0.5b')).resolves.not.toThrow();
    });

    it('should delete a model', async () => {
      if (!ollamaRunning) return;

      // Note: This test modifies local models. Skip in CI/CD
      if (process.env.CI === 'true') return;

      // Assuming qwen2.5:0.5b was pulled above
      await expect(provider.deleteModel('qwen2.5:0.5b')).resolves.not.toThrow();
    });
  });

  describe('Tool Use', () => {
    beforeEach(() => {
      if (!ollamaRunning) return;
      provider.configure({
        model: 'llama3.1',
        maxTokens: 200,
      });
    });

    it('should handle tool calls', async () => {
      if (!ollamaRunning) return;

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
    interface OllamaProviderWithPrivateMethods {
      buildOptions(): Record<string, unknown>;
      convertMessages(messages: import('@anyai/core').LLMMessage[]): Array<{
        role: 'system' | 'user' | 'assistant';
        content: string;
        images?: string[];
      }>;
      convertTools(tools: import('@anyai/core').Tool[]): Array<{
        type: 'function';
        function: {
          name: string;
          description: string;
          parameters: Record<string, unknown>;
        };
      }>;
      convertResponse(response: unknown): import('@anyai/core').LLMResponse;
      extractContextWindow(details?: { parameter_size?: string; [key: string]: unknown }): number;
      extractModalities(modelName: string): string[];
      formatSize(bytes: number): string;
      handleError(error: Error | AIProviderError): AIProviderError;
      ensureConfigured(): void;
    }

    it('should test buildOptions with all parameters', () => {
      provider.configure({
        model: 'llama3.1',
        maxTokens: 100,
        temperature: 0.8,
        topP: 0.9,
        topK: 40,
        stopSequences: ['STOP', 'END'],
      });

      const options = (provider as unknown as OllamaProviderWithPrivateMethods).buildOptions();

      expect(options.num_predict).toBe(100);
      expect(options.temperature).toBe(0.8);
      expect(options.top_p).toBe(0.9);
      expect(options.top_k).toBe(40);
      expect(options.stop).toEqual(['STOP', 'END']);
    });

    it('should test buildOptions with minimal parameters', () => {
      provider.configure({ model: 'llama3.1' });

      const options = (provider as unknown as OllamaProviderWithPrivateMethods).buildOptions();

      expect(options.num_predict).toBeUndefined();
      expect(options.temperature).toBeUndefined();
    });

    it('should test convertMessages with text content', () => {
      provider.configure({ model: 'llama3.1' });
      const messages: LLMMessage[] = [
        { role: 'system' as const, content: 'You are helpful.' },
        { role: 'user' as const, content: 'Hello' },
        { role: 'assistant' as const, content: 'Hi!' },
      ];

      const result = (provider as unknown as OllamaProviderWithPrivateMethods).convertMessages(
        messages
      );

      expect(result).toHaveLength(3);
      expect(result[0]).toEqual({ role: 'system', content: 'You are helpful.' });
      expect(result[1]).toEqual({ role: 'user', content: 'Hello' });
      expect(result[2]).toEqual({ role: 'assistant', content: 'Hi!' });
    });

    it('should test convertMessages with multimodal content (text + images)', () => {
      provider.configure({ model: 'llama3.1' });
      const messages: LLMMessage[] = [
        {
          role: 'user' as const,
          content: [
            { type: 'text' as const, text: 'Describe this image' },
            {
              type: 'image' as const,
              source: { type: 'base64' as const, data: 'base64imagedata', mimeType: 'image/png' },
            },
          ],
        },
      ];

      const result = (provider as unknown as OllamaProviderWithPrivateMethods).convertMessages(
        messages
      );

      expect(result).toHaveLength(1);
      expect(result[0].content).toBe('Describe this image');
      expect(result[0].images).toBeDefined();
      expect(result[0].images).toEqual(['base64imagedata']);
    });

    it('should test convertMessages ignores URL images (only base64)', () => {
      provider.configure({ model: 'llama3.1' });
      const messages: LLMMessage[] = [
        {
          role: 'user' as const,
          content: [
            { type: 'text' as const, text: 'Text' },
            {
              type: 'image' as const,
              source: { type: 'url' as const, data: 'http://example.com/image.jpg' },
            },
          ],
        },
      ];

      const result = (provider as unknown as OllamaProviderWithPrivateMethods).convertMessages(
        messages
      );

      expect(result[0].images).toBeUndefined();
    });

    it('should test convertTools', () => {
      provider.configure({ model: 'llama3.1' });
      const tools: Tool[] = [
        {
          name: 'get_weather',
          description: 'Get weather',
          inputSchema: {
            type: 'object' as const,
            properties: { location: { type: 'string' } },
            required: ['location'],
          },
        },
      ];

      const result = (provider as unknown as OllamaProviderWithPrivateMethods).convertTools(tools);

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

    it('should test extractContextWindow for 405B model', () => {
      provider.configure({ model: 'llama3.1' });
      const context = (
        provider as unknown as OllamaProviderWithPrivateMethods
      ).extractContextWindow({
        parameter_size: '405B',
      });
      expect(context).toBe(128000);
    });

    it('should test extractContextWindow for 70B model', () => {
      provider.configure({ model: 'llama3.1' });
      const context = (
        provider as unknown as OllamaProviderWithPrivateMethods
      ).extractContextWindow({
        parameter_size: '70B',
      });
      expect(context).toBe(128000);
    });

    it('should test extractContextWindow for 8B model', () => {
      provider.configure({ model: 'llama3.1' });
      const context = (
        provider as unknown as OllamaProviderWithPrivateMethods
      ).extractContextWindow({
        parameter_size: '8B',
      });
      expect(context).toBe(128000);
    });

    it('should test extractContextWindow for 7B model', () => {
      provider.configure({ model: 'llama3.1' });
      const context = (
        provider as unknown as OllamaProviderWithPrivateMethods
      ).extractContextWindow({
        parameter_size: '7B',
      });
      expect(context).toBe(32000);
    });

    it('should test extractContextWindow defaults to 128K', () => {
      provider.configure({ model: 'llama3.1' });
      const context = (
        provider as unknown as OllamaProviderWithPrivateMethods
      ).extractContextWindow();
      expect(context).toBe(128000);
    });

    it('should test extractModalities for vision models (llava)', () => {
      provider.configure({ model: 'llama3.1' });
      const modalities = (
        provider as unknown as OllamaProviderWithPrivateMethods
      ).extractModalities('llava');
      expect(modalities).toEqual(['text', 'image']);
    });

    it('should test extractModalities for vision models (bakllava)', () => {
      provider.configure({ model: 'llama3.1' });
      const modalities = (
        provider as unknown as OllamaProviderWithPrivateMethods
      ).extractModalities('bakllava');
      expect(modalities).toEqual(['text', 'image']);
    });

    it('should test extractModalities for vision models (llama3.2-vision)', () => {
      provider.configure({ model: 'llama3.1' });
      const modalities = (
        provider as unknown as OllamaProviderWithPrivateMethods
      ).extractModalities('llama3.2-vision');
      expect(modalities).toEqual(['text', 'image']);
    });

    it('should test extractModalities for text-only models', () => {
      provider.configure({ model: 'llama3.1' });
      const modalities = (
        provider as unknown as OllamaProviderWithPrivateMethods
      ).extractModalities('llama3.1');
      expect(modalities).toEqual(['text']);
    });

    it('should test formatSize for GB', () => {
      provider.configure({ model: 'llama3.1' });
      const size = (provider as unknown as OllamaProviderWithPrivateMethods).formatSize(
        5 * 1024 ** 3
      );
      expect(size).toBe('5.0 GB');
    });

    it('should test formatSize for MB', () => {
      provider.configure({ model: 'llama3.1' });
      const size = (provider as unknown as OllamaProviderWithPrivateMethods).formatSize(
        500 * 1024 ** 2
      );
      expect(size).toBe('500 MB');
    });

    it('should test handleError with generic Error', () => {
      provider.configure({ model: 'llama3.1' });
      const error = new Error('Some API error');
      const result = (provider as unknown as OllamaProviderWithPrivateMethods).handleError(error);

      expect(result.message).toBe('Some API error');
      expect(result.code).toBe('API_ERROR');
    });

    it('should test handleError with AIProviderError passthrough', () => {
      provider.configure({ model: 'llama3.1' });
      const error = new AIProviderError('Custom error', 'CUSTOM_CODE', undefined, 'Ollama');
      const result = (provider as unknown as OllamaProviderWithPrivateMethods).handleError(error);

      expect(result).toBe(error);
      expect(result.message).toBe('Custom error');
      expect(result.code).toBe('CUSTOM_CODE');
    });

    it('should test ensureConfigured throws when not configured', () => {
      expect(() => {
        (provider as unknown as OllamaProviderWithPrivateMethods).ensureConfigured();
      }).toThrow('Provider not configured');
    });

    it('should test ensureConfigured does not throw when configured', () => {
      provider.configure({ model: 'llama3.1' });
      expect(() => {
        (provider as unknown as OllamaProviderWithPrivateMethods).ensureConfigured();
      }).not.toThrow();
    });

    it('should test convertResponse with text content', () => {
      provider.configure({ model: 'llama3.1' });
      const response = {
        message: {
          content: 'Hello world',
        },
        prompt_eval_count: 10,
        eval_count: 5,
        done_reason: 'stop',
      };

      const result = (provider as unknown as OllamaProviderWithPrivateMethods).convertResponse(
        response
      );

      expect(result.content).toBe('Hello world');
      expect(result.usage.inputTokens).toBe(10);
      expect(result.usage.outputTokens).toBe(5);
      expect(result.usage.totalTokens).toBe(15);
      expect(result.finishReason).toBe('stop');
    });

    it('should test convertResponse with tool calls', () => {
      provider.configure({ model: 'llama3.1' });
      const response = {
        message: {
          content: '',
          tool_calls: [
            {
              function: {
                name: 'get_weather',
                arguments: '{"location":"London"}',
              },
            },
          ],
        },
        prompt_eval_count: 20,
        eval_count: 10,
        done_reason: 'tool_calls',
      };

      const result = (provider as unknown as OllamaProviderWithPrivateMethods).convertResponse(
        response
      );

      expect(result.toolCalls).toBeDefined();
      expect(result.toolCalls).toHaveLength(1);
      expect(result.toolCalls?.[0].name).toBe('get_weather');
      expect(result.toolCalls?.[0].input).toEqual({ location: 'London' });
      expect(result.finishReason).toBe('tool_calls');
    });

    it('should test convertResponse with length finish reason', () => {
      provider.configure({ model: 'llama3.1' });
      const response = {
        message: {
          content: 'Response',
        },
        prompt_eval_count: 5,
        eval_count: 100,
        done_reason: 'length',
      };

      const result = (provider as unknown as OllamaProviderWithPrivateMethods).convertResponse(
        response
      );

      expect(result.finishReason).toBe('length');
    });

    it('should test convertResponse with missing usage info', () => {
      provider.configure({ model: 'llama3.1' });
      const response = {
        message: {
          content: 'Hello',
        },
      };

      const result = (provider as unknown as OllamaProviderWithPrivateMethods).convertResponse(
        response
      );

      expect(result.usage.inputTokens).toBe(0);
      expect(result.usage.outputTokens).toBe(0);
      expect(result.usage.totalTokens).toBe(0);
    });

    it('should test convertResponse with tool call object arguments', () => {
      provider.configure({ model: 'llama3.1' });
      const response = {
        message: {
          content: '',
          tool_calls: [
            {
              function: {
                name: 'test_tool',
                arguments: { param: 'value' },
              },
            },
          ],
        },
        prompt_eval_count: 10,
        eval_count: 5,
      };

      const result = (provider as unknown as OllamaProviderWithPrivateMethods).convertResponse(
        response
      );

      expect(result.toolCalls).toBeDefined();
      expect(result.toolCalls?.[0].input).toEqual({ param: 'value' });
    });

    it('should test convertMessages with empty message array', () => {
      provider.configure({ model: 'llama3.1' });
      const result = (provider as unknown as OllamaProviderWithPrivateMethods).convertMessages([]);

      expect(result).toHaveLength(0);
    });

    it('should test convertMessages with multiple text parts', () => {
      provider.configure({ model: 'llama3.1' });
      const messages: LLMMessage[] = [
        {
          role: 'user' as const,
          content: [
            { type: 'text' as const, text: 'First part' },
            { type: 'text' as const, text: 'Second part' },
          ],
        },
      ];

      const result = (provider as unknown as OllamaProviderWithPrivateMethods).convertMessages(
        messages
      );

      expect(result).toHaveLength(1);
      expect(result[0].content).toBe('First part\nSecond part');
    });

    it('should test convertTools with empty inputSchema', () => {
      provider.configure({ model: 'llama3.1' });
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

      const result = (provider as unknown as OllamaProviderWithPrivateMethods).convertTools(tools);

      expect(result).toHaveLength(1);
      expect(result[0].function.parameters).toEqual({
        type: 'object',
        properties: {},
        required: [],
      });
    });
  });

  describe('Mocked API Tests', () => {
    interface OllamaProviderWithClient {
      client: {
        chat: (params: unknown) => Promise<unknown>;
        list: () => Promise<unknown>;
        embeddings: (params: unknown) => Promise<unknown>;
        pull: (params: unknown) => Promise<AsyncIterable<unknown>>;
        delete: (params: unknown) => Promise<void>;
      };
    }

    it('should test sendMessage with mocked client', async () => {
      provider.configure({ model: 'llama3.1' });

      const mockResponse = {
        message: {
          content: 'Mocked response',
        },
        prompt_eval_count: 10,
        eval_count: 5,
        done_reason: 'stop',
      };

      (provider as unknown as OllamaProviderWithClient).client = {
        chat: vi.fn().mockResolvedValue(mockResponse),
        list: vi.fn(),
        embeddings: vi.fn(),
        pull: vi.fn(),
        delete: vi.fn(),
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
      provider.configure({ model: 'llama3.1' });

      const mockResponse = {
        message: {
          content: '',
          tool_calls: [
            {
              function: {
                name: 'test_tool',
                arguments: '{"param":"value"}',
              },
            },
          ],
        },
        prompt_eval_count: 15,
        eval_count: 8,
      };

      (provider as unknown as OllamaProviderWithClient).client = {
        chat: vi.fn().mockResolvedValue(mockResponse),
        list: vi.fn(),
        embeddings: vi.fn(),
        pull: vi.fn(),
        delete: vi.fn(),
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
      expect(response.toolCalls?.[0].name).toBe('test_tool');
    });

    it('should test sendMessageStream with mocked client', async () => {
      provider.configure({ model: 'llama3.1' });

      const mockStream = {
        async *[Symbol.asyncIterator](): AsyncIterableIterator<unknown> {
          yield {
            message: { content: 'Part 1 ' },
            done: false,
          };
          yield {
            message: { content: 'Part 2' },
            done: false,
          };
          yield {
            message: { content: '' },
            done: true,
            prompt_eval_count: 10,
            eval_count: 5,
            done_reason: 'stop',
          };
        },
      };

      (provider as unknown as OllamaProviderWithClient).client = {
        chat: vi.fn().mockResolvedValue(mockStream),
        list: vi.fn(),
        embeddings: vi.fn(),
        pull: vi.fn(),
        delete: vi.fn(),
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

    it('should test listModels with mocked client', async () => {
      provider.configure({});

      const mockResponse = {
        models: [
          {
            name: 'llama3.1',
            size: 5 * 1024 ** 3,
            details: {
              family: 'llama',
              parameter_size: '8B',
            },
          },
          {
            name: 'deepseek-r1',
            size: 14 * 1024 ** 3,
            details: {
              family: 'deepseek',
              parameter_size: '7B',
            },
          },
        ],
      };

      (provider as unknown as OllamaProviderWithClient).client = {
        chat: vi.fn(),
        list: vi.fn().mockResolvedValue(mockResponse),
        embeddings: vi.fn(),
        pull: vi.fn(),
        delete: vi.fn(),
      };

      const models = await provider.listModels();

      expect(models).toBeDefined();
      expect(models.length).toBe(2);
      expect(models[0].id).toBe('llama3.1');
      expect(models[1].id).toBe('deepseek-r1');
    });

    it('should test createEmbeddings with mocked client', async () => {
      provider.configure({});

      const mockResponse = {
        embedding: [0.1, 0.2, 0.3],
      };

      (provider as unknown as OllamaProviderWithClient).client = {
        chat: vi.fn(),
        list: vi.fn(),
        embeddings: vi.fn().mockResolvedValue(mockResponse),
        pull: vi.fn(),
        delete: vi.fn(),
      };

      const result = await provider.createEmbeddings('Test text');

      expect(result.embeddings).toBeDefined();
      expect(result.embeddings.length).toBe(1);
      expect(result.embeddings[0]).toEqual([0.1, 0.2, 0.3]);
    });

    it('should test sendMessage error handling', async () => {
      provider.configure({ model: 'llama3.1' });

      (provider as unknown as OllamaProviderWithClient).client = {
        chat: vi.fn().mockRejectedValue(new Error('API Error')),
        list: vi.fn(),
        embeddings: vi.fn(),
        pull: vi.fn(),
        delete: vi.fn(),
      };

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      await expect(provider.sendMessage(request)).rejects.toThrow();
    });

    it('should test sendMessageStream error handling', async () => {
      provider.configure({ model: 'llama3.1' });

      (provider as unknown as OllamaProviderWithClient).client = {
        chat: vi.fn().mockRejectedValue(new Error('Stream Error')),
        list: vi.fn(),
        embeddings: vi.fn(),
        pull: vi.fn(),
        delete: vi.fn(),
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
      provider.configure({});

      (provider as unknown as OllamaProviderWithClient).client = {
        chat: vi.fn(),
        list: vi.fn(),
        embeddings: vi.fn().mockRejectedValue(new Error('Embed Error')),
        pull: vi.fn(),
        delete: vi.fn(),
      };

      await expect(provider.createEmbeddings('Test')).rejects.toThrow();
    });

    it('should test listModels error handling', async () => {
      provider.configure({});

      (provider as unknown as OllamaProviderWithClient).client = {
        chat: vi.fn(),
        list: vi.fn().mockRejectedValue(new Error('List Error')),
        embeddings: vi.fn(),
        pull: vi.fn(),
        delete: vi.fn(),
      };

      await expect(provider.listModels()).rejects.toThrow();
    });
  });
});
