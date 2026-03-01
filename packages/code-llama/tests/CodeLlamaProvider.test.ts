import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CodeLlamaProvider } from '../src/index.js';
import { AIProviderError } from '@anyai/core';
import type { CodeCompletionRequest } from '@anyai/core';

// Mock fetch globally
global.fetch = vi.fn();

describe('CodeLlamaProvider', () => {
  let provider: CodeLlamaProvider;
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    provider = new CodeLlamaProvider();
    mockFetch = vi.fn();
    global.fetch = mockFetch;
    vi.clearAllMocks();
  });

  describe('provider metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('Code Llama');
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
      expect(provider.supportedLanguages.length).toBeGreaterThan(5);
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
        provider.configure({
          apiKey: 'hf_test_key',
        });
      }).not.toThrow();
    });

    it('should accept optional model parameter', () => {
      expect(() => {
        provider.configure({
          apiKey: 'hf_test_key',
          model: 'codellama/CodeLlama-13b-hf',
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
  });

  describe('completeCode - basic functionality', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfiguredProvider = new CodeLlamaProvider();
      await expect(
        unconfiguredProvider.completeCode({
          code: 'function add(',
          language: 'javascript',
        })
      ).rejects.toThrow(AIProviderError);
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
      expect(response.model).toContain('CodeLlama');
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
  });

  describe('reviewCode', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfiguredProvider = new CodeLlamaProvider();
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

      const code = `
function add(a, b) {
  return a + b;
}
`;

      const result = await provider.reviewCode(code, 'typescript');

      expect(result).toBeDefined();
      expect(result.issues).toBeInstanceOf(Array);
      expect(result.suggestions).toBeInstanceOf(Array);
      expect(result.overallScore).toBeGreaterThanOrEqual(0);
      expect(result.overallScore).toBeLessThanOrEqual(10);
      expect(result.summary).toBeTruthy();
      expect(typeof result.summary).toBe('string');
    });
  });

  describe('explainCode', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfiguredProvider = new CodeLlamaProvider();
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

      const code = `function add(a: number, b: number): number {
  return a + b;
}`;

      const explanation = await provider.explainCode(code, 'typescript');

      expect(explanation).toBeTruthy();
      expect(typeof explanation).toBe('string');
      expect(explanation.length).toBeGreaterThan(0);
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
        json: async () => ({}), // Invalid response format
      });

      const request: CodeCompletionRequest = {
        code: 'function test() {',
        language: 'javascript',
      };

      await expect(provider.completeCode(request)).rejects.toThrow();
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
        expect.stringContaining('CodeLlama-7b-hf'),
        expect.any(Object)
      );
    });

    it('should use specified model', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
        model: 'codellama/CodeLlama-34b-hf',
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
        expect.stringContaining('CodeLlama-34b-hf'),
        expect.any(Object)
      );
    });
  });

  describe('additional branch coverage', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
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

    it('should handle invalid JSON in review response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'invalid json' }],
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.overallScore).toBe(7.0);
      expect(result.summary).toBe('invalid json');
    });

    it('should return Unable to explain code for empty explanation', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: '' }],
      });

      const explanation = await provider.explainCode('const x = 1;', 'javascript');

      expect(explanation).toBe('Unable to explain code.');
    });

    it('should handle multiple completions', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'completion1' }, { generated_text: 'completion2' }],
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

    it('should handle context in completion', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'test',
        language: 'javascript',
        context: 'This is context',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toContain('Context: This is context');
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

    it('should handle non-array response in reviewCode', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ generated_text: 'not an array' }),
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.overallScore).toBe(7.0);
      expect(result.summary).toBe('Code review completed.');
    });

    it('should handle non-array response in explainCode', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ generated_text: 'not an array' }),
      });

      const explanation = await provider.explainCode('const x = 1;', 'javascript');

      expect(explanation).toBe('Unable to explain code.');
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

    it('should use default values for optional parameters', async () => {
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

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.parameters.max_new_tokens).toBe(512);
      expect(body.parameters.temperature).toBe(0.2);
      expect(body.parameters.num_return_sequences).toBe(1);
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
});
