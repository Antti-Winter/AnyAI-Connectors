import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PolyCoderProvider } from '../src/index.js';
import { AIProviderError } from '@anyai/core';
import type { CodeCompletionRequest } from '@anyai/core';

// Mock fetch globally
global.fetch = vi.fn();

describe('PolyCoderProvider', () => {
  let provider: PolyCoderProvider;
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    provider = new PolyCoderProvider();
    mockFetch = vi.fn();
    global.fetch = mockFetch;
    vi.clearAllMocks();
  });

  describe('provider metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('PolyCoder');
    });

    it('should have version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support multiple programming languages', () => {
      expect(provider.supportedLanguages).toContain('typescript');
      expect(provider.supportedLanguages).toContain('javascript');
      expect(provider.supportedLanguages).toContain('python');
      expect(provider.supportedLanguages).toContain('java');
      expect(provider.supportedLanguages).toContain('cpp');
      expect(provider.supportedLanguages).toContain('c');
      expect(provider.supportedLanguages).toContain('go');
      expect(provider.supportedLanguages).toContain('rust');
      expect(provider.supportedLanguages).toContain('ruby');
      expect(provider.supportedLanguages).toContain('php');
      expect(provider.supportedLanguages).toContain('swift');
      expect(provider.supportedLanguages).toContain('kotlin');
      expect(provider.supportedLanguages).toContain('csharp');
      expect(provider.supportedLanguages.length).toBe(13);
    });

    it('should have readonly supportedLanguages', () => {
      expect(Array.isArray(provider.supportedLanguages)).toBe(true);
    });

    it('should have readonly name property', () => {
      expect(typeof provider.name).toBe('string');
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

    it('should throw error with correct error code for invalid config', () => {
      try {
        provider.configure({ apiKey: '' });
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        expect((error as AIProviderError).code).toBe('INVALID_CONFIG');
        expect((error as AIProviderError).provider).toBe('PolyCoder');
      }
    });

    it('should throw error with correct provider name for invalid config', () => {
      try {
        provider.configure({ apiKey: '' });
      } catch (error) {
        expect((error as AIProviderError).provider).toBe('PolyCoder');
      }
    });

    it('should successfully configure with valid API key', () => {
      expect(() => {
        provider.configure({
          apiKey: 'hf_test_key',
        });
      }).not.toThrow();
    });

    it('should accept optional model parameter', () => {
      expect(() => {
        provider.configure({
          apiKey: 'hf_test_key',
          model: 'NinedayWang/PolyCoder-0.4B',
        });
      }).not.toThrow();
    });

    it('should accept optional maxCompletions parameter', () => {
      expect(() => {
        provider.configure({
          apiKey: 'hf_test_key',
          maxCompletions: 3,
        });
      }).not.toThrow();
    });

    it('should accept optional timeout parameter', () => {
      expect(() => {
        provider.configure({
          apiKey: 'hf_test_key',
          timeout: 60000,
        });
      }).not.toThrow();
    });

    it('should accept optional temperature parameter', () => {
      expect(() => {
        provider.configure({
          apiKey: 'hf_test_key',
          temperature: 0.5,
        });
      }).not.toThrow();
    });

    it('should accept optional maxTokens parameter', () => {
      expect(() => {
        provider.configure({
          apiKey: 'hf_test_key',
          maxTokens: 1024,
        });
      }).not.toThrow();
    });

    it('should accept optional baseURL parameter', () => {
      expect(() => {
        provider.configure({
          apiKey: 'hf_test_key',
          baseURL: 'https://custom-api.example.com',
        });
      }).not.toThrow();
    });

    it('should accept all optional parameters together', () => {
      expect(() => {
        provider.configure({
          apiKey: 'hf_test_key',
          model: 'NinedayWang/PolyCoder-2.7B',
          maxCompletions: 5,
          timeout: 30000,
          temperature: 0.4,
          maxTokens: 512,
          baseURL: 'https://custom.api',
        });
      }).not.toThrow();
    });
  });

  describe('validateConfig', () => {
    it('should return true for valid configuration', () => {
      const isValid = provider.validateConfig({
        apiKey: 'hf_test_key',
      });
      expect(isValid).toBe(true);
    });

    it('should return false for missing API key', () => {
      const isValid = provider.validateConfig({
        apiKey: '',
      });
      expect(isValid).toBe(false);
    });

    it('should return false for undefined API key', () => {
      const isValid = provider.validateConfig({} as never);
      expect(isValid).toBe(false);
    });

    it('should return true for config with additional optional fields', () => {
      const isValid = provider.validateConfig({
        apiKey: 'hf_test_key',
        model: 'NinedayWang/PolyCoder-2.7B',
      });
      expect(isValid).toBe(true);
    });
  });

  describe('completeCode - basic functionality', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfiguredProvider = new PolyCoderProvider();
      await expect(
        unconfiguredProvider.completeCode({
          code: 'function add(',
          language: 'javascript',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should throw NOT_CONFIGURED error code when not configured', async () => {
      const unconfiguredProvider = new PolyCoderProvider();
      try {
        await unconfiguredProvider.completeCode({
          code: 'function add(',
          language: 'javascript',
        });
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        expect((error as AIProviderError).code).toBe('NOT_CONFIGURED');
      }
    });

    it('should complete TypeScript code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            generated_text: 'function add(a: number, b: number): number {\n  return a + b;\n}',
          },
        ],
      });

      const request: CodeCompletionRequest = {
        code: 'function add(a: number, b: number) {',
        language: 'typescript',
      };

      const response = await provider.completeCode(request);

      expect(response).toBeDefined();
      expect(response.completions.length).toBeGreaterThan(0);
      expect(response.completions[0].text).toBeTruthy();
      expect(response.model).toContain('PolyCoder');
    });

    it('should complete Python code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            generated_text:
              'def fibonacci(n):\n    if n <= 1:\n        return n\n    return fibonacci(n-1) + fibonacci(n-2)',
          },
        ],
      });

      const response = await provider.completeCode({
        code: 'def fibonacci(n):',
        language: 'python',
      });

      expect(response).toBeDefined();
      expect(response.completions.length).toBeGreaterThan(0);
    });

    it('should complete Java code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            generated_text:
              'public class HelloWorld {\n    public static void main(String[] args) {\n        System.out.println("Hello");\n    }\n}',
          },
        ],
      });

      const response = await provider.completeCode({
        code: 'public class HelloWorld {',
        language: 'java',
      });

      expect(response.completions[0].text).toContain('HelloWorld');
    });

    it('should complete C code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            generated_text:
              '#include <stdio.h>\nint main() {\n    printf("Hello");\n    return 0;\n}',
          },
        ],
      });

      const response = await provider.completeCode({
        code: '#include <stdio.h>\nint main() {',
        language: 'c',
      });

      expect(response).toBeDefined();
      expect(response.completions[0].text).toContain('printf');
    });

    it('should complete Go code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            generated_text: 'func main() {\n    fmt.Println("Hello")\n}',
          },
        ],
      });

      const response = await provider.completeCode({
        code: 'package main\n\nfunc main() {',
        language: 'go',
      });

      expect(response).toBeDefined();
      expect(response.completions.length).toBe(1);
    });
  });

  describe('completeCode - no instruction format tokens', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should use simple completion prompt format (no instruction tuning)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'function hello() {',
        language: 'typescript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      // PolyCoder uses simple left-to-right completion (no chat/instruction format)
      expect(body.inputs).not.toContain('<|im_start|>');
      expect(body.inputs).not.toContain('<|im_end|>');
      expect(body.inputs).not.toContain('### Instruction:');
      expect(body.inputs).not.toContain('### Response:');
      expect(body.inputs).toContain('function hello() {');
    });

    it('should not include ChatML tokens in prompt', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'const x = 1;',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).not.toContain('<|im_start|>');
      expect(body.inputs).not.toContain('<|im_end|>');
      expect(body.inputs).not.toContain('<|system|>');
      expect(body.inputs).not.toContain('<|user|>');
      expect(body.inputs).not.toContain('<|assistant|>');
    });

    it('should not include Alpaca-style instruction tokens', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'def hello():',
        language: 'python',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).not.toContain('### Instruction');
      expect(body.inputs).not.toContain('### Response');
      expect(body.inputs).not.toContain('Below is an instruction');
    });

    it('should not include Llama-style tokens', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'int main() {',
        language: 'c',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).not.toContain('[INST]');
      expect(body.inputs).not.toContain('[/INST]');
      expect(body.inputs).not.toContain('<<SYS>>');
      expect(body.inputs).not.toContain('<</SYS>>');
    });

    it('should not include any special formatting tokens', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'class Foo {',
        language: 'java',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).not.toContain('<s>');
      expect(body.inputs).not.toContain('</s>');
      expect(body.inputs).not.toContain('<|endoftext|>');
    });

    it('should handle context by prepending as a comment', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            generated_text: 'const result = calculateSum(items);',
          },
        ],
      });

      const request: CodeCompletionRequest = {
        code: 'const result = ',
        language: 'javascript',
        context: 'This function processes an array of numbers',
      };

      const response = await provider.completeCode(request);

      expect(response).toBeDefined();
      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toContain('# This function processes an array of numbers');
    });

    it('should prepend context with hash comment prefix', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'x = 1',
        language: 'python',
        context: 'Initialize counter variable',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs.startsWith('# Initialize counter variable')).toBe(true);
    });
  });

  describe('completeCode - no FIM support', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should use standard completion even when cursor is in middle of code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'a + b' }],
      });

      const response = await provider.completeCode({
        code: 'function add(a, b) {\n  return ;\n}',
        language: 'javascript',
        cursor: 30,
      });

      expect(response).toBeDefined();
      // Should still work but uses prefix-based completion
      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      // No FIM tokens should be present
      expect(body.inputs).not.toContain('<fim_prefix>');
      expect(body.inputs).not.toContain('<fim_suffix>');
      expect(body.inputs).not.toContain('<fim_middle>');
    });

    it('should handle fillInMiddle flag gracefully without FIM tokens', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'inserted code' }],
      });

      await provider.completeCode({
        code: 'function test() {\n\n}',
        language: 'typescript',
        fillInMiddle: true,
        cursor: 19,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      // PolyCoder does not support FIM - uses prefix completion instead
      expect(body.inputs).not.toContain('<fim_prefix>');
      expect(body.inputs).not.toContain('<fim_suffix>');
      expect(body.inputs).not.toContain('<fim_middle>');
    });

    it('should not use SPM FIM tokens', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'test code here',
        language: 'python',
        fillInMiddle: true,
        cursor: 5,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).not.toContain('<prefix>');
      expect(body.inputs).not.toContain('<suffix>');
      expect(body.inputs).not.toContain('<middle>');
    });

    it('should not use PSM FIM tokens', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'some code',
        language: 'javascript',
        fillInMiddle: true,
        cursor: 4,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).not.toContain('<PRE>');
      expect(body.inputs).not.toContain('<SUF>');
      expect(body.inputs).not.toContain('<MID>');
    });

    it('should use code up to cursor for completion with cursor position', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'result' }],
      });

      const response = await provider.completeCode({
        code: 'start end',
        language: 'javascript',
        cursor: 6,
      });

      expect(response.completions[0].range).toEqual({
        start: 6,
        end: 6 + 'result'.length,
      });
    });

    it('should send only prefix text when cursor is in middle', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'completion' }],
      });

      await provider.completeCode({
        code: 'hello world',
        language: 'javascript',
        cursor: 5,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toBe('hello');
    });

    it('should use full code when cursor equals code length', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'hello',
        language: 'javascript',
        cursor: 5,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toBe('hello');
    });

    it('should use full code when cursor exceeds code length', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'hello',
        language: 'javascript',
        cursor: 100,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toBe('hello');
    });
  });

  describe('reviewCode', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfiguredProvider = new PolyCoderProvider();
      await expect(unconfiguredProvider.reviewCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should review TypeScript code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            generated_text: JSON.stringify({
              issues: [
                {
                  severity: 'warning',
                  message: 'Missing type annotations',
                  line: 2,
                },
              ],
              suggestions: [
                {
                  message: 'Add type annotations for better type safety',
                },
              ],
              overallScore: 8,
              summary: 'Code is mostly good but could use type annotations',
            }),
          },
        ],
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

    it('should use completion-style prompt for review', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            generated_text: JSON.stringify({
              issues: [],
              suggestions: [],
              overallScore: 9,
              summary: 'Good',
            }),
          },
        ],
      });

      await provider.reviewCode('const x = 1;', 'typescript');

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      // Should use a code review prompt structure
      expect(body.inputs).toContain('Review');
    });

    it('should handle review with valid JSON containing all fields', async () => {
      const validReview = {
        issues: [{ severity: 'warning', message: 'test', line: 1, column: 1, code: 'W001' }],
        suggestions: [{ message: 'suggestion', line: 2, replacement: 'fix' }],
        overallScore: 8.5,
        summary: 'Good code',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: JSON.stringify(validReview) }],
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

    it('should handle review with empty issues and suggestions arrays', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            generated_text: JSON.stringify({
              issues: [],
              suggestions: [],
              overallScore: 10,
              summary: 'Perfect',
            }),
          },
        ],
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.issues.length).toBe(0);
      expect(result.suggestions.length).toBe(0);
      expect(result.overallScore).toBe(10);
    });

    it('should handle invalid JSON in review response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'invalid json' }],
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.overallScore).toBe(7.0);
      expect(result.summary).toBe('invalid json');
    });

    it('should handle non-array response in reviewCode', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ generated_text: 'not an array' }),
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.overallScore).toBe(7.0);
      expect(result.summary).toBe('Code review completed.');
    });

    it('should handle review with partial data in response', async () => {
      const partialReview = {
        issues: [{ severity: 'error', message: 'test' }],
        overallScore: 5,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: JSON.stringify(partialReview) }],
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.issues.length).toBe(1);
      expect(result.suggestions.length).toBe(0);
      expect(result.overallScore).toBe(5);
      expect(result.summary).toBe('Code review completed.');
    });

    it('should default to info severity when severity is missing', async () => {
      const review = {
        issues: [{ message: 'No severity' }],
        suggestions: [],
        overallScore: 7,
        summary: 'Done',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: JSON.stringify(review) }],
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.issues[0].severity).toBe('info');
    });

    it('should handle suggestions with missing message field', async () => {
      const review = {
        issues: [],
        suggestions: [{ line: 1, replacement: 'fix' }],
        overallScore: 7,
        summary: 'Done',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: JSON.stringify(review) }],
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.suggestions[0].message).toBe('');
      expect(result.suggestions[0].replacement).toBe('fix');
    });

    it('should use default overallScore when not provided', async () => {
      const review = {
        issues: [],
        suggestions: [],
        summary: 'No score',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: JSON.stringify(review) }],
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.overallScore).toBe(7.0);
    });
  });

  describe('explainCode', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfiguredProvider = new PolyCoderProvider();
      await expect(unconfiguredProvider.explainCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should explain TypeScript code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            generated_text:
              'This code defines a function named "add" that takes two parameters and returns their sum.',
          },
        ],
      });

      const explanation = await provider.explainCode(
        'function add(a: number, b: number): number {\n  return a + b;\n}',
        'typescript'
      );

      expect(explanation).toBeTruthy();
      expect(typeof explanation).toBe('string');
      expect(explanation.length).toBeGreaterThan(0);
    });

    it('should use completion-style prompt for explanation', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'explanation' }],
      });

      await provider.explainCode('const x = 1;', 'typescript');

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toContain('Explain');
    });

    it('should return fallback text for empty explanation', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: '' }],
      });

      const explanation = await provider.explainCode('const x = 1;', 'javascript');

      expect(explanation).toBe('Unable to explain code.');
    });

    it('should handle non-array response in explainCode', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ generated_text: 'not an array' }),
      });

      const explanation = await provider.explainCode('const x = 1;', 'javascript');

      expect(explanation).toBe('Unable to explain code.');
    });

    it('should include language in explanation prompt', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.explainCode('x = 1', 'python');

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toContain('python');
    });
  });

  describe('healthCheck', () => {
    it('should return false when not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true when API is accessible', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });

    it('should return false when API is not accessible', async () => {
      provider.configure({
        apiKey: 'hf_invalid_key',
      });

      mockFetch.mockRejectedValueOnce(new Error('Unauthorized'));

      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return false when API returns non-ok response', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
      });

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
      });

      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should use default model for health check when not specified', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.healthCheck();

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('PolyCoder-2.7B'),
        expect.objectContaining({
          method: 'POST',
        })
      );
    });

    it('should use configured model for health check', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
        model: 'NinedayWang/PolyCoder-0.4B',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.healthCheck();

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('PolyCoder-0.4B'),
        expect.objectContaining({
          method: 'POST',
        })
      );
    });
  });

  describe('error handling', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should handle API errors gracefully in completeCode', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        json: async () => ({ error: 'Invalid API key' }),
      });

      await expect(
        provider.completeCode({
          code: 'function test() {',
          language: 'javascript',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should include status code in API errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
        json: async () => ({ error: 'Rate limit exceeded' }),
      });

      try {
        await provider.completeCode({
          code: 'test',
          language: 'javascript',
        });
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        expect((error as AIProviderError).statusCode).toBe(429);
        expect((error as AIProviderError).code).toBe('API_ERROR');
      }
    });

    it('should handle API error without JSON body', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: async () => {
          throw new Error('not json');
        },
      });

      await expect(
        provider.completeCode({
          code: 'test',
          language: 'javascript',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should include fallback message when error JSON has no error field', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 502,
        statusText: 'Bad Gateway',
        json: async () => ({}),
      });

      try {
        await provider.completeCode({
          code: 'test',
          language: 'javascript',
        });
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        expect((error as AIProviderError).message).toContain('502');
      }
    });

    it('should handle network errors in completeCode', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(
        provider.completeCode({
          code: 'function test() {',
          language: 'javascript',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should handle malformed API responses', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({}),
      });

      await expect(
        provider.completeCode({
          code: 'function test() {',
          language: 'javascript',
        })
      ).rejects.toThrow();
    });

    it('should handle non-Error objects thrown', async () => {
      mockFetch.mockRejectedValueOnce('string error');

      await expect(
        provider.completeCode({
          code: 'test',
          language: 'javascript',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should handle API errors in reviewCode', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
        json: async () => ({ error: 'Model loading' }),
      });

      await expect(provider.reviewCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should handle API errors in explainCode', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        statusText: 'Forbidden',
        json: async () => ({ error: 'Access denied' }),
      });

      await expect(provider.explainCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should handle network errors in reviewCode', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Connection refused'));

      await expect(provider.reviewCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should handle network errors in explainCode', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Timeout'));

      await expect(provider.explainCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should set provider name in error from completeCode', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Some error'));

      try {
        await provider.completeCode({
          code: 'test',
          language: 'javascript',
        });
      } catch (error) {
        expect((error as AIProviderError).provider).toBe('PolyCoder');
      }
    });

    it('should set UNKNOWN_ERROR code for generic errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Generic failure'));

      try {
        await provider.completeCode({
          code: 'test',
          language: 'javascript',
        });
      } catch (error) {
        expect((error as AIProviderError).code).toBe('UNKNOWN_ERROR');
      }
    });

    it('should preserve AIProviderError when re-thrown', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        json: async () => ({ error: 'Invalid token' }),
      });

      try {
        await provider.completeCode({
          code: 'test',
          language: 'javascript',
        });
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        expect((error as AIProviderError).code).toBe('API_ERROR');
        expect((error as AIProviderError).statusCode).toBe(401);
      }
    });

    it('should handle INVALID_RESPONSE error for non-array data', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => 'not an array or object',
      });

      try {
        await provider.completeCode({
          code: 'test',
          language: 'javascript',
        });
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        expect((error as AIProviderError).code).toBe('INVALID_RESPONSE');
      }
    });
  });

  describe('model selection', () => {
    it('should use default model when not specified', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('PolyCoder-2.7B'),
        expect.objectContaining({})
      );
    });

    it('should use specified model', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
        model: 'NinedayWang/PolyCoder-0.4B',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('PolyCoder-0.4B'),
        expect.objectContaining({})
      );
    });

    it('should return model name in response', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
        model: 'NinedayWang/PolyCoder-2.7B',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      const response = await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      expect(response.model).toBe('NinedayWang/PolyCoder-2.7B');
    });

    it('should return default model name when model not configured', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      const response = await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      expect(response.model).toBe('NinedayWang/PolyCoder-2.7B');
    });
  });

  describe('parameter handling', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should use default values for optional parameters', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.parameters.max_new_tokens).toBe(256);
      expect(body.parameters.temperature).toBe(0.2);
      expect(body.parameters.return_full_text).toBe(false);
      expect(body.parameters.num_return_sequences).toBe(1);
    });

    it('should use custom temperature and maxTokens', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
        temperature: 0.8,
        maxTokens: 1024,
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.parameters.temperature).toBe(0.8);
      expect(body.parameters.max_new_tokens).toBe(1024);
    });

    it('should use custom baseURL', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
        baseURL: 'https://custom.api',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('https://custom.api'),
        expect.objectContaining({})
      );
    });

    it('should handle multiple completions', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [
          { generated_text: 'completion1' },
          { generated_text: 'completion2' },
          { generated_text: 'completion3' },
        ],
      });

      const response = await provider.completeCode({
        code: 'test',
        language: 'javascript',
        maxCompletions: 3,
      });

      expect(response.completions.length).toBe(3);
      expect(response.completions[0].score).toBe(1.0);
      expect(response.completions[1].score).toBe(0.9);
      expect(response.completions[2].score).toBe(0.8);
    });

    it('should handle empty generated_text', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: '' }],
      });

      const response = await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      expect(response.completions[0].text).toBe('');
    });

    it('should handle missing generated_text field', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{}],
      });

      const response = await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      expect(response.completions[0].text).toBe('');
    });

    it('should handle cursor position in completion range', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'result' }],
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

    it('should handle completion without cursor position', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'result' }],
      });

      const response = await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      expect(response.completions[0].range).toBeUndefined();
    });

    it('should pass maxCompletions from config when not in request', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
        maxCompletions: 5,
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.parameters.num_return_sequences).toBe(5);
    });

    it('should prefer request maxCompletions over config', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
        maxCompletions: 5,
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
        maxCompletions: 2,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.parameters.num_return_sequences).toBe(2);
    });

    it('should include top_p and top_k parameters', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.parameters.top_p).toBe(0.95);
      expect(body.parameters.top_k).toBe(50);
    });

    it('should send Authorization header with Bearer token', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[1].headers.Authorization).toBe('Bearer hf_test_key');
      expect(fetchCall[1].headers['Content-Type']).toBe('application/json');
    });

    it('should send POST request', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      expect(fetchCall[1].method).toBe('POST');
    });
  });

  describe('prompt building', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should use code as prompt when no context or cursor', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'function hello() {',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toBe('function hello() {');
    });

    it('should prepend context as comment before code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'function hello() {',
        language: 'javascript',
        context: 'A greeting function',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toBe('# A greeting function\nfunction hello() {');
    });

    it('should use code up to cursor when cursor is within range', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'abcdefghij',
        language: 'javascript',
        cursor: 5,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toBe('abcde');
    });

    it('should combine context and cursor properly', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'abcdefghij',
        language: 'javascript',
        context: 'Some context',
        cursor: 3,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toBe('# Some context\nabc');
    });

    it('should handle cursor at position 0', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'hello world',
        language: 'javascript',
        cursor: 0,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toBe('');
    });

    it('should handle empty code string', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: '',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toBe('');
    });
  });
});
