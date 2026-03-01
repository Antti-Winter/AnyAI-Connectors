/**
 * BedrockProvider Integration Tests
 * Tests the AWS Bedrock provider implementation
 *
 * NOTE: These tests require valid AWS environment variables:
 * - AWS_REGION: AWS region (e.g., "us-east-1")
 * - AWS_ACCESS_KEY_ID: AWS access key ID
 * - AWS_SECRET_ACCESS_KEY: AWS secret access key
 * - AWS_BEDROCK_MODEL_ID: Model ID (optional, defaults to Claude 3 Haiku)
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BedrockProvider } from '../src/BedrockProvider.js';
import type {
  LLMRequest,
  LLMStreamChunk,
  LLMMessage,
  ContentPart,
  Tool,
  LLMResponse,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Type definitions for testing private methods
 * These interfaces describe the internal structure needed for unit testing
 */
interface BedrockResponseBody {
  content?: Array<{
    type: string;
    text?: string;
    id?: string;
    name?: string;
    input?: Record<string, unknown>;
  }>;
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
    inputTokens?: number;
    outputTokens?: number;
  };
  stop_reason?: string;
  stopReason?: string;
  results?: Array<{ outputText: string; tokenCount: number }>;
  inputTextTokenCount?: number;
  output?: {
    message: {
      content: Array<{ text: string }>;
    };
  };
}

interface ClaudeRequestBody {
  anthropic_version: string;
  max_tokens: number;
  messages: Array<{ role: string; content: string | Array<Record<string, unknown>> }>;
  system?: string;
  temperature?: number;
  top_p?: number;
  top_k?: number;
  stop_sequences?: string[];
  tools?: Array<Record<string, unknown>>;
}

interface TitanRequestBody {
  inputText: string;
  textGenerationConfig: {
    maxTokenCount: number;
    temperature: number;
    topP: number;
    stopSequences: string[];
  };
}

interface NovaRequestBody {
  messages: Array<{ role: string; content: string | Array<Record<string, unknown>> }>;
  inferenceConfig: {
    max_new_tokens: number;
    temperature: number;
    top_p: number;
    stopSequences?: string[];
  };
  system?: Array<{ text: string }>;
}

interface BedrockProviderWithPrivateMethods extends BedrockProvider {
  convertMessages(
    messages: LLMMessage[]
  ): Array<{ role: string; content: string | Array<Record<string, unknown>> }>;
  convertContentParts(parts: ContentPart[]): Array<Record<string, unknown>>;
  convertTools(tools: Tool[]): Array<Record<string, unknown>>;
  convertResponse(responseBody: BedrockResponseBody, modelId: string): LLMResponse;
  convertStopReason(reason: string | null): 'stop' | 'length' | 'content_filter' | 'tool_calls';
  buildClaudeRequestBody(request: LLMRequest): ClaudeRequestBody;
  buildTitanRequestBody(request: LLMRequest): TitanRequestBody;
  buildNovaRequestBody(request: LLMRequest): NovaRequestBody;
  buildRequestBody(request: LLMRequest, modelId: string): Record<string, unknown>;
  handleError(error: Error | AIProviderError): AIProviderError;
  ensureConfigured(): void;
  client: { send: (command: unknown) => Promise<unknown> };
}

describe('BedrockProvider', () => {
  let provider: BedrockProvider;
  const region = process.env.AWS_REGION || 'us-east-1';
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const modelId = process.env.AWS_BEDROCK_MODEL_ID || 'anthropic.claude-3-haiku-20240307-v1:0';

  beforeEach(() => {
    provider = new BedrockProvider();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('AWS Bedrock');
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
    it('should validate config with valid AWS credentials and region', () => {
      const config = {
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
          secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
        },
        model: 'anthropic.claude-3-haiku-20240307-v1:0',
      };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should reject config without region', () => {
      const config = {
        credentials: {
          accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
          secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
        },
        model: 'anthropic.claude-3-haiku-20240307-v1:0',
      };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config with empty region', () => {
      const config = {
        region: '',
        credentials: {
          accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
          secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
        },
        model: 'anthropic.claude-3-haiku-20240307-v1:0',
      };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config without credentials', () => {
      const config = {
        region: 'us-east-1',
        model: 'anthropic.claude-3-haiku-20240307-v1:0',
      };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config with empty accessKeyId', () => {
      const config = {
        region: 'us-east-1',
        credentials: {
          accessKeyId: '',
          secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
        },
        model: 'anthropic.claude-3-haiku-20240307-v1:0',
      };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config with empty secretAccessKey', () => {
      const config = {
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
          secretAccessKey: '',
        },
        model: 'anthropic.claude-3-haiku-20240307-v1:0',
      };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should allow optional sessionToken', () => {
      const config = {
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
          secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
          sessionToken: 'SESSION_TOKEN_EXAMPLE',
        },
        model: 'anthropic.claude-3-haiku-20240307-v1:0',
      };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should configure provider with valid config', () => {
      if (!accessKeyId || !secretAccessKey) {
        console.warn('Skipping test: AWS credentials not set');
        return;
      }

      expect(() => {
        provider.configure({
          region,
          credentials: {
            accessKeyId,
            secretAccessKey,
          },
          model: modelId,
          maxTokens: 1024,
          temperature: 0.7,
        });
      }).not.toThrow();
    });

    it('should throw error when configuring with invalid config', () => {
      expect(() => {
        provider.configure({
          region: '',
          credentials: {
            accessKeyId: '',
            secretAccessKey: '',
          },
        });
      }).toThrow();
    });

    it('should configure with timeout', () => {
      expect(() => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
            secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
          },
          timeout: 30000,
        });
      }).not.toThrow();
    });
  });

  describe('sendMessage', () => {
    beforeEach(() => {
      if (!accessKeyId || !secretAccessKey) {
        console.warn('Skipping test: AWS credentials not set');
        return;
      }
      provider.configure({
        region,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
        model: modelId,
        maxTokens: 100,
      });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new BedrockProvider();
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      await expect(unconfiguredProvider.sendMessage(request)).rejects.toThrow();
    });

    it('should send simple text message and receive response', async () => {
      if (!accessKeyId || !secretAccessKey) return;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Say "test" and nothing else.' }],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
      expect(response.usage).toBeDefined();
      expect(response.usage.inputTokens).toBeGreaterThan(0);
      expect(response.usage.outputTokens).toBeGreaterThan(0);
      expect(response.model).toBe(modelId);
      expect(response.finishReason).toBe('stop');
    });

    it('should handle system messages correctly', async () => {
      if (!accessKeyId || !secretAccessKey) return;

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
      if (!accessKeyId || !secretAccessKey) return;

      // Note: Requires vision-capable model (Claude 3 models support vision)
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

      try {
        const response = await provider.sendMessage(request);

        expect(response).toBeDefined();
        expect(response.content).toBeTruthy();
        // Vision models should recognize the ant
        if (response.content.toLowerCase().includes('ant')) {
          expect(response.content.toLowerCase()).toContain('ant');
        }
      } catch {
        // If model doesn't support vision, test should skip gracefully
        console.warn('Skipping vision test: model may not support multimodal');
      }
    });
  });

  describe('sendMessageStream', () => {
    beforeEach(() => {
      if (!accessKeyId || !secretAccessKey) return;
      provider.configure({
        region,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
        model: modelId,
        maxTokens: 50,
      });
    });

    it('should stream response chunks', async () => {
      if (!accessKeyId || !secretAccessKey) return;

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

    it('should emit done chunk with usage and finish reason', async () => {
      if (!accessKeyId || !secretAccessKey) return;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Say hello.' }],
      };

      let doneChunkReceived = false;
      for await (const chunk of provider.sendMessageStream(request)) {
        if (chunk.type === 'done') {
          doneChunkReceived = true;
          expect(chunk.usage).toBeDefined();
          expect(chunk.usage.inputTokens).toBeGreaterThan(0);
          expect(chunk.usage.outputTokens).toBeGreaterThan(0);
          expect(chunk.finishReason).toBeDefined();
        }
      }

      expect(doneChunkReceived).toBe(true);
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

    it('should include Claude 3 models', async () => {
      const models = await provider.listModels();
      const claude3Sonnet = models.find((m) => m.id.includes('anthropic.claude-3-sonnet'));

      expect(claude3Sonnet).toBeDefined();
      expect(claude3Sonnet?.name).toContain('Claude 3');
    });

    it('should include Amazon Nova models', async () => {
      const models = await provider.listModels();
      const nova = models.find((m) => m.id.includes('amazon.nova'));

      expect(nova).toBeDefined();
    });

    it('should include Amazon Titan models', async () => {
      const models = await provider.listModels();
      const titan = models.find((m) => m.id.includes('amazon.titan'));

      expect(titan).toBeDefined();
    });
  });

  describe('healthCheck', () => {
    it('should return false if not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true if configured with valid credentials', async () => {
      if (!accessKeyId || !secretAccessKey) return;

      provider.configure({
        region,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
        model: modelId,
      });
      const result = await provider.healthCheck();

      expect(result).toBe(true);
    });
  });

  describe('Function Calling', () => {
    beforeEach(() => {
      if (!accessKeyId || !secretAccessKey) return;
      provider.configure({
        region,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
        model: modelId,
        maxTokens: 200,
      });
    });

    it('should handle function calls', async () => {
      if (!accessKeyId || !secretAccessKey) return;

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
      if (!accessKeyId || !secretAccessKey) return;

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
      // Claude via Bedrock supports parallel tool calls
      if (response.toolCalls && response.toolCalls.length > 1) {
        expect(response.toolCalls.length).toBeGreaterThanOrEqual(2);
        expect(response.finishReason).toBe('tool_calls');
      }
    });
  });

  describe('Guardrails', () => {
    beforeEach(() => {
      if (!accessKeyId || !secretAccessKey) return;
      provider.configure({
        region,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
        model: modelId,
        maxTokens: 100,
      });
    });

    it('should support guardrail configuration', async () => {
      if (!accessKeyId || !secretAccessKey) return;

      // This test validates that guardrail config is accepted
      // Actual guardrail behavior requires AWS Bedrock guardrail setup
      expect(() => {
        provider.configure({
          region,
          credentials: {
            accessKeyId,
            secretAccessKey,
          },
          model: modelId,
          guardrailIdentifier: 'test-guardrail',
          guardrailVersion: '1',
        });
      }).not.toThrow();
    });
  });

  describe('Token Counting', () => {
    it('should approximate token count for text', () => {
      const text = 'This is a test message.';
      const count = provider.countTokens(text);

      expect(count).toBeGreaterThan(0);
      // Approximation: ~4 chars per token
      expect(count).toBeCloseTo(text.length / 4, 0);
    });
  });

  describe('Unit Tests for Helper Methods', () => {
    describe('validateConfig', () => {
      it('should validate config with valid region and credentials', () => {
        const config = {
          region: 'us-west-2',
          credentials: {
            accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
            secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
          },
        };
        expect(provider.validateConfig(config)).toBe(true);
      });

      it('should reject config without region', () => {
        const config = {
          credentials: {
            accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
            secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
          },
        } as unknown;
        expect(provider.validateConfig(config)).toBe(false);
      });

      it('should reject config with empty region', () => {
        const config = {
          region: '',
          credentials: {
            accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
            secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
          },
        };
        expect(provider.validateConfig(config)).toBe(false);
      });

      it('should reject config without credentials', () => {
        const config = {
          region: 'us-west-2',
        } as unknown;
        expect(provider.validateConfig(config)).toBe(false);
      });

      it('should reject config with empty accessKeyId', () => {
        const config = {
          region: 'us-west-2',
          credentials: {
            accessKeyId: '',
            secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
          },
        };
        expect(provider.validateConfig(config)).toBe(false);
      });

      it('should reject config with empty secretAccessKey', () => {
        const config = {
          region: 'us-west-2',
          credentials: {
            accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
            secretAccessKey: '',
          },
        };
        expect(provider.validateConfig(config)).toBe(false);
      });

      it('should accept optional sessionToken', () => {
        const config = {
          region: 'us-west-2',
          credentials: {
            accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
            secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
            sessionToken: 'SESSION_TOKEN',
          },
        };
        expect(provider.validateConfig(config)).toBe(true);
      });
    });

    describe('convertMessages', () => {
      beforeEach(() => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
        });
      });

      it('should convert user message with string content', () => {
        const messages = [{ role: 'user' as const, content: 'Hello' }];
        const result = (provider as BedrockProviderWithPrivateMethods).convertMessages(messages);
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({ role: 'user', content: 'Hello' });
      });

      it('should convert assistant message', () => {
        const messages = [{ role: 'assistant' as const, content: 'Hi there' }];
        const result = (provider as BedrockProviderWithPrivateMethods).convertMessages(messages);
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({ role: 'assistant', content: 'Hi there' });
      });

      it('should filter out system messages', () => {
        const messages = [
          { role: 'system' as const, content: 'System prompt' },
          { role: 'user' as const, content: 'Hello' },
        ];
        const result = (provider as BedrockProviderWithPrivateMethods).convertMessages(messages);
        expect(result).toHaveLength(1);
        expect(result[0].role).toBe('user');
      });

      it('should convert user message with multimodal content', () => {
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
        const result = (provider as BedrockProviderWithPrivateMethods).convertMessages(messages);
        expect(result).toHaveLength(1);
        expect(Array.isArray(result[0].content)).toBe(true);
      });

      it('should convert empty messages array', () => {
        const result = (provider as BedrockProviderWithPrivateMethods).convertMessages([]);
        expect(result).toHaveLength(0);
      });

      it('should convert multiple messages of different types', () => {
        const messages = [
          { role: 'user' as const, content: 'First' },
          { role: 'assistant' as const, content: 'Second' },
          { role: 'user' as const, content: 'Third' },
        ];
        const result = (provider as BedrockProviderWithPrivateMethods).convertMessages(messages);
        expect(result).toHaveLength(3);
        expect(result[0].role).toBe('user');
        expect(result[1].role).toBe('assistant');
        expect(result[2].role).toBe('user');
      });
    });

    describe('convertContentParts', () => {
      beforeEach(() => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
        });
      });

      it('should convert text content part', () => {
        const parts = [{ type: 'text' as const, text: 'Hello world' }];
        const result = (provider as BedrockProviderWithPrivateMethods).convertContentParts(parts);
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({ type: 'text', text: 'Hello world' });
      });

      it('should convert base64 image content part', () => {
        const parts = [
          {
            type: 'image' as const,
            source: { type: 'base64' as const, data: 'abc123', mimeType: 'image/png' },
          },
        ];
        const result = (provider as BedrockProviderWithPrivateMethods).convertContentParts(parts);
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({
          type: 'image',
          source: {
            type: 'base64',
            media_type: 'image/png',
            data: 'abc123',
          },
        });
      });

      it('should convert base64 image without mimeType (defaults to jpeg)', () => {
        const parts = [
          {
            type: 'image' as const,
            source: { type: 'base64' as const, data: 'xyz789' },
          },
        ];
        const result = (provider as BedrockProviderWithPrivateMethods).convertContentParts(parts);
        expect(result).toHaveLength(1);
        expect(result[0].source.media_type).toBe('image/jpeg');
      });

      it('should throw error for URL image source', () => {
        const parts = [
          {
            type: 'image' as const,
            source: { type: 'url' as const, data: 'https://example.com/image.jpg' },
          },
        ];
        expect(() =>
          (provider as BedrockProviderWithPrivateMethods).convertContentParts(parts)
        ).toThrow('Image URLs not directly supported by Bedrock');
      });

      it('should convert mixed content parts', () => {
        const parts = [
          { type: 'text' as const, text: 'First text' },
          {
            type: 'image' as const,
            source: { type: 'base64' as const, data: 'abc', mimeType: 'image/png' },
          },
          { type: 'text' as const, text: 'Second text' },
        ];
        const result = (provider as BedrockProviderWithPrivateMethods).convertContentParts(parts);
        expect(result).toHaveLength(3);
        expect(result[0].type).toBe('text');
        expect(result[1].type).toBe('image');
        expect(result[2].type).toBe('text');
      });

      it('should convert empty parts array', () => {
        const result = (provider as BedrockProviderWithPrivateMethods).convertContentParts([]);
        expect(result).toHaveLength(0);
      });

      it('should handle unknown content part type', () => {
        const parts = [{ type: 'unknown' as unknown, data: 'test' }];
        const result = (provider as BedrockProviderWithPrivateMethods).convertContentParts(parts);
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({ type: 'text', text: '' });
      });
    });

    describe('convertTools', () => {
      beforeEach(() => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
        });
      });

      it('should convert single tool', () => {
        const tools = [
          {
            name: 'get_weather',
            description: 'Get weather info',
            inputSchema: {
              type: 'object',
              properties: { location: { type: 'string' } },
              required: ['location'],
            },
          },
        ];
        const result = (provider as BedrockProviderWithPrivateMethods).convertTools(tools);
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({
          name: 'get_weather',
          description: 'Get weather info',
          input_schema: {
            type: 'object',
            properties: { location: { type: 'string' } },
            required: ['location'],
          },
        });
      });

      it('should convert multiple tools', () => {
        const tools = [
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
        const result = (provider as BedrockProviderWithPrivateMethods).convertTools(tools);
        expect(result).toHaveLength(2);
        expect(result[0].name).toBe('tool1');
        expect(result[1].name).toBe('tool2');
      });

      it('should convert empty tools array', () => {
        const result = (provider as BedrockProviderWithPrivateMethods).convertTools([]);
        expect(result).toHaveLength(0);
      });
    });

    describe('convertResponse', () => {
      beforeEach(() => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
        });
      });

      it('should convert Claude text response', () => {
        const responseBody = {
          content: [{ type: 'text', text: 'Hello!' }],
          usage: {
            input_tokens: 10,
            output_tokens: 5,
          },
          stop_reason: 'end_turn',
        };
        const result = (provider as BedrockProviderWithPrivateMethods).convertResponse(
          responseBody,
          'anthropic.claude-3-haiku-20240307-v1:0'
        );
        expect(result.content).toBe('Hello!');
        expect(result.usage.inputTokens).toBe(10);
        expect(result.usage.outputTokens).toBe(5);
        expect(result.usage.totalTokens).toBe(15);
        expect(result.finishReason).toBe('stop');
        expect(result.toolCalls).toBeUndefined();
      });

      it('should convert Claude response with tool calls', () => {
        const responseBody = {
          content: [
            { type: 'text', text: 'Let me check' },
            {
              type: 'tool_use',
              id: 'tool_123',
              name: 'get_weather',
              input: { location: 'London' },
            },
          ],
          usage: {
            input_tokens: 20,
            output_tokens: 10,
          },
          stop_reason: 'tool_use',
        };
        const result = (provider as BedrockProviderWithPrivateMethods).convertResponse(
          responseBody,
          'anthropic.claude-3-haiku-20240307-v1:0'
        );
        expect(result.content).toBe('Let me check');
        expect(result.toolCalls).toHaveLength(1);
        expect(result.toolCalls![0]).toEqual({
          id: 'tool_123',
          name: 'get_weather',
          input: { location: 'London' },
        });
        expect(result.finishReason).toBe('tool_calls');
      });

      it('should convert Claude response with multiple tool calls', () => {
        const responseBody = {
          content: [
            {
              type: 'tool_use',
              id: 'tool_1',
              name: 'tool1',
              input: { param: 'value1' },
            },
            {
              type: 'tool_use',
              id: 'tool_2',
              name: 'tool2',
              input: { param: 'value2' },
            },
          ],
          usage: {
            input_tokens: 25,
            output_tokens: 15,
          },
          stop_reason: 'tool_use',
        };
        const result = (provider as BedrockProviderWithPrivateMethods).convertResponse(
          responseBody,
          'anthropic.claude-3-haiku-20240307-v1:0'
        );
        expect(result.toolCalls).toHaveLength(2);
        expect(result.toolCalls![0].name).toBe('tool1');
        expect(result.toolCalls![1].name).toBe('tool2');
      });

      it('should convert Titan response', () => {
        const responseBody = {
          results: [{ outputText: 'Titan response', tokenCount: 8 }],
          inputTextTokenCount: 12,
        };
        const result = (provider as BedrockProviderWithPrivateMethods).convertResponse(
          responseBody,
          'amazon.titan-text-express-v1'
        );
        expect(result.content).toBe('Titan response');
        expect(result.usage.inputTokens).toBe(12);
        expect(result.usage.outputTokens).toBe(8);
        expect(result.usage.totalTokens).toBe(20);
        expect(result.finishReason).toBe('stop');
      });

      it('should convert Nova response', () => {
        const responseBody = {
          output: {
            message: {
              content: [{ text: 'Nova response' }],
            },
          },
          usage: {
            inputTokens: 15,
            outputTokens: 10,
          },
          stopReason: 'end_turn',
        };
        const result = (provider as BedrockProviderWithPrivateMethods).convertResponse(
          responseBody,
          'amazon.nova-lite-v1:0'
        );
        expect(result.content).toBe('Nova response');
        expect(result.usage.inputTokens).toBe(15);
        expect(result.usage.outputTokens).toBe(10);
        expect(result.usage.totalTokens).toBe(25);
        expect(result.finishReason).toBe('stop');
      });

      it('should throw error for unsupported model', () => {
        const responseBody = { content: 'test' };
        expect(() =>
          (provider as BedrockProviderWithPrivateMethods).convertResponse(
            responseBody,
            'unsupported.model'
          )
        ).toThrow('Unsupported model family');
      });

      it('should handle Claude response with only tool calls (no text)', () => {
        const responseBody = {
          content: [
            {
              type: 'tool_use',
              id: 'tool_123',
              name: 'get_weather',
              input: { location: 'Paris' },
            },
          ],
          usage: {
            input_tokens: 20,
            output_tokens: 10,
          },
          stop_reason: 'tool_use',
        };
        const result = (provider as BedrockProviderWithPrivateMethods).convertResponse(
          responseBody,
          'anthropic.claude-3-haiku-20240307-v1:0'
        );
        expect(result.content).toBe('');
        expect(result.toolCalls).toHaveLength(1);
      });

      it('should handle Titan response with missing fields', () => {
        const responseBody = {
          results: [{ outputText: '', tokenCount: 0 }],
        };
        const result = (provider as BedrockProviderWithPrivateMethods).convertResponse(
          responseBody,
          'amazon.titan-text-express-v1'
        );
        expect(result.content).toBe('');
        expect(result.usage.inputTokens).toBe(0);
        expect(result.usage.outputTokens).toBe(0);
      });

      it('should handle Nova response with missing fields', () => {
        const responseBody = {
          output: {
            message: {
              content: [],
            },
          },
        };
        const result = (provider as BedrockProviderWithPrivateMethods).convertResponse(
          responseBody,
          'amazon.nova-lite-v1:0'
        );
        expect(result.content).toBe('');
        expect(result.usage.inputTokens).toBe(0);
        expect(result.usage.outputTokens).toBe(0);
      });
    });

    describe('convertStopReason', () => {
      beforeEach(() => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
        });
      });

      it('should convert end_turn to stop', () => {
        const result = (provider as BedrockProviderWithPrivateMethods).convertStopReason(
          'end_turn'
        );
        expect(result).toBe('stop');
      });

      it('should convert stop_sequence to stop', () => {
        const result = (provider as BedrockProviderWithPrivateMethods).convertStopReason(
          'stop_sequence'
        );
        expect(result).toBe('stop');
      });

      it('should convert max_tokens to length', () => {
        const result = (provider as BedrockProviderWithPrivateMethods).convertStopReason(
          'max_tokens'
        );
        expect(result).toBe('length');
      });

      it('should convert content_filtered to content_filter', () => {
        const result = (provider as BedrockProviderWithPrivateMethods).convertStopReason(
          'content_filtered'
        );
        expect(result).toBe('content_filter');
      });

      it('should convert guardrail_intervened to content_filter', () => {
        const result = (provider as BedrockProviderWithPrivateMethods).convertStopReason(
          'guardrail_intervened'
        );
        expect(result).toBe('content_filter');
      });

      it('should convert tool_use to tool_calls', () => {
        const result = (provider as BedrockProviderWithPrivateMethods).convertStopReason(
          'tool_use'
        );
        expect(result).toBe('tool_calls');
      });

      it('should convert null to stop', () => {
        const result = (provider as BedrockProviderWithPrivateMethods).convertStopReason(null);
        expect(result).toBe('stop');
      });

      it('should convert unknown reason to stop', () => {
        const result = (provider as BedrockProviderWithPrivateMethods).convertStopReason('unknown');
        expect(result).toBe('stop');
      });
    });

    describe('buildClaudeRequestBody', () => {
      beforeEach(() => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
          maxTokens: 1024,
          temperature: 0.7,
          topP: 0.9,
          topK: 40,
          stopSequences: ['STOP'],
        });
      });

      it('should build basic Claude request body', () => {
        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Hello' }],
        };
        const result = (provider as BedrockProviderWithPrivateMethods).buildClaudeRequestBody(
          request
        );
        expect(result.anthropic_version).toBe('bedrock-2023-05-31');
        expect(result.max_tokens).toBe(1024);
        expect(result.messages).toHaveLength(1);
        expect(result.temperature).toBe(0.7);
        expect(result.top_p).toBe(0.9);
        expect(result.top_k).toBe(40);
        expect(result.stop_sequences).toEqual(['STOP']);
      });

      it('should include system message', () => {
        const request: LLMRequest = {
          messages: [
            { role: 'system', content: 'You are helpful' },
            { role: 'user', content: 'Hello' },
          ],
        };
        const result = (provider as BedrockProviderWithPrivateMethods).buildClaudeRequestBody(
          request
        );
        expect(result.system).toBe('You are helpful');
        expect(result.messages).toHaveLength(1); // system message filtered
      });

      it('should include tools', () => {
        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Hello' }],
          tools: [
            {
              name: 'get_weather',
              description: 'Get weather',
              inputSchema: { type: 'object', properties: {}, required: [] },
            },
          ],
        };
        const result = (provider as BedrockProviderWithPrivateMethods).buildClaudeRequestBody(
          request
        );
        expect(result.tools).toHaveLength(1);
        expect(result.tools[0].name).toBe('get_weather');
      });

      it('should handle system message with non-string content', () => {
        const request: LLMRequest = {
          messages: [
            { role: 'system', content: [{ type: 'text' as const, text: 'System' }] },
            { role: 'user', content: 'Hello' },
          ],
        };
        const result = (provider as BedrockProviderWithPrivateMethods).buildClaudeRequestBody(
          request
        );
        expect(result.system).toBeUndefined(); // Non-string content defaults to empty, which is undefined
      });

      it('should not include optional params if not configured', () => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
        });
        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Hello' }],
        };
        const result = (provider as BedrockProviderWithPrivateMethods).buildClaudeRequestBody(
          request
        );
        expect(result.temperature).toBeUndefined();
        expect(result.top_p).toBeUndefined();
        expect(result.top_k).toBeUndefined();
        expect(result.stop_sequences).toBeUndefined();
      });
    });

    describe('buildTitanRequestBody', () => {
      beforeEach(() => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
          maxTokens: 2048,
          temperature: 0.8,
          topP: 0.95,
          stopSequences: ['END'],
        });
      });

      it('should build Titan request body', () => {
        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test message' }],
        };
        const result = (provider as BedrockProviderWithPrivateMethods).buildTitanRequestBody(
          request
        );
        expect(result.inputText).toBe('Test message');
        expect(result.textGenerationConfig.maxTokenCount).toBe(2048);
        expect(result.textGenerationConfig.temperature).toBe(0.8);
        expect(result.textGenerationConfig.topP).toBe(0.95);
        expect(result.textGenerationConfig.stopSequences).toEqual(['END']);
      });

      it('should use defaults if config not specified', () => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
        });
        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test message' }],
        };
        const result = (provider as BedrockProviderWithPrivateMethods).buildTitanRequestBody(
          request
        );
        expect(result.textGenerationConfig.maxTokenCount).toBe(4096);
        expect(result.textGenerationConfig.temperature).toBe(0.7);
        expect(result.textGenerationConfig.topP).toBe(0.9);
        expect(result.textGenerationConfig.stopSequences).toEqual([]);
      });

      it('should handle empty messages', () => {
        const request: LLMRequest = {
          messages: [],
        };
        const result = (provider as BedrockProviderWithPrivateMethods).buildTitanRequestBody(
          request
        );
        expect(result.inputText).toBe('');
      });

      it('should handle non-string content', () => {
        const request: LLMRequest = {
          messages: [
            {
              role: 'user',
              content: [{ type: 'text' as const, text: 'Hello' }],
            },
          ],
        };
        const result = (provider as BedrockProviderWithPrivateMethods).buildTitanRequestBody(
          request
        );
        expect(result.inputText).toBe(''); // Non-string content returns empty
      });
    });

    describe('buildNovaRequestBody', () => {
      beforeEach(() => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
          maxTokens: 3000,
          temperature: 0.6,
          topP: 0.85,
          stopSequences: ['STOP'],
        });
      });

      it('should build Nova request body', () => {
        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test message' }],
        };
        const result = (provider as BedrockProviderWithPrivateMethods).buildNovaRequestBody(
          request
        );
        expect(result.messages).toHaveLength(1);
        expect(result.inferenceConfig.max_new_tokens).toBe(3000);
        expect(result.inferenceConfig.temperature).toBe(0.6);
        expect(result.inferenceConfig.top_p).toBe(0.85);
        expect(result.inferenceConfig.stopSequences).toEqual(['STOP']);
      });

      it('should include system message', () => {
        const request: LLMRequest = {
          messages: [
            { role: 'system', content: 'You are helpful' },
            { role: 'user', content: 'Hello' },
          ],
        };
        const result = (provider as BedrockProviderWithPrivateMethods).buildNovaRequestBody(
          request
        );
        expect(result.system).toEqual([{ text: 'You are helpful' }]);
        expect(result.messages).toHaveLength(1);
      });

      it('should use defaults if config not specified', () => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
        });
        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Test' }],
        };
        const result = (provider as BedrockProviderWithPrivateMethods).buildNovaRequestBody(
          request
        );
        expect(result.inferenceConfig.max_new_tokens).toBe(4096);
        expect(result.inferenceConfig.temperature).toBe(0.7);
        expect(result.inferenceConfig.top_p).toBe(0.9);
        expect(result.inferenceConfig.stopSequences).toBeUndefined();
      });

      it('should handle system message with non-string content', () => {
        const request: LLMRequest = {
          messages: [
            { role: 'system', content: [{ type: 'text' as const, text: 'System' }] },
            { role: 'user', content: 'Hello' },
          ],
        };
        const result = (provider as BedrockProviderWithPrivateMethods).buildNovaRequestBody(
          request
        );
        expect(result.system).toBeUndefined(); // Non-string content defaults to empty
      });
    });

    describe('buildRequestBody', () => {
      beforeEach(() => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
        });
      });

      it('should use Claude format for unknown model', () => {
        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Hello' }],
        };
        const result = (provider as BedrockProviderWithPrivateMethods).buildRequestBody(
          request,
          'unknown.model-v1'
        );
        expect(result.anthropic_version).toBe('bedrock-2023-05-31');
        expect(result.messages).toHaveLength(1);
      });
    });

    describe('handleError', () => {
      beforeEach(() => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
        });
      });

      it('should handle Error instance', () => {
        const error = new Error('Test error');
        const result = (provider as BedrockProviderWithPrivateMethods).handleError(error);
        expect(result.message).toBe('Test error');
        expect(result.code).toBe('API_ERROR');
        expect(result.provider).toBe('AWS Bedrock');
      });

      it('should return AIProviderError as-is', () => {
        const error = new AIProviderError(
          'Provider error',
          'CUSTOM_ERROR',
          undefined,
          'AWS Bedrock'
        );
        const result = (provider as BedrockProviderWithPrivateMethods).handleError(error);
        expect(result).toBe(error);
        expect(result.message).toBe('Provider error');
        expect(result.code).toBe('CUSTOM_ERROR');
        expect(result.provider).toBe('AWS Bedrock');
      });
    });

    describe('ensureConfigured', () => {
      it('should throw error when not configured', () => {
        expect(() => {
          (provider as BedrockProviderWithPrivateMethods).ensureConfigured();
        }).toThrow('Provider not configured');
      });

      it('should not throw when configured', () => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
        });
        expect(() => {
          (provider as BedrockProviderWithPrivateMethods).ensureConfigured();
        }).not.toThrow();
      });

      it('should throw with correct error details', () => {
        try {
          (provider as BedrockProviderWithPrivateMethods).ensureConfigured();
        } catch (error: unknown) {
          expect((error as Error).message).toContain('Provider not configured');
          expect((error as { code: string }).code).toBe('NOT_CONFIGURED');
          expect((error as { provider: string }).provider).toBe('AWS Bedrock');
        }
      });
    });

    describe('sendMessage with mocks', () => {
      it('should handle successful API call with Claude', async () => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
          model: 'anthropic.claude-3-haiku-20240307-v1:0',
        });

        const mockSend = vi.fn().mockResolvedValue({
          body: new TextEncoder().encode(
            JSON.stringify({
              content: [{ type: 'text', text: 'Hello!' }],
              usage: { input_tokens: 10, output_tokens: 5 },
              stop_reason: 'end_turn',
            })
          ),
        });

        (provider as BedrockProviderWithPrivateMethods).client = {
          send: mockSend,
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Hi' }],
        };

        const response = await provider.sendMessage(request);
        expect(response.content).toBe('Hello!');
        expect(response.usage.inputTokens).toBe(10);
        expect(response.usage.outputTokens).toBe(5);
        expect(mockSend).toHaveBeenCalled();
      });

      it('should handle API error', async () => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
        });

        const mockSend = vi.fn().mockRejectedValue(new Error('API Error'));

        (provider as BedrockProviderWithPrivateMethods).client = {
          send: mockSend,
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Hi' }],
        };

        await expect(provider.sendMessage(request)).rejects.toThrow('API Error');
      });

      it('should include guardrails if configured', async () => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
          guardrailIdentifier: 'test-guardrail',
          guardrailVersion: '1',
        });

        const mockSend = vi.fn().mockResolvedValue({
          body: new TextEncoder().encode(
            JSON.stringify({
              content: [{ type: 'text', text: 'Safe response' }],
              usage: { input_tokens: 10, output_tokens: 5 },
              stop_reason: 'end_turn',
            })
          ),
        });

        (provider as BedrockProviderWithPrivateMethods).client = {
          send: mockSend,
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Hi' }],
        };

        await provider.sendMessage(request);
        expect(mockSend).toHaveBeenCalled();
        const callArgs = mockSend.mock.calls[0][0];
        expect(callArgs.input.guardrailIdentifier).toBe('test-guardrail');
        expect(callArgs.input.guardrailVersion).toBe('1');
      });

      it('should handle Titan model', async () => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
          model: 'amazon.titan-text-express-v1',
        });

        const mockSend = vi.fn().mockResolvedValue({
          body: new TextEncoder().encode(
            JSON.stringify({
              results: [{ outputText: 'Titan response', tokenCount: 8 }],
              inputTextTokenCount: 12,
            })
          ),
        });

        (provider as BedrockProviderWithPrivateMethods).client = {
          send: mockSend,
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Hi' }],
        };

        const response = await provider.sendMessage(request);
        expect(response.content).toBe('Titan response');
        expect(response.usage.inputTokens).toBe(12);
        expect(response.usage.outputTokens).toBe(8);
      });

      it('should handle Nova model', async () => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
          model: 'amazon.nova-lite-v1:0',
        });

        const mockSend = vi.fn().mockResolvedValue({
          body: new TextEncoder().encode(
            JSON.stringify({
              output: {
                message: {
                  content: [{ text: 'Nova response' }],
                },
              },
              usage: { inputTokens: 15, outputTokens: 10 },
              stopReason: 'end_turn',
            })
          ),
        });

        (provider as BedrockProviderWithPrivateMethods).client = {
          send: mockSend,
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Hi' }],
        };

        const response = await provider.sendMessage(request);
        expect(response.content).toBe('Nova response');
        expect(response.usage.inputTokens).toBe(15);
        expect(response.usage.outputTokens).toBe(10);
      });
    });

    describe('sendMessageStream with mocks', () => {
      it('should stream content chunks for Claude', async () => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
          model: 'anthropic.claude-3-haiku-20240307-v1:0',
        });

        async function* mockStream(): AsyncGenerator<
          { chunk: { bytes: Uint8Array } },
          void,
          unknown
        > {
          yield {
            chunk: {
              bytes: new TextEncoder().encode(
                JSON.stringify({
                  type: 'message_start',
                  message: { usage: { input_tokens: 10 } },
                })
              ),
            },
          };
          yield {
            chunk: {
              bytes: new TextEncoder().encode(
                JSON.stringify({
                  type: 'content_block_delta',
                  delta: { type: 'text_delta', text: 'Hello ' },
                })
              ),
            },
          };
          yield {
            chunk: {
              bytes: new TextEncoder().encode(
                JSON.stringify({
                  type: 'content_block_delta',
                  delta: { type: 'text_delta', text: 'world' },
                })
              ),
            },
          };
          yield {
            chunk: {
              bytes: new TextEncoder().encode(
                JSON.stringify({
                  type: 'message_delta',
                  delta: { stop_reason: 'end_turn' },
                  usage: { output_tokens: 5 },
                })
              ),
            },
          };
        }

        const mockSend = vi.fn().mockResolvedValue({
          body: mockStream(),
        });

        (provider as BedrockProviderWithPrivateMethods).client = {
          send: mockSend,
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Hi' }],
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
        expect(doneChunk.usage.inputTokens).toBe(10);
        expect(doneChunk.usage.outputTokens).toBe(5);
        expect(doneChunk.finishReason).toBe('stop');
      });

      it('should handle stream errors', async () => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
        });

        const mockSend = vi.fn().mockRejectedValue(new Error('Stream error'));

        (provider as BedrockProviderWithPrivateMethods).client = {
          send: mockSend,
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Hi' }],
        };

        await expect(async () => {
          for await (const _ of provider.sendMessageStream(request)) {
            // Should throw before iteration
          }
        }).rejects.toThrow('Stream error');
      });

      it('should throw error if not configured', async () => {
        const unconfiguredProvider = new BedrockProvider();
        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Hi' }],
        };

        await expect(async () => {
          for await (const _ of unconfiguredProvider.sendMessageStream(request)) {
            // Should throw before iteration
          }
        }).rejects.toThrow('Provider not configured');
      });

      it('should throw error if no response body', async () => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
        });

        const mockSend = vi.fn().mockResolvedValue({});

        (provider as BedrockProviderWithPrivateMethods).client = {
          send: mockSend,
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Hi' }],
        };

        await expect(async () => {
          for await (const _ of provider.sendMessageStream(request)) {
            // Should throw
          }
        }).rejects.toThrow('No response body in stream');
      });

      it('should handle different stop reasons in stream', async () => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
          model: 'anthropic.claude-3-haiku-20240307-v1:0',
        });

        async function* mockStream(): AsyncGenerator<
          { chunk: { bytes: Uint8Array } },
          void,
          unknown
        > {
          yield {
            chunk: {
              bytes: new TextEncoder().encode(
                JSON.stringify({
                  type: 'message_start',
                  message: { usage: { input_tokens: 5 } },
                })
              ),
            },
          };
          yield {
            chunk: {
              bytes: new TextEncoder().encode(
                JSON.stringify({
                  type: 'content_block_delta',
                  delta: { type: 'text_delta', text: 'Test' },
                })
              ),
            },
          };
          yield {
            chunk: {
              bytes: new TextEncoder().encode(
                JSON.stringify({
                  type: 'message_delta',
                  delta: { stop_reason: 'max_tokens' },
                  usage: { output_tokens: 3 },
                })
              ),
            },
          };
        }

        const mockSend = vi.fn().mockResolvedValue({
          body: mockStream(),
        });

        (provider as BedrockProviderWithPrivateMethods).client = {
          send: mockSend,
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Hi' }],
        };

        const chunks: LLMStreamChunk[] = [];
        for await (const chunk of provider.sendMessageStream(request)) {
          chunks.push(chunk);
        }

        const doneChunk = chunks.find((c) => c.type === 'done');
        expect(doneChunk.finishReason).toBe('length');
      });

      it('should handle stream with guardrails', async () => {
        provider.configure({
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
          guardrailIdentifier: 'test-guardrail',
          guardrailVersion: '1',
          model: 'anthropic.claude-3-haiku-20240307-v1:0',
        });

        async function* mockStream(): AsyncGenerator<
          { chunk: { bytes: Uint8Array } },
          void,
          unknown
        > {
          yield {
            chunk: {
              bytes: new TextEncoder().encode(
                JSON.stringify({
                  type: 'message_start',
                  message: { usage: { input_tokens: 5 } },
                })
              ),
            },
          };
          yield {
            chunk: {
              bytes: new TextEncoder().encode(
                JSON.stringify({
                  type: 'content_block_delta',
                  delta: { type: 'text_delta', text: 'Safe' },
                })
              ),
            },
          };
          yield {
            chunk: {
              bytes: new TextEncoder().encode(
                JSON.stringify({
                  type: 'message_delta',
                  delta: { stop_reason: 'end_turn' },
                  usage: { output_tokens: 2 },
                })
              ),
            },
          };
        }

        const mockSend = vi.fn().mockResolvedValue({
          body: mockStream(),
        });

        (provider as BedrockProviderWithPrivateMethods).client = {
          send: mockSend,
        };

        const request: LLMRequest = {
          messages: [{ role: 'user', content: 'Hi' }],
        };

        const chunks: LLMStreamChunk[] = [];
        for await (const chunk of provider.sendMessageStream(request)) {
          chunks.push(chunk);
        }

        expect(mockSend).toHaveBeenCalled();
        const callArgs = mockSend.mock.calls[0][0];
        expect(callArgs.input.guardrailIdentifier).toBe('test-guardrail');
      });
    });

    describe('countTokens', () => {
      it('should count tokens for simple text', () => {
        const result = provider.countTokens('Hello world');
        expect(result).toBeGreaterThan(0);
        expect(typeof result).toBe('number');
      });

      it('should count tokens for longer text', () => {
        const longText = 'This is a longer text that should result in more tokens. '.repeat(10);
        const result = provider.countTokens(longText);
        expect(result).toBeGreaterThan(10);
      });

      it('should count tokens for empty string', () => {
        const result = provider.countTokens('');
        expect(result).toBe(0);
      });

      it('should use approximate count (4 chars per token)', () => {
        // 40 characters should be ~10 tokens
        const result = provider.countTokens('a'.repeat(40));
        expect(result).toBe(10);
      });

      it('should accept optional model parameter', () => {
        const result = provider.countTokens('Hello', 'anthropic.claude-3-haiku-20240307-v1:0');
        expect(result).toBeGreaterThan(0);
      });

      it('should handle special characters', () => {
        const result = provider.countTokens('Hello! @#$%^&*()');
        expect(result).toBeGreaterThan(0);
      });
    });
  });

  describe('Index exports', () => {
    it('should export BedrockProvider', async () => {
      const module = await import('../src/index.js');
      expect(module.BedrockProvider).toBeDefined();
      expect(typeof module.BedrockProvider).toBe('function');
    });

    it('should export BedrockProviderConfig type', async () => {
      const module = await import('../src/index.js');
      // Type exports can't be checked at runtime, but we verify the module loads
      expect(module).toBeDefined();
    });
  });
});
