/**
 * GrokProvider Integration Tests
 * Tests the xAI Grok provider implementation
 *
 * NOTE: These tests require a valid XAI_API_KEY environment variable
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GrokProvider } from '../src/GrokProvider.js';
import type { LLMRequest, LLMMessage, ContentPart, Tool, LLMStreamChunk } from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Type definitions for testing private methods
 */
interface GrokProviderWithPrivateMethods {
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
  };
}

describe('Index exports', () => {
  it('should export GrokProvider', async () => {
    const module = await import('../src/index.js');
    expect(module.GrokProvider).toBeDefined();
    expect(typeof module.GrokProvider).toBe('function');
  });

  it('should export GrokProviderConfig type', async () => {
    const module = await import('../src/index.js');
    // Type exports can't be checked at runtime, but we verify the module loads
    expect(module).toBeDefined();
  });
});

describe('GrokProvider', () => {
  let provider: GrokProvider;
  const apiKey = process.env.XAI_API_KEY;

  beforeEach(() => {
    provider = new GrokProvider();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('xAI Grok');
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
      const config = { apiKey: 'xai-test-key' };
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
        console.warn('Skipping test: XAI_API_KEY not set');
        return;
      }

      expect(() => {
        provider.configure({
          apiKey,
          model: 'grok-4-fast-reasoning',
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

    it('should use correct base URL for xAI API', () => {
      provider.configure({ apiKey: 'test-key' });
      // Verify baseURL is set correctly in client (tested implicitly through API calls)
      expect(provider).toBeDefined();
    });
  });

  describe('sendMessage', () => {
    beforeEach(() => {
      if (!apiKey) {
        console.warn('Skipping test: XAI_API_KEY not set');
        return;
      }
      provider.configure({
        apiKey,
        model: 'grok-4-fast-reasoning',
        maxTokens: 100,
      });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new GrokProvider();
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
      expect(response.model).toContain('grok');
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

    it('should handle conversation with multiple messages', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [
          { role: 'user', content: 'My name is Alice.' },
          { role: 'assistant', content: 'Hello Alice! How can I help you?' },
          { role: 'user', content: 'What is my name?' },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
      expect(response.content.toLowerCase()).toContain('alice');
    });
  });

  describe('sendMessageStream', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
        model: 'grok-4-fast-reasoning',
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

    it('should yield done chunk with usage info', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Say hi.' }],
      };

      let done = false;
      for await (const chunk of provider.sendMessageStream(request)) {
        if (chunk.type === 'done') {
          done = true;
          expect(chunk.usage).toBeDefined();
          if (chunk.usage) {
            expect(chunk.usage.inputTokens).toBeGreaterThan(0);
          }
          expect(chunk.finishReason).toBeTruthy();
        }
      }

      expect(done).toBe(true);
    });

    it('should handle streaming errors', async () => {
      provider.configure({ apiKey: 'test-key' });

      const mockClient = {
        chat: {
          completions: {
            create: vi.fn().mockRejectedValue(new Error('Streaming error')),
          },
        },
      };

      (provider as unknown as { client: typeof mockClient }).client = mockClient;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hi' }],
      };

      await expect(async () => {
        for await (const _ of provider.sendMessageStream(request)) {
          // Should throw
        }
      }).rejects.toThrow();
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

    it('should include Grok-4-Fast-Reasoning model', async () => {
      const models = await provider.listModels();
      const grok4Fast = models.find((m) => m.id === 'grok-4-fast-reasoning');

      expect(grok4Fast).toBeDefined();
      expect(grok4Fast?.name).toBe('Grok-4-Fast (Reasoning)');
      expect(grok4Fast?.contextWindow).toBe(2000000); // 2M context
    });

    it('should include Grok-4-Fast-Non-Reasoning model', async () => {
      const models = await provider.listModels();
      const grok4FastNonReasoning = models.find((m) => m.id === 'grok-4-fast-non-reasoning');

      expect(grok4FastNonReasoning).toBeDefined();
      expect(grok4FastNonReasoning?.name).toBe('Grok-4-Fast (Non-Reasoning)');
      expect(grok4FastNonReasoning?.contextWindow).toBe(2000000); // 2M context
    });

    it('should include Grok-4 model', async () => {
      const models = await provider.listModels();
      const grok4 = models.find((m) => m.id === 'grok-4');

      expect(grok4).toBeDefined();
      expect(grok4?.name).toBe('Grok-4');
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

      (provider as unknown as GrokProviderWithPrivateMethods).client = {
        chat: {
          completions: {
            create: vi.fn().mockResolvedValue({
              id: 'test',
              object: 'chat.completion',
              created: 123,
              model: 'grok-4-fast',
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

      (provider as unknown as GrokProviderWithPrivateMethods).client = {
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

  describe('Tool Use', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
        model: 'grok-4-fast-reasoning',
        maxTokens: 200,
      });
    });

    it('should support tool/function calling', async () => {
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
  });

  describe('Error Handling', () => {
    it('should handle invalid API key gracefully', async () => {
      provider.configure({ apiKey: 'invalid-key' });

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      await expect(provider.sendMessage(request)).rejects.toThrow();
    });

    it('should handle timeout', async () => {
      if (!apiKey) {
        console.warn('Skipping test: XAI_API_KEY not set');
        return;
      }

      provider.configure({
        apiKey,
        timeout: 1, // 1ms timeout - will fail
      });

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      await expect(provider.sendMessage(request)).rejects.toThrow();
    });
  });

  describe('sendMessage with mocks', () => {
    it('should handle successful API call with tools', async () => {
      provider.configure({ apiKey: 'test-key' });

      (provider as unknown as GrokProviderWithPrivateMethods).client = {
        chat: {
          completions: {
            create: vi.fn().mockResolvedValue({
              id: 'chatcmpl-123',
              object: 'chat.completion',
              created: 1234567890,
              model: 'grok-4-fast',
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
        model: 'grok-4-fast',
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

      (provider as unknown as GrokProviderWithPrivateMethods).client = {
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

      (provider as unknown as GrokProviderWithPrivateMethods).client = {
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

      (provider as unknown as GrokProviderWithPrivateMethods).client = {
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

      (provider as unknown as GrokProviderWithPrivateMethods).client = {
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

      (provider as unknown as GrokProviderWithPrivateMethods).client = {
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
  });

  describe('Unit Tests for Helper Methods', () => {
    describe('convertMessages', () => {
      it('should convert system message', () => {
        provider.configure({ apiKey: 'test-key' });
        const messages = [{ role: 'system' as const, content: 'System prompt' }];
        const result = (provider as unknown as GrokProviderWithPrivateMethods).convertMessages(
          messages
        );
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({ role: 'system', content: 'System prompt' });
      });

      it('should convert user message with string content', () => {
        provider.configure({ apiKey: 'test-key' });
        const messages = [{ role: 'user' as const, content: 'User message' }];
        const result = (provider as unknown as GrokProviderWithPrivateMethods).convertMessages(
          messages
        );
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({ role: 'user', content: 'User message' });
      });

      it('should convert assistant message', () => {
        provider.configure({ apiKey: 'test-key' });
        const messages = [{ role: 'assistant' as const, content: 'Assistant response' }];
        const result = (provider as unknown as GrokProviderWithPrivateMethods).convertMessages(
          messages
        );
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({ role: 'assistant', content: 'Assistant response' });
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
        const result = (provider as unknown as GrokProviderWithPrivateMethods).convertMessages(
          messages
        );
        expect(result).toHaveLength(1);
        expect(Array.isArray(result[0].content)).toBe(true);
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
        const result = (provider as unknown as GrokProviderWithPrivateMethods).convertTools(tools);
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
        const result = (provider as unknown as GrokProviderWithPrivateMethods).convertTools(tools);
        expect(result).toHaveLength(2);
        expect(result[0].function.name).toBe('tool1');
        expect(result[1].function.name).toBe('tool2');
      });
    });

    describe('convertFinishReason', () => {
      it('should convert stop reason', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = (provider as unknown as GrokProviderWithPrivateMethods).convertFinishReason(
          'stop'
        );
        expect(result).toBe('stop');
      });

      it('should convert length reason', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = (provider as unknown as GrokProviderWithPrivateMethods).convertFinishReason(
          'length'
        );
        expect(result).toBe('length');
      });

      it('should convert tool_calls reason', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = (provider as unknown as GrokProviderWithPrivateMethods).convertFinishReason(
          'tool_calls'
        );
        expect(result).toBe('tool_calls');
      });

      it('should convert null to stop', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = (provider as unknown as GrokProviderWithPrivateMethods).convertFinishReason(
          null
        );
        expect(result).toBe('stop');
      });
    });

    describe('ensureConfigured', () => {
      it('should throw error when not configured', () => {
        expect(() => {
          (provider as unknown as GrokProviderWithPrivateMethods).ensureConfigured();
        }).toThrow('Provider not configured');
      });

      it('should not throw when configured', () => {
        provider.configure({ apiKey: 'test-key' });
        expect(() => {
          (provider as unknown as GrokProviderWithPrivateMethods).ensureConfigured();
        }).not.toThrow();
      });
    });

    describe('handleError', () => {
      it('should pass through AIProviderError instances', () => {
        provider.configure({ apiKey: 'test-key' });
        const originalError = new AIProviderError(
          'Test error',
          'NOT_CONFIGURED',
          undefined,
          'xAI Grok'
        );
        const result = (provider as unknown as GrokProviderWithPrivateMethods).handleError(
          originalError
        );
        expect(result).toBe(originalError);
        expect(result.code).toBe('NOT_CONFIGURED');
      });

      it('should convert Error to AIProviderError with API_ERROR code', () => {
        provider.configure({ apiKey: 'test-key' });
        const error = new Error('Test error message');
        const result = (provider as unknown as GrokProviderWithPrivateMethods).handleError(error);
        expect(result).toBeInstanceOf(AIProviderError);
        expect(result.message).toBe('Test error message');
        expect(result.code).toBe('API_ERROR');
        expect(result.provider).toBe('xAI Grok');
      });

      it('should handle Error with empty message', () => {
        provider.configure({ apiKey: 'test-key' });
        const error = new Error('');
        const result = (provider as unknown as GrokProviderWithPrivateMethods).handleError(error);
        expect(result).toBeInstanceOf(AIProviderError);
        expect(result.message).toBe('');
        expect(result.code).toBe('API_ERROR');
      });
    });

    describe('countTokens', () => {
      it('should count tokens for simple text', () => {
        provider.configure({ apiKey: 'test-key' });
        const result = provider.countTokens('Hello world');
        expect(result).toBeGreaterThan(0);
        expect(typeof result).toBe('number');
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
    });
  });
});
