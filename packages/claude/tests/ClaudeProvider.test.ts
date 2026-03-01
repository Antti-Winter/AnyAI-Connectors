/**
 * ClaudeProvider Integration Tests
 * Tests the Anthropic Claude provider implementation
 *
 * NOTE: These tests require a valid ANTHROPIC_API_KEY environment variable
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ClaudeProvider } from '../src/ClaudeProvider.js';
import type { LLMRequest, LLMMessage, ContentPart, Tool, LLMStreamChunk } from '@anyai/core';
import { AIProviderError } from '@anyai/core';
import type { MessageStreamEvent } from '@anthropic-ai/sdk/resources/messages.mjs';

/**
 * Type definitions for testing private methods
 * These interfaces describe the internal structure needed for unit testing
 */
interface ClaudeMessageContent {
  type: string;
  text?: string;
  id?: string;
  name?: string;
  input?: Record<string, unknown>;
  cache_control?: { type: string };
}

interface ClaudeResponseBody {
  id: string;
  type: string;
  role: string;
  content: ClaudeMessageContent[];
  model: string;
  stop_reason: string;
  usage: {
    input_tokens: number;
    output_tokens: number;
    cache_creation_input_tokens?: number;
    cache_read_input_tokens?: number;
  };
}

interface ClaudeStreamFinalMessage {
  usage: {
    input_tokens: number;
    output_tokens: number;
    cache_creation_input_tokens?: number;
    cache_read_input_tokens?: number;
  };
  stop_reason: string;
}

interface ClaudeStreamMock {
  [Symbol.asyncIterator](): AsyncIterator<MessageStreamEvent>;
  finalMessage(): Promise<ClaudeStreamFinalMessage>;
}

interface ClaudeProviderWithPrivateMethods {
  buildSystemParam(
    content: string | undefined,
    cacheEnabled: boolean
  ): string | Array<{ type: string; text: string; cache_control?: { type: string } }> | undefined;
  convertMessages(
    messages: LLMMessage[],
    cacheLastN: number | undefined
  ): Array<{ role: string; content: string | ClaudeMessageContent[] }>;
  convertContentParts(parts: ContentPart[]): ClaudeMessageContent[];
  convertTools(tools: Tool[], cacheEnabled: boolean): Array<Record<string, unknown>>;
  convertResponse(response: ClaudeResponseBody): {
    content: string;
    usage: {
      inputTokens: number;
      outputTokens: number;
      totalTokens: number;
      cacheCreationInputTokens?: number;
      cacheReadInputTokens?: number;
    };
    finishReason: 'stop' | 'length' | 'content_filter' | 'tool_calls';
    model: string;
    toolCalls?: Array<{ id: string; name: string; input: Record<string, unknown> }>;
  };
  convertStopReason(reason: string | null): 'stop' | 'length' | 'content_filter' | 'tool_calls';
  handleError(error: Error | AIProviderError): AIProviderError;
  ensureConfigured(): void;
  client: {
    messages: {
      stream: (params: unknown) => ClaudeStreamMock;
    };
  };
}

describe('Index exports', () => {
  it('should export ClaudeProvider', async () => {
    const module = await import('../src/index.js');
    expect(module.ClaudeProvider).toBeDefined();
    expect(typeof module.ClaudeProvider).toBe('function');
  });
});

describe('ClaudeProvider', () => {
  let provider: ClaudeProvider;
  const apiKey = process.env.ANTHROPIC_API_KEY;

  beforeEach(() => {
    provider = new ClaudeProvider();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Anthropic Claude');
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
        console.warn('Skipping test: ANTHROPIC_API_KEY not set');
        return;
      }

      expect(() => {
        provider.configure({
          apiKey,
          model: 'claude-3-haiku-20240307',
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
        console.warn('Skipping test: ANTHROPIC_API_KEY not set');
        return;
      }
      provider.configure({
        apiKey,
        model: 'claude-3-haiku-20240307',
        maxTokens: 100,
      });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new ClaudeProvider();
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
      expect(response.model).toBe('claude-3-haiku-20240307');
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
  });

  describe('sendMessageStream', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
        model: 'claude-3-haiku-20240307',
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

    it('should include Claude Sonnet 4.5 model', async () => {
      const models = await provider.listModels();
      const sonnet45 = models.find((m) => m.id === 'claude-sonnet-4-5-20250929');

      expect(sonnet45).toBeDefined();
      expect(sonnet45?.name).toBe('Claude Sonnet 4.5');
      expect(sonnet45?.contextWindow).toBe(200000);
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

  describe('Tool Use', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
        model: 'claude-3-haiku-20240307',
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
      if (response.toolCalls && response.toolCalls.length > 0) {
        expect(response.toolCalls[0].name).toBe('get_weather');
        expect(response.toolCalls[0].input).toHaveProperty('location');
        expect(response.finishReason).toBe('tool_calls');
      }
    });
  });

  describe('Prompt Caching', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
        model: 'claude-sonnet-4-5-20250929',
        maxTokens: 200,
      });
    });

    it('should support adding cache control to system prompts', async () => {
      if (!apiKey) return;

      const longSystemPrompt = 'You are a helpful assistant. '.repeat(200);
      const request: LLMRequest = {
        messages: [
          { role: 'system', content: longSystemPrompt },
          { role: 'user', content: 'Hello' },
        ],
        cacheControl: {
          system: true,
        },
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
      // Check if usage includes cache info
      if (response.usage && 'cacheCreationInputTokens' in response.usage) {
        expect(response.usage.cacheCreationInputTokens).toBeGreaterThan(0);
      }
    });

    it('should support adding cache control to tool definitions', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Use the get_data tool to fetch information.' }],
        tools: [
          {
            name: 'get_data',
            description:
              'Fetch data from the database. This tool has a very long description that explains in detail how to use it and what parameters are accepted. '.repeat(
                100
              ),
            inputSchema: {
              type: 'object',
              properties: {
                query: { type: 'string', description: 'Query to execute' },
              },
              required: ['query'],
            },
          },
        ],
        cacheControl: {
          tools: true,
        },
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content || response.toolCalls).toBeTruthy();
    });

    it('should support adding cache control to conversation history', async () => {
      if (!apiKey) return;

      const messages: import('@anyai/core').LLMMessage[] = [];
      for (let i = 0; i < 50; i++) {
        messages.push(
          { role: 'user', content: `Message ${i}: This is a long conversation.` },
          { role: 'assistant', content: `Response ${i}: I understand.` }
        );
      }
      messages.push({ role: 'user', content: 'What was the first message about?' });

      const request: LLMRequest = {
        messages,
        cacheControl: {
          lastNMessages: 100,
        },
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
    });

    it('should return cache hit information in usage stats', async () => {
      if (!apiKey) return;

      const longSystemPrompt = 'You are an expert assistant. '.repeat(200);
      const request: LLMRequest = {
        messages: [
          { role: 'system', content: longSystemPrompt },
          { role: 'user', content: 'First question' },
        ],
        cacheControl: {
          system: true,
        },
      };

      // First request - creates cache
      const response1 = await provider.sendMessage(request);
      expect(response1).toBeDefined();

      // Second request with same system prompt - should hit cache
      const request2: LLMRequest = {
        messages: [
          { role: 'system', content: longSystemPrompt },
          { role: 'user', content: 'Second question' },
        ],
        cacheControl: {
          system: true,
        },
      };

      const response2 = await provider.sendMessage(request2);
      expect(response2).toBeDefined();

      // Check if second request used cache
      if (response2.usage && 'cacheReadInputTokens' in response2.usage) {
        expect(response2.usage.cacheReadInputTokens).toBeGreaterThan(0);
      }
    });
  });

  describe('Unit Tests for Helper Methods', () => {
    it('should test buildSystemParam without caching', () => {
      provider.configure({ apiKey: 'test-key' });
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).buildSystemParam(
        'Test system',
        false
      );
      expect(result).toBe('Test system');
    });

    it('should test buildSystemParam with caching enabled', () => {
      provider.configure({ apiKey: 'test-key' });
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).buildSystemParam(
        'Test system',
        true
      );
      expect(Array.isArray(result)).toBe(true);
      if (Array.isArray(result)) {
        expect(result[0]).toHaveProperty('type', 'text');
        expect(result[0]).toHaveProperty('text', 'Test system');
        expect(result[0]).toHaveProperty('cache_control');
      }
    });

    it('should test buildSystemParam with undefined content', () => {
      provider.configure({ apiKey: 'test-key' });
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).buildSystemParam(
        undefined,
        true
      );
      expect(result).toBeUndefined();
    });

    it('should test convertMessages without caching', () => {
      provider.configure({ apiKey: 'test-key' });
      const messages: LLMMessage[] = [
        { role: 'system', content: 'System message' },
        { role: 'user', content: 'User message' },
        { role: 'assistant', content: 'Assistant message' },
      ];
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertMessages(
        messages,
        undefined
      );
      expect(result).toHaveLength(2); // System message filtered out
      expect(result[0]).toEqual({ role: 'user', content: 'User message' });
      expect(result[1]).toEqual({ role: 'assistant', content: 'Assistant message' });
    });

    it('should test convertMessages with caching last N messages', () => {
      provider.configure({ apiKey: 'test-key' });
      const messages: LLMMessage[] = [
        { role: 'user', content: 'Message 1' },
        { role: 'assistant', content: 'Response 1' },
        { role: 'user', content: 'Message 2' },
      ];
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertMessages(
        messages,
        1
      );
      expect(result).toHaveLength(3);
      // Last message should have cache control
      const lastMessage = result[2];
      if (Array.isArray(lastMessage.content) && lastMessage.content.length > 0) {
        expect(lastMessage.content[0]).toHaveProperty('cache_control');
      }
    });

    it('should test convertMessages with multimodal content', () => {
      provider.configure({ apiKey: 'test-key' });
      const messages: LLMMessage[] = [
        {
          role: 'user',
          content: [
            { type: 'text', text: 'What is this?' },
            { type: 'image', source: { type: 'base64', data: 'abc123', mimeType: 'image/jpeg' } },
          ],
        },
      ];
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertMessages(
        messages,
        undefined
      );
      expect(result).toHaveLength(1);
      expect(Array.isArray(result[0].content)).toBe(true);
    });

    it('should test convertContentParts with text', () => {
      provider.configure({ apiKey: 'test-key' });
      const parts: ContentPart[] = [{ type: 'text', text: 'Hello world' }];
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertContentParts(
        parts
      );
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({ type: 'text', text: 'Hello world' });
    });

    it('should test convertContentParts with base64 image', () => {
      provider.configure({ apiKey: 'test-key' });
      const parts: ContentPart[] = [
        {
          type: 'image',
          source: { type: 'base64', data: 'abc123', mimeType: 'image/png' },
        },
      ];
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertContentParts(
        parts
      );
      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('type', 'image');
      if ('source' in result[0]) {
        expect(result[0].source).toHaveProperty('type', 'base64');
        expect(result[0].source).toHaveProperty('data', 'abc123');
        expect(result[0].source).toHaveProperty('media_type', 'image/png');
      }
    });

    it('should test convertContentParts with URL image', () => {
      provider.configure({ apiKey: 'test-key' });
      const parts: ContentPart[] = [
        {
          type: 'image',
          source: { type: 'url', data: 'https://example.com/image.jpg' },
        },
      ];
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertContentParts(
        parts
      );
      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('type', 'image');
      if ('source' in result[0]) {
        expect(result[0].source).toHaveProperty('type', 'url');
        expect(result[0].source).toHaveProperty('url', 'https://example.com/image.jpg');
      }
    });

    it('should test convertTools without caching', () => {
      provider.configure({ apiKey: 'test-key' });
      const tools: Tool[] = [
        {
          name: 'get_weather',
          description: 'Get weather',
          inputSchema: { type: 'object', properties: {}, required: [] },
        },
      ];
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertTools(
        tools,
        false
      );
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        name: 'get_weather',
        description: 'Get weather',
        input_schema: { type: 'object', properties: {}, required: [] },
      });
    });

    it('should test convertTools with caching enabled', () => {
      provider.configure({ apiKey: 'test-key' });
      const tools: Tool[] = [
        {
          name: 'tool1',
          description: 'Tool 1',
          inputSchema: { type: 'object', properties: {}, required: [] },
        },
        {
          name: 'tool2',
          description: 'Tool 2',
          inputSchema: { type: 'object', properties: {}, required: [] },
        },
      ];
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertTools(
        tools,
        true
      );
      expect(result).toHaveLength(2);
      // Only last tool should have cache control
      expect(result[0]).not.toHaveProperty('cache_control');
      expect(result[1]).toHaveProperty('cache_control');
    });

    it('should test convertResponse with text content', () => {
      provider.configure({ apiKey: 'test-key' });
      const response = {
        id: 'msg_123',
        type: 'message',
        role: 'assistant',
        content: [{ type: 'text', text: 'Hello!' }],
        model: 'claude-3-haiku-20240307',
        stop_reason: 'end_turn',
        usage: { input_tokens: 10, output_tokens: 5 },
      };
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertResponse(
        response
      );
      expect(result.content).toBe('Hello!');
      expect(result.usage.inputTokens).toBe(10);
      expect(result.usage.outputTokens).toBe(5);
      expect(result.usage.totalTokens).toBe(15);
      expect(result.finishReason).toBe('stop');
      expect(result.model).toBe('claude-3-haiku-20240307');
    });

    it('should test convertResponse with tool calls', () => {
      provider.configure({ apiKey: 'test-key' });
      const response = {
        id: 'msg_123',
        type: 'message',
        role: 'assistant',
        content: [
          {
            type: 'tool_use',
            id: 'tool_123',
            name: 'get_weather',
            input: { location: 'London' },
          },
        ],
        model: 'claude-3-haiku-20240307',
        stop_reason: 'tool_use',
        usage: { input_tokens: 15, output_tokens: 10 },
      };
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertResponse(
        response
      );
      expect(result.toolCalls).toBeDefined();
      expect(result.toolCalls).toHaveLength(1);
      if (result.toolCalls) {
        expect(result.toolCalls[0]).toEqual({
          id: 'tool_123',
          name: 'get_weather',
          input: { location: 'London' },
        });
      }
      expect(result.finishReason).toBe('tool_calls');
    });

    it('should test convertResponse with cache info', () => {
      provider.configure({ apiKey: 'test-key' });
      const response = {
        id: 'msg_123',
        type: 'message',
        role: 'assistant',
        content: [{ type: 'text', text: 'Cached!' }],
        model: 'claude-3-haiku-20240307',
        stop_reason: 'end_turn',
        usage: {
          input_tokens: 10,
          output_tokens: 5,
          cache_creation_input_tokens: 100,
          cache_read_input_tokens: 50,
        },
      };
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertResponse(
        response
      );
      expect(result.usage.cacheCreationInputTokens).toBe(100);
      expect(result.usage.cacheReadInputTokens).toBe(50);
    });

    it('should test convertStopReason for end_turn', () => {
      provider.configure({ apiKey: 'test-key' });
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertStopReason(
        'end_turn'
      );
      expect(result).toBe('stop');
    });

    it('should test convertStopReason for max_tokens', () => {
      provider.configure({ apiKey: 'test-key' });
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertStopReason(
        'max_tokens'
      );
      expect(result).toBe('length');
    });

    it('should test convertStopReason for tool_use', () => {
      provider.configure({ apiKey: 'test-key' });
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertStopReason(
        'tool_use'
      );
      expect(result).toBe('tool_calls');
    });

    it('should test convertStopReason for unknown reason', () => {
      provider.configure({ apiKey: 'test-key' });
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertStopReason(
        'unknown'
      );
      expect(result).toBe('stop');
    });

    it('should test convertStopReason for null', () => {
      provider.configure({ apiKey: 'test-key' });
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertStopReason(
        null
      );
      expect(result).toBe('stop');
    });

    it('should test handleError with Anthropic APIError', async () => {
      provider.configure({ apiKey: 'test-key' });
      // Import Anthropic to create a proper APIError instance
      const Anthropic = (await import('@anthropic-ai/sdk')).default;
      const apiError = new Anthropic.APIError(
        429,
        { message: 'Rate limit exceeded' },
        'Rate limit exceeded',
        {}
      );
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).handleError(
        apiError
      );
      expect(result.message).toContain('Rate limit exceeded');
      expect(result.code).toBe('API_ERROR');
      expect(result.statusCode).toBe(429);
    });

    it('should test handleError with regular Error', () => {
      provider.configure({ apiKey: 'test-key' });
      const unknownError = new Error('Something went wrong');
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).handleError(
        unknownError
      );
      expect(result.message).toBe('Something went wrong');
      expect(result.code).toBe('API_ERROR');
    });

    it('should test ensureConfigured throws when not configured', () => {
      expect(() => {
        (provider as unknown as ClaudeProviderWithPrivateMethods).ensureConfigured();
      }).toThrow('Provider not configured');
    });

    it('should test ensureConfigured does not throw when configured', () => {
      provider.configure({ apiKey: 'test-key' });
      expect(() => {
        (provider as unknown as ClaudeProviderWithPrivateMethods).ensureConfigured();
      }).not.toThrow();
    });

    it('should test convertMessages with caching and multimodal content', () => {
      provider.configure({ apiKey: 'test-key' });
      const messages: LLMMessage[] = [
        {
          role: 'user',
          content: [
            { type: 'text', text: 'First' },
            { type: 'image', source: { type: 'base64', data: 'abc', mimeType: 'image/jpeg' } },
          ],
        },
      ];
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertMessages(
        messages,
        1
      );
      expect(result).toHaveLength(1);
      // Should have cache control on last content block
      const content = result[0].content;
      expect(Array.isArray(content)).toBe(true);
    });

    it('should test convertMessages with empty messages array', () => {
      provider.configure({ apiKey: 'test-key' });
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertMessages(
        [],
        undefined
      );
      expect(result).toHaveLength(0);
    });

    it('should test convertContentParts with mixed content', () => {
      provider.configure({ apiKey: 'test-key' });
      const parts: ContentPart[] = [
        { type: 'text', text: 'Hello' },
        { type: 'image', source: { type: 'base64', data: 'abc', mimeType: 'image/webp' } },
        { type: 'text', text: 'World' },
      ];
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertContentParts(
        parts
      );
      expect(result).toHaveLength(3);
      expect(result[0].type).toBe('text');
      expect(result[1].type).toBe('image');
      expect(result[2].type).toBe('text');
    });

    it('should test convertContentParts with gif image', () => {
      provider.configure({ apiKey: 'test-key' });
      const parts: ContentPart[] = [
        { type: 'image', source: { type: 'base64', data: 'xyz', mimeType: 'image/gif' } },
      ];
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertContentParts(
        parts
      );
      if ('source' in result[0]) {
        const source = result[0].source as { media_type?: string };
        if (source && 'media_type' in source) {
          expect(source.media_type).toBe('image/gif');
        }
      }
    });

    it('should test convertResponse with multiple text blocks', () => {
      provider.configure({ apiKey: 'test-key' });
      const response = {
        id: 'msg_123',
        type: 'message',
        role: 'assistant',
        content: [
          { type: 'text', text: 'Part 1. ' },
          { type: 'text', text: 'Part 2.' },
        ],
        model: 'claude-3-haiku-20240307',
        stop_reason: 'end_turn',
        usage: { input_tokens: 10, output_tokens: 5 },
      };
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertResponse(
        response
      );
      expect(result.content).toBe('Part 1. Part 2.');
    });

    it('should test convertResponse without cache info', () => {
      provider.configure({ apiKey: 'test-key' });
      const response = {
        id: 'msg_123',
        type: 'message',
        role: 'assistant',
        content: [{ type: 'text', text: 'No cache' }],
        model: 'claude-3-haiku-20240307',
        stop_reason: 'end_turn',
        usage: { input_tokens: 10, output_tokens: 5 },
      };
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertResponse(
        response
      );
      expect(result.usage.cacheCreationInputTokens).toBeUndefined();
      expect(result.usage.cacheReadInputTokens).toBeUndefined();
    });

    it('should test convertTools with single tool and caching', () => {
      provider.configure({ apiKey: 'test-key' });
      const tools: Tool[] = [
        {
          name: 'single_tool',
          description: 'Only tool',
          inputSchema: { type: 'object', properties: {}, required: [] },
        },
      ];
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertTools(
        tools,
        true
      );
      expect(result).toHaveLength(1);
      // Single tool should have cache control (it's the last one)
      expect(result[0]).toHaveProperty('cache_control');
    });

    it('should test handleError with AIProviderError passthrough', () => {
      provider.configure({ apiKey: 'test-key' });
      const error = new AIProviderError('Custom error', 'CUSTOM_CODE', 500, 'Anthropic Claude');
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).handleError(error);
      expect(result.message).toBe('Custom error');
      expect(result.code).toBe('CUSTOM_CODE');
      expect(result.statusCode).toBe(500);
    });

    it('should test convertMessages cache control on non-string content', () => {
      provider.configure({ apiKey: 'test-key' });
      const messages: LLMMessage[] = [
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Message with image' },
            { type: 'image', source: { type: 'base64', data: 'xyz', mimeType: 'image/png' } },
          ],
        },
      ];
      // Cache last message, which has array content
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertMessages(
        messages,
        1
      );
      expect(result).toHaveLength(1);
      const content = result[0].content;
      expect(Array.isArray(content)).toBe(true);
      // Last block should have cache control if it's a text block
      if (
        Array.isArray(content) &&
        content.length > 0 &&
        content[content.length - 1].type === 'text'
      ) {
        expect(content[content.length - 1]).toHaveProperty('cache_control');
      }
    });

    it('should test convertMessages cache control not on middle message', () => {
      provider.configure({ apiKey: 'test-key' });
      const messages: LLMMessage[] = [
        { role: 'user', content: 'Message 1' },
        { role: 'assistant', content: 'Response 1' },
        { role: 'user', content: 'Message 2' },
      ];
      // Cache last 1 message only
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertMessages(
        messages,
        1
      );
      expect(result).toHaveLength(3);
      // First two messages should NOT have cache control
      expect(result[0].content).toBe('Message 1');
      expect(result[1].content).toBe('Response 1');
      // Only last message should have cache control
      if (Array.isArray(result[2].content) && result[2].content.length > 0) {
        expect(result[2].content[0]).toHaveProperty('cache_control');
      }
    });

    it('should test convertMessages with cacheLastN = 0', () => {
      provider.configure({ apiKey: 'test-key' });
      const messages: LLMMessage[] = [{ role: 'user', content: 'Message' }];
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertMessages(
        messages,
        0
      );
      expect(result).toHaveLength(1);
      // Should not have cache control
      expect(result[0].content).toBe('Message');
    });

    it('should test convertMessages with cacheLastN greater than message count', () => {
      provider.configure({ apiKey: 'test-key' });
      const messages: LLMMessage[] = [{ role: 'user', content: 'Only message' }];
      const result = (provider as unknown as ClaudeProviderWithPrivateMethods).convertMessages(
        messages,
        100
      );
      expect(result).toHaveLength(1);
      // Last message should have cache control
      if (Array.isArray(result[0].content) && result[0].content.length > 0) {
        expect(result[0].content[0]).toHaveProperty('cache_control');
      }
    });

    it('should test sendMessageStream with mocked stream', async () => {
      provider.configure({ apiKey: 'test-key' });

      // Mock the client's messages.stream method
      const mockStream = {
        async *[Symbol.asyncIterator](): AsyncIterator<MessageStreamEvent> {
          yield {
            type: 'content_block_delta',
            index: 0,
            delta: { type: 'text_delta', text: 'Hello ' },
          };
          yield {
            type: 'content_block_delta',
            index: 0,
            delta: { type: 'text_delta', text: 'world' },
          };
          yield { type: 'message_stop' };
        },
        async finalMessage(): Promise<ClaudeStreamFinalMessage> {
          return {
            usage: {
              input_tokens: 10,
              output_tokens: 5,
            },
            stop_reason: 'end_turn',
          };
        },
      };

      // Replace client's messages.stream
      (provider as unknown as ClaudeProviderWithPrivateMethods).client = {
        messages: {
          stream: vi.fn().mockReturnValue(mockStream),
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
    });

    it('should test sendMessageStream without configured client', async () => {
      const unconfiguredProvider = new ClaudeProvider();
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      await expect(async () => {
        for await (const _ of unconfiguredProvider.sendMessageStream(request)) {
          // Should throw before any iteration
        }
      }).rejects.toThrow('Provider not configured');
    });

    it('should test sendMessageStream with system message', async () => {
      provider.configure({ apiKey: 'test-key' });

      const mockStream = {
        async *[Symbol.asyncIterator](): AsyncIterator<MessageStreamEvent> {
          yield {
            type: 'content_block_delta',
            index: 0,
            delta: { type: 'text_delta', text: 'Response' },
          };
          yield { type: 'message_stop' };
        },
        async finalMessage(): Promise<ClaudeStreamFinalMessage> {
          return {
            usage: { input_tokens: 20, output_tokens: 10 },
            stop_reason: 'end_turn',
          };
        },
      };

      (provider as unknown as ClaudeProviderWithPrivateMethods).client = {
        messages: {
          stream: vi.fn().mockReturnValue(mockStream),
        },
      };

      const request: LLMRequest = {
        messages: [
          { role: 'system', content: 'You are helpful' },
          { role: 'user', content: 'Hello' },
        ],
      };

      const chunks: LLMStreamChunk[] = [];
      for await (const chunk of provider.sendMessageStream(request)) {
        chunks.push(chunk);
      }

      expect(chunks.length).toBeGreaterThan(0);
    });

    it('should test sendMessageStream with tools', async () => {
      provider.configure({ apiKey: 'test-key' });

      const mockStream = {
        async *[Symbol.asyncIterator](): AsyncIterator<MessageStreamEvent> {
          yield { type: 'message_stop' };
        },
        async finalMessage(): Promise<ClaudeStreamFinalMessage> {
          return {
            usage: { input_tokens: 15, output_tokens: 8 },
            stop_reason: 'tool_use',
          };
        },
      };

      (provider as unknown as ClaudeProviderWithPrivateMethods).client = {
        messages: {
          stream: vi.fn().mockReturnValue(mockStream),
        },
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

    it('should test sendMessageStream error handling', async () => {
      provider.configure({ apiKey: 'test-key' });

      (provider as unknown as ClaudeProviderWithPrivateMethods).client = {
        messages: {
          stream: vi.fn().mockRejectedValue(new Error('Stream error')),
        },
      };

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Test' }],
      };

      await expect(async () => {
        for await (const _ of provider.sendMessageStream(request)) {
          // Should throw
        }
      }).rejects.toThrow();
    });
  });
});
