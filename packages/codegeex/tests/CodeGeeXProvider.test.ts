import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CodeGeeXProvider } from '../src/index.js';
import { AIProviderError } from '@anyai/core';
import type { CodeCompletionRequest } from '@anyai/core';

// Mock fetch globally
global.fetch = vi.fn();

describe('CodeGeeXProvider', () => {
  let provider: CodeGeeXProvider;
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    provider = new CodeGeeXProvider();
    mockFetch = vi.fn();
    global.fetch = mockFetch;
    vi.clearAllMocks();
  });

  describe('provider metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('CodeGeeX');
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
      expect(provider.supportedLanguages).toContain('csharp');
      expect(provider.supportedLanguages).toContain('go');
      expect(provider.supportedLanguages).toContain('rust');
      expect(provider.supportedLanguages).toContain('ruby');
      expect(provider.supportedLanguages).toContain('php');
      expect(provider.supportedLanguages).toContain('swift');
      expect(provider.supportedLanguages).toContain('kotlin');
      expect(provider.supportedLanguages).toContain('c');
      expect(provider.supportedLanguages.length).toBe(13);
    });

    it('should have readonly supportedLanguages', () => {
      expect(Array.isArray(provider.supportedLanguages)).toBe(true);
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
        expect((error as AIProviderError).provider).toBe('CodeGeeX');
      }
    });

    it('should throw error with correct message for invalid config', () => {
      try {
        provider.configure({ apiKey: '' });
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        expect((error as AIProviderError).message).toBe(
          'Invalid configuration for CodeGeeX provider'
        );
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
          model: 'THUDM/codegeex4-all-9b',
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
          model: 'THUDM/codegeex4-all-9b',
          maxCompletions: 5,
          timeout: 30000,
          temperature: 0.7,
          maxTokens: 2048,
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

    it('should return true for valid config with model', () => {
      const isValid = provider.validateConfig({
        apiKey: 'hf_test_key',
        model: 'THUDM/codegeex4-all-9b',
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
      const unconfiguredProvider = new CodeGeeXProvider();
      await expect(
        unconfiguredProvider.completeCode({
          code: 'function add(',
          language: 'javascript',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should throw NOT_CONFIGURED error code when not configured', async () => {
      const unconfiguredProvider = new CodeGeeXProvider();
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
      expect(response.model).toContain('codegeex4');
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

      const request: CodeCompletionRequest = {
        code: 'def fibonacci(n):',
        language: 'python',
      };

      const response = await provider.completeCode(request);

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

    it('should handle context in completion', async () => {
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
      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: 'Bearer hf_test_key',
          }),
        })
      );
    });

    it('should use ChatML prompt format for code completion', async () => {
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
      expect(body.inputs).toContain('<|system|>');
      expect(body.inputs).toContain('<|user|>');
      expect(body.inputs).toContain('<|assistant|>');
    });

    it('should include system message in ChatML prompt', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'const x = 1;',
        language: 'typescript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toContain('<|system|>\n');
      expect(body.inputs).toContain('intelligent programming assistant');
    });

    it('should include context in ChatML user message when provided', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'const x = 1;',
        language: 'typescript',
        context: 'Working with arrays',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toContain('Context: Working with arrays');
    });

    it('should include language in ChatML user message', async () => {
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
      expect(body.inputs).toContain('Complete this python code:');
    });
  });

  describe('completeCode - FIM (Fill-in-the-Middle)', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should use FIM when cursor is in middle of code', async () => {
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
      expect(response.completions[0].text).toBe('a + b');
    });

    it('should use FIM when fillInMiddle is explicitly set', async () => {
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
      expect(body.inputs).toContain('<|code_suffix|>');
      expect(body.inputs).toContain('<|code_prefix|>');
      expect(body.inputs).toContain('<|code_middle|>');
    });

    it('should use CodeGeeX FIM token format', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'middle' }],
      });

      await provider.completeCode({
        code: 'prefixsuffix',
        language: 'javascript',
        cursor: 6,
        fillInMiddle: true,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toContain(
        '<|user|>\n<|code_suffix|>suffix<|code_prefix|>prefix<|code_middle|><|assistant|>\n'
      );
    });

    it('should wrap FIM in ChatML user/assistant tokens', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'code' }],
      });

      await provider.completeCode({
        code: 'AB',
        language: 'javascript',
        cursor: 1,
        fillInMiddle: true,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs.startsWith('<|user|>')).toBe(true);
      expect(body.inputs).toContain('<|assistant|>');
    });

    it('should handle FIM range correctly', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'middle part' }],
      });

      const response = await provider.completeCode({
        code: 'start end',
        language: 'javascript',
        cursor: 6,
        fillInMiddle: true,
      });

      expect(response.completions[0].range).toEqual({
        start: 6,
        end: 6 + 'middle part'.length,
      });
    });

    it('should not use FIM when cursor is at end of code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      const code = 'function test() {';
      await provider.completeCode({
        code: code,
        language: 'javascript',
        cursor: code.length,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toContain('<|system|>');
      expect(body.inputs).not.toContain('<|code_suffix|>');
    });

    it('should use FIM when cursor is at position 0', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'some code',
        language: 'javascript',
        cursor: 0,
        fillInMiddle: true,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toContain('<|code_suffix|>some code');
      expect(body.inputs).toContain('<|code_prefix|>');
    });
  });

  describe('reviewCode', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfiguredProvider = new CodeGeeXProvider();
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

    it('should use ChatML format for review', async () => {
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
      expect(body.inputs).toContain('<|system|>');
      expect(body.inputs).toContain('<|user|>');
      expect(body.inputs).toContain('<|assistant|>');
    });

    it('should include system role in review prompt', async () => {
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
      expect(body.inputs).toContain('expert code reviewer');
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

    it('should handle issue with info severity', async () => {
      const review = {
        issues: [{ severity: 'info', message: 'Info message', line: 1 }],
        suggestions: [],
        overallScore: 8,
        summary: 'Review complete',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: JSON.stringify(review) }],
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.issues[0].severity).toBe('info');
      expect(result.issues[0].message).toBe('Info message');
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
      const unconfiguredProvider = new CodeGeeXProvider();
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

    it('should use ChatML format for explanation', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'explanation' }],
      });

      await provider.explainCode('const x = 1;', 'typescript');

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toContain('<|system|>');
      expect(body.inputs).toContain('<|user|>');
      expect(body.inputs).toContain('<|assistant|>');
    });

    it('should include expert programmer role in explain system prompt', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'explanation' }],
      });

      await provider.explainCode('const x = 1;', 'typescript');

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toContain('expert programmer');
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
        json: async () => [{ generated_text: 'explanation' }],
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

    it('should use default model for health check', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.healthCheck();

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('codegeex4-all-9b'),
        expect.any(Object)
      );
    });

    it('should use custom model for health check', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
        model: 'custom/model',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.healthCheck();

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('custom/model'),
        expect.any(Object)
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

      const request: CodeCompletionRequest = {
        code: 'function test() {',
        language: 'javascript',
      };

      await expect(provider.completeCode(request)).rejects.toThrow(AIProviderError);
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

    it('should include provider name in API errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: async () => ({ error: 'Server error' }),
      });

      try {
        await provider.completeCode({
          code: 'test',
          language: 'javascript',
        });
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        expect((error as AIProviderError).provider).toBe('CodeGeeX');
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

    it('should handle network errors in completeCode', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const request: CodeCompletionRequest = {
        code: 'function test() {',
        language: 'javascript',
      };

      await expect(provider.completeCode(request)).rejects.toThrow(AIProviderError);
    });

    it('should handle malformed API responses', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({}),
      });

      const request: CodeCompletionRequest = {
        code: 'function test() {',
        language: 'javascript',
      };

      await expect(provider.completeCode(request)).rejects.toThrow();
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

    it('should use error message from API response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        json: async () => ({ error: 'Custom error message from API' }),
      });

      try {
        await provider.completeCode({
          code: 'test',
          language: 'javascript',
        });
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        expect((error as AIProviderError).message).toBe('Custom error message from API');
      }
    });

    it('should fallback to HTTP status when no error message in response', async () => {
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
        expect((error as AIProviderError).message).toBe('HTTP 502: Bad Gateway');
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
        expect.stringContaining('codegeex4-all-9b'),
        expect.any(Object)
      );
    });

    it('should use specified model', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
        model: 'THUDM/codegeex4-all-9b-custom',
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
        expect.stringContaining('codegeex4-all-9b-custom'),
        expect.any(Object)
      );
    });

    it('should return model name in response', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
        model: 'THUDM/codegeex4-all-9b',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      const response = await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      expect(response.model).toBe('THUDM/codegeex4-all-9b');
    });

    it('should return default model name when not configured', async () => {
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

      expect(response.model).toBe('THUDM/codegeex4-all-9b');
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
      expect(body.parameters.max_new_tokens).toBe(512);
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
        expect.any(Object)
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

    it('should use default Hugging Face base URL', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
      });

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('https://api-inference.huggingface.co/models'),
        expect.any(Object)
      );
    });

    it('should send correct Authorization header', async () => {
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

    it('should send return_full_text as false', async () => {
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
      expect(body.parameters.return_full_text).toBe(false);
    });
  });

  describe('ChatML token verification', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should start system message with <|system|> token', async () => {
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
      expect(body.inputs.indexOf('<|system|>')).toBe(0);
    });

    it('should have <|user|> token after system message', async () => {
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
      const systemIdx = body.inputs.indexOf('<|system|>');
      const userIdx = body.inputs.indexOf('<|user|>');
      expect(userIdx).toBeGreaterThan(systemIdx);
    });

    it('should end prompt with <|assistant|> token', async () => {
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
      expect(body.inputs.endsWith('<|assistant|>\n')).toBe(true);
    });

    it('should have newline after each ChatML token in prompts', async () => {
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
      expect(body.inputs).toContain('<|system|>\n');
      expect(body.inputs).toContain('<|user|>\n');
      expect(body.inputs).toContain('<|assistant|>\n');
    });
  });
});
