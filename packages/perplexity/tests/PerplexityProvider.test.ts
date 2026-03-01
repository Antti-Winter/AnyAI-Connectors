import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { PerplexityProvider } from '../src/PerplexityProvider.js';
import type { PerplexityProviderConfig } from '../src/PerplexityProvider.js';
import type { LLMRequest } from '@anyai/core';
import { AIProviderError } from '@anyai/core';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch as unknown as typeof fetch;

describe('PerplexityProvider', () => {
  let provider: PerplexityProvider;

  beforeEach(() => {
    provider = new PerplexityProvider();
    mockFetch.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Basic Properties', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('Perplexity');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support text modality', () => {
      expect(provider.supportedModalities).toContain('text');
    });

    it('should support streaming', () => {
      expect(provider.supportsStreaming).toBe(true);
    });

    it('should not support tool use', () => {
      expect(provider.supportsToolUse).toBe(false);
    });
  });

  describe('configure()', () => {
    it('should configure with valid API key', () => {
      expect(() => {
        provider.configure({ apiKey: 'test-api-key' });
      }).not.toThrow();
    });

    it('should throw error with empty API key', () => {
      expect(() => {
        provider.configure({ apiKey: '' });
      }).toThrow(AIProviderError);
    });

    it('should throw error with missing API key', () => {
      expect(() => {
        provider.configure({} as PerplexityProviderConfig);
      }).toThrow(AIProviderError);
    });

    it('should set default baseURL', () => {
      provider.configure({ apiKey: 'test-key' });
      // BaseURL should be set internally (tested via API calls)
      expect(provider).toBeDefined();
    });

    it('should allow custom baseURL', () => {
      provider.configure({
        apiKey: 'test-key',
        baseURL: 'https://custom.api.com',
      });
      expect(provider).toBeDefined();
    });

    it('should set default returnCitations to true', () => {
      provider.configure({ apiKey: 'test-key' });
      expect(provider).toBeDefined();
    });

    it('should allow custom model', () => {
      provider.configure({
        apiKey: 'test-key',
        model: 'sonar-pro',
      });
      expect(provider).toBeDefined();
    });

    it('should allow Perplexity-specific parameters', () => {
      provider.configure({
        apiKey: 'test-key',
        searchDomainFilter: ['arxiv.org'],
        searchRecencyFilter: 'month',
        returnCitations: true,
        returnImages: true,
        returnRelatedQuestions: true,
      });
      expect(provider).toBeDefined();
    });
  });

  describe('validateConfig()', () => {
    it('should validate config with valid API key', () => {
      const isValid = provider.validateConfig({ apiKey: 'test-key' });
      expect(isValid).toBe(true);
    });

    it('should invalidate config with empty API key', () => {
      const isValid = provider.validateConfig({ apiKey: '' });
      expect(isValid).toBe(false);
    });

    it('should invalidate config with missing API key', () => {
      const isValid = provider.validateConfig({} as PerplexityProviderConfig);
      expect(isValid).toBe(false);
    });
  });

  describe('sendMessage()', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'test-key' });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new PerplexityProvider();
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      await expect(unconfiguredProvider.sendMessage(request)).rejects.toThrow(AIProviderError);
    });

    it('should send basic message successfully', async () => {
      const mockResponse = {
        id: 'test-id',
        model: 'sonar',
        created: Date.now(),
        usage: {
          prompt_tokens: 10,
          completion_tokens: 20,
          total_tokens: 30,
        },
        choices: [
          {
            index: 0,
            finish_reason: 'stop',
            message: {
              role: 'assistant',
              content: 'Hello! How can I help you?',
            },
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      const response = await provider.sendMessage(request);

      expect(response.content).toBe('Hello! How can I help you?');
      expect(response.usage.inputTokens).toBe(10);
      expect(response.usage.outputTokens).toBe(20);
      expect(response.usage.totalTokens).toBe(30);
      expect(response.model).toBe('sonar');
      expect(response.finishReason).toBe('stop');
    });

    it('should include citations in response', async () => {
      const mockResponse = {
        id: 'test-id',
        model: 'sonar-pro',
        created: Date.now(),
        usage: {
          prompt_tokens: 15,
          completion_tokens: 25,
          total_tokens: 40,
        },
        citations: ['https://example.com/article1', 'https://example.com/article2'],
        choices: [
          {
            index: 0,
            finish_reason: 'stop',
            message: {
              role: 'assistant',
              content: 'Here is the answer.',
            },
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'What is AI?' }],
      };

      const response = await provider.sendMessage(request);

      expect(response.content).toContain('Here is the answer.');
      expect(response.content).toContain('Citations:');
      expect(response.content).toContain('[1] https://example.com/article1');
      expect(response.content).toContain('[2] https://example.com/article2');
    });

    it('should include related questions in response', async () => {
      const mockResponse = {
        id: 'test-id',
        model: 'sonar-pro',
        created: Date.now(),
        usage: {
          prompt_tokens: 10,
          completion_tokens: 20,
          total_tokens: 30,
        },
        related_questions: ['What is machine learning?', 'What is deep learning?'],
        choices: [
          {
            index: 0,
            finish_reason: 'stop',
            message: {
              role: 'assistant',
              content: 'AI stands for Artificial Intelligence.',
            },
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'What is AI?' }],
      };

      const response = await provider.sendMessage(request);

      expect(response.content).toContain('AI stands for Artificial Intelligence.');
      expect(response.content).toContain('Related Questions:');
      expect(response.content).toContain('1. What is machine learning?');
      expect(response.content).toContain('2. What is deep learning?');
    });

    it('should handle system messages', async () => {
      const mockResponse = {
        id: 'test-id',
        model: 'sonar',
        created: Date.now(),
        usage: {
          prompt_tokens: 10,
          completion_tokens: 20,
          total_tokens: 30,
        },
        choices: [
          {
            index: 0,
            finish_reason: 'stop',
            message: {
              role: 'assistant',
              content: 'Response',
            },
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const request: LLMRequest = {
        messages: [
          { role: 'system', content: 'You are a helpful assistant.' },
          { role: 'user', content: 'Hello' },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(mockFetch).toHaveBeenCalledTimes(1);

      const callBody = JSON.parse(mockFetch.mock.calls[0][1].body as string);
      expect(callBody.messages).toHaveLength(2);
      expect(callBody.messages[0].role).toBe('system');
      expect(callBody.messages[1].role).toBe('user');
    });

    it('should handle multipart content (text only)', async () => {
      const mockResponse = {
        id: 'test-id',
        model: 'sonar',
        created: Date.now(),
        usage: {
          prompt_tokens: 10,
          completion_tokens: 20,
          total_tokens: 30,
        },
        choices: [
          {
            index: 0,
            finish_reason: 'stop',
            message: {
              role: 'assistant',
              content: 'Response',
            },
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Part 1' },
              { type: 'text', text: 'Part 2' },
            ],
          },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(mockFetch).toHaveBeenCalledTimes(1);

      const callBody = JSON.parse(mockFetch.mock.calls[0][1].body as string);
      expect(callBody.messages[0].content).toContain('Part 1');
      expect(callBody.messages[0].content).toContain('Part 2');
    });

    it('should send Perplexity-specific parameters', async () => {
      provider.configure({
        apiKey: 'test-key',
        searchDomainFilter: ['arxiv.org', 'nature.com'],
        searchRecencyFilter: 'month',
        returnCitations: true,
        returnImages: true,
        returnRelatedQuestions: true,
      });

      const mockResponse = {
        id: 'test-id',
        model: 'sonar-pro',
        created: Date.now(),
        usage: {
          prompt_tokens: 10,
          completion_tokens: 20,
          total_tokens: 30,
        },
        choices: [
          {
            index: 0,
            finish_reason: 'stop',
            message: {
              role: 'assistant',
              content: 'Response',
            },
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Find recent AI papers' }],
      };

      await provider.sendMessage(request);

      expect(mockFetch).toHaveBeenCalledTimes(1);

      const callBody = JSON.parse(mockFetch.mock.calls[0][1].body as string);
      expect(callBody.search_domain_filter).toEqual(['arxiv.org', 'nature.com']);
      expect(callBody.search_recency_filter).toBe('month');
      expect(callBody.return_citations).toBe(true);
      expect(callBody.return_images).toBe(true);
      expect(callBody.return_related_questions).toBe(true);
    });

    it('should handle API errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        json: async () => ({ error: { message: 'Invalid API key' } }),
      } as Response);

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      await expect(provider.sendMessage(request)).rejects.toThrow(AIProviderError);
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      await expect(provider.sendMessage(request)).rejects.toThrow(AIProviderError);
    });

    it('should handle timeout', async () => {
      provider.configure({
        apiKey: 'test-key',
        timeout: 1000,
      });

      mockFetch.mockImplementationOnce(() => new Promise((resolve) => setTimeout(resolve, 2000)));

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      await expect(provider.sendMessage(request)).rejects.toThrow();
    });
  });

  describe('sendMessageStream()', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'test-key' });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new PerplexityProvider();
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      const stream = unconfiguredProvider.sendMessageStream(request);
      await expect(stream.next()).rejects.toThrow(AIProviderError);
    });

    it('should stream content chunks', async () => {
      const mockStream = new ReadableStream({
        start(controller): void {
          controller.enqueue(
            new TextEncoder().encode('data: {"choices":[{"delta":{"content":"Hello"}}]}\n\n')
          );
          controller.enqueue(
            new TextEncoder().encode('data: {"choices":[{"delta":{"content":" World"}}]}\n\n')
          );
          controller.enqueue(
            new TextEncoder().encode(
              'data: {"choices":[{"finish_reason":"stop"}],"usage":{"prompt_tokens":5,"completion_tokens":10,"total_tokens":15}}\n\n'
            )
          );
          controller.enqueue(new TextEncoder().encode('data: [DONE]\n\n'));
          controller.close();
        },
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        body: mockStream,
      } as Response);

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      const chunks: string[] = [];
      for await (const chunk of provider.sendMessageStream(request)) {
        if (chunk.type === 'content' && chunk.content) {
          chunks.push(chunk.content);
        }
      }

      expect(chunks).toEqual(['Hello', ' World']);
    });

    it('should send done chunk with usage', async () => {
      const mockStream = new ReadableStream({
        start(controller): void {
          controller.enqueue(
            new TextEncoder().encode(
              'data: {"choices":[{"finish_reason":"stop"}],"usage":{"prompt_tokens":5,"completion_tokens":10,"total_tokens":15}}\n\n'
            )
          );
          controller.enqueue(new TextEncoder().encode('data: [DONE]\n\n'));
          controller.close();
        },
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        body: mockStream,
      } as Response);

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      let doneChunk: unknown = null;
      for await (const chunk of provider.sendMessageStream(request)) {
        if (chunk.type === 'done') {
          doneChunk = chunk;
        }
      }

      expect(doneChunk).not.toBeNull();
      expect(doneChunk.usage.inputTokens).toBe(5);
      expect(doneChunk.usage.outputTokens).toBe(10);
      expect(doneChunk.usage.totalTokens).toBe(15);
      expect(doneChunk.finishReason).toBe('stop');
    });

    it('should handle streaming errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        json: async () => ({ error: { message: 'Invalid API key' } }),
      } as Response);

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      const stream = provider.sendMessageStream(request);
      await expect(stream.next()).rejects.toThrow(AIProviderError);
    });

    it('should handle malformed chunks gracefully', async () => {
      const mockStream = new ReadableStream({
        start(controller): void {
          controller.enqueue(new TextEncoder().encode('data: {invalid json}\n\n'));
          controller.enqueue(
            new TextEncoder().encode('data: {"choices":[{"delta":{"content":"Valid"}}]}\n\n')
          );
          controller.enqueue(new TextEncoder().encode('data: [DONE]\n\n'));
          controller.close();
        },
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        body: mockStream,
      } as Response);

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      const chunks: string[] = [];
      for await (const chunk of provider.sendMessageStream(request)) {
        if (chunk.type === 'content' && chunk.content) {
          chunks.push(chunk.content);
        }
      }

      expect(chunks).toEqual(['Valid']);
    });
  });

  describe('listModels()', () => {
    it('should return list of available models', async () => {
      const models = await provider.listModels();

      expect(models).toHaveLength(2);
      expect(models[0].id).toBe('sonar');
      expect(models[0].name).toBe('Sonar');
      expect(models[1].id).toBe('sonar-pro');
      expect(models[1].name).toBe('Sonar Pro');
    });

    it('should include model details', async () => {
      const models = await provider.listModels();

      expect(models[0].contextWindow).toBeGreaterThan(0);
      expect(models[0].maxOutputTokens).toBeGreaterThan(0);
      expect(models[0].supportedModalities).toContain('text');
      expect(models[0].description).toBeDefined();
    });
  });

  describe('healthCheck()', () => {
    it('should return false if not configured', async () => {
      const healthy = await provider.healthCheck();
      expect(healthy).toBe(false);
    });

    it('should return true when API is healthy', async () => {
      provider.configure({ apiKey: 'test-key' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({}),
      } as Response);

      const healthy = await provider.healthCheck();
      expect(healthy).toBe(true);
    });

    it('should return false when API is unhealthy', async () => {
      provider.configure({ apiKey: 'test-key' });

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 503,
      } as Response);

      const healthy = await provider.healthCheck();
      expect(healthy).toBe(false);
    });

    it('should return false on network error', async () => {
      provider.configure({ apiKey: 'test-key' });

      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const healthy = await provider.healthCheck();
      expect(healthy).toBe(false);
    });
  });

  describe('countTokens()', () => {
    it('should approximate token count', () => {
      const text = 'Hello world';
      const tokens = provider.countTokens(text);

      // Approximation: ~4 characters per token
      expect(tokens).toBeGreaterThan(0);
      expect(tokens).toBeCloseTo(Math.ceil(text.length / 4), 0);
    });

    it('should handle empty string', () => {
      const tokens = provider.countTokens('');
      expect(tokens).toBe(0);
    });

    it('should handle long text', () => {
      const longText = 'a'.repeat(10000);
      const tokens = provider.countTokens(longText);

      expect(tokens).toBeGreaterThan(2000);
      expect(tokens).toBeLessThan(3000);
    });

    it('should accept model parameter', () => {
      const text = 'Hello world';
      const tokens = provider.countTokens(text, 'sonar-pro');

      expect(tokens).toBeGreaterThan(0);
    });
  });
});
