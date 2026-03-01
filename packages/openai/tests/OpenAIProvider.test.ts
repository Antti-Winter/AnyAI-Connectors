/**
 * OpenAIProvider Integration Tests
 * Tests the OpenAI provider implementation
 *
 * NOTE: These tests require a valid OPENAI_API_KEY environment variable
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { OpenAIProvider } from '../src/OpenAIProvider.js';
import type { LLMRequest, LLMMessage, ContentPart, Tool, LLMStreamChunk } from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Type definitions for testing private methods
 */
interface OpenAIProviderWithPrivateMethods {
  convertMessages(messages: LLMMessage[]): Array<{
    role: string;
    content: string | Array<{ type: string; text?: string; image_url?: { url: string } }>;
  }>;
  convertContentParts(
    parts: ContentPart[]
  ): Array<{ type: string; text?: string; image_url?: { url: string } }>;
  convertTools(tools: Tool[]): Array<{
    type: string;
    function: { name: string; description: string; parameters: Record<string, unknown> };
  }>;
  convertResponse(response: unknown): {
    content: string;
    usage: { inputTokens: number; outputTokens: number; totalTokens: number };
    model: string;
    finishReason: string;
    toolCalls?: Array<{ id: string; name: string; input: Record<string, unknown> }>;
  };
  convertFinishReason(
    reason: string | null | undefined
  ): 'stop' | 'length' | 'content_filter' | 'tool_calls';
  handleError(error: Error | AIProviderError): AIProviderError;
  ensureConfigured(): void;
  client: {
    chat: {
      completions: {
        create: (params: unknown) => unknown;
      };
    };
    embeddings?: {
      create: (params: unknown) => unknown;
    };
  };
}

describe('Index exports', () => {
  it('should export OpenAIProvider', async () => {
    const module = await import('../src/index.js');
    expect(module.OpenAIProvider).toBeDefined();
    expect(typeof module.OpenAIProvider).toBe('function');
  });

  it('should export OpenAIProviderConfig type', async () => {
    const module = await import('../src/index.js');
    // Type exports can't be checked at runtime, but we verify the module loads
    expect(module).toBeDefined();
  });
});

describe('OpenAIProvider', () => {
  let provider: OpenAIProvider;
  const apiKey = process.env.OPENAI_API_KEY;

  beforeEach(() => {
    provider = new OpenAIProvider();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('OpenAI');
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
    it('should validate config with valid API key', () => {
      const config = { apiKey: 'sk-test-key' };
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
        console.warn('Skipping test: OPENAI_API_KEY not set');
        return;
      }

      expect(() => {
        provider.configure({
          apiKey,
          model: 'gpt-4o-mini',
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
        console.warn('Skipping test: OPENAI_API_KEY not set');
        return;
      }
      provider.configure({
        apiKey,
        model: 'gpt-4o-mini',
        maxTokens: 100,
      });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new OpenAIProvider();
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
      expect(response.model).toBe('gpt-4o-mini');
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

    it('should handle multimodal content (text + image)', async () => {
      if (!apiKey) return;

      // Use gpt-4o for vision
      provider.configure({
        apiKey,
        model: 'gpt-4o',
        maxTokens: 100,
      });

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: 'What is in this image?' },
              {
                type: 'image',
                source: {
                  type: 'url',
                  data: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Camponotus_flavomarginatus_ant.jpg/300px-Camponotus_flavomarginatus_ant.jpg',
                },
              },
            ],
          },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
      expect(response.content.toLowerCase()).toContain('ant');
    });

    it('should support JSON mode', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content: 'Return a JSON object with a "greeting" field containing "Hello World"',
          },
        ],
        responseFormat: { type: 'json_object' },
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();

      // Should be valid JSON
      const parsed = JSON.parse(response.content);
      expect(parsed).toHaveProperty('greeting');
    });

    it('should support structured outputs', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content: 'Give me information about the color blue',
          },
        ],
        responseFormat: {
          type: 'json_schema',
          json_schema: {
            name: 'color_info',
            strict: true,
            schema: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                hex: { type: 'string' },
                rgb: {
                  type: 'object',
                  properties: {
                    r: { type: 'number' },
                    g: { type: 'number' },
                    b: { type: 'number' },
                  },
                  required: ['r', 'g', 'b'],
                  additionalProperties: false,
                },
              },
              required: ['name', 'hex', 'rgb'],
              additionalProperties: false,
            },
          },
        },
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();

      // Should match schema
      const parsed = JSON.parse(response.content);
      expect(parsed).toHaveProperty('name');
      expect(parsed).toHaveProperty('hex');
      expect(parsed).toHaveProperty('rgb');
      expect(parsed.rgb).toHaveProperty('r');
      expect(parsed.rgb).toHaveProperty('g');
      expect(parsed.rgb).toHaveProperty('b');
    });
  });

  describe('sendMessageStream', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
        model: 'gpt-4o-mini',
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

    it('should include GPT-4o model', async () => {
      const models = await provider.listModels();
      const gpt4o = models.find((m) => m.id === 'gpt-4o');

      expect(gpt4o).toBeDefined();
      expect(gpt4o?.name).toBe('GPT-4o');
      expect(gpt4o?.contextWindow).toBe(128000);
    });

    it('should include GPT-4o-mini model', async () => {
      const models = await provider.listModels();
      const gpt4oMini = models.find((m) => m.id === 'gpt-4o-mini');

      expect(gpt4oMini).toBeDefined();
      expect(gpt4oMini?.name).toBe('GPT-4o Mini');
      expect(gpt4oMini?.contextWindow).toBe(128000);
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

    it('should return true with mock successful API call', async () => {
      provider.configure({ apiKey: 'test-key' });

      (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
        chat: {
          completions: {
            create: vi.fn().mockResolvedValue({
              id: 'test',
              object: 'chat.completion',
              created: 123,
              model: 'gpt-4o-mini',
              choices: [
                {
                  index: 0,
                  message: { role: 'assistant', content: 'OK' },
                  finish_reason: 'stop',
                },
              ],
              usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
            }),
          },
        },
      };

      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });

    it('should return false with mock API error', async () => {
      provider.configure({ apiKey: 'test-key' });

      (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
        chat: {
          completions: {
            create: vi.fn().mockRejectedValue(new Error('API Error')),
          },
        },
      };

      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });
  });

  describe('Function Calling', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
        model: 'gpt-4o-mini',
        maxTokens: 200,
      });
    });

    it('should handle function calls', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content: 'What is the weather in London? Use the get_weather function.',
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
      if (response.toolCalls && response.toolCalls.length > 0) {
        expect(response.toolCalls[0].name).toBe('get_weather');
        expect(response.toolCalls[0].input).toHaveProperty('location');
        expect(response.finishReason).toBe('tool_calls');
      }
    });

    it('should handle parallel function calls', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content:
              'What is the weather in London and Paris? Use the get_weather function for both.',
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
      // OpenAI can call multiple tools in parallel
      if (response.toolCalls && response.toolCalls.length > 1) {
        expect(response.toolCalls.length).toBeGreaterThanOrEqual(2);
        expect(response.finishReason).toBe('tool_calls');
      }
    });
  });

  describe('Unit Tests for Helper Methods', () => {
    describe('convertMessages', () => {
      it('should convert system message', () => {
        provider.configure({ apiKey: 'test-key' });
        const messages = [{ role: 'system' as const, content: 'System prompt' }];
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).convertMessages(
          messages
        );
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({ role: 'system', content: 'System prompt' });
      });

      it('should convert assistant message', () => {
        provider.configure({ apiKey: 'test-key' });
        const messages = [{ role: 'assistant' as const, content: 'Assistant response' }];
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).convertMessages(
          messages
        );
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({ role: 'assistant', content: 'Assistant response' });
      });

      it('should convert user message with string content', () => {
        provider.configure({ apiKey: 'test-key' });
        const messages = [{ role: 'user' as const, content: 'User message' }];
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).convertMessages(
          messages
        );
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({ role: 'user', content: 'User message' });
      });

      it('should convert user message with multimodal content', () => {
        provider.configure({ apiKey: 'test-key' });
        const messages = [
          {
            role: 'user' as const,
            content: [
              { type: 'text' as const, text: 'What is this?' },
              {
                type: 'image' as const,
                source: { type: 'base64' as const, data: 'abc123', mimeType: 'image/jpeg' },
              },
            ],
          },
        ];
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).convertMessages(
          messages
        );
        expect(result).toHaveLength(1);
        expect(Array.isArray(result[0].content)).toBe(true);
      });

      it('should convert empty messages array', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).convertMessages(
          []
        );
        expect(result).toHaveLength(0);
      });

      it('should convert multiple messages of different types', () => {
        provider.configure({ apiKey: 'test-key' });
        const messages = [
          { role: 'system' as const, content: 'System' },
          { role: 'user' as const, content: 'User' },
          { role: 'assistant' as const, content: 'Assistant' },
        ];
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).convertMessages(
          messages
        );
        expect(result).toHaveLength(3);
        expect(result[0].role).toBe('system');
        expect(result[1].role).toBe('user');
        expect(result[2].role).toBe('assistant');
      });

      it('should handle system message with non-string content', () => {
        provider.configure({ apiKey: 'test-key' });
        const messages = [
          { role: 'system' as const, content: [{ type: 'text' as const, text: 'System' }] },
        ];
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).convertMessages(
          messages
        );
        expect(result).toHaveLength(1);
        expect(result[0].role).toBe('system');
        expect(result[0].content).toBe(''); // Non-string content defaults to empty string
      });

      it('should handle assistant message with non-string content', () => {
        provider.configure({ apiKey: 'test-key' });
        const messages = [
          { role: 'assistant' as const, content: [{ type: 'text' as const, text: 'Assistant' }] },
        ];
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).convertMessages(
          messages
        );
        expect(result).toHaveLength(1);
        expect(result[0].role).toBe('assistant');
        expect(result[0].content).toBe(''); // Non-string content defaults to empty string
      });
    });

    describe('convertContentParts', () => {
      it('should convert text content part', () => {
        provider.configure({ apiKey: 'test-key' });
        const parts = [{ type: 'text' as const, text: 'Hello world' }];
        const result = (
          provider as unknown as OpenAIProviderWithPrivateMethods
        ).convertContentParts(parts);
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({ type: 'text', text: 'Hello world' });
      });

      it('should convert base64 image content part', () => {
        provider.configure({ apiKey: 'test-key' });
        const parts = [
          {
            type: 'image' as const,
            source: { type: 'base64' as const, data: 'abc123', mimeType: 'image/png' },
          },
        ];
        const result = (
          provider as unknown as OpenAIProviderWithPrivateMethods
        ).convertContentParts(parts);
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({
          type: 'image_url',
          image_url: { url: 'data:image/png;base64,abc123' },
        });
      });

      it('should convert base64 image without mimeType (defaults to jpeg)', () => {
        provider.configure({ apiKey: 'test-key' });
        const parts = [
          {
            type: 'image' as const,
            source: { type: 'base64' as const, data: 'xyz789' },
          },
        ];
        const result = (
          provider as unknown as OpenAIProviderWithPrivateMethods
        ).convertContentParts(parts);
        expect(result).toHaveLength(1);
        if (result[0] && result[0].image_url) {
          expect(result[0].image_url.url).toContain('data:image/jpeg;base64,xyz789');
        }
      });

      it('should convert URL image content part', () => {
        provider.configure({ apiKey: 'test-key' });
        const parts = [
          {
            type: 'image' as const,
            source: { type: 'url' as const, data: 'https://example.com/image.jpg' },
          },
        ];
        const result = (
          provider as unknown as OpenAIProviderWithPrivateMethods
        ).convertContentParts(parts);
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({
          type: 'image_url',
          image_url: { url: 'https://example.com/image.jpg' },
        });
      });

      it('should convert mixed content parts', () => {
        provider.configure({ apiKey: 'test-key' });
        const parts = [
          { type: 'text' as const, text: 'First text' },
          {
            type: 'image' as const,
            source: { type: 'url' as const, data: 'https://example.com/image.jpg' },
          },
          { type: 'text' as const, text: 'Second text' },
        ];
        const result = (
          provider as unknown as OpenAIProviderWithPrivateMethods
        ).convertContentParts(parts);
        expect(result).toHaveLength(3);
        expect(result[0].type).toBe('text');
        expect(result[1].type).toBe('image_url');
        expect(result[2].type).toBe('text');
      });

      it('should convert empty parts array', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = (
          provider as unknown as OpenAIProviderWithPrivateMethods
        ).convertContentParts([]);
        expect(result).toHaveLength(0);
      });
    });

    describe('convertTools', () => {
      it('should convert single tool', () => {
        provider.configure({ apiKey: 'test-key' });
        const tools: Tool[] = [
          {
            name: 'get_weather',
            description: 'Get weather info',
            inputSchema: {
              type: 'object' as const,
              properties: { location: { type: 'string' } },
              required: ['location'],
            },
          },
        ];
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).convertTools(
          tools
        );
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({
          type: 'function',
          function: {
            name: 'get_weather',
            description: 'Get weather info',
            parameters: {
              type: 'object',
              properties: { location: { type: 'string' } },
              required: ['location'],
            },
          },
        });
      });

      it('should convert multiple tools', () => {
        provider.configure({ apiKey: 'test-key' });
        const tools: Tool[] = [
          {
            name: 'tool1',
            description: 'Tool 1',
            inputSchema: { type: 'object' as const, properties: {}, required: [] },
          },
          {
            name: 'tool2',
            description: 'Tool 2',
            inputSchema: { type: 'object' as const, properties: {}, required: [] },
          },
        ];
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).convertTools(
          tools
        );
        expect(result).toHaveLength(2);
        expect(result[0].function.name).toBe('tool1');
        expect(result[1].function.name).toBe('tool2');
      });

      it('should convert empty tools array', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).convertTools([]);
        expect(result).toHaveLength(0);
      });
    });

    describe('convertResponse', () => {
      it('should convert text response', () => {
        provider.configure({ apiKey: 'test-key' });
        const response = {
          id: 'chatcmpl-123',
          object: 'chat.completion',
          created: 1234567890,
          model: 'gpt-4o-mini',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant',
                content: 'Hello!',
              },
              finish_reason: 'stop',
            },
          ],
          usage: {
            prompt_tokens: 10,
            completion_tokens: 5,
            total_tokens: 15,
          },
        };
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).convertResponse(
          response
        );
        expect(result.content).toBe('Hello!');
        expect(result.usage.inputTokens).toBe(10);
        expect(result.usage.outputTokens).toBe(5);
        expect(result.usage.totalTokens).toBe(15);
        expect(result.finishReason).toBe('stop');
        expect(result.model).toBe('gpt-4o-mini');
        expect(result.toolCalls).toBeUndefined();
      });

      it('should convert response with tool calls', () => {
        provider.configure({ apiKey: 'test-key' });
        const response = {
          id: 'chatcmpl-123',
          object: 'chat.completion',
          created: 1234567890,
          model: 'gpt-4o-mini',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant',
                content: null,
                tool_calls: [
                  {
                    id: 'call_123',
                    type: 'function',
                    function: {
                      name: 'get_weather',
                      arguments: '{"location":"London"}',
                    },
                  },
                ],
              },
              finish_reason: 'tool_calls',
            },
          ],
          usage: {
            prompt_tokens: 20,
            completion_tokens: 10,
            total_tokens: 30,
          },
        };
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).convertResponse(
          response
        );
        expect(result.content).toBe('');
        expect(result.toolCalls).toHaveLength(1);
        expect(result.toolCalls![0]).toEqual({
          id: 'call_123',
          name: 'get_weather',
          input: { location: 'London' },
        });
        expect(result.finishReason).toBe('tool_calls');
      });

      it('should convert response with multiple tool calls', () => {
        provider.configure({ apiKey: 'test-key' });
        const response = {
          id: 'chatcmpl-123',
          object: 'chat.completion',
          created: 1234567890,
          model: 'gpt-4o-mini',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant',
                content: '',
                tool_calls: [
                  {
                    id: 'call_1',
                    type: 'function',
                    function: {
                      name: 'tool1',
                      arguments: '{"param":"value1"}',
                    },
                  },
                  {
                    id: 'call_2',
                    type: 'function',
                    function: {
                      name: 'tool2',
                      arguments: '{"param":"value2"}',
                    },
                  },
                ],
              },
              finish_reason: 'tool_calls',
            },
          ],
          usage: {
            prompt_tokens: 25,
            completion_tokens: 15,
            total_tokens: 40,
          },
        };
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).convertResponse(
          response
        );
        expect(result.toolCalls).toHaveLength(2);
        expect(result.toolCalls![0].name).toBe('tool1');
        expect(result.toolCalls![1].name).toBe('tool2');
      });

      it('should throw error when no message in response', () => {
        provider.configure({ apiKey: 'test-key' });
        const response = {
          id: 'chatcmpl-123',
          object: 'chat.completion',
          created: 1234567890,
          model: 'gpt-4o-mini',
          choices: [],
          usage: {
            prompt_tokens: 10,
            completion_tokens: 5,
            total_tokens: 15,
          },
        };
        expect(() =>
          (provider as unknown as OpenAIProviderWithPrivateMethods).convertResponse(response)
        ).toThrow('No message in response');
      });

      it('should handle response with null content', () => {
        provider.configure({ apiKey: 'test-key' });
        const response = {
          id: 'chatcmpl-123',
          object: 'chat.completion',
          created: 1234567890,
          model: 'gpt-4o-mini',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant',
                content: null,
              },
              finish_reason: 'stop',
            },
          ],
          usage: {
            prompt_tokens: 10,
            completion_tokens: 0,
            total_tokens: 10,
          },
        };
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).convertResponse(
          response
        );
        expect(result.content).toBe('');
      });

      it('should handle response without usage data', () => {
        provider.configure({ apiKey: 'test-key' });
        const response = {
          id: 'chatcmpl-123',
          object: 'chat.completion',
          created: 1234567890,
          model: 'gpt-4o-mini',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant',
                content: 'Response',
              },
              finish_reason: 'stop',
            },
          ],
        };
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).convertResponse(
          response
        );
        expect(result.usage.inputTokens).toBe(0);
        expect(result.usage.outputTokens).toBe(0);
        expect(result.usage.totalTokens).toBe(0);
      });
    });

    describe('convertFinishReason', () => {
      it('should convert stop reason', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = (
          provider as unknown as OpenAIProviderWithPrivateMethods
        ).convertFinishReason('stop');
        expect(result).toBe('stop');
      });

      it('should convert length reason', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = (
          provider as unknown as OpenAIProviderWithPrivateMethods
        ).convertFinishReason('length');
        expect(result).toBe('length');
      });

      it('should convert content_filter reason', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = (
          provider as unknown as OpenAIProviderWithPrivateMethods
        ).convertFinishReason('content_filter');
        expect(result).toBe('content_filter');
      });

      it('should convert tool_calls reason', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = (
          provider as unknown as OpenAIProviderWithPrivateMethods
        ).convertFinishReason('tool_calls');
        expect(result).toBe('tool_calls');
      });

      it('should convert function_call reason to tool_calls', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = (
          provider as unknown as OpenAIProviderWithPrivateMethods
        ).convertFinishReason('function_call');
        expect(result).toBe('tool_calls');
      });

      it('should convert null to stop', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = (
          provider as unknown as OpenAIProviderWithPrivateMethods
        ).convertFinishReason(null);
        expect(result).toBe('stop');
      });

      it('should convert unknown reason to stop', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = (
          provider as unknown as OpenAIProviderWithPrivateMethods
        ).convertFinishReason('unknown');
        expect(result).toBe('stop');
      });
    });

    describe('handleError', () => {
      it('should handle OpenAI APIError', async () => {
        provider.configure({ apiKey: 'test-key' });
        const OpenAI = (await import('openai')).default;
        const apiError = new OpenAI.APIError(
          429,
          { message: 'Rate limit exceeded' },
          'Rate limit exceeded',
          {}
        );
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).handleError(
          apiError
        );
        expect(result.message).toContain('Rate limit exceeded');
        expect(result.code).toBe('API_ERROR');
        expect(result.statusCode).toBe(429);
        expect(result.provider).toBe('OpenAI');
      });

      it('should handle regular Error', () => {
        provider.configure({ apiKey: 'test-key' });
        const unknownError = new Error('Something went wrong');
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).handleError(
          unknownError
        );
        expect(result.message).toBe('Something went wrong');
        expect(result.code).toBe('API_ERROR');
        expect(result.provider).toBe('OpenAI');
      });

      it('should pass through AIProviderError unchanged', () => {
        provider.configure({ apiKey: 'test-key' });
        const providerError = new AIProviderError('Custom error', 'CUSTOM_CODE', 500, 'OpenAI');
        const result = (provider as unknown as OpenAIProviderWithPrivateMethods).handleError(
          providerError
        );
        expect(result.message).toBe('Custom error');
        expect(result.code).toBe('CUSTOM_CODE');
        expect(result.statusCode).toBe(500);
        expect(result.provider).toBe('OpenAI');
      });
    });

    describe('ensureConfigured', () => {
      it('should throw error when not configured', () => {
        expect(() => {
          (provider as unknown as OpenAIProviderWithPrivateMethods).ensureConfigured();
        }).toThrow('Provider not configured');
      });

      it('should not throw when configured', () => {
        provider.configure({ apiKey: 'test-key' });
        expect(() => {
          (provider as unknown as OpenAIProviderWithPrivateMethods).ensureConfigured();
        }).not.toThrow();
      });

      it('should throw with correct error details', () => {
        try {
          (provider as unknown as OpenAIProviderWithPrivateMethods).ensureConfigured();
        } catch (error: unknown) {
          const err = error as Error & { code?: string; provider?: string };
          expect(err.message).toContain('Provider not configured');
          expect(err.code).toBe('NOT_CONFIGURED');
          expect(err.provider).toBe('OpenAI');
        }
      });
    });

    describe('countTokens', () => {
      it('should count tokens for simple text', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = provider.countTokens('Hello world');
        expect(result).toBeGreaterThan(0);
        expect(typeof result).toBe('number');
      });

      it('should count tokens for longer text', () => {
        provider.configure({ apiKey: 'test-key' });
        const longText = 'This is a longer text that should result in more tokens. '.repeat(10);
        const result = provider.countTokens(longText);
        expect(result).toBeGreaterThan(10);
      });

      it('should count tokens for empty string', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = provider.countTokens('');
        expect(result).toBe(0);
      });

      it('should use approximate count (4 chars per token)', () => {
        provider.configure({ apiKey: 'test-key' });
        // 40 characters should be ~10 tokens
        const result = provider.countTokens('a'.repeat(40));
        expect(result).toBe(10);
      });

      it('should accept optional model parameter', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = provider.countTokens('Hello', 'gpt-4');
        expect(result).toBeGreaterThan(0);
      });
    });

    describe('createEmbeddings', () => {
      it('should throw error if not configured', async () => {
        const unconfiguredProvider = new OpenAIProvider();
        await expect(unconfiguredProvider.createEmbeddings('test')).rejects.toThrow(
          'Provider not configured'
        );
      });

      it('should handle string input with mock', async () => {
        provider.configure({ apiKey: 'test-key' });

        // Mock the client's embeddings.create method
        (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
          chat: {
            completions: {
              create: vi.fn(),
            },
          },
          embeddings: {
            create: vi.fn().mockResolvedValue({
              data: [{ embedding: [0.1, 0.2, 0.3] }],
              usage: { total_tokens: 10 },
            }),
          },
        };

        const result = await provider.createEmbeddings('test text');
        expect(result.embeddings).toHaveLength(1);
        expect(result.embeddings[0]).toEqual([0.1, 0.2, 0.3]);
        expect(result.usage.totalTokens).toBe(10);
      });

      it('should handle array input with mock', async () => {
        provider.configure({ apiKey: 'test-key' });

        (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
          chat: {
            completions: {
              create: vi.fn(),
            },
          },
          embeddings: {
            create: vi.fn().mockResolvedValue({
              data: [{ embedding: [0.1, 0.2, 0.3] }, { embedding: [0.4, 0.5, 0.6] }],
              usage: { total_tokens: 20 },
            }),
          },
        };

        const result = await provider.createEmbeddings(['text1', 'text2']);
        expect(result.embeddings).toHaveLength(2);
        expect(result.embeddings[0]).toEqual([0.1, 0.2, 0.3]);
        expect(result.embeddings[1]).toEqual([0.4, 0.5, 0.6]);
        expect(result.usage.totalTokens).toBe(20);
      });

      it('should accept custom model parameter', async () => {
        provider.configure({ apiKey: 'test-key' });

        const mockCreate = vi.fn().mockResolvedValue({
          data: [{ embedding: [0.1, 0.2] }],
          usage: { total_tokens: 5 },
        });

        (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
          chat: {
            completions: {
              create: vi.fn(),
            },
          },
          embeddings: {
            create: mockCreate,
          },
        };

        await provider.createEmbeddings('test', 'text-embedding-3-large');
        expect(mockCreate).toHaveBeenCalledWith({
          model: 'text-embedding-3-large',
          input: 'test',
        });
      });

      it('should use default model if not specified', async () => {
        provider.configure({ apiKey: 'test-key' });

        const mockCreate = vi.fn().mockResolvedValue({
          data: [{ embedding: [0.1] }],
          usage: { total_tokens: 5 },
        });

        (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
          chat: {
            completions: {
              create: vi.fn(),
            },
          },
          embeddings: {
            create: mockCreate,
          },
        };

        await provider.createEmbeddings('test');
        expect(mockCreate).toHaveBeenCalledWith({
          model: 'text-embedding-3-small',
          input: 'test',
        });
      });

      it('should handle API errors', async () => {
        provider.configure({ apiKey: 'test-key' });

        const OpenAI = (await import('openai')).default;
        const apiError = new OpenAI.APIError(500, {}, 'Server error', {});

        (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
          embeddings: {
            create: vi.fn().mockRejectedValue(apiError),
          },
        };

        await expect(provider.createEmbeddings('test')).rejects.toThrow();
      });
    });

    describe('sendMessage with mocks', () => {
      it('should handle successful API call with tools', async () => {
        provider.configure({ apiKey: 'test-key' });

        (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
          chat: {
            completions: {
              create: vi.fn().mockResolvedValue({
                id: 'chatcmpl-123',
                object: 'chat.completion',
                created: 1234567890,
                model: 'gpt-4o-mini',
                choices: [
                  {
                    index: 0,
                    message: {
                      role: 'assistant',
                      content: 'I will call the function',
                      tool_calls: [
                        {
                          id: 'call_123',
                          type: 'function',
                          function: {
                            name: 'get_weather',
                            arguments: '{"location":"London"}',
                          },
                        },
                      ],
                    },
                    finish_reason: 'tool_calls',
                  },
                ],
                usage: {
                  prompt_tokens: 30,
                  completion_tokens: 15,
                  total_tokens: 45,
                },
              }),
            },
          },
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'What is the weather?' }],
          tools: [
            {
              name: 'get_weather',
              description: 'Get weather',
              inputSchema: {
                type: 'object',
                properties: { location: { type: 'string' } },
                required: ['location'],
              },
            },
          ],
        };

        const response = await provider.sendMessage(request);
        expect(response.toolCalls).toBeDefined();
        expect(response.toolCalls).toHaveLength(1);
      });

      it('should handle API call with response format', async () => {
        provider.configure({ apiKey: 'test-key' });

        const mockCreate = vi.fn().mockResolvedValue({
          id: 'chatcmpl-123',
          object: 'chat.completion',
          created: 1234567890,
          model: 'gpt-4o-mini',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant',
                content: '{"result": "success"}',
              },
              finish_reason: 'stop',
            },
          ],
          usage: {
            prompt_tokens: 10,
            completion_tokens: 5,
            total_tokens: 15,
          },
        });

        (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
          chat: {
            completions: {
              create: mockCreate,
            },
          },
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Give me JSON' }],
          responseFormat: { type: 'json_object' },
        };

        const response = await provider.sendMessage(request);
        expect(response.content).toBeTruthy();
        expect(mockCreate).toHaveBeenCalledWith(
          expect.objectContaining({
            response_format: { type: 'json_object' },
          })
        );
      });

      it('should handle sendMessage API error', async () => {
        provider.configure({ apiKey: 'test-key' });

        const OpenAI = (await import('openai')).default;
        const apiError = new OpenAI.APIError(401, {}, 'Invalid API key', {});

        (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
          chat: {
            completions: {
              create: vi.fn().mockRejectedValue(apiError),
            },
          },
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
        };

        await expect(provider.sendMessage(request)).rejects.toThrow();
      });
    });

    describe('sendMessageStream with mocks', () => {
      it('should stream content chunks', async () => {
        provider.configure({ apiKey: 'test-key' });

        async function* mockStream(): AsyncGenerator<
          {
            choices: Array<{
              delta: { content?: string; tool_calls?: unknown[] };
              finish_reason: string | null;
            }>;
            usage?: { prompt_tokens: number; completion_tokens: number };
          },
          void,
          unknown
        > {
          yield {
            choices: [
              {
                delta: { content: 'Hello ' },
                finish_reason: null,
              },
            ],
          };
          yield {
            choices: [
              {
                delta: { content: 'world' },
                finish_reason: null,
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
            usage: {
              prompt_tokens: 10,
              completion_tokens: 5,
            },
          };
        }

        (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
          chat: {
            completions: {
              create: vi.fn().mockReturnValue(mockStream()),
            },
          },
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
        };

        const chunks: LLMStreamChunk[] = [];
        for await (const chunk of provider.sendMessageStream(request)) {
          chunks.push(chunk);
        }

        expect(chunks.length).toBeGreaterThan(0);
        expect(chunks.some((c) => c.type === 'content')).toBe(true);
        expect(chunks.some((c) => c.type === 'done')).toBe(true);

        const contentChunks = chunks.filter((c) => c.type === 'content');
        expect(contentChunks[0].content).toBe('Hello ');
        expect(contentChunks[1].content).toBe('world');

        const doneChunk = chunks.find((c) => c.type === 'done');
        expect(doneChunk).toBeDefined();
        if (doneChunk && doneChunk.usage) {
          expect(doneChunk.usage.inputTokens).toBe(10);
          expect(doneChunk.usage.outputTokens).toBe(5);
        }
        if (doneChunk) {
          expect(doneChunk.finishReason).toBe('stop');
        }
      });

      it('should handle stream with tool calls', async () => {
        provider.configure({ apiKey: 'test-key' });

        async function* mockStream(): AsyncGenerator<
          {
            choices: Array<{
              delta: { content?: string; tool_calls?: unknown[] };
              finish_reason: string | null;
            }>;
            usage?: { prompt_tokens: number | undefined; completion_tokens: number | undefined };
          },
          void,
          unknown
        > {
          yield {
            choices: [
              {
                delta: {
                  tool_calls: [
                    {
                      index: 0,
                      function: {
                        name: 'get_weather',
                        arguments: '{"location"',
                      },
                    },
                  ],
                },
                finish_reason: null,
              },
            ],
          };
          yield {
            choices: [
              {
                delta: {},
                finish_reason: 'tool_calls',
              },
            ],
            usage: {
              prompt_tokens: 20,
              completion_tokens: 10,
            },
          };
        }

        (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
          chat: {
            completions: {
              create: vi.fn().mockReturnValue(mockStream()),
            },
          },
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
          tools: [
            {
              name: 'get_weather',
              description: 'Get weather',
              inputSchema: { type: 'object', properties: {}, required: [] },
            },
          ],
        };

        const chunks: LLMStreamChunk[] = [];
        for await (const chunk of provider.sendMessageStream(request)) {
          chunks.push(chunk);
        }

        const doneChunk = chunks.find((c) => c.type === 'done');
        expect(doneChunk).toBeDefined();
        if (doneChunk) {
          expect(doneChunk.finishReason).toBe('tool_calls');
        }
      });

      it('should handle stream errors', async () => {
        provider.configure({ apiKey: 'test-key' });

        const OpenAI = (await import('openai')).default;
        const apiError = new OpenAI.APIError(500, {}, 'Server error', {});

        (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
          chat: {
            completions: {
              create: vi.fn().mockRejectedValue(apiError),
            },
          },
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

      it('should throw error if not configured', async () => {
        const unconfiguredProvider = new OpenAIProvider();
        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
        };

        await expect(async () => {
          for await (const _ of unconfiguredProvider.sendMessageStream(request)) {
            // Should throw before iteration
          }
        }).rejects.toThrow('Provider not configured');
      });

      it('should handle different finish reasons', async () => {
        provider.configure({ apiKey: 'test-key' });

        async function* mockStream(): AsyncGenerator<
          {
            choices: Array<{
              delta: { content?: string; tool_calls?: unknown[] };
              finish_reason: string | null;
            }>;
            usage?: { prompt_tokens: number | undefined; completion_tokens: number | undefined };
          },
          void,
          unknown
        > {
          yield {
            choices: [
              {
                delta: { content: 'Test' },
                finish_reason: 'length',
              },
            ],
            usage: {
              prompt_tokens: 5,
              completion_tokens: 3,
            },
          };
        }

        (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
          chat: {
            completions: {
              create: vi.fn().mockReturnValue(mockStream()),
            },
          },
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
        };

        const chunks: LLMStreamChunk[] = [];
        for await (const chunk of provider.sendMessageStream(request)) {
          chunks.push(chunk);
        }

        const doneChunk = chunks.find((c) => c.type === 'done');
        expect(doneChunk).toBeDefined();
        if (doneChunk) {
          expect(doneChunk.finishReason).toBe('length');
        }
      });

      it('should accumulate usage tokens correctly', async () => {
        provider.configure({ apiKey: 'test-key' });

        async function* mockStream(): AsyncGenerator<
          {
            choices: Array<{
              delta: { content?: string; tool_calls?: unknown[] };
              finish_reason: string | null;
            }>;
            usage?: { prompt_tokens: number | undefined; completion_tokens: number | undefined };
          },
          void,
          unknown
        > {
          yield {
            choices: [{ delta: { content: 'Part 1' }, finish_reason: null }],
          };
          yield {
            choices: [{ delta: { content: 'Part 2' }, finish_reason: null }],
            usage: { prompt_tokens: 15, completion_tokens: 8 },
          };
          yield {
            choices: [{ delta: {}, finish_reason: 'stop' }],
          };
        }

        (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
          chat: {
            completions: {
              create: vi.fn().mockReturnValue(mockStream()),
            },
          },
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
        };

        const chunks: LLMStreamChunk[] = [];
        for await (const chunk of provider.sendMessageStream(request)) {
          chunks.push(chunk);
        }

        const doneChunk = chunks.find((c) => c.type === 'done');
        expect(doneChunk).toBeDefined();
        if (doneChunk && doneChunk.usage) {
          expect(doneChunk.usage.inputTokens).toBe(15);
          expect(doneChunk.usage.outputTokens).toBe(8);
          expect(doneChunk.usage.totalTokens).toBe(23);
        }
      });

      it('should include response format in stream params', async () => {
        provider.configure({ apiKey: 'test-key' });

        async function* mockStream(): AsyncGenerator<
          {
            choices: Array<{
              delta: { content?: string; tool_calls?: unknown[] };
              finish_reason: string | null;
            }>;
            usage?: { prompt_tokens: number | undefined; completion_tokens: number | undefined };
          },
          void,
          unknown
        > {
          yield {
            choices: [{ delta: { content: '{"test": true}' }, finish_reason: 'stop' }],
            usage: { prompt_tokens: 5, completion_tokens: 3 },
          };
        }

        const mockCreate = vi.fn().mockReturnValue(mockStream());

        (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
          chat: {
            completions: {
              create: mockCreate,
            },
          },
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
          responseFormat: { type: 'json_object' },
        };

        const chunks: LLMStreamChunk[] = [];
        for await (const chunk of provider.sendMessageStream(request)) {
          chunks.push(chunk);
        }

        expect(mockCreate).toHaveBeenCalledWith(
          expect.objectContaining({
            response_format: { type: 'json_object' },
            stream: true,
          })
        );
      });

      it('should handle usage with undefined tokens', async () => {
        provider.configure({ apiKey: 'test-key' });

        async function* mockStream(): AsyncGenerator<
          {
            choices: Array<{
              delta: { content?: string; tool_calls?: unknown[] };
              finish_reason: string | null;
            }>;
            usage?: { prompt_tokens: number | undefined; completion_tokens: number | undefined };
          },
          void,
          unknown
        > {
          yield {
            choices: [{ delta: { content: 'Test' }, finish_reason: null }],
            usage: { prompt_tokens: undefined, completion_tokens: undefined },
          };
          yield {
            choices: [{ delta: {}, finish_reason: 'stop' }],
          };
        }

        (provider as unknown as OpenAIProviderWithPrivateMethods).client = {
          chat: {
            completions: {
              create: vi.fn().mockReturnValue(mockStream()),
            },
          },
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
        };

        const chunks: LLMStreamChunk[] = [];
        for await (const chunk of provider.sendMessageStream(request)) {
          chunks.push(chunk);
        }

        const doneChunk = chunks.find((c) => c.type === 'done');
        expect(doneChunk).toBeDefined();
        if (doneChunk && doneChunk.usage) {
          expect(doneChunk.usage.inputTokens).toBe(0);
          expect(doneChunk.usage.outputTokens).toBe(0);
        }
      });
    });
  });
});
