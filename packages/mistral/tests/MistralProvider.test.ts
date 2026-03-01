/**
 * MistralProvider Integration and Unit Tests
 * Tests the Mistral AI provider implementation
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MistralProvider } from '../src/MistralProvider.js';
import type { MistralProviderConfig } from '../src/MistralProvider.js';
import type { LLMRequest, LLMMessage, ContentPart, Tool, LLMStreamChunk } from '@anyai/core';
import { AIProviderError } from '@anyai/core';
import type * as MistralTypes from '@mistralai/mistralai/models/components';

/**
 * Type definitions for testing private methods
 */
interface MistralProviderWithPrivateMethods extends MistralProvider {
  convertMessages(messages: LLMMessage[]): MistralTypes.Messages[];
  convertContentParts(parts: ContentPart[]): string | MistralTypes.ContentChunk[];
  convertTools(tools: Tool[]): MistralTypes.Tool[];
  convertResponse(response: MistralTypes.ChatCompletionResponse): {
    content: string;
    usage: {
      inputTokens: number;
      outputTokens: number;
      totalTokens: number;
    };
    finishReason: 'stop' | 'length' | 'content_filter' | 'tool_calls';
    model: string;
    toolCalls?: Array<{ id: string; name: string; input: Record<string, unknown> }>;
  };
  convertFinishReason(
    reason: string | null | undefined
  ): 'stop' | 'length' | 'content_filter' | 'tool_calls';
  extractTextFromContentChunks(
    content: string | MistralTypes.ContentChunk[] | null | undefined
  ): string;
  getAudioFormat(mimeType?: string): string;
  getAudioExtension(mimeType?: string): string;
  getModelModalities(modelId: string): string[];
  getDefaultModels(): Array<{
    id: string;
    name: string;
    description: string;
    contextWindow: number;
    maxOutputTokens: number;
    supportedModalities: string[];
  }>;
  handleError(error: Error | AIProviderError): AIProviderError;
  ensureConfigured(): void;
  client: {
    chat: {
      stream: (params: unknown) => AsyncIterable<{
        data?: {
          choices?: Array<{
            index: number;
            delta?: {
              content?: string | MistralTypes.ContentChunk[];
              toolCalls?: Array<{
                id?: string;
                function?: {
                  name?: string;
                  arguments?: string | Record<string, unknown>;
                };
              }>;
            };
            finishReason?: string;
          }>;
          usage?: {
            promptTokens?: number;
            completionTokens?: number;
          };
        };
      }>;
    };
  } | null;
}

describe('Index exports', () => {
  it('should export MistralProvider', async () => {
    const module = await import('../src/index.js');
    expect(module.MistralProvider).toBeDefined();
    expect(typeof module.MistralProvider).toBe('function');
  });
});

describe('MistralProvider - Basic Configuration', () => {
  let provider: MistralProvider;

  beforeEach(() => {
    provider = new MistralProvider();
  });

  describe('Provider Metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('Mistral AI');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support text and audio modalities', () => {
      expect(provider.supportedModalities).toEqual(['text', 'audio']);
    });

    it('should support streaming', () => {
      expect(provider.supportsStreaming).toBe(true);
    });

    it('should support tool use', () => {
      expect(provider.supportsToolUse).toBe(true);
    });
  });

  describe('validateConfig', () => {
    it('should validate config with valid API key', () => {
      const config: MistralProviderConfig = {
        apiKey: 'test-api-key-123',
      };

      const isValid = provider.validateConfig(config);
      expect(isValid).toBe(true);
    });

    it('should reject config with empty API key', () => {
      const config: MistralProviderConfig = {
        apiKey: '',
      };

      const isValid = provider.validateConfig(config);
      expect(isValid).toBe(false);
    });

    it('should reject config without API key', () => {
      const config = {} as MistralProviderConfig;

      const isValid = provider.validateConfig(config);
      expect(isValid).toBe(false);
    });
  });

  describe('configure', () => {
    it('should configure provider with valid config', () => {
      const config: MistralProviderConfig = {
        apiKey: 'test-api-key-123',
        model: 'mistral-large-latest',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should throw error with invalid config', () => {
      const config: MistralProviderConfig = {
        apiKey: '',
      };

      expect(() => provider.configure(config)).toThrow('Invalid configuration');
    });

    it('should configure with all options', () => {
      const config: MistralProviderConfig = {
        apiKey: 'test-key',
        model: 'mistral-large-latest',
        maxTokens: 4096,
        temperature: 0.7,
        topP: 0.9,
        stopSequences: ['STOP'],
        baseURL: 'https://api.mistral.ai',
        timeout: 30000,
      };

      expect(() => provider.configure(config)).not.toThrow();
    });
  });

  describe('ensureConfigured', () => {
    it('should throw error when not configured', async () => {
      await expect(provider.sendMessage({ messages: [] })).rejects.toThrow('not configured');
    });
  });
});

describe('Unit Tests for Helper Methods', () => {
  let provider: MistralProvider;

  beforeEach(() => {
    provider = new MistralProvider();
    provider.configure({ apiKey: 'test-key' });
  });

  describe('convertMessages', () => {
    it('should convert system messages', () => {
      const messages: LLMMessage[] = [{ role: 'system', content: 'You are a helpful assistant.' }];

      const result = (provider as MistralProviderWithPrivateMethods).convertMessages(messages);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        role: 'system',
        content: 'You are a helpful assistant.',
      });
    });

    it('should convert user messages with string content', () => {
      const messages: LLMMessage[] = [{ role: 'user', content: 'Hello' }];

      const result = (provider as MistralProviderWithPrivateMethods).convertMessages(messages);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        role: 'user',
        content: 'Hello',
      });
    });

    it('should convert assistant messages', () => {
      const messages: LLMMessage[] = [{ role: 'assistant', content: 'Hi there!' }];

      const result = (provider as MistralProviderWithPrivateMethods).convertMessages(messages);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        role: 'assistant',
        content: 'Hi there!',
      });
    });

    it('should convert user messages with multimodal content', () => {
      const messages: LLMMessage[] = [
        {
          role: 'user',
          content: [
            { type: 'text', text: 'What is this?' },
            { type: 'image', source: { type: 'base64', data: 'abc123', mimeType: 'image/jpeg' } },
          ],
        },
      ];

      const result = (provider as MistralProviderWithPrivateMethods).convertMessages(messages);

      expect(result).toHaveLength(1);
      expect(result[0].role).toBe('user');
      expect(Array.isArray(result[0].content)).toBe(true);
    });

    it('should convert multiple messages of different roles', () => {
      const messages: LLMMessage[] = [
        { role: 'system', content: 'System prompt' },
        { role: 'user', content: 'User message' },
        { role: 'assistant', content: 'Assistant response' },
        { role: 'user', content: 'Another user message' },
      ];

      const result = (provider as MistralProviderWithPrivateMethods).convertMessages(messages);

      expect(result).toHaveLength(4);
      expect(result[0].role).toBe('system');
      expect(result[1].role).toBe('user');
      expect(result[2].role).toBe('assistant');
      expect(result[3].role).toBe('user');
    });

    it('should handle empty messages array', () => {
      const messages: LLMMessage[] = [];

      const result = (provider as MistralProviderWithPrivateMethods).convertMessages(messages);

      expect(result).toHaveLength(0);
    });
  });

  describe('convertContentParts', () => {
    it('should convert text-only parts to string', () => {
      const parts: ContentPart[] = [
        { type: 'text', text: 'Hello ' },
        { type: 'text', text: 'world' },
      ];

      const result = (provider as MistralProviderWithPrivateMethods).convertContentParts(parts);

      expect(typeof result).toBe('string');
      expect(result).toBe('Hello world');
    });

    it('should convert single text part to string', () => {
      const parts: ContentPart[] = [{ type: 'text', text: 'Single text' }];

      const result = (provider as MistralProviderWithPrivateMethods).convertContentParts(parts);

      expect(typeof result).toBe('string');
      expect(result).toBe('Single text');
    });

    it('should convert text and image to chunks array', () => {
      const parts: ContentPart[] = [
        { type: 'text', text: 'What is this?' },
        { type: 'image', source: { type: 'base64', data: 'xyz789', mimeType: 'image/png' } },
      ];

      const result = (provider as MistralProviderWithPrivateMethods).convertContentParts(parts);

      expect(Array.isArray(result)).toBe(true);
      const chunks = result as MistralTypes.ContentChunk[];
      expect(chunks).toHaveLength(2);
      expect(chunks[0]).toEqual({ type: 'text', text: 'What is this?' });
      expect(chunks[1]).toHaveProperty('type', 'image_url');
      expect(chunks[1]).toHaveProperty('imageUrl');
    });

    it('should convert base64 image correctly', () => {
      const parts: ContentPart[] = [
        { type: 'image', source: { type: 'base64', data: 'abc123', mimeType: 'image/jpeg' } },
      ];

      const result = (provider as MistralProviderWithPrivateMethods).convertContentParts(parts);

      expect(Array.isArray(result)).toBe(true);
      const chunks = result as MistralTypes.ContentChunk[];
      expect(chunks).toHaveLength(1);
      expect(chunks[0]).toHaveProperty('type', 'image_url');
      expect((chunks[0] as { imageUrl: string }).imageUrl).toBe('data:image/jpeg;base64,abc123');
    });

    it('should convert URL image correctly', () => {
      const parts: ContentPart[] = [
        { type: 'image', source: { type: 'url', data: 'https://example.com/image.jpg' } },
      ];

      const result = (provider as MistralProviderWithPrivateMethods).convertContentParts(parts);

      expect(Array.isArray(result)).toBe(true);
      const chunks = result as MistralTypes.ContentChunk[];
      expect(chunks).toHaveLength(1);
      expect(chunks[0]).toHaveProperty('type', 'image_url');
      expect((chunks[0] as { imageUrl: string }).imageUrl).toBe('https://example.com/image.jpg');
    });

    it('should handle audio content', () => {
      const parts: ContentPart[] = [
        { type: 'audio', source: { type: 'base64', data: 'audio123', mimeType: 'audio/wav' } },
      ];

      const result = (provider as MistralProviderWithPrivateMethods).convertContentParts(parts);

      expect(Array.isArray(result)).toBe(true);
      const chunks = result as MistralTypes.ContentChunk[];
      expect(chunks).toHaveLength(1);
      expect(chunks[0]).toHaveProperty('type', 'text');
      expect((chunks[0] as { text: string }).text).toContain('[Audio:');
    });

    it('should handle mixed content types', () => {
      const parts: ContentPart[] = [
        { type: 'text', text: 'Check this:' },
        { type: 'image', source: { type: 'url', data: 'https://example.com/img.png' } },
        { type: 'text', text: 'What do you see?' },
      ];

      const result = (provider as MistralProviderWithPrivateMethods).convertContentParts(parts);

      expect(Array.isArray(result)).toBe(true);
      const chunks = result as MistralTypes.ContentChunk[];
      expect(chunks).toHaveLength(3);
      expect(chunks[0]).toHaveProperty('type', 'text');
      expect(chunks[1]).toHaveProperty('type', 'image_url');
      expect(chunks[2]).toHaveProperty('type', 'text');
    });

    it('should handle empty parts array', () => {
      const parts: ContentPart[] = [];

      const result = (provider as MistralProviderWithPrivateMethods).convertContentParts(parts);

      expect(typeof result).toBe('string');
      expect(result).toBe('');
    });
  });

  describe('convertTools', () => {
    it('should convert single tool', () => {
      const tools: Tool[] = [
        {
          name: 'get_weather',
          description: 'Get weather information',
          inputSchema: {
            type: 'object',
            properties: {
              location: { type: 'string' },
            },
            required: ['location'],
          },
        },
      ];

      const result = (provider as MistralProviderWithPrivateMethods).convertTools(tools);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        type: 'function',
        function: {
          name: 'get_weather',
          description: 'Get weather information',
          parameters: {
            type: 'object',
            properties: {
              location: { type: 'string' },
            },
            required: ['location'],
          },
        },
      });
    });

    it('should convert multiple tools', () => {
      const tools: Tool[] = [
        {
          name: 'tool1',
          description: 'First tool',
          inputSchema: { type: 'object', properties: {}, required: [] },
        },
        {
          name: 'tool2',
          description: 'Second tool',
          inputSchema: { type: 'object', properties: {}, required: [] },
        },
      ];

      const result = (provider as MistralProviderWithPrivateMethods).convertTools(tools);

      expect(result).toHaveLength(2);
      expect(result[0].function?.name).toBe('tool1');
      expect(result[1].function?.name).toBe('tool2');
    });

    it('should handle empty tools array', () => {
      const tools: Tool[] = [];

      const result = (provider as MistralProviderWithPrivateMethods).convertTools(tools);

      expect(result).toHaveLength(0);
    });
  });

  describe('convertResponse', () => {
    it('should convert text response', () => {
      const response: MistralTypes.ChatCompletionResponse = {
        id: 'msg_123',
        object: 'chat.completion',
        created: 1234567890,
        model: 'mistral-large-latest',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: 'Hello, how can I help?',
            },
            finishReason: 'stop',
          },
        ],
        usage: {
          promptTokens: 10,
          completionTokens: 5,
          totalTokens: 15,
        },
      };

      const result = (provider as MistralProviderWithPrivateMethods).convertResponse(response);

      expect(result.content).toBe('Hello, how can I help?');
      expect(result.usage.inputTokens).toBe(10);
      expect(result.usage.outputTokens).toBe(5);
      expect(result.usage.totalTokens).toBe(15);
      expect(result.finishReason).toBe('stop');
      expect(result.model).toBe('mistral-large-latest');
    });

    it('should convert response with tool calls', () => {
      const response: MistralTypes.ChatCompletionResponse = {
        id: 'msg_456',
        object: 'chat.completion',
        created: 1234567890,
        model: 'mistral-large-latest',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: '',
              toolCalls: [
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
            finishReason: 'tool_calls',
          },
        ],
        usage: {
          promptTokens: 20,
          completionTokens: 10,
          totalTokens: 30,
        },
      };

      const result = (provider as MistralProviderWithPrivateMethods).convertResponse(response);

      expect(result.toolCalls).toBeDefined();
      expect(result.toolCalls).toHaveLength(1);
      expect(result.toolCalls?.[0]).toEqual({
        id: 'call_123',
        name: 'get_weather',
        input: { location: 'London' },
      });
      expect(result.finishReason).toBe('tool_calls');
    });

    it('should convert response with content chunks', () => {
      const response: MistralTypes.ChatCompletionResponse = {
        id: 'msg_789',
        object: 'chat.completion',
        created: 1234567890,
        model: 'mistral-large-latest',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: [
                { type: 'text', text: 'Part 1. ' },
                { type: 'text', text: 'Part 2.' },
              ],
            },
            finishReason: 'stop',
          },
        ],
        usage: {
          promptTokens: 5,
          completionTokens: 8,
          totalTokens: 13,
        },
      };

      const result = (provider as MistralProviderWithPrivateMethods).convertResponse(response);

      expect(result.content).toBe('Part 1. Part 2.');
    });

    it('should handle response without usage', () => {
      const response: MistralTypes.ChatCompletionResponse = {
        id: 'msg_999',
        object: 'chat.completion',
        created: 1234567890,
        model: 'mistral-large-latest',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: 'Test',
            },
            finishReason: 'stop',
          },
        ],
      };

      const result = (provider as MistralProviderWithPrivateMethods).convertResponse(response);

      expect(result.usage.inputTokens).toBe(0);
      expect(result.usage.outputTokens).toBe(0);
      expect(result.usage.totalTokens).toBe(0);
    });

    it('should throw error when no choices in response', () => {
      const response: MistralTypes.ChatCompletionResponse = {
        id: 'msg_empty',
        object: 'chat.completion',
        created: 1234567890,
        model: 'mistral-large-latest',
        choices: [],
      };

      expect(() => {
        (provider as MistralProviderWithPrivateMethods).convertResponse(response);
      }).toThrow('No choices in response');
    });
  });

  describe('convertFinishReason', () => {
    it('should convert stop reason', () => {
      const result = (provider as MistralProviderWithPrivateMethods).convertFinishReason('stop');
      expect(result).toBe('stop');
    });

    it('should convert length reason', () => {
      const result = (provider as MistralProviderWithPrivateMethods).convertFinishReason('length');
      expect(result).toBe('length');
    });

    it('should convert model_length reason', () => {
      const result = (provider as MistralProviderWithPrivateMethods).convertFinishReason(
        'model_length'
      );
      expect(result).toBe('length');
    });

    it('should convert error reason to content_filter', () => {
      const result = (provider as MistralProviderWithPrivateMethods).convertFinishReason('error');
      expect(result).toBe('content_filter');
    });

    it('should convert tool_calls reason', () => {
      const result = (provider as MistralProviderWithPrivateMethods).convertFinishReason(
        'tool_calls'
      );
      expect(result).toBe('tool_calls');
    });

    it('should default unknown reasons to stop', () => {
      const result = (provider as MistralProviderWithPrivateMethods).convertFinishReason(
        'unknown_reason'
      );
      expect(result).toBe('stop');
    });

    it('should handle null reason', () => {
      const result = (provider as MistralProviderWithPrivateMethods).convertFinishReason(null);
      expect(result).toBe('stop');
    });

    it('should handle undefined reason', () => {
      const result = (provider as MistralProviderWithPrivateMethods).convertFinishReason(undefined);
      expect(result).toBe('stop');
    });
  });

  describe('extractTextFromContentChunks', () => {
    it('should return string content as-is', () => {
      const result = (provider as MistralProviderWithPrivateMethods).extractTextFromContentChunks(
        'Hello world'
      );
      expect(result).toBe('Hello world');
    });

    it('should extract text from single chunk', () => {
      const chunks: MistralTypes.ContentChunk[] = [{ type: 'text', text: 'Single chunk' }];

      const result = (provider as MistralProviderWithPrivateMethods).extractTextFromContentChunks(
        chunks
      );
      expect(result).toBe('Single chunk');
    });

    it('should extract text from multiple chunks', () => {
      const chunks: MistralTypes.ContentChunk[] = [
        { type: 'text', text: 'First ' },
        { type: 'text', text: 'Second ' },
        { type: 'text', text: 'Third' },
      ];

      const result = (provider as MistralProviderWithPrivateMethods).extractTextFromContentChunks(
        chunks
      );
      expect(result).toBe('First Second Third');
    });

    it('should filter out non-text chunks', () => {
      const chunks = [
        { type: 'text', text: 'Text part' },
        { type: 'image_url', imageUrl: 'https://example.com/img.jpg' },
        { type: 'text', text: ' More text' },
      ] as MistralTypes.ContentChunk[];

      const result = (provider as MistralProviderWithPrivateMethods).extractTextFromContentChunks(
        chunks
      );
      expect(result).toBe('Text part More text');
    });

    it('should handle null content', () => {
      const result = (provider as MistralProviderWithPrivateMethods).extractTextFromContentChunks(
        null
      );
      expect(result).toBe('');
    });

    it('should handle undefined content', () => {
      const result = (provider as MistralProviderWithPrivateMethods).extractTextFromContentChunks(
        undefined
      );
      expect(result).toBe('');
    });

    it('should handle empty array', () => {
      const result = (provider as MistralProviderWithPrivateMethods).extractTextFromContentChunks(
        []
      );
      expect(result).toBe('');
    });
  });

  describe('getAudioFormat', () => {
    it('should detect wav format', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getAudioFormat('audio/wav');
      expect(result).toBe('wav');
    });

    it('should detect mp3 format', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getAudioFormat('audio/mp3');
      expect(result).toBe('mp3');
    });

    it('should detect opus format', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getAudioFormat('audio/opus');
      expect(result).toBe('opus');
    });

    it('should detect flac format', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getAudioFormat('audio/flac');
      expect(result).toBe('flac');
    });

    it('should default to wav for unknown format', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getAudioFormat(
        'audio/unknown'
      );
      expect(result).toBe('wav');
    });

    it('should default to wav for undefined', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getAudioFormat(undefined);
      expect(result).toBe('wav');
    });
  });

  describe('getAudioExtension', () => {
    it('should return wav extension', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getAudioExtension('audio/wav');
      expect(result).toBe('wav');
    });

    it('should return mp3 extension for audio/mp3', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getAudioExtension('audio/mp3');
      expect(result).toBe('mp3');
    });

    it('should return mp3 extension for audio/mpeg', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getAudioExtension(
        'audio/mpeg'
      );
      expect(result).toBe('mp3');
    });

    it('should return opus extension', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getAudioExtension(
        'audio/opus'
      );
      expect(result).toBe('opus');
    });

    it('should return flac extension', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getAudioExtension(
        'audio/flac'
      );
      expect(result).toBe('flac');
    });

    it('should return ogg extension', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getAudioExtension('audio/ogg');
      expect(result).toBe('ogg');
    });

    it('should return aac extension', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getAudioExtension('audio/aac');
      expect(result).toBe('aac');
    });

    it('should default to wav for unknown format', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getAudioExtension(
        'audio/unknown'
      );
      expect(result).toBe('wav');
    });

    it('should default to wav for undefined', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getAudioExtension(undefined);
      expect(result).toBe('wav');
    });
  });

  describe('getModelModalities', () => {
    it('should return text and audio for voxtral models', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getModelModalities(
        'voxtral-mini-latest'
      );
      expect(result).toEqual(['text', 'audio']);
    });

    it('should return text and audio for Voxtral (uppercase)', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getModelModalities(
        'VOXTRAL-large'
      );
      expect(result).toEqual(['text', 'audio']);
    });

    it('should return text and image for pixtral models', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getModelModalities(
        'pixtral-large-latest'
      );
      expect(result).toEqual(['text', 'image']);
    });

    it('should return text and image for Pixtral (uppercase)', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getModelModalities(
        'PIXTRAL-12b'
      );
      expect(result).toEqual(['text', 'image']);
    });

    it('should return text only for other models', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getModelModalities(
        'mistral-large-latest'
      );
      expect(result).toEqual(['text']);
    });

    it('should return text only for codestral', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getModelModalities(
        'codestral-latest'
      );
      expect(result).toEqual(['text']);
    });

    it('should return text only for ministral', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getModelModalities(
        'ministral-8b-latest'
      );
      expect(result).toEqual(['text']);
    });
  });

  describe('getDefaultModels', () => {
    it('should return array of default models', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getDefaultModels();

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should include mistral-large-latest', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getDefaultModels();
      const model = result.find((m) => m.id === 'mistral-large-latest');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Mistral Large');
      expect(model?.contextWindow).toBe(128000);
      expect(model?.supportedModalities).toEqual(['text']);
    });

    it('should include codestral-latest', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getDefaultModels();
      const model = result.find((m) => m.id === 'codestral-latest');

      expect(model).toBeDefined();
      expect(model?.name).toBe('Codestral');
    });

    it('should include pixtral models with image support', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getDefaultModels();
      const pixtralModels = result.filter((m) => m.id.includes('pixtral'));

      expect(pixtralModels.length).toBeGreaterThan(0);
      pixtralModels.forEach((model) => {
        expect(model.supportedModalities).toContain('image');
      });
    });

    it('should include ministral models', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getDefaultModels();
      const ministralModels = result.filter((m) => m.id.includes('ministral'));

      expect(ministralModels.length).toBeGreaterThan(0);
      ministralModels.forEach((model) => {
        expect(model.supportedModalities).toEqual(['text']);
      });
    });

    it('should have all required fields for each model', () => {
      const result = (provider as MistralProviderWithPrivateMethods).getDefaultModels();

      result.forEach((model) => {
        expect(model.id).toBeTruthy();
        expect(model.name).toBeTruthy();
        expect(model.description).toBeTruthy();
        expect(model.contextWindow).toBeGreaterThan(0);
        expect(model.maxOutputTokens).toBeGreaterThan(0);
        expect(Array.isArray(model.supportedModalities)).toBe(true);
      });
    });
  });

  describe('handleError', () => {
    it('should handle error with statusCode', () => {
      const error = Object.assign(new Error('Rate limit exceeded'), { statusCode: 429 });

      const result = (provider as MistralProviderWithPrivateMethods).handleError(error);

      expect(result.message).toBe('Rate limit exceeded');
      expect(result.code).toBe('API_ERROR');
      expect(result.statusCode).toBe(429);
      expect(result.provider).toBe('Mistral AI');
    });

    it('should handle Error object without statusCode', () => {
      const error = new Error('Something went wrong');

      const result = (provider as MistralProviderWithPrivateMethods).handleError(error);

      expect(result.message).toBe('Something went wrong');
      expect(result.code).toBe('API_ERROR');
      expect(result.statusCode).toBeUndefined();
    });

    it('should handle regular Error object', () => {
      const error = new Error('Test error');

      const result = (provider as MistralProviderWithPrivateMethods).handleError(error);

      expect(result.message).toBe('Test error');
      expect(result.code).toBe('API_ERROR');
    });

    it('should pass through AIProviderError', () => {
      const error = new AIProviderError('Custom error', 'CUSTOM_CODE', 500, 'Mistral AI');

      const result = (provider as MistralProviderWithPrivateMethods).handleError(error);

      expect(result.message).toBe('Custom error');
      expect(result.code).toBe('CUSTOM_CODE');
      expect(result.statusCode).toBe(500);
    });
  });

  describe('ensureConfigured', () => {
    it('should not throw when configured', () => {
      expect(() => {
        (provider as MistralProviderWithPrivateMethods).ensureConfigured();
      }).not.toThrow();
    });

    it('should throw when not configured', () => {
      const unconfiguredProvider = new MistralProvider();

      expect(() => {
        (unconfiguredProvider as MistralProviderWithPrivateMethods).ensureConfigured();
      }).toThrow('Provider not configured');
    });

    it('should throw with correct error details', () => {
      const unconfiguredProvider = new MistralProvider();

      try {
        (unconfiguredProvider as MistralProviderWithPrivateMethods).ensureConfigured();
        fail('Should have thrown');
      } catch (error: unknown) {
        expect(error).toBeDefined();
        if (error && typeof error === 'object' && 'code' in error) {
          expect((error as { code: string }).code).toBe('NOT_CONFIGURED');
        }
        if (error && typeof error === 'object' && 'provider' in error) {
          expect((error as { provider: string }).provider).toBe('Mistral AI');
        }
      }
    });
  });

  describe('sendMessageStream with mocks', () => {
    it('should stream content chunks', async () => {
      provider.configure({ apiKey: 'test-key' });

      const mockStream = {
        async *[Symbol.asyncIterator](): AsyncIterableIterator<unknown> {
          yield {
            data: {
              choices: [
                {
                  index: 0,
                  delta: { content: 'Hello ' },
                  finishReason: undefined,
                },
              ],
            },
          };
          yield {
            data: {
              choices: [
                {
                  index: 0,
                  delta: { content: 'world' },
                  finishReason: undefined,
                },
              ],
            },
          };
          yield {
            data: {
              choices: [
                {
                  index: 0,
                  delta: {},
                  finishReason: 'stop',
                },
              ],
              usage: {
                promptTokens: 5,
                completionTokens: 2,
              },
            },
          };
        },
      };

      (provider as MistralProviderWithPrivateMethods).client = {
        chat: {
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

    it('should handle tool calls in stream', async () => {
      provider.configure({ apiKey: 'test-key' });

      const mockStream = {
        async *[Symbol.asyncIterator](): AsyncIterableIterator<unknown> {
          yield {
            data: {
              choices: [
                {
                  index: 0,
                  delta: {
                    toolCalls: [
                      {
                        id: 'call_123',
                        function: {
                          name: 'get_weather',
                          arguments: '{"location":"Paris"}',
                        },
                      },
                    ],
                  },
                  finishReason: undefined,
                },
              ],
            },
          };
          yield {
            data: {
              choices: [
                {
                  index: 0,
                  delta: {},
                  finishReason: 'tool_calls',
                },
              ],
              usage: {
                promptTokens: 10,
                completionTokens: 5,
              },
            },
          };
        },
      };

      (provider as MistralProviderWithPrivateMethods).client = {
        chat: {
          stream: vi.fn().mockReturnValue(mockStream),
        },
      };

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'What is the weather?' }],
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

      expect(chunks.some((c) => c.type === 'tool_call')).toBe(true);
      const toolCallChunk = chunks.find((c) => c.type === 'tool_call');
      expect(toolCallChunk?.toolCall?.name).toBe('get_weather');
    });

    it('should handle stream errors', async () => {
      provider.configure({ apiKey: 'test-key' });

      (provider as MistralProviderWithPrivateMethods).client = {
        chat: {
          stream: vi.fn().mockRejectedValue(new Error('Stream failed')),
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

  describe('countTokens', () => {
    it('should approximate token count', () => {
      const text = 'This is a test message';
      const count = provider.countTokens(text);

      // Approximation: ~4 characters per token
      expect(count).toBeGreaterThan(0);
      expect(count).toBe(Math.ceil(text.length / 4));
    });

    it('should handle empty string', () => {
      const count = provider.countTokens('');
      expect(count).toBe(0);
    });

    it('should handle long text', () => {
      const text = 'a'.repeat(1000);
      const count = provider.countTokens(text);
      expect(count).toBe(250); // 1000 / 4
    });
  });

  describe('listModels', () => {
    it('should return default models when API call fails', async () => {
      provider.configure({ apiKey: 'test-key' });

      (provider as MistralProviderWithPrivateMethods).client = {
        chat: {
          stream: vi.fn(),
        },
      } as unknown as MistralProviderWithPrivateMethods['client'];

      // Mock models.list to throw error
      if ((provider as MistralProviderWithPrivateMethods).client) {
        Object.assign((provider as MistralProviderWithPrivateMethods).client, {
          models: {
            list: vi.fn().mockRejectedValue(new Error('API failed')),
          },
        });
      }

      const models = await provider.listModels();

      expect(Array.isArray(models)).toBe(true);
      expect(models.length).toBeGreaterThan(0);
    });

    it('should return default models when response has no data', async () => {
      provider.configure({ apiKey: 'test-key' });

      (provider as MistralProviderWithPrivateMethods).client = {
        chat: {
          stream: vi.fn(),
        },
      } as unknown as MistralProviderWithPrivateMethods['client'];

      // Mock models.list to return empty data
      if ((provider as MistralProviderWithPrivateMethods).client) {
        Object.assign((provider as MistralProviderWithPrivateMethods).client, {
          models: {
            list: vi.fn().mockResolvedValue({ data: null }),
          },
        });
      }

      const models = await provider.listModels();

      expect(Array.isArray(models)).toBe(true);
      expect(models.length).toBeGreaterThan(0);
    });

    it('should process model data from API', async () => {
      provider.configure({ apiKey: 'test-key' });

      (provider as MistralProviderWithPrivateMethods).client = {
        chat: {
          stream: vi.fn(),
        },
      } as unknown as MistralProviderWithPrivateMethods['client'];

      // Mock models.list to return model data
      if ((provider as MistralProviderWithPrivateMethods).client) {
        Object.assign((provider as MistralProviderWithPrivateMethods).client, {
          models: {
            list: vi.fn().mockResolvedValue({
              data: [
                {
                  id: 'test-model',
                  name: 'Test Model',
                  description: 'A test model',
                  maxContextLength: 64000,
                },
                {
                  id: 'pixtral-test',
                  name: 'Pixtral Test',
                  maxContextLength: 128000,
                },
              ],
            }),
          },
        });
      }

      const models = await provider.listModels();

      expect(models).toHaveLength(2);
      expect(models[0].id).toBe('test-model');
      expect(models[0].contextWindow).toBe(64000);
      expect(models[1].id).toBe('pixtral-test');
      expect(models[1].supportedModalities).toContain('image');
    });
  });

  describe('healthCheck', () => {
    it('should return false when not configured', async () => {
      const unconfiguredProvider = new MistralProvider();
      const result = await unconfiguredProvider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true when configured', async () => {
      provider.configure({ apiKey: 'test-key' });
      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });
  });

  describe('sendMessage error handling', () => {
    it('should throw when not configured', async () => {
      const unconfiguredProvider = new MistralProvider();
      const request = {
        messages: [{ role: 'user' as const, content: 'test' }],
      };

      await expect(unconfiguredProvider.sendMessage(request)).rejects.toThrow();
    });

    it('should handle API errors', async () => {
      provider.configure({ apiKey: 'test-key' });

      (provider as MistralProviderWithPrivateMethods).client = {
        chat: {
          stream: vi.fn(),
        },
      } as unknown as MistralProviderWithPrivateMethods['client'];

      // Mock chat.complete to throw error
      if ((provider as MistralProviderWithPrivateMethods).client) {
        const error = Object.assign(new Error('Rate limited'), { statusCode: 429 });
        Object.assign((provider as MistralProviderWithPrivateMethods).client, {
          chat: {
            complete: vi.fn().mockRejectedValue(error),
            stream: vi.fn(),
          },
        });
      }

      const request = {
        messages: [{ role: 'user' as const, content: 'test' }],
      };

      await expect(provider.sendMessage(request)).rejects.toThrow('Rate limited');
    });
  });

  describe('Mistral-specific features error handling', () => {
    it('searchWeb should handle errors', async () => {
      provider.configure({ apiKey: 'test-key' });

      (provider as MistralProviderWithPrivateMethods).client = {
        chat: {
          stream: vi.fn(),
        },
      } as unknown as MistralProviderWithPrivateMethods['client'];

      // Mock beta.agents.create to throw error
      if ((provider as MistralProviderWithPrivateMethods).client) {
        Object.assign((provider as MistralProviderWithPrivateMethods).client, {
          beta: {
            agents: {
              create: vi.fn().mockRejectedValue(new Error('Agent creation failed')),
            },
          },
        });
      }

      await expect(provider.searchWeb('test query')).rejects.toThrow();
    });

    it('generateImage should handle errors', async () => {
      provider.configure({ apiKey: 'test-key' });

      (provider as MistralProviderWithPrivateMethods).client = {
        chat: {
          stream: vi.fn(),
        },
      } as unknown as MistralProviderWithPrivateMethods['client'];

      // Mock beta.agents.create to throw error
      if ((provider as MistralProviderWithPrivateMethods).client) {
        Object.assign((provider as MistralProviderWithPrivateMethods).client, {
          beta: {
            agents: {
              create: vi.fn().mockRejectedValue(new Error('Image generation failed')),
            },
          },
        });
      }

      await expect(provider.generateImage('test prompt')).rejects.toThrow();
    });

    it('executeCode should handle errors', async () => {
      provider.configure({ apiKey: 'test-key' });

      (provider as MistralProviderWithPrivateMethods).client = {
        chat: {
          stream: vi.fn(),
        },
      } as unknown as MistralProviderWithPrivateMethods['client'];

      // Mock beta.agents.create to throw error
      if ((provider as MistralProviderWithPrivateMethods).client) {
        Object.assign((provider as MistralProviderWithPrivateMethods).client, {
          beta: {
            agents: {
              create: vi.fn().mockRejectedValue(new Error('Code execution failed')),
            },
          },
        });
      }

      await expect(provider.executeCode('print("test")', 'python')).rejects.toThrow();
    });

    it('extractText should handle errors', async () => {
      provider.configure({ apiKey: 'test-key' });

      (provider as MistralProviderWithPrivateMethods).client = {
        chat: {
          stream: vi.fn(),
        },
      } as unknown as MistralProviderWithPrivateMethods['client'];

      // Mock chat.complete to throw error
      if ((provider as MistralProviderWithPrivateMethods).client) {
        Object.assign((provider as MistralProviderWithPrivateMethods).client, {
          chat: {
            complete: vi.fn().mockRejectedValue(new Error('OCR failed')),
            stream: vi.fn(),
          },
        });
      }

      await expect(provider.extractText({ content: 'test' })).rejects.toThrow();
    });

    it('transcribeAudio should handle errors', async () => {
      provider.configure({ apiKey: 'test-key' });

      (provider as MistralProviderWithPrivateMethods).client = {
        chat: {
          stream: vi.fn(),
        },
      } as unknown as MistralProviderWithPrivateMethods['client'];

      // Mock audio.transcriptions.complete to throw error
      if ((provider as MistralProviderWithPrivateMethods).client) {
        Object.assign((provider as MistralProviderWithPrivateMethods).client, {
          audio: {
            transcriptions: {
              complete: vi.fn().mockRejectedValue(new Error('Transcription failed')),
            },
          },
        });
      }

      await expect(provider.transcribeAudio({ content: 'test audio' })).rejects.toThrow();
    });

    it('completeCode should handle errors', async () => {
      provider.configure({ apiKey: 'test-key' });

      (provider as MistralProviderWithPrivateMethods).client = {
        chat: {
          stream: vi.fn(),
        },
      } as unknown as MistralProviderWithPrivateMethods['client'];

      // Mock fim.complete to throw error
      if ((provider as MistralProviderWithPrivateMethods).client) {
        Object.assign((provider as MistralProviderWithPrivateMethods).client, {
          fim: {
            complete: vi.fn().mockRejectedValue(new Error('FIM failed')),
          },
        });
      }

      await expect(provider.completeCode({ prompt: 'def test' })).rejects.toThrow();
    });
  });

  describe('Additional edge cases', () => {
    it('convertContentParts should handle image without mimeType', () => {
      const parts: ContentPart[] = [{ type: 'image', source: { type: 'base64', data: 'abc123' } }];

      const result = (provider as MistralProviderWithPrivateMethods).convertContentParts(parts);
      const chunks = result as MistralTypes.ContentChunk[];

      expect((chunks[0] as { imageUrl: string }).imageUrl).toContain('image/jpeg');
    });

    it('convertContentParts should handle audio without mimeType', () => {
      const parts: ContentPart[] = [
        { type: 'audio', source: { type: 'base64', data: 'audio123' } },
      ];

      const result = (provider as MistralProviderWithPrivateMethods).convertContentParts(parts);
      const chunks = result as MistralTypes.ContentChunk[];

      expect((chunks[0] as { text: string }).text).toContain('[Audio: wav]');
    });

    it('convertResponse should handle tool calls with object arguments', () => {
      const response: MistralTypes.ChatCompletionResponse = {
        id: 'msg_obj',
        object: 'chat.completion',
        created: 1234567890,
        model: 'mistral-large-latest',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: '',
              toolCalls: [
                {
                  id: 'call_obj',
                  type: 'function',
                  function: {
                    name: 'get_data',
                    arguments: { key: 'value' },
                  },
                },
              ],
            },
            finishReason: 'tool_calls',
          },
        ],
        usage: {
          promptTokens: 10,
          completionTokens: 5,
          totalTokens: 15,
        },
      };

      const result = (provider as MistralProviderWithPrivateMethods).convertResponse(response);

      expect(result.toolCalls?.[0].input).toEqual({ key: 'value' });
    });

    it('sendMessageStream should handle content chunks in delta', async () => {
      provider.configure({ apiKey: 'test-key' });

      const mockStream = {
        async *[Symbol.asyncIterator](): AsyncIterableIterator<unknown> {
          yield {
            data: {
              choices: [
                {
                  index: 0,
                  delta: {
                    content: [
                      { type: 'text', text: 'Chunk 1 ' },
                      { type: 'text', text: 'Chunk 2' },
                    ],
                  },
                },
              ],
            },
          };
          yield {
            data: {
              choices: [
                {
                  index: 0,
                  delta: {},
                  finishReason: 'stop',
                },
              ],
              usage: {
                promptTokens: 5,
                completionTokens: 2,
              },
            },
          };
        },
      };

      (provider as MistralProviderWithPrivateMethods).client = {
        chat: {
          stream: vi.fn().mockReturnValue(mockStream),
        },
      };

      const request = {
        messages: [{ role: 'user' as const, content: 'Test' }],
      };

      const chunks: LLMStreamChunk[] = [];
      for await (const chunk of provider.sendMessageStream(request)) {
        chunks.push(chunk);
      }

      const contentChunks = chunks.filter((c) => c.type === 'content');
      expect(contentChunks.length).toBeGreaterThan(0);
      expect(contentChunks[0].content).toBe('Chunk 1 Chunk 2');
    });

    it('sendMessageStream should skip empty content', async () => {
      provider.configure({ apiKey: 'test-key' });

      const mockStream = {
        async *[Symbol.asyncIterator](): AsyncIterableIterator<unknown> {
          yield {
            data: {
              choices: [
                {
                  index: 0,
                  delta: { content: '' },
                },
              ],
            },
          };
          yield {
            data: {
              choices: [
                {
                  index: 0,
                  delta: { content: 'Real content' },
                },
              ],
            },
          };
          yield {
            data: {
              choices: [
                {
                  index: 0,
                  delta: {},
                  finishReason: 'stop',
                },
              ],
              usage: {
                promptTokens: 5,
                completionTokens: 2,
              },
            },
          };
        },
      };

      (provider as MistralProviderWithPrivateMethods).client = {
        chat: {
          stream: vi.fn().mockReturnValue(mockStream),
        },
      };

      const request = {
        messages: [{ role: 'user' as const, content: 'Test' }],
      };

      const chunks: LLMStreamChunk[] = [];
      for await (const chunk of provider.sendMessageStream(request)) {
        chunks.push(chunk);
      }

      const contentChunks = chunks.filter((c) => c.type === 'content');
      expect(contentChunks).toHaveLength(1);
      expect(contentChunks[0].content).toBe('Real content');
    });

    it('sendMessageStream should handle missing choice', async () => {
      provider.configure({ apiKey: 'test-key' });

      const mockStream = {
        async *[Symbol.asyncIterator](): AsyncIterableIterator<unknown> {
          yield {
            data: {
              choices: [],
            },
          };
          yield {
            data: {
              choices: [
                {
                  index: 0,
                  delta: {},
                  finishReason: 'stop',
                },
              ],
              usage: {
                promptTokens: 5,
                completionTokens: 0,
              },
            },
          };
        },
      };

      (provider as MistralProviderWithPrivateMethods).client = {
        chat: {
          stream: vi.fn().mockReturnValue(mockStream),
        },
      };

      const request = {
        messages: [{ role: 'user' as const, content: 'Test' }],
      };

      const chunks: LLMStreamChunk[] = [];
      for await (const chunk of provider.sendMessageStream(request)) {
        chunks.push(chunk);
      }

      expect(chunks.some((c) => c.type === 'done')).toBe(true);
    });
  });
});
