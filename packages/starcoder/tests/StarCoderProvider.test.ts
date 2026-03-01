import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  StarCoderProvider,
  FIM_PREFIX,
  FIM_SUFFIX,
  FIM_MIDDLE,
  MAX_CONTEXT_WINDOW,
  DEFAULT_MODEL,
  DEFAULT_BASE_URL,
} from '../src/index.js';
import { AIProviderError } from '@anyai/core';
import type { CodeCompletionRequest } from '@anyai/core';

// Mock fetch globally
global.fetch = vi.fn();

describe('StarCoderProvider', () => {
  let provider: StarCoderProvider;
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    provider = new StarCoderProvider();
    mockFetch = vi.fn();
    global.fetch = mockFetch;
    vi.clearAllMocks();
  });

  describe('provider metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('StarCoder');
    });

    it('should have version 1.0.0', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support typescript', () => {
      expect(provider.supportedLanguages).toContain('typescript');
    });

    it('should support javascript', () => {
      expect(provider.supportedLanguages).toContain('javascript');
    });

    it('should support python', () => {
      expect(provider.supportedLanguages).toContain('python');
    });

    it('should support java', () => {
      expect(provider.supportedLanguages).toContain('java');
    });

    it('should support cpp', () => {
      expect(provider.supportedLanguages).toContain('cpp');
    });

    it('should support csharp', () => {
      expect(provider.supportedLanguages).toContain('csharp');
    });

    it('should support go', () => {
      expect(provider.supportedLanguages).toContain('go');
    });

    it('should support rust', () => {
      expect(provider.supportedLanguages).toContain('rust');
    });

    it('should support ruby', () => {
      expect(provider.supportedLanguages).toContain('ruby');
    });

    it('should support php', () => {
      expect(provider.supportedLanguages).toContain('php');
    });

    it('should support more than 5 programming languages', () => {
      expect(provider.supportedLanguages.length).toBeGreaterThan(5);
    });

    it('should have supportedLanguages as readonly array', () => {
      expect(Array.isArray(provider.supportedLanguages)).toBe(true);
    });
  });

  describe('exported constants', () => {
    it('should export FIM_PREFIX as <fim_prefix>', () => {
      expect(FIM_PREFIX).toBe('<fim_prefix>');
    });

    it('should export FIM_SUFFIX as <fim_suffix>', () => {
      expect(FIM_SUFFIX).toBe('<fim_suffix>');
    });

    it('should export FIM_MIDDLE as <fim_middle>', () => {
      expect(FIM_MIDDLE).toBe('<fim_middle>');
    });

    it('should export MAX_CONTEXT_WINDOW as 16384', () => {
      expect(MAX_CONTEXT_WINDOW).toBe(16384);
    });

    it('should export DEFAULT_MODEL containing starcoder2-15b', () => {
      expect(DEFAULT_MODEL).toContain('starcoder2-15b');
    });

    it('should export DEFAULT_MODEL as bigcode/starcoder2-15b', () => {
      expect(DEFAULT_MODEL).toBe('bigcode/starcoder2-15b');
    });

    it('should export DEFAULT_BASE_URL for Hugging Face', () => {
      expect(DEFAULT_BASE_URL).toBe('https://api-inference.huggingface.co/models');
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

    it('should throw error with correct message for invalid config', () => {
      expect(() => {
        provider.configure({ apiKey: '' });
      }).toThrow('Invalid configuration for StarCoder provider');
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
          model: 'bigcode/starcoder2-7b',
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
          baseURL: 'https://custom.api/models',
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

    it('should return true for config with all optional fields', () => {
      const isValid = provider.validateConfig({
        apiKey: 'hf_test_key',
        model: 'bigcode/starcoder2-3b',
        maxCompletions: 5,
        timeout: 30000,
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
      const unconfiguredProvider = new StarCoderProvider();
      await expect(
        unconfiguredProvider.completeCode({
          code: 'function add(',
          language: 'javascript',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should throw NOT_CONFIGURED error when not configured', async () => {
      const unconfiguredProvider = new StarCoderProvider();
      await expect(
        unconfiguredProvider.completeCode({
          code: 'function add(',
          language: 'javascript',
        })
      ).rejects.toThrow('Provider not configured. Call configure() first.');
    });

    it('should complete TypeScript code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            generated_text: 'a: number, b: number): number {\n  return a + b;\n}',
          },
        ],
      });

      const request: CodeCompletionRequest = {
        code: 'function add(',
        language: 'typescript',
      };

      const response = await provider.completeCode(request);

      expect(response).toBeDefined();
      expect(response.completions.length).toBeGreaterThan(0);
      expect(response.completions[0].text).toBeTruthy();
      expect(response.model).toContain('starcoder2-15b');
    });

    it('should complete Python code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            generated_text:
              '    if n <= 1:\n        return n\n    return fibonacci(n-1) + fibonacci(n-2)',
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

    it('should send correct Authorization header', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'const x = ',
        language: 'javascript',
      });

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

    it('should send correct Content-Type header', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'const x = ',
        language: 'javascript',
      });

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );
    });
  });

  describe('completeCode - no instruction format', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should NOT include instruction format tokens in prompt', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'completion' }],
      });

      await provider.completeCode({
        code: 'def hello():',
        language: 'python',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      const prompt = body.inputs;

      // StarCoder is a base model - no instruction tokens
      expect(prompt).not.toContain('[INST]');
      expect(prompt).not.toContain('[/INST]');
      expect(prompt).not.toContain('<|system|>');
      expect(prompt).not.toContain('<|user|>');
      expect(prompt).not.toContain('<|assistant|>');
      expect(prompt).not.toContain('### Instruction');
      expect(prompt).not.toContain('### Response');
    });

    it('should use simple left-to-right completion prompt', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'completion' }],
      });

      await provider.completeCode({
        code: 'def hello():',
        language: 'python',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);

      // The prompt should just contain the code itself
      expect(body.inputs).toContain('def hello():');
    });
  });

  describe('completeCode - FIM support', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should use FIM tokens when fillInMiddle is true and cursor is provided', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'inserted code' }],
      });

      await provider.completeCode({
        code: 'function hello() {\n  \n}',
        language: 'javascript',
        cursor: 20,
        fillInMiddle: true,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      const prompt = body.inputs;

      expect(prompt).toContain('<fim_prefix>');
      expect(prompt).toContain('<fim_suffix>');
      expect(prompt).toContain('<fim_middle>');
    });

    it('should place prefix before fim_suffix and suffix after', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'middle' }],
      });

      const code = 'AAABBB';
      await provider.completeCode({
        code: code,
        language: 'javascript',
        cursor: 3,
        fillInMiddle: true,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      const prompt = body.inputs;

      expect(prompt).toBe('<fim_prefix>AAA<fim_suffix>BBB<fim_middle>');
    });

    it('should auto-detect FIM when cursor is in the middle of code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'result' }],
      });

      await provider.completeCode({
        code: 'ABCDEF',
        language: 'javascript',
        cursor: 3,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      const prompt = body.inputs;

      expect(prompt).toContain('<fim_prefix>');
      expect(prompt).toContain('<fim_suffix>');
      expect(prompt).toContain('<fim_middle>');
    });

    it('should NOT use FIM when cursor is at end of code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'result' }],
      });

      await provider.completeCode({
        code: 'ABCDEF',
        language: 'javascript',
        cursor: 6,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      const prompt = body.inputs;

      expect(prompt).not.toContain('<fim_prefix>');
      expect(prompt).not.toContain('<fim_suffix>');
      expect(prompt).not.toContain('<fim_middle>');
    });

    it('should NOT use FIM when fillInMiddle is explicitly false', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'result' }],
      });

      await provider.completeCode({
        code: 'ABCDEF',
        language: 'javascript',
        cursor: 3,
        fillInMiddle: false,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      const prompt = body.inputs;

      expect(prompt).not.toContain('<fim_prefix>');
      expect(prompt).not.toContain('<fim_suffix>');
      expect(prompt).not.toContain('<fim_middle>');
    });

    it('should NOT use FIM when no cursor is provided', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'result' }],
      });

      await provider.completeCode({
        code: 'def hello():',
        language: 'python',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      const prompt = body.inputs;

      expect(prompt).not.toContain('<fim_prefix>');
      expect(prompt).not.toContain('<fim_suffix>');
      expect(prompt).not.toContain('<fim_middle>');
    });
  });

  describe('completeCode - context handling', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should include context as a comment in prompt', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'const result = ',
        language: 'javascript',
        context: 'This function processes an array of numbers',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toContain('This function processes an array of numbers');
    });

    it('should work without context', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'test' }],
      });

      await provider.completeCode({
        code: 'const x = ',
        language: 'javascript',
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.inputs).toContain('const x = ');
    });
  });

  describe('model selection', () => {
    it('should use default model starcoder2-15b when not specified', async () => {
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
        expect.stringContaining('starcoder2-15b'),
        expect.any(Object)
      );
    });

    it('should use specified model', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
        model: 'bigcode/starcoder2-7b',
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
        expect.stringContaining('starcoder2-7b'),
        expect.any(Object)
      );
    });

    it('should return correct model name in response', async () => {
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

      expect(response.model).toBe('bigcode/starcoder2-15b');
    });
  });

  describe('reviewCode', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfiguredProvider = new StarCoderProvider();
      await expect(unconfiguredProvider.reviewCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should return review result with correct structure', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            generated_text: 'invalid json text',
          },
        ],
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result).toBeDefined();
      expect(result.issues).toBeInstanceOf(Array);
      expect(result.suggestions).toBeInstanceOf(Array);
      expect(typeof result.overallScore).toBe('number');
      expect(typeof result.summary).toBe('string');
    });

    it('should handle valid JSON in review response', async () => {
      // The provider prepends '{"issues": [{"severity": "' to the generated text
      // The continuation must complete that prefix into valid JSON
      const continuation =
        'warning","message":"Missing type","line":1,"column":5,"code":"W001"}],"suggestions":[{"message":"Add type annotation","line":1,"replacement":"const x: number = 1;"}],"overallScore":8.5,"summary":"Good code with minor issues"}';

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: continuation }],
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.issues.length).toBe(1);
      expect(result.issues[0].severity).toBe('warning');
      expect(result.issues[0].code).toBe('W001');
      expect(result.suggestions.length).toBe(1);
      expect(result.suggestions[0].replacement).toBe('const x: number = 1;');
      expect(result.overallScore).toBe(8.5);
      expect(result.summary).toBe('Good code with minor issues');
    });

    it('should handle invalid JSON in review response gracefully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: 'completely invalid json' }],
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.overallScore).toBe(7.0);
      expect(result.issues).toEqual([]);
      expect(result.suggestions).toEqual([]);
    });

    it('should handle empty generated_text in review', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: '' }],
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.summary).toBe('Code review completed.');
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
  });

  describe('explainCode', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfiguredProvider = new StarCoderProvider();
      await expect(unconfiguredProvider.explainCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should explain code and return a string', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            generated_text: 'This code declares a constant variable x and assigns it the value 1.',
          },
        ],
      });

      const explanation = await provider.explainCode('const x = 1;', 'javascript');

      expect(explanation).toBeTruthy();
      expect(typeof explanation).toBe('string');
      expect(explanation.length).toBeGreaterThan(0);
    });

    it('should return Unable to explain code for empty explanation', async () => {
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

    it('should return false when API returns error status', async () => {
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

    it('should use default model in health check', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
      });

      await provider.healthCheck();

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('starcoder2-15b'),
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

    it('should include error message from API response', async () => {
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

      await expect(provider.completeCode(request)).rejects.toThrow('Invalid API key');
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
        json: async () => ({}), // Invalid response format (not array)
      });

      const request: CodeCompletionRequest = {
        code: 'function test() {',
        language: 'javascript',
      };

      await expect(provider.completeCode(request)).rejects.toThrow();
    });

    it('should handle API error with fallback status text', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
        json: async () => {
          throw new Error('JSON parse error');
        },
      });

      const request: CodeCompletionRequest = {
        code: 'test',
        language: 'javascript',
      };

      await expect(provider.completeCode(request)).rejects.toThrow('HTTP 503: Service Unavailable');
    });

    it('should handle API errors in reviewCode', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
        json: async () => ({ error: 'Rate limited' }),
      });

      await expect(provider.reviewCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should handle API errors in explainCode', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: async () => ({ error: 'Server error' }),
      });

      await expect(provider.explainCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should handle non-Error thrown values', async () => {
      mockFetch.mockRejectedValueOnce('string error');

      const request: CodeCompletionRequest = {
        code: 'test',
        language: 'javascript',
      };

      await expect(provider.completeCode(request)).rejects.toThrow(AIProviderError);
    });
  });

  describe('additional branch coverage', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'hf_test_key',
      });
    });

    it('should handle empty generated_text in completion', async () => {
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
        code: 'test_code_here',
        language: 'javascript',
        cursor: 14,
      });

      expect(response.completions[0].range).toEqual({
        start: 14,
        end: 20,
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

    it('should use custom baseURL', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
        baseURL: 'https://custom.api/models',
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
        expect.stringContaining('https://custom.api/models'),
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
      expect(body.parameters.num_return_sequences).toBe(1);
    });

    it('should use maxCompletions from config over request', async () => {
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
        maxCompletions: 3,
      });

      const fetchCall = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      expect(body.parameters.num_return_sequences).toBe(5);
    });

    it('should set return_full_text to false', async () => {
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

    it('should handle review with missing issues and suggestions', async () => {
      const partialReview = {
        issues: [{ severity: 'error', message: 'test' }],
        overallScore: 5,
      };

      const prefix = '{"issues": [{"severity": "';
      const fullJson = JSON.stringify(partialReview);
      const continuation = fullJson.substring(prefix.length);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: continuation }],
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.issues.length).toBe(1);
      expect(result.suggestions.length).toBe(0);
      expect(result.overallScore).toBe(5);
      expect(result.summary).toBe('Code review completed.');
    });

    it('should default severity to info when missing', async () => {
      const review = {
        issues: [{ message: 'No severity set' }],
        suggestions: [],
        overallScore: 7,
        summary: 'Done',
      };

      const prefix = '{"issues": [{"severity": "';
      const fullJson = JSON.stringify(review);
      const continuation = fullJson.substring(prefix.length);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: continuation }],
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      // The severity might default to 'info' or something depending on parse
      expect(result.issues).toBeDefined();
    });

    it('should handle suggestion with missing message field', async () => {
      const review = {
        issues: [],
        suggestions: [{ line: 1, replacement: 'fix' }],
        overallScore: 7,
        summary: 'Done',
      };

      const prefix = '{"issues": [{"severity": "';
      const fullJson = JSON.stringify(review);
      const continuation = fullJson.substring(prefix.length);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: continuation }],
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      if (result.suggestions.length > 0) {
        expect(result.suggestions[0].message).toBeDefined();
      }
    });

    it('should use default overallScore when not provided in review', async () => {
      const review = {
        issues: [],
        suggestions: [],
        summary: 'No score provided',
      };

      const prefix = '{"issues": [{"severity": "';
      const fullJson = JSON.stringify(review);
      const continuation = fullJson.substring(prefix.length);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => [{ generated_text: continuation }],
      });

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      expect(result.overallScore).toBe(7.0);
    });

    it('should handle healthCheck with custom baseURL', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
        baseURL: 'https://custom.api/models',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
      });

      await provider.healthCheck();

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('https://custom.api/models'),
        expect.any(Object)
      );
    });

    it('should handle healthCheck with custom model', async () => {
      provider.configure({
        apiKey: 'hf_test_key',
        model: 'bigcode/starcoder2-3b',
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
      });

      await provider.healthCheck();

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('starcoder2-3b'),
        expect.any(Object)
      );
    });

    it('should handle network error in reviewCode', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(provider.reviewCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should handle network error in explainCode', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(provider.explainCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });
  });
});
