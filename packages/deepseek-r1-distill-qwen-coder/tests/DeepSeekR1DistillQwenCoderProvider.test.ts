import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DeepSeekR1DistillQwenCoderProvider } from '../src/index.js';
import { AIProviderError } from '@anyai/core';
import type { CodeCompletionRequest } from '@anyai/core';

// Mock fetch globally
global.fetch = vi.fn();

describe('DeepSeekR1DistillQwenCoderProvider', () => {
  let provider: DeepSeekR1DistillQwenCoderProvider;
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    provider = new DeepSeekR1DistillQwenCoderProvider();
    mockFetch = vi.fn();
    global.fetch = mockFetch;
    vi.clearAllMocks();
  });

  describe('provider metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('DeepSeekR1DistillQwenCoder');
    });

    it('should have version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support multiple programming languages', () => {
      expect(provider.supportedLanguages).toContain('typescript');
      expect(provider.supportedLanguages).toContain('javascript');
      expect(provider.supportedLanguages).toContain('python');
      expect(provider.supportedLanguages).toContain('java');
      expect(provider.supportedLanguages).toContain('csharp');
      expect(provider.supportedLanguages).toContain('go');
      expect(provider.supportedLanguages).toContain('rust');
      expect(provider.supportedLanguages).toContain('cpp');
      expect(provider.supportedLanguages.length).toBeGreaterThanOrEqual(8);
    });

    it('should support c language', () => {
      expect(provider.supportedLanguages).toContain('c');
    });

    it('should support ruby language', () => {
      expect(provider.supportedLanguages).toContain('ruby');
    });

    it('should support php language', () => {
      expect(provider.supportedLanguages).toContain('php');
    });

    it('should support swift language', () => {
      expect(provider.supportedLanguages).toContain('swift');
    });

    it('should support kotlin language', () => {
      expect(provider.supportedLanguages).toContain('kotlin');
    });
  });

  describe('OpenAI-compatible API format', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'sk-test-key' });
    });

    it('should send messages array with role and content', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'return a + b;' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      await provider.completeCode({
        code: 'function add(a, b) {',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.messages).toBeDefined();
      expect(Array.isArray(body.messages)).toBe(true);
      expect(body.messages.length).toBe(2);
      expect(body.messages[0].role).toBe('system');
      expect(body.messages[0].content).toBeDefined();
      expect(body.messages[1].role).toBe('user');
      expect(body.messages[1].content).toBeDefined();
    });

    it('should parse chat completion response format with choices array', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'completed code here' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const response = await provider.completeCode({
        code: 'function test() {',
        language: 'javascript',
      });

      expect(response.completions).toBeDefined();
      expect(response.completions.length).toBe(1);
      expect(response.completions[0].text).toBe('completed code here');
    });

    it('should use chat/completions endpoint', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'test' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[0]).toContain('/chat/completions');
    });

    it('should include Authorization Bearer header', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'test' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[1].headers['Authorization']).toBe('Bearer sk-test-key');
    });

    it('should include Content-Type application/json header', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'test' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[1].headers['Content-Type']).toBe('application/json');
    });
  });

  describe('reasoning token stripping', () => {
    it('should strip simple think tokens from response', () => {
      const input = '<think>Let me analyze this code...</think>return a + b;';
      const result = provider.stripThinkTokens(input);
      expect(result).toBe('return a + b;');
    });

    it('should strip multiline think tokens from response', () => {
      const input =
        '<think>\nStep 1: Understand the code\nStep 2: Generate completion\n</think>\nconst x = 42;';
      const result = provider.stripThinkTokens(input);
      expect(result).toBe('const x = 42;');
    });

    it('should strip multiple think blocks from response', () => {
      const input =
        '<think>First thought</think>code part 1<think>Second thought</think> code part 2';
      const result = provider.stripThinkTokens(input);
      expect(result).toBe('code part 1 code part 2');
    });

    it('should handle content with no think tokens', () => {
      const input = 'function add(a, b) { return a + b; }';
      const result = provider.stripThinkTokens(input);
      expect(result).toBe('function add(a, b) { return a + b; }');
    });

    it('should handle empty content', () => {
      const result = provider.stripThinkTokens('');
      expect(result).toBe('');
    });

    it('should handle content that is only think tokens', () => {
      const input = '<think>All reasoning, no output</think>';
      const result = provider.stripThinkTokens(input);
      expect(result).toBe('');
    });

    it('should strip think tokens from completeCode response', async () => {
      provider.configure({ apiKey: 'sk-test-key' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant',
                content: '<think>I need to complete this function</think>return a + b;',
              },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const response = await provider.completeCode({
        code: 'function add(a, b) {',
        language: 'javascript',
      });

      expect(response.completions[0].text).toBe('return a + b;');
    });

    it('should strip think tokens from reviewCode response', async () => {
      provider.configure({ apiKey: 'sk-test-key' });

      const reviewJson = JSON.stringify({
        issues: [],
        suggestions: [],
        overallScore: 9,
        summary: 'Clean code',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant',
                content: '<think>Let me review this carefully</think>' + reviewJson,
              },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');
      expect(result.overallScore).toBe(9);
      expect(result.summary).toBe('Clean code');
    });

    it('should strip think tokens from explainCode response', async () => {
      provider.configure({ apiKey: 'sk-test-key' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant',
                content:
                  '<think>Analyzing the code structure</think>This function adds two numbers together.',
              },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const explanation = await provider.explainCode(
        'function add(a, b) { return a + b; }',
        'javascript'
      );
      expect(explanation).toBe('This function adds two numbers together.');
    });

    it('should handle think tokens with special characters', () => {
      const input = '<think>What about <b>tags</b> and "quotes"?</think>clean output';
      const result = provider.stripThinkTokens(input);
      expect(result).toBe('clean output');
    });
  });

  describe('default base URL', () => {
    it('should have default base URL containing deepseek.com', () => {
      const baseURL = provider.getDefaultBaseURL();
      expect(baseURL).toContain('deepseek.com');
    });

    it('should use default base URL when not specified', async () => {
      provider.configure({ apiKey: 'sk-test-key' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'test' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[0]).toContain('deepseek.com');
    });

    it('should use custom base URL when provided', async () => {
      provider.configure({
        apiKey: 'sk-test-key',
        baseURL: 'https://custom.api/v1',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'test' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[0]).toContain('https://custom.api/v1');
    });
  });

  describe('no FIM support', () => {
    it('should not support FIM', () => {
      expect(provider.supportsFIM()).toBe(false);
    });

    it('should complete code without FIM even when fillInMiddle is true', async () => {
      provider.configure({ apiKey: 'sk-test-key' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'return a + b;' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const response = await provider.completeCode({
        code: 'function add(a, b) {',
        language: 'javascript',
        fillInMiddle: true,
      });

      expect(response.completions.length).toBeGreaterThan(0);
      expect(response.completions[0].text).toBe('return a + b;');
    });
  });

  describe('context window', () => {
    it('should have 128K context window', () => {
      expect(provider.getContextWindowSize()).toBe(128000);
    });
  });

  describe('default model', () => {
    it('should have correct default model', () => {
      expect(provider.getDefaultModel()).toBe('deepseek-ai/DeepSeek-R1-Distill-Qwen-32B');
    });

    it('should use default model when not specified', async () => {
      provider.configure({ apiKey: 'sk-test-key' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'test' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.model).toBe('deepseek-ai/DeepSeek-R1-Distill-Qwen-32B');
    });

    it('should use custom model when specified', async () => {
      provider.configure({
        apiKey: 'sk-test-key',
        model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-7B',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-7B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'test' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.model).toBe('deepseek-ai/DeepSeek-R1-Distill-Qwen-7B');
    });
  });

  describe('configuration', () => {
    it('should throw error when configure is called without API key', () => {
      expect(() => {
        provider.configure({ apiKey: '' });
      }).toThrow(AIProviderError);
    });

    it('should throw error when configure is called with invalid config', () => {
      expect(() => {
        provider.configure({} as never);
      }).toThrow(AIProviderError);
    });

    it('should successfully configure with valid API key', () => {
      expect(() => {
        provider.configure({ apiKey: 'sk-test-key' });
      }).not.toThrow();
    });

    it('should accept optional model parameter', () => {
      expect(() => {
        provider.configure({
          apiKey: 'sk-test-key',
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-7B',
        });
      }).not.toThrow();
    });

    it('should accept optional timeout parameter', () => {
      expect(() => {
        provider.configure({
          apiKey: 'sk-test-key',
          timeout: 60000,
        });
      }).not.toThrow();
    });

    it('should accept optional maxCompletions parameter', () => {
      expect(() => {
        provider.configure({
          apiKey: 'sk-test-key',
          maxCompletions: 3,
        });
      }).not.toThrow();
    });

    it('should accept optional temperature parameter', () => {
      expect(() => {
        provider.configure({
          apiKey: 'sk-test-key',
          temperature: 0.7,
        });
      }).not.toThrow();
    });

    it('should accept optional maxTokens parameter', () => {
      expect(() => {
        provider.configure({
          apiKey: 'sk-test-key',
          maxTokens: 2048,
        });
      }).not.toThrow();
    });

    it('should accept optional baseURL parameter', () => {
      expect(() => {
        provider.configure({
          apiKey: 'sk-test-key',
          baseURL: 'https://custom.api/v1',
        });
      }).not.toThrow();
    });
  });

  describe('validateConfig', () => {
    it('should return false for missing apiKey', () => {
      expect(provider.validateConfig({} as never)).toBe(false);
    });

    it('should return false for empty apiKey', () => {
      expect(provider.validateConfig({ apiKey: '' })).toBe(false);
    });

    it('should return true for valid apiKey', () => {
      expect(provider.validateConfig({ apiKey: 'sk-test-key' })).toBe(true);
    });
  });

  describe('completeCode', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'sk-test-key' });
    });

    it('should throw error when not configured', async () => {
      const unconfiguredProvider = new DeepSeekR1DistillQwenCoderProvider();
      await expect(
        unconfiguredProvider.completeCode({
          code: 'function add(',
          language: 'typescript',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should complete TypeScript code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: '  return a + b;\n}' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const request: CodeCompletionRequest = {
        code: 'function add(a: number, b: number) {',
        language: 'typescript',
        cursor: 38,
      };

      const response = await provider.completeCode(request);

      expect(response).toBeDefined();
      expect(response.completions).toBeInstanceOf(Array);
      expect(response.completions.length).toBeGreaterThan(0);
      expect(response.completions[0].text).toBeTruthy();
      expect(response.completions[0].score).toBeGreaterThan(0);
      expect(response.completions[0].score).toBeLessThanOrEqual(1);
    });

    it('should complete Python code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant',
                content: '\n    if n <= 1:\n        return n\n    return n * factorial(n - 1)',
              },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const request: CodeCompletionRequest = {
        code: 'def factorial(n):',
        language: 'python',
        cursor: 17,
      };

      const response = await provider.completeCode(request);

      expect(response).toBeDefined();
      expect(response.completions).toBeInstanceOf(Array);
      expect(response.completions.length).toBeGreaterThan(0);
      expect(response.completions[0].text).toBeTruthy();
    });

    it('should complete Java code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant',
                content: '\n    return a + b;\n  }\n}',
              },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const request: CodeCompletionRequest = {
        code: 'public class Calculator {\n  public int add(int a, int b) {',
        language: 'java',
        cursor: 59,
      };

      const response = await provider.completeCode(request);

      expect(response).toBeDefined();
      expect(response.completions).toBeInstanceOf(Array);
      expect(response.completions.length).toBeGreaterThan(0);
    });

    it('should handle context parameter', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'Math.sqrt(16);' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const request: CodeCompletionRequest = {
        code: 'const result = ',
        language: 'typescript',
        cursor: 15,
        context: 'This is a utility function for mathematical operations',
      };

      const response = await provider.completeCode(request);

      expect(response).toBeDefined();
      expect(response.completions.length).toBeGreaterThan(0);

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.messages[1].content).toContain('Context: This is a utility function');
    });

    it('should handle completion without cursor position', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'result' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const response = await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      expect(response.completions[0].range).toBeUndefined();
    });

    it('should handle cursor position in completion range', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'result' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const response = await provider.completeCode({
        code: 'test',
        language: 'javascript',
        cursor: 4,
      });

      expect(response.completions[0].range).toEqual({
        start: 4,
        end: 10,
      });
    });

    it('should use custom temperature and maxTokens', async () => {
      provider.configure({
        apiKey: 'sk-test-key',
        temperature: 0.8,
        maxTokens: 2048,
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'test' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.temperature).toBe(0.8);
      expect(body.max_tokens).toBe(2048);
    });

    it('should use default values for optional parameters', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'test' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.max_tokens).toBe(1000);
      expect(body.temperature).toBe(0.3);
      expect(body.n).toBe(1);
    });

    it('should handle empty content in response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: '' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const response = await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      expect(response.completions[0].text).toBe('');
    });

    it('should handle multiple choices in response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'completion1' },
              finish_reason: 'stop',
            },
            {
              index: 1,
              message: { role: 'assistant', content: 'completion2' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const response = await provider.completeCode({
        code: 'test',
        language: 'javascript',
        maxCompletions: 2,
      });

      expect(response.completions.length).toBe(2);
      expect(response.completions[0].score).toBe(1.0);
      expect(response.completions[1].score).toBe(0.9);
    });

    it('should handle invalid response format without choices', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
        }),
      });

      await expect(
        provider.completeCode({
          code: 'test',
          language: 'javascript',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should return model from API response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'test' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const response = await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      expect(response.model).toBe('deepseek-ai/DeepSeek-R1-Distill-Qwen-32B');
    });
  });

  describe('reviewCode', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'sk-test-key' });
    });

    it('should throw error when not configured', async () => {
      const unconfiguredProvider = new DeepSeekR1DistillQwenCoderProvider();
      await expect(unconfiguredProvider.reviewCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should review TypeScript code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant',
                content: JSON.stringify({
                  issues: [{ severity: 'warning', message: 'Missing type annotations', line: 2 }],
                  suggestions: [{ message: 'Add type annotations for better type safety' }],
                  overallScore: 8,
                  summary: 'Code is mostly good but could use type annotations',
                }),
              },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const result = await provider.reviewCode(
        'function add(a, b) {\n  return a + b;\n}',
        'typescript'
      );

      expect(result).toBeDefined();
      expect(result.issues).toBeInstanceOf(Array);
      expect(result.suggestions).toBeInstanceOf(Array);
      expect(result.overallScore).toBeGreaterThanOrEqual(0);
      expect(result.overallScore).toBeLessThanOrEqual(10);
      expect(result.summary).toBeTruthy();
      expect(typeof result.summary).toBe('string');
    });

    it('should handle empty response from API', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: '' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.issues).toEqual([]);
      expect(result.suggestions).toEqual([]);
      expect(result.overallScore).toBe(5.0);
      expect(result.summary).toBe('Code review completed.');
    });

    it('should handle partial response from API', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant',
                content: JSON.stringify({
                  issues: [{}],
                  suggestions: [{}],
                }),
              },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.issues[0].severity).toBe('info');
      expect(result.issues[0].message).toBe('');
      expect(result.suggestions[0].message).toBe('');
      expect(result.overallScore).toBe(5.0);
      expect(result.summary).toBe('Code review completed.');
    });

    it('should handle non-JSON review response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant',
                content: 'This is not JSON, just plain text review.',
              },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.overallScore).toBe(5.0);
      expect(result.summary).toBe('This is not JSON, just plain text review.');
    });

    it('should handle review with all fields populated', async () => {
      const validReview = {
        issues: [{ severity: 'warning', message: 'test', line: 1, column: 1, code: 'W001' }],
        suggestions: [{ message: 'suggestion', line: 2, replacement: 'fix' }],
        overallScore: 8.5,
        summary: 'Good code',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: JSON.stringify(validReview) },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.issues.length).toBe(1);
      expect(result.issues[0].severity).toBe('warning');
      expect(result.issues[0].code).toBe('W001');
      expect(result.suggestions.length).toBe(1);
      expect(result.suggestions[0].replacement).toBe('fix');
      expect(result.overallScore).toBe(8.5);
      expect(result.summary).toBe('Good code');
    });
  });

  describe('explainCode', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'sk-test-key' });
    });

    it('should throw error when not configured', async () => {
      const unconfiguredProvider = new DeepSeekR1DistillQwenCoderProvider();
      await expect(unconfiguredProvider.explainCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should explain simple TypeScript code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant',
                content:
                  'This is a recursive implementation of the fibonacci sequence that returns the nth fibonacci number.',
              },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const code =
        'const fibonacci = (n: number): number => {\n  if (n <= 1) return n;\n  return fibonacci(n - 1) + fibonacci(n - 2);\n};';
      const explanation = await provider.explainCode(code, 'typescript');

      expect(explanation).toBeTruthy();
      expect(typeof explanation).toBe('string');
      expect(explanation.length).toBeGreaterThan(10);
    });

    it('should handle empty explanation response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: '' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const explanation = await provider.explainCode('const x = 1;', 'javascript');

      expect(explanation).toBe('Unable to explain code.');
    });
  });

  describe('healthCheck', () => {
    it('should return false when not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true when API is accessible', async () => {
      provider.configure({ apiKey: 'sk-test-key' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'ok' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });

    it('should return false when API returns error', async () => {
      provider.configure({ apiKey: 'sk-invalid-key' });

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
      });

      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return false when network error occurs', async () => {
      provider.configure({ apiKey: 'sk-test-key' });

      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should use correct endpoint for health check', async () => {
      provider.configure({ apiKey: 'sk-test-key' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'chatcmpl-test',
          object: 'chat.completion',
          created: Date.now(),
          model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: 'ok' },
              finish_reason: 'stop',
            },
          ],
        }),
      });

      await provider.healthCheck();

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[0]).toContain('/chat/completions');
    });
  });

  describe('error handling', () => {
    beforeEach(() => {
      provider.configure({ apiKey: 'sk-test-key' });
    });

    it('should handle API errors gracefully in completeCode', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: async () => ({ error: 'Server error' }),
      });

      await expect(
        provider.completeCode({
          code: 'test',
          language: 'typescript',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should handle network errors in completeCode', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(
        provider.completeCode({
          code: 'test',
          language: 'typescript',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should handle API errors in reviewCode', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
        json: async () => ({ error: 'Rate limit exceeded' }),
      });

      await expect(provider.reviewCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should handle API errors in explainCode', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
        json: async () => ({ error: 'Service unavailable' }),
      });

      await expect(provider.explainCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should include provider name in errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Generic error'));

      try {
        await provider.completeCode({
          code: 'test',
          language: 'typescript',
        });
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        expect((error as AIProviderError).provider).toBe('DeepSeekR1DistillQwenCoder');
      }
    });

    it('should handle unknown error types', async () => {
      mockFetch.mockRejectedValueOnce('string error');

      await expect(
        provider.completeCode({
          code: 'test',
          language: 'typescript',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should handle json parsing error in error response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: async () => {
          throw new Error('Invalid JSON');
        },
      });

      await expect(
        provider.completeCode({
          code: 'test',
          language: 'typescript',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should handle error response without error field', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 502,
        statusText: 'Bad Gateway',
        json: async () => ({}),
      });

      await expect(
        provider.completeCode({
          code: 'test',
          language: 'typescript',
        })
      ).rejects.toThrow(AIProviderError);
    });
  });

  describe('index.ts exports', () => {
    it('should export DeepSeekR1DistillQwenCoderProvider', async () => {
      const { DeepSeekR1DistillQwenCoderProvider: ExportedProvider } =
        await import('../src/index.js');
      expect(ExportedProvider).toBeDefined();
      expect(new ExportedProvider()).toBeInstanceOf(DeepSeekR1DistillQwenCoderProvider);
    });
  });
});
