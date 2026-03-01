/**
 * Tests for LLM types
 * @packageDocumentation
 */

import { describe, it, expect } from 'vitest';
import type {
  LLMProviderConfig,
  LLMMessage,
  ContentPart,
  TextContentPart,
  ImageContentPart,
  VideoContentPart,
  AudioContentPart,
  LLMRequest,
  Tool,
  LLMResponse,
  ToolCall,
  TokenUsage,
  LLMStreamChunk,
  ModelInfo,
} from '../../src/types/llm.js';

describe('LLMProviderConfig', () => {
  it('should accept valid configuration', () => {
    const config: LLMProviderConfig = {
      apiKey: 'test-key',
      model: 'gpt-4',
      maxTokens: 1000,
      temperature: 0.7,
      topP: 0.9,
      topK: 50,
      stopSequences: ['END', 'STOP'],
    };

    expect(config.model).toBe('gpt-4');
    expect(config.maxTokens).toBe(1000);
    expect(config.temperature).toBe(0.7);
    expect(config.topP).toBe(0.9);
    expect(config.topK).toBe(50);
    expect(config.stopSequences).toEqual(['END', 'STOP']);
  });

  it('should extend AIProviderConfig', () => {
    const config: LLMProviderConfig = {
      apiKey: 'test-key',
      baseURL: 'https://api.example.com',
      timeout: 30000,
    };

    expect(config.apiKey).toBe('test-key');
    expect(config.baseURL).toBe('https://api.example.com');
  });
});

describe('LLMMessage', () => {
  it('should create message with string content', () => {
    const message: LLMMessage = {
      role: 'user',
      content: 'Hello, AI!',
    };

    expect(message.role).toBe('user');
    expect(message.content).toBe('Hello, AI!');
  });

  it('should create message with ContentPart array', () => {
    const parts: ContentPart[] = [
      {
        type: 'text',
        text: 'Hello',
      },
      {
        type: 'image',
        source: {
          type: 'url',
          data: 'https://example.com/image.jpg',
        },
      },
    ];

    const message: LLMMessage = {
      role: 'user',
      content: parts,
    };

    expect(message.content).toEqual(parts);
    expect(Array.isArray(message.content)).toBe(true);
  });

  it('should accept all valid roles', () => {
    const roles: Array<'system' | 'user' | 'assistant'> = ['system', 'user', 'assistant'];

    roles.forEach((role) => {
      const message: LLMMessage = {
        role,
        content: 'test',
      };
      expect(message.role).toBe(role);
    });
  });
});

describe('ContentPart', () => {
  it('should create text content part', () => {
    const part: TextContentPart = {
      type: 'text',
      text: 'Hello, World!',
    };

    expect(part.type).toBe('text');
    expect(part.text).toBe('Hello, World!');
  });

  it('should create image content part with base64', () => {
    const part: ImageContentPart = {
      type: 'image',
      source: {
        type: 'base64',
        data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        mimeType: 'image/png',
      },
    };

    expect(part.type).toBe('image');
    expect(part.source.type).toBe('base64');
    expect(part.source.mimeType).toBe('image/png');
  });

  it('should create image content part with URL', () => {
    const part: ImageContentPart = {
      type: 'image',
      source: {
        type: 'url',
        data: 'https://example.com/image.jpg',
      },
    };

    expect(part.type).toBe('image');
    expect(part.source.type).toBe('url');
    expect(part.source.data).toBe('https://example.com/image.jpg');
  });

  it('should create video content part with base64', () => {
    const part: VideoContentPart = {
      type: 'video',
      source: {
        type: 'base64',
        data: 'AAAAIGZ0eXBpc29t',
        mimeType: 'video/mp4',
      },
    };

    expect(part.type).toBe('video');
    expect(part.source.type).toBe('base64');
    expect(part.source.mimeType).toBe('video/mp4');
  });

  it('should create video content part with URL', () => {
    const part: VideoContentPart = {
      type: 'video',
      source: {
        type: 'url',
        data: 'https://example.com/video.mp4',
        mimeType: 'video/mp4',
      },
    };

    expect(part.type).toBe('video');
    expect(part.source.type).toBe('url');
    expect(part.source.data).toBe('https://example.com/video.mp4');
    expect(part.source.mimeType).toBe('video/mp4');
  });

  it('should create audio content part with base64', () => {
    const part: AudioContentPart = {
      type: 'audio',
      source: {
        type: 'base64',
        data: 'UklGRiQAAABXQVZFZm10',
        mimeType: 'audio/wav',
      },
    };

    expect(part.type).toBe('audio');
    expect(part.source.type).toBe('base64');
    expect(part.source.mimeType).toBe('audio/wav');
  });

  it('should create audio content part with URL', () => {
    const part: AudioContentPart = {
      type: 'audio',
      source: {
        type: 'url',
        data: 'https://example.com/audio.mp3',
        mimeType: 'audio/mp3',
      },
    };

    expect(part.type).toBe('audio');
    expect(part.source.type).toBe('url');
    expect(part.source.data).toBe('https://example.com/audio.mp3');
    expect(part.source.mimeType).toBe('audio/mp3');
  });
});

describe('LLMRequest', () => {
  it('should create basic request', () => {
    const request: LLMRequest = {
      messages: [
        {
          role: 'user',
          content: 'Hello',
        },
      ],
    };

    expect(request.messages).toHaveLength(1);
    expect(request.messages[0].role).toBe('user');
  });

  it('should create request with tools', () => {
    const tool: Tool = {
      name: 'get_weather',
      description: 'Get current weather',
      inputSchema: {
        type: 'object',
        properties: {
          location: { type: 'string' },
        },
        required: ['location'],
      },
    };

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'What is the weather?' }],
      tools: [tool],
    };

    expect(request.tools).toHaveLength(1);
    expect(request.tools![0].name).toBe('get_weather');
  });

  it('should create request with streaming enabled', () => {
    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
      stream: true,
    };

    expect(request.stream).toBe(true);
  });

  it('should create request with language preference', () => {
    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Terve' }],
      language: {
        primary: 'fi',
        fallback: ['en'],
      },
    };

    expect(request.language?.primary).toBe('fi');
    expect(request.language?.fallback).toEqual(['en']);
  });

  it('should create request with responseFormat (for JSON mode support)', () => {
    // Test OpenAI-style JSON mode
    const openAIRequest: LLMRequest = {
      messages: [{ role: 'user', content: 'Generate JSON' }],
      responseFormat: { type: 'json_object' },
    };

    expect(openAIRequest.responseFormat).toBeDefined();
    expect(openAIRequest.responseFormat).toEqual({ type: 'json_object' });
  });

  it('should create request with structured output schema', () => {
    // Test OpenAI-style structured outputs
    const schemaRequest: LLMRequest = {
      messages: [{ role: 'user', content: 'Generate structured data' }],
      responseFormat: {
        type: 'json_schema',
        json_schema: {
          name: 'user_data',
          schema: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              age: { type: 'number' },
            },
          },
        },
      },
    };

    expect(schemaRequest.responseFormat).toBeDefined();
  });

  it('should create request without responseFormat (backward compatible)', () => {
    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    expect(request.responseFormat).toBeUndefined();
  });
});

describe('LLMResponse', () => {
  it('should create basic response', () => {
    const response: LLMResponse = {
      content: 'Hello, human!',
      model: 'gpt-4',
      finishReason: 'stop',
      usage: {
        inputTokens: 10,
        outputTokens: 5,
        totalTokens: 15,
      },
    };

    expect(response.content).toBe('Hello, human!');
    expect(response.model).toBe('gpt-4');
    expect(response.finishReason).toBe('stop');
    expect(response.usage.totalTokens).toBe(15);
  });

  it('should create response with tool calls', () => {
    const toolCall: ToolCall = {
      id: 'call_123',
      name: 'get_weather',
      input: { location: 'Helsinki' },
    };

    const response: LLMResponse = {
      content: '',
      model: 'gpt-4',
      finishReason: 'tool_calls',
      toolCalls: [toolCall],
      usage: {
        inputTokens: 10,
        outputTokens: 5,
        totalTokens: 15,
      },
    };

    expect(response.toolCalls).toHaveLength(1);
    expect(response.toolCalls![0].name).toBe('get_weather');
    expect(response.finishReason).toBe('tool_calls');
  });

  it('should accept all valid finish reasons', () => {
    const reasons: Array<'stop' | 'length' | 'content_filter' | 'tool_calls'> = [
      'stop',
      'length',
      'content_filter',
      'tool_calls',
    ];

    reasons.forEach((reason) => {
      const response: LLMResponse = {
        content: 'test',
        model: 'test',
        finishReason: reason,
        usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
      };
      expect(response.finishReason).toBe(reason);
    });
  });

  it('should include language information', () => {
    const response: LLMResponse = {
      content: 'Hei!',
      model: 'gpt-4',
      finishReason: 'stop',
      usage: { inputTokens: 5, outputTokens: 2, totalTokens: 7 },
      responseLanguage: 'fi',
      detectedContentLanguage: 'fi',
    };

    expect(response.responseLanguage).toBe('fi');
    expect(response.detectedContentLanguage).toBe('fi');
  });
});

describe('LLMStreamChunk', () => {
  it('should create content chunk', () => {
    const chunk: LLMStreamChunk = {
      type: 'content',
      content: 'Hello',
    };

    expect(chunk.type).toBe('content');
    expect(chunk.content).toBe('Hello');
  });

  it('should create tool call chunk', () => {
    const chunk: LLMStreamChunk = {
      type: 'tool_call',
      toolCall: {
        id: 'call_123',
        name: 'get_weather',
        input: { location: 'Helsinki' },
      },
    };

    expect(chunk.type).toBe('tool_call');
    expect(chunk.toolCall?.name).toBe('get_weather');
  });

  it('should create done chunk', () => {
    const chunk: LLMStreamChunk = {
      type: 'done',
      usage: {
        inputTokens: 10,
        outputTokens: 20,
        totalTokens: 30,
      },
      finishReason: 'stop',
    };

    expect(chunk.type).toBe('done');
    expect(chunk.usage?.totalTokens).toBe(30);
    expect(chunk.finishReason).toBe('stop');
  });
});

describe('ModelInfo', () => {
  it('should create model info', () => {
    const model: ModelInfo = {
      id: 'gpt-4',
      name: 'GPT-4',
      description: 'Most capable GPT model',
      contextWindow: 128000,
      maxOutputTokens: 4096,
      supportedModalities: ['text', 'image'],
    };

    expect(model.id).toBe('gpt-4');
    expect(model.name).toBe('GPT-4');
    expect(model.contextWindow).toBe(128000);
    expect(model.supportedModalities).toContain('text');
    expect(model.supportedModalities).toContain('image');
  });

  it('should create minimal model info', () => {
    const model: ModelInfo = {
      id: 'gpt-3.5',
      name: 'GPT-3.5',
      contextWindow: 16385,
      maxOutputTokens: 4096,
      supportedModalities: ['text'],
    };

    expect(model.description).toBeUndefined();
    expect(model.supportedModalities).toHaveLength(1);
  });
});

describe('TokenUsage', () => {
  it('should track token usage', () => {
    const usage: TokenUsage = {
      inputTokens: 100,
      outputTokens: 50,
      totalTokens: 150,
    };

    expect(usage.inputTokens).toBe(100);
    expect(usage.outputTokens).toBe(50);
    expect(usage.totalTokens).toBe(150);
  });
});

describe('Tool', () => {
  it('should create tool definition', () => {
    const tool: Tool = {
      name: 'calculate',
      description: 'Perform mathematical calculation',
      inputSchema: {
        type: 'object',
        properties: {
          expression: { type: 'string' },
        },
        required: ['expression'],
      },
    };

    expect(tool.name).toBe('calculate');
    expect(tool.inputSchema.type).toBe('object');
    expect(tool.inputSchema.required).toContain('expression');
  });
});
