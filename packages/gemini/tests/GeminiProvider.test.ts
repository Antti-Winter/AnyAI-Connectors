/**
 * GeminiProvider Integration Tests
 * Tests the Google Gemini provider implementation
 *
 * NOTE: These tests require a valid GOOGLE_API_KEY environment variable
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GeminiProvider } from '../src/GeminiProvider.js';
import type {
  LLMRequest,
  LLMMessage,
  ContentPart,
  Tool,
  LLMStreamChunk,
  LLMResponse,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Type definitions for testing private methods
 */
interface GeminiProviderWithPrivateMethods {
  convertMessages(messages: LLMMessage[]): Promise<
    Array<{
      role: string;
      parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>;
    }>
  >;
  convertContentPartsAsync(
    parts: ContentPart[]
  ): Promise<Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>>;
  convertTools(tools: Tool[]): Array<{
    functionDeclarations?: Array<{
      name: string;
      description: string;
      parameters: Record<string, unknown>;
    }>;
    codeExecution?: Record<string, never>;
  }>;
  convertResponse(response: {
    text: () => string;
    candidates?: Array<{
      finishReason: string;
      content: {
        parts: Array<{
          text?: string;
          functionCall?: { name: string; args: Record<string, unknown> };
        }>;
      };
    }>;
    usageMetadata?: {
      promptTokenCount: number;
      candidatesTokenCount: number;
      totalTokenCount: number;
    };
  }): LLMResponse;
  convertFinishReason(
    reason: string | undefined
  ): 'stop' | 'length' | 'content_filter' | 'tool_calls';
  handleError(error: Error | AIProviderError): AIProviderError;
  ensureConfigured(): void;
  getModelForRequest(request: LLMRequest): unknown;
  model: unknown;
  client: { getGenerativeModel: (params: unknown) => unknown };
}

describe('GeminiProvider', () => {
  let provider: GeminiProvider;
  const apiKey = process.env.GOOGLE_API_KEY;

  beforeEach(() => {
    provider = new GeminiProvider();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Google Gemini');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support text, image, video, and audio modalities', () => {
      expect(provider.supportedModalities).toEqual(['text', 'image', 'video', 'audio']);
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
      const config = { apiKey: 'test-api-key' };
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
        console.warn('Skipping test: GOOGLE_API_KEY not set');
        return;
      }

      expect(() => {
        provider.configure({
          apiKey,
          model: 'gemini-1.5-flash',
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
        console.warn('Skipping test: GOOGLE_API_KEY not set');
        return;
      }
      provider.configure({
        apiKey,
        model: 'gemini-1.5-flash',
        maxTokens: 100,
      });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new GeminiProvider();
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
      expect(response.model).toContain('gemini');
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

    it('should handle video content (6h native multimodal support)', async () => {
      if (!apiKey) return;

      // Use gemini-2.0-flash-exp for video support
      provider.configure({
        apiKey,
        model: 'gemini-2.0-flash-exp',
        maxTokens: 200,
      });

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Describe what you see in this video.' },
              {
                type: 'video',
                source: {
                  type: 'url',
                  data: 'https://storage.googleapis.com/generativeai-downloads/images/scones.jpg',
                  mimeType: 'video/mp4',
                },
              },
            ],
          },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
    });

    it('should handle audio content (native multimodal support)', async () => {
      if (!apiKey) return;

      // Use gemini-2.0-flash-exp for audio support
      provider.configure({
        apiKey,
        model: 'gemini-2.0-flash-exp',
        maxTokens: 200,
      });

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: 'What do you hear in this audio?' },
              {
                type: 'audio',
                source: {
                  type: 'url',
                  data: 'https://storage.googleapis.com/generativeai-downloads/images/scones.jpg',
                  mimeType: 'audio/mp3',
                },
              },
            ],
          },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
    });
  });

  describe('sendMessageStream', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
        model: 'gemini-1.5-flash',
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

    it('should include Gemini 2.0 Flash Exp model', async () => {
      const models = await provider.listModels();
      const gemini20Flash = models.find((m) => m.id === 'gemini-2.0-flash-exp');

      expect(gemini20Flash).toBeDefined();
      expect(gemini20Flash?.name).toBe('Gemini 2.0 Flash Experimental');
      expect(gemini20Flash?.contextWindow).toBe(1048576);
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

  describe('JSON Mode', () => {
    it('should support JSON mode via responseFormat', async () => {
      if (!apiKey) return;

      provider.configure({
        apiKey,
        model: 'gemini-1.5-flash',
        maxTokens: 200,
      });

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content:
              'Generate a JSON object with fields "name" (string) and "age" (number) for a person named John who is 30 years old. Return ONLY valid JSON.',
          },
        ],
        responseFormat: { type: 'json_object' },
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();

      // Response should be valid JSON
      expect(() => JSON.parse(response.content)).not.toThrow();
      const parsed = JSON.parse(response.content);
      expect(typeof parsed).toBe('object');
      expect(parsed).toHaveProperty('name');
      expect(parsed).toHaveProperty('age');
    });
  });

  describe('Safety Settings', () => {
    it('should support safety settings configuration', async () => {
      if (!apiKey) return;

      // Configure with safety settings
      expect(() => {
        provider.configure({
          apiKey,
          model: 'gemini-1.5-flash',
          maxTokens: 100,
          safetySettings: [
            {
              category: 'HARM_CATEGORY_HATE_SPEECH',
              threshold: 'BLOCK_MEDIUM_AND_ABOVE',
            },
            {
              category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
              threshold: 'BLOCK_ONLY_HIGH',
            },
          ],
        });
      }).not.toThrow();

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Say hello' }],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
    });

    it('should work without safety settings (backward compatibility)', async () => {
      if (!apiKey) return;

      // Configure WITHOUT safety settings
      provider.configure({
        apiKey,
        model: 'gemini-1.5-flash',
        maxTokens: 100,
      });

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Say hello' }],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
    });
  });

  describe('countTokens', () => {
    it('should count tokens in text using Gemini SDK', async () => {
      if (!apiKey) return;

      provider.configure({
        apiKey,
        model: 'gemini-1.5-flash',
      });

      const tokenCount = await provider.countTokens('Hello, how are you today?');

      expect(tokenCount).toBeDefined();
      expect(typeof tokenCount).toBe('number');
      expect(tokenCount).toBeGreaterThan(0);
    });

    it('should count tokens for multimodal content', async () => {
      if (!apiKey) return;

      provider.configure({
        apiKey,
        model: 'gemini-1.5-flash',
      });

      const messages: import('@anyai/core').LLMMessage[] = [
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Describe this image' },
            {
              type: 'image',
              source: {
                type: 'base64',
                data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
                mimeType: 'image/png',
              },
            },
          ],
        },
      ];

      const tokenCount = await provider.countTokens(messages);

      expect(tokenCount).toBeDefined();
      expect(typeof tokenCount).toBe('number');
      expect(tokenCount).toBeGreaterThan(0);
    });
  });

  describe('Code Execution', () => {
    it('should support code execution tool', async () => {
      if (!apiKey) return;

      provider.configure({
        apiKey,
        model: 'gemini-2.0-flash-exp',
        maxTokens: 300,
      });

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content: 'Calculate the sum of numbers from 1 to 100 using code execution.',
          },
        ],
        tools: [
          {
            name: 'code_execution',
            description: 'Execute Python code',
            inputSchema: {
              type: 'object',
              properties: {},
            },
          },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
    });
  });

  describe('Context Caching', () => {
    it('should provide cache manager instance', () => {
      if (!apiKey) return;

      provider.configure({
        apiKey,
        model: 'gemini-1.5-flash',
      });

      const cacheManager = provider.getCacheManager();

      expect(cacheManager).toBeDefined();
      expect(typeof cacheManager.create).toBe('function');
      expect(typeof cacheManager.list).toBe('function');
      expect(typeof cacheManager.get).toBe('function');
      expect(typeof cacheManager.update).toBe('function');
      expect(typeof cacheManager.delete).toBe('function');
    });

    it('should throw error when accessing cache manager before configuration', () => {
      const unconfiguredProvider = new GeminiProvider();

      expect(() => unconfiguredProvider.getCacheManager()).toThrow();
    });
  });

  describe('Tool Use', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
        model: 'gemini-1.5-flash',
        maxTokens: 200,
      });
    });

    it('should pass tools to Gemini API (RED - this test should fail initially)', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content: 'Calculate the sum of 15 and 27. You MUST use the calculator tool.',
          },
        ],
        tools: [
          {
            name: 'calculator',
            description: 'Perform basic arithmetic operations',
            inputSchema: {
              type: 'object',
              properties: {
                operation: {
                  type: 'string',
                  description: 'The operation to perform: add, subtract, multiply, divide',
                },
                a: {
                  type: 'number',
                  description: 'First number',
                },
                b: {
                  type: 'number',
                  description: 'Second number',
                },
              },
              required: ['operation', 'a', 'b'],
            },
          },
        ],
      };

      const response = await provider.sendMessage(request);

      // This test REQUIRES the model to call the tool
      // If tools are not passed to the API, the model cannot call them
      expect(response).toBeDefined();
      expect(response.toolCalls).toBeDefined();
      expect(response.toolCalls!.length).toBeGreaterThan(0);
      expect(response.toolCalls![0].name).toBe('calculator');
      expect(response.toolCalls![0].input).toHaveProperty('operation');
      expect(response.toolCalls![0].input).toHaveProperty('a');
      expect(response.toolCalls![0].input).toHaveProperty('b');
      expect(response.finishReason).toBe('tool_calls');
    });

    it('should handle tool calls with explicit instructions', async () => {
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

    it('should handle requests without tools', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content: 'Say hello',
          },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
      expect(response.toolCalls).toBeUndefined();
    });
  });

  describe('Unit Tests for Helper Methods', () => {
    describe('Index exports', () => {
      it('should export GeminiProvider', async () => {
        const module = await import('../src/index.js');
        expect(module.GeminiProvider).toBeDefined();
        expect(typeof module.GeminiProvider).toBe('function');
      });

      it('should export GeminiProviderConfig type', async () => {
        const module = await import('../src/index.js');
        // Type exports can't be checked at runtime, but we verify the module loads
        expect(module).toBeDefined();
      });

      it('should export HarmCategory and HarmBlockThreshold', async () => {
        const module = await import('../src/index.js');
        expect(module.HarmCategory).toBeDefined();
        expect(module.HarmBlockThreshold).toBeDefined();
      });

      it('should export GoogleAICacheManager', async () => {
        const module = await import('../src/index.js');
        expect(module.GoogleAICacheManager).toBeDefined();
      });
    });

    describe('convertMessages', () => {
      it('should convert system message to first user message', async () => {
        provider.configure({ apiKey: 'test-api-key' });
        const messages = [
          { role: 'system' as const, content: 'System prompt' },
          { role: 'user' as const, content: 'User message' },
        ];
        const result = await (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertMessages(messages);
        expect(result).toHaveLength(1);
        expect(result[0].role).toBe('user');
        expect(result[0].parts[0].text).toContain('System prompt');
        expect(result[0].parts[0].text).toContain('User message');
      });

      it('should convert assistant message to model role', async () => {
        provider.configure({ apiKey: 'test-api-key' });
        const messages = [{ role: 'assistant' as const, content: 'Assistant response' }];
        const result = await (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertMessages(messages);
        expect(result).toHaveLength(1);
        expect(result[0].role).toBe('model');
        expect(result[0].parts[0].text).toBe('Assistant response');
      });

      it('should convert user message with string content', async () => {
        provider.configure({ apiKey: 'test-api-key' });
        const messages = [{ role: 'user' as const, content: 'User message' }];
        const result = await (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertMessages(messages);
        expect(result).toHaveLength(1);
        expect(result[0].role).toBe('user');
        expect(result[0].parts[0].text).toBe('User message');
      });

      it('should convert user message with multimodal content', async () => {
        provider.configure({ apiKey: 'test-api-key' });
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
        const result = await (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertMessages(messages);
        expect(result).toHaveLength(1);
        expect(result[0].role).toBe('user');
        expect(Array.isArray(result[0].parts)).toBe(true);
        expect(result[0].parts).toHaveLength(2);
      });

      it('should convert empty messages array', async () => {
        provider.configure({ apiKey: 'test-api-key' });
        const result = await (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertMessages([]);
        expect(result).toHaveLength(0);
      });

      it('should convert multiple messages of different types', async () => {
        provider.configure({ apiKey: 'test-api-key' });
        const messages = [
          { role: 'user' as const, content: 'User' },
          { role: 'assistant' as const, content: 'Assistant' },
        ];
        const result = await (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertMessages(messages);
        expect(result).toHaveLength(2);
        expect(result[0].role).toBe('user');
        expect(result[1].role).toBe('model');
      });

      it('should prepend system message only to first user message', async () => {
        provider.configure({ apiKey: 'test-api-key' });
        const messages = [
          { role: 'system' as const, content: 'System' },
          { role: 'user' as const, content: 'First user' },
          { role: 'assistant' as const, content: 'Assistant' },
          { role: 'user' as const, content: 'Second user' },
        ];
        const result = await (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertMessages(messages);
        expect(result).toHaveLength(3);
        expect(result[0].parts[0].text).toContain('System');
        expect(result[0].parts[0].text).toContain('First user');
        expect(result[2].parts[0].text).toBe('Second user');
        expect(result[2].parts[0].text).not.toContain('System');
      });
    });

    describe('convertContentParts', () => {
      it('should convert text content part', async () => {
        provider.configure({ apiKey: 'test-api-key' });
        const parts = [{ type: 'text' as const, text: 'Hello world' }];
        const result = await (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertContentPartsAsync(parts);
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({ text: 'Hello world' });
      });

      it('should convert base64 image content part', async () => {
        provider.configure({ apiKey: 'test-api-key' });
        const parts = [
          {
            type: 'image' as const,
            source: { type: 'base64' as const, data: 'abc123', mimeType: 'image/png' },
          },
        ];
        const result = await (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertContentPartsAsync(parts);
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({
          inlineData: { mimeType: 'image/png', data: 'abc123' },
        });
      });

      it('should convert base64 image without mimeType (defaults to jpeg)', async () => {
        provider.configure({ apiKey: 'test-api-key' });
        const parts = [
          {
            type: 'image' as const,
            source: { type: 'base64' as const, data: 'xyz789' },
          },
        ];
        const result = await (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertContentPartsAsync(parts);
        expect(result).toHaveLength(1);
        if (result[0] && result[0].inlineData) {
          expect(result[0].inlineData.mimeType).toBe('image/jpeg');
          expect(result[0].inlineData.data).toBe('xyz789');
        }
      });

      it('should convert base64 video content part', async () => {
        provider.configure({ apiKey: 'test-api-key' });
        const parts = [
          {
            type: 'video' as const,
            source: { type: 'base64' as const, data: 'video123', mimeType: 'video/mp4' },
          },
        ];
        const result = await (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertContentPartsAsync(parts);
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({
          inlineData: { mimeType: 'video/mp4', data: 'video123' },
        });
      });

      it('should convert base64 audio content part', async () => {
        provider.configure({ apiKey: 'test-api-key' });
        const parts = [
          {
            type: 'audio' as const,
            source: { type: 'base64' as const, data: 'audio123', mimeType: 'audio/mp3' },
          },
        ];
        const result = await (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertContentPartsAsync(parts);
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({
          inlineData: { mimeType: 'audio/mp3', data: 'audio123' },
        });
      });

      it('should convert mixed content parts', async () => {
        provider.configure({ apiKey: 'test-api-key' });
        const parts = [
          { type: 'text' as const, text: 'First text' },
          {
            type: 'image' as const,
            source: { type: 'base64' as const, data: 'img123', mimeType: 'image/jpeg' },
          },
          { type: 'text' as const, text: 'Second text' },
        ];
        const result = await (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertContentPartsAsync(parts);
        expect(result).toHaveLength(3);
        expect(result[0]).toEqual({ text: 'First text' });
        expect(result[1].inlineData).toBeDefined();
        expect(result[2]).toEqual({ text: 'Second text' });
      });

      it('should convert empty parts array', async () => {
        provider.configure({ apiKey: 'test-api-key' });
        const result = await (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertContentPartsAsync([]);
        expect(result).toHaveLength(0);
      });
    });

    describe('convertTools', () => {
      it('should convert single tool', () => {
        provider.configure({ apiKey: 'test-api-key' });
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
        const result = (provider as unknown as GeminiProviderWithPrivateMethods).convertTools(
          tools
        );
        expect(result).toHaveLength(1);
        expect(result[0].functionDeclarations).toBeDefined();
        expect(result[0].functionDeclarations).toHaveLength(1);
        if (result[0].functionDeclarations) {
          expect(result[0].functionDeclarations[0]).toEqual({
            name: 'get_weather',
            description: 'Get weather info',
            parameters: {
              type: 'object',
              properties: { location: { type: 'string' } },
              required: ['location'],
            },
          });
        }
      });

      it('should convert code_execution tool', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const tools: Tool[] = [
          {
            name: 'code_execution',
            description: 'Execute Python code',
            inputSchema: {
              type: 'object' as const,
              properties: {},
            },
          },
        ];
        const result = (provider as unknown as GeminiProviderWithPrivateMethods).convertTools(
          tools
        );
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({ codeExecution: {} });
      });

      it('should convert multiple tools', () => {
        provider.configure({ apiKey: 'test-api-key' });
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
        const result = (provider as unknown as GeminiProviderWithPrivateMethods).convertTools(
          tools
        );
        expect(result).toHaveLength(2);
        if (result[0].functionDeclarations && result[1].functionDeclarations) {
          expect(result[0].functionDeclarations[0].name).toBe('tool1');
          expect(result[1].functionDeclarations[0].name).toBe('tool2');
        }
      });

      it('should convert empty tools array', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const result = (provider as unknown as GeminiProviderWithPrivateMethods).convertTools([]);
        expect(result).toHaveLength(0);
      });
    });

    describe('convertResponse', () => {
      it('should convert text response', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const response = {
          text: (): string => 'Hello!',
          candidates: [
            {
              finishReason: 'STOP',
              content: {
                parts: [{ text: 'Hello!' }],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 10,
            candidatesTokenCount: 5,
            totalTokenCount: 15,
          },
        };
        const result = (provider as unknown as GeminiProviderWithPrivateMethods).convertResponse(
          response
        );
        expect(result.content).toBe('Hello!');
        expect(result.usage.inputTokens).toBe(10);
        expect(result.usage.outputTokens).toBe(5);
        expect(result.usage.totalTokens).toBe(15);
        expect(result.finishReason).toBe('stop');
        expect(result.model).toBe('gemini-1.5-flash');
        expect(result.toolCalls).toBeUndefined();
      });

      it('should convert response with tool calls', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const response = {
          text: (): string => '',
          candidates: [
            {
              finishReason: 'FUNCTION_CALL',
              content: {
                parts: [
                  {
                    functionCall: {
                      name: 'get_weather',
                      args: { location: 'London' },
                    },
                  },
                ],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 20,
            candidatesTokenCount: 10,
            totalTokenCount: 30,
          },
        };
        const result = (provider as unknown as GeminiProviderWithPrivateMethods).convertResponse(
          response
        );
        expect(result.content).toBe('');
        expect(result.toolCalls).toHaveLength(1);
        expect(result.toolCalls![0].name).toBe('get_weather');
        expect(result.toolCalls![0].input).toEqual({ location: 'London' });
        expect(result.finishReason).toBe('tool_calls');
      });

      it('should convert response with multiple tool calls', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const response = {
          text: (): string => '',
          candidates: [
            {
              finishReason: 'FUNCTION_CALL',
              content: {
                parts: [
                  {
                    functionCall: {
                      name: 'tool1',
                      args: { param: 'value1' },
                    },
                  },
                  {
                    functionCall: {
                      name: 'tool2',
                      args: { param: 'value2' },
                    },
                  },
                ],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 25,
            candidatesTokenCount: 15,
            totalTokenCount: 40,
          },
        };
        const result = (provider as unknown as GeminiProviderWithPrivateMethods).convertResponse(
          response
        );
        expect(result.toolCalls).toHaveLength(2);
        expect(result.toolCalls![0].name).toBe('tool1');
        expect(result.toolCalls![1].name).toBe('tool2');
      });

      it('should handle response without usage data', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const response = {
          text: (): string => 'Response',
          candidates: [
            {
              finishReason: 'STOP',
              content: {
                parts: [{ text: 'Response' }],
              },
            },
          ],
        };
        const result = (provider as unknown as GeminiProviderWithPrivateMethods).convertResponse(
          response
        );
        expect(result.usage.inputTokens).toBe(0);
        expect(result.usage.outputTokens).toBe(0);
        expect(result.usage.totalTokens).toBe(0);
      });

      it('should handle response without candidates', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const response = {
          text: (): string => 'Text',
          usageMetadata: {
            promptTokenCount: 5,
            candidatesTokenCount: 3,
            totalTokenCount: 8,
          },
        };
        const result = (provider as unknown as GeminiProviderWithPrivateMethods).convertResponse(
          response
        );
        expect(result.content).toBe('Text');
        expect(result.finishReason).toBe('stop');
      });
    });

    describe('convertFinishReason', () => {
      it('should convert STOP reason', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const result = (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertFinishReason('STOP');
        expect(result).toBe('stop');
      });

      it('should convert MAX_TOKENS reason', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const result = (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertFinishReason('MAX_TOKENS');
        expect(result).toBe('length');
      });

      it('should convert SAFETY reason', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const result = (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertFinishReason('SAFETY');
        expect(result).toBe('content_filter');
      });

      it('should convert RECITATION reason', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const result = (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertFinishReason('RECITATION');
        expect(result).toBe('content_filter');
      });

      it('should convert FUNCTION_CALL reason', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const result = (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertFinishReason('FUNCTION_CALL');
        expect(result).toBe('tool_calls');
      });

      it('should convert undefined to stop', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const result = (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertFinishReason(undefined);
        expect(result).toBe('stop');
      });

      it('should convert unknown reason to stop', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const result = (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertFinishReason('UNKNOWN');
        expect(result).toBe('stop');
      });
    });

    describe('handleError', () => {
      it('should handle Error instance', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const error = new Error('API error occurred');
        const result = (provider as unknown as GeminiProviderWithPrivateMethods).handleError(error);
        expect(result.message).toBe('API error occurred');
        expect(result.code).toBe('API_ERROR');
        expect(result.provider).toBe('Google Gemini');
      });

      it('should handle regular Error', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const result = (provider as unknown as GeminiProviderWithPrivateMethods).handleError(
          new Error('Something went wrong')
        );
        expect(result.message).toBe('Something went wrong');
        expect(result.code).toBe('API_ERROR');
        expect(result.provider).toBe('Google Gemini');
      });

      it('should pass through AIProviderError', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const error = new AIProviderError('Custom error', 'CUSTOM_CODE', 500, 'Google Gemini');
        const result = (provider as unknown as GeminiProviderWithPrivateMethods).handleError(error);
        expect(result.message).toBe('Custom error');
        expect(result.code).toBe('CUSTOM_CODE');
        expect(result.statusCode).toBe(500);
      });
    });

    describe('ensureConfigured', () => {
      it('should throw error when not configured', () => {
        expect(() => {
          (provider as unknown as GeminiProviderWithPrivateMethods).ensureConfigured();
        }).toThrow('Provider not configured');
      });

      it('should not throw when configured', () => {
        provider.configure({ apiKey: 'test-api-key' });
        expect(() => {
          (provider as unknown as GeminiProviderWithPrivateMethods).ensureConfigured();
        }).not.toThrow();
      });

      it('should throw with correct error details', () => {
        try {
          (provider as unknown as GeminiProviderWithPrivateMethods).ensureConfigured();
        } catch (error: unknown) {
          const err = error as Error & { code?: string; provider?: string };
          expect(err.message).toContain('Provider not configured');
          expect(err.code).toBe('NOT_CONFIGURED');
          expect(err.provider).toBe('Google Gemini');
        }
      });
    });

    describe('sendMessageStream with mocks', () => {
      it('should stream content chunks', async () => {
        provider.configure({ apiKey: 'test-api-key' });

        const mockChunks = [
          {
            text: (): string => 'Hello ',
            usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 1 },
          },
          {
            text: (): string => 'world',
            usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 2 },
          },
        ];

        const mockResponse = {
          usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5, totalTokenCount: 15 },
          candidates: [{ finishReason: 'STOP' }],
        };

        async function* mockStream(): AsyncGenerator<
          {
            text: () => string;
            usageMetadata: { promptTokenCount: number; candidatesTokenCount: number };
          },
          void,
          unknown
        > {
          for (const chunk of mockChunks) {
            yield chunk;
          }
        }

        const mockModel = {
          startChat: vi.fn().mockReturnValue({
            sendMessageStream: vi.fn().mockResolvedValue({
              stream: mockStream(),
              response: Promise.resolve(mockResponse),
            }),
          }),
        };

        (provider as unknown as GeminiProviderWithPrivateMethods).model = mockModel;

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

      it('should throw error if not configured', async () => {
        const unconfiguredProvider = new GeminiProvider();
        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
        };

        await expect(async () => {
          for await (const _ of unconfiguredProvider.sendMessageStream(request)) {
            // Should throw before iteration
          }
        }).rejects.toThrow('Provider not configured');
      });

      it('should handle stream errors', async () => {
        provider.configure({ apiKey: 'test-api-key' });

        const mockModel = {
          startChat: vi.fn().mockReturnValue({
            sendMessageStream: vi.fn().mockRejectedValue(new Error('Stream error')),
          }),
        };

        (provider as unknown as GeminiProviderWithPrivateMethods).model = mockModel;

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
        };

        await expect(async () => {
          for await (const _ of provider.sendMessageStream(request)) {
            // Should throw before iteration
          }
        }).rejects.toThrow();
      });

      it('should handle empty stream', async () => {
        provider.configure({ apiKey: 'test-api-key' });

        const mockResponse = {
          usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 0, totalTokenCount: 5 },
          candidates: [{ finishReason: 'STOP' }],
        };

        async function* mockStream(): AsyncGenerator<
          {
            text: () => string;
            usageMetadata: { promptTokenCount: number; candidatesTokenCount: number };
          },
          void,
          unknown
        > {
          // Empty stream
        }

        const mockModel = {
          startChat: vi.fn().mockReturnValue({
            sendMessageStream: vi.fn().mockResolvedValue({
              stream: mockStream(),
              response: Promise.resolve(mockResponse),
            }),
          }),
        };

        (provider as unknown as GeminiProviderWithPrivateMethods).model = mockModel;

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
        };

        const chunks: LLMStreamChunk[] = [];
        for await (const chunk of provider.sendMessageStream(request)) {
          chunks.push(chunk);
        }

        expect(chunks).toHaveLength(1);
        expect(chunks[0].type).toBe('done');
      });
    });

    describe('sendMessage with mocks', () => {
      it('should handle successful API call with tools', async () => {
        provider.configure({ apiKey: 'test-api-key' });

        const mockResponse = {
          text: (): string => 'I will call the function',
          candidates: [
            {
              finishReason: 'FUNCTION_CALL',
              content: {
                parts: [
                  {
                    functionCall: {
                      name: 'get_weather',
                      args: { location: 'London' },
                    },
                  },
                ],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 30,
            candidatesTokenCount: 15,
            totalTokenCount: 45,
          },
        };

        const mockModel = {
          startChat: vi.fn().mockReturnValue({
            sendMessage: vi.fn().mockResolvedValue({
              response: mockResponse,
            }),
          }),
        };

        (provider as unknown as GeminiProviderWithPrivateMethods).model = mockModel;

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
        expect(response.toolCalls![0].name).toBe('get_weather');
      });

      it('should handle API call with response format', async () => {
        provider.configure({ apiKey: 'test-api-key' });

        const mockResponse = {
          text: (): string => '{"result": "success"}',
          candidates: [
            {
              finishReason: 'STOP',
              content: {
                parts: [{ text: '{"result": "success"}' }],
              },
            },
          ],
          usageMetadata: {
            promptTokenCount: 10,
            candidatesTokenCount: 5,
            totalTokenCount: 15,
          },
        };

        const mockChat = {
          sendMessage: vi.fn().mockResolvedValue({
            response: mockResponse,
          }),
        };

        const mockModel = {
          startChat: vi.fn().mockReturnValue(mockChat),
        };

        // Mock both the configured model and the client for getModelForRequest
        (provider as unknown as GeminiProviderWithPrivateMethods).model = mockModel;
        const mockClient = {
          getGenerativeModel: vi.fn().mockReturnValue(mockModel),
        };
        (provider as unknown as GeminiProviderWithPrivateMethods).client = mockClient;

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Give me JSON' }],
          responseFormat: { type: 'json_object' },
        };

        const response = await provider.sendMessage(request);
        expect(response.content).toBeTruthy();
        expect(() => JSON.parse(response.content)).not.toThrow();
      });

      it('should handle sendMessage API error', async () => {
        provider.configure({ apiKey: 'test-api-key' });

        const mockModel = {
          startChat: vi.fn().mockReturnValue({
            sendMessage: vi.fn().mockRejectedValue(new Error('API error')),
          }),
        };

        (provider as unknown as GeminiProviderWithPrivateMethods).model = mockModel;

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
        };

        await expect(provider.sendMessage(request)).rejects.toThrow();
      });
    });

    describe('getModelForRequest', () => {
      it('should return configured model for non-JSON requests', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
        };
        const model = (provider as unknown as GeminiProviderWithPrivateMethods).getModelForRequest(
          request
        );
        expect(model).toBeDefined();
      });

      it('should create new model with responseMimeType for JSON mode', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
          responseFormat: { type: 'json_object' },
        };
        const model = (provider as unknown as GeminiProviderWithPrivateMethods).getModelForRequest(
          request
        );
        expect(model).toBeDefined();
      });

      it('should return configured model for non-json_object response format', () => {
        provider.configure({ apiKey: 'test-api-key' });
        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
          responseFormat: { type: 'text' },
        };
        const model = (provider as unknown as GeminiProviderWithPrivateMethods).getModelForRequest(
          request
        );
        expect(model).toBeDefined();
      });

      it('should handle JSON mode with safety settings', () => {
        provider.configure({
          apiKey: 'test-api-key',
          safetySettings: [
            {
              category: 'HARM_CATEGORY_HATE_SPEECH',
              threshold: 'BLOCK_MEDIUM_AND_ABOVE',
            },
          ],
        });

        const mockClient = {
          getGenerativeModel: vi.fn().mockReturnValue({}),
        };
        (provider as unknown as GeminiProviderWithPrivateMethods).client = mockClient;

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
          responseFormat: { type: 'json_object' },
        };

        const model = (provider as unknown as GeminiProviderWithPrivateMethods).getModelForRequest(
          request
        );
        expect(model).toBeDefined();
        expect(mockClient.getGenerativeModel).toHaveBeenCalledWith(
          expect.objectContaining({
            generationConfig: expect.objectContaining({
              responseMimeType: 'application/json',
            }),
            safetySettings: expect.arrayContaining([
              expect.objectContaining({
                category: 'HARM_CATEGORY_HATE_SPEECH',
                threshold: 'BLOCK_MEDIUM_AND_ABOVE',
              }),
            ]),
          })
        );
      });
    });

    describe('sendMessage edge cases', () => {
      it('should throw error when no messages to send', async () => {
        provider.configure({ apiKey: 'test-api-key' });

        const mockModel = {
          startChat: vi.fn().mockReturnValue({
            sendMessage: vi.fn(),
          }),
        };

        (provider as unknown as GeminiProviderWithPrivateMethods).model = mockModel;
        (provider as unknown as GeminiProviderWithPrivateMethods).convertMessages = vi
          .fn()
          .mockResolvedValue([]);

        const request: LLMRequest = {
          messages: [],
        };

        await expect(provider.sendMessage(request)).rejects.toThrow('No messages to send');
      });
    });

    describe('sendMessageStream edge cases', () => {
      it('should throw error when no messages to send in stream', async () => {
        provider.configure({ apiKey: 'test-api-key' });

        const mockModel = {
          startChat: vi.fn().mockReturnValue({
            sendMessageStream: vi.fn(),
          }),
        };

        (provider as unknown as GeminiProviderWithPrivateMethods).model = mockModel;
        (provider as unknown as GeminiProviderWithPrivateMethods).convertMessages = vi
          .fn()
          .mockResolvedValue([]);

        const request: LLMRequest = {
          messages: [],
        };

        await expect(async () => {
          for await (const _ of provider.sendMessageStream(request)) {
            // Should throw before iteration
          }
        }).rejects.toThrow('No messages to send');
      });
    });

    describe('convertMessages with system content parts', () => {
      it('should handle system message with non-string content as empty string', async () => {
        provider.configure({ apiKey: 'test-api-key' });
        const messages = [
          {
            role: 'system' as const,
            content: [{ type: 'text' as const, text: 'System' }],
          },
          { role: 'user' as const, content: 'User' },
        ];
        const result = await (
          provider as unknown as GeminiProviderWithPrivateMethods
        ).convertMessages(messages);
        expect(result).toHaveLength(1);
        expect(result[0].role).toBe('user');
        expect(result[0].parts[0].text).toBe('User');
      });
    });
  });
});
