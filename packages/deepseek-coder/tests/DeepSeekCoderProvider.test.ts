import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { DeepSeekCoderProvider } from '../src/DeepSeekCoderProvider.js';
import type { CodeCompletionRequest } from '@anyai/core';
import { AIProviderError } from '@anyai/core';
import OpenAI from 'openai';

// Mock OpenAI SDK to avoid real API calls and minimize costs
vi.mock('openai', () => {
  const OpenAI = vi.fn();
  OpenAI.prototype.chat = {
    completions: {
      create: vi.fn(),
    },
  };
  OpenAI.APIError = class APIError extends Error {
    status: number | undefined;
    type: string | undefined;
    constructor(message: string, status?: number, type?: string) {
      super(message);
      this.status = status;
      this.type = type;
      this.name = 'APIError';
    }
  };
  return { default: OpenAI };
});

describe('DeepSeekCoderProvider', () => {
  let provider: DeepSeekCoderProvider;
  let mockCreate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    provider = new DeepSeekCoderProvider();
    // Get reference to the mocked create function
    mockCreate = vi.mocked(OpenAI.prototype.chat.completions.create);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('provider metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('DeepSeek Coder');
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
  });

  describe('dual-mode support', () => {
    it('should use deepseek-chat model by default', () => {
      provider.configure({
        apiKey: 'sk-test-key',
      });

      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-chat',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: 'return a + b;',
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      provider.completeCode({
        code: 'function add(a, b) {',
        language: 'javascript',
      });

      // Verify deepseek-chat was used
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'deepseek-chat',
        })
      );
    });

    it('should support deepseek-reasoner for complex reasoning', () => {
      provider.configure({
        apiKey: 'sk-test-key',
        model: 'deepseek-reasoner',
      });

      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-reasoner',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: '// Complex algorithm implementation...',
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      provider.completeCode({
        code: '// Implement a thread-safe LRU cache',
        language: 'typescript',
      });

      // Verify deepseek-reasoner was used
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'deepseek-reasoner',
        })
      );
    });
  });

  describe('context caching', () => {
    it('should accept enableCaching configuration', () => {
      expect(() => {
        provider.configure({
          apiKey: 'sk-test-key',
          enableCaching: true,
        });
      }).not.toThrow();
    });

    it('should work with caching disabled', () => {
      expect(() => {
        provider.configure({
          apiKey: 'sk-test-key',
          enableCaching: false,
        });
      }).not.toThrow();
    });

    it('should structure prompts consistently for cache hits', async () => {
      provider.configure({
        apiKey: 'sk-test-key',
        enableCaching: true,
      });

      mockCreate.mockResolvedValue({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-chat',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: 'return a + b;',
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      // Make two identical requests - should use same prompt structure
      const request: CodeCompletionRequest = {
        code: 'function add(a, b) {',
        language: 'javascript',
      };

      await provider.completeCode(request);
      const firstCallArgs = mockCreate.mock.calls[0][0];

      await provider.completeCode(request);
      const secondCallArgs = mockCreate.mock.calls[1][0];

      // Verify prompts are structured identically for caching
      expect(firstCallArgs.messages).toEqual(secondCallArgs.messages);
    });
  });

  describe('off-peak pricing', () => {
    it('should accept useOffPeakPricing configuration', () => {
      expect(() => {
        provider.configure({
          apiKey: 'sk-test-key',
          useOffPeakPricing: true,
        });
      }).not.toThrow();
    });

    it('should work with off-peak pricing disabled', () => {
      expect(() => {
        provider.configure({
          apiKey: 'sk-test-key',
          useOffPeakPricing: false,
        });
      }).not.toThrow();
    });

    it('should complete code regardless of off-peak setting', async () => {
      provider.configure({
        apiKey: 'sk-test-key',
        useOffPeakPricing: true,
      });

      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-chat',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: 'return a + b;',
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      const request: CodeCompletionRequest = {
        code: 'function add(a, b) {',
        language: 'javascript',
      };

      const response = await provider.completeCode(request);
      expect(response.completions.length).toBeGreaterThan(0);
    });

    it('should detect off-peak hours (20:00 UTC)', () => {
      const mockDate = new Date('2025-01-15T20:00:00Z');
      vi.setSystemTime(mockDate);

      const isOffPeak = provider.isOffPeakTime();
      expect(isOffPeak).toBe(true);

      vi.useRealTimers();
    });

    it('should detect peak hours (10:00 UTC)', () => {
      const mockDate = new Date('2025-01-15T10:00:00Z');
      vi.setSystemTime(mockDate);

      const isOffPeak = provider.isOffPeakTime();
      expect(isOffPeak).toBe(false);

      vi.useRealTimers();
    });

    it('should detect off-peak at start boundary (16:30 UTC)', () => {
      const mockDate = new Date('2025-01-15T16:30:00Z');
      vi.setSystemTime(mockDate);

      const isOffPeak = provider.isOffPeakTime();
      expect(isOffPeak).toBe(true);

      vi.useRealTimers();
    });

    it('should detect peak at end boundary (00:30 UTC)', () => {
      const mockDate = new Date('2025-01-15T00:30:00Z');
      vi.setSystemTime(mockDate);

      const isOffPeak = provider.isOffPeakTime();
      expect(isOffPeak).toBe(false);

      vi.useRealTimers();
    });

    it('should detect off-peak after midnight (00:15 UTC)', () => {
      const mockDate = new Date('2025-01-15T00:15:00Z');
      vi.setSystemTime(mockDate);

      const isOffPeak = provider.isOffPeakTime();
      expect(isOffPeak).toBe(true);

      vi.useRealTimers();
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
          apiKey: 'sk-test-key',
          model: 'deepseek-coder',
        });
      }).not.toThrow();
    });

    it('should accept optional model parameter', () => {
      expect(() => {
        provider.configure({
          apiKey: 'sk-test-key',
          model: 'deepseek-chat',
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
      provider.configure({
        apiKey: 'sk-test-key',
        model: 'deepseek-coder',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfiguredProvider = new DeepSeekCoderProvider();
      await expect(
        unconfiguredProvider.completeCode({
          code: 'function add(',
          language: 'typescript',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should complete TypeScript code', async () => {
      // Mock successful API response
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: '  return a + b;\n}',
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      const request: CodeCompletionRequest = {
        code: 'function add(a: number, b: number) {',
        language: 'typescript',
        cursor: 38,
      };

      const response = await provider.completeCode(request);

      expect(response).toBeDefined();
      expect(response.completions).toBeInstanceOf(Array);
      expect(response.completions.length).toBeGreaterThan(0);
      expect(response.model).toBe('deepseek-coder');
      expect(response.completions[0].text).toBeTruthy();
      expect(response.completions[0].score).toBeGreaterThan(0);
      expect(response.completions[0].score).toBeLessThanOrEqual(1);
    });

    it('should complete Python code', async () => {
      // Mock successful API response
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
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
      } as never);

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
      // Mock successful API response
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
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
      } as never);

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

    it('should respect maxCompletions parameter', async () => {
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: '  console.log("test");\n}',
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      provider.configure({
        apiKey: 'sk-test-key',
        maxCompletions: 1,
      });

      const request: CodeCompletionRequest = {
        code: 'function test() {',
        language: 'javascript',
        maxCompletions: 1,
      };

      const response = await provider.completeCode(request);

      expect(response.completions.length).toBeLessThanOrEqual(1);
    });

    it('should handle context parameter', async () => {
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: 'Math.sqrt(16);',
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      const request: CodeCompletionRequest = {
        code: 'const result = ',
        language: 'typescript',
        cursor: 15,
        context: 'This is a utility function for mathematical operations',
      };

      const response = await provider.completeCode(request);

      expect(response).toBeDefined();
      expect(response.completions.length).toBeGreaterThan(0);
    });

    it('should support FIM (Fill-in-the-Middle) mode with explicit flag', async () => {
      // Mock successful API response for FIM
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: '  // Implementation here\n  return a + b;',
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      const codeWithGap = 'function add(a: number, b: number) {\n<FILL>\n}';
      const request: CodeCompletionRequest = {
        code: codeWithGap,
        language: 'typescript',
        cursor: 42, // Position at <FILL>
        fillInMiddle: true,
      };

      const response = await provider.completeCode(request);

      expect(response).toBeDefined();
      expect(response.completions.length).toBeGreaterThan(0);
      expect(response.completions[0].text).toBeTruthy();
    });

    it('should auto-detect FIM mode when cursor is in middle of code', async () => {
      // Mock successful API response
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: 'return a + b;',
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      const code = 'function add(a: number, b: number) {\n  \n  console.log("done");\n}';
      const request: CodeCompletionRequest = {
        code,
        language: 'typescript',
        cursor: 42, // Cursor in the middle (after first line, before console.log)
      };

      const response = await provider.completeCode(request);

      expect(response).toBeDefined();
      expect(response.completions.length).toBeGreaterThan(0);
    });
  });

  describe('reviewCode', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'sk-test-key',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfiguredProvider = new DeepSeekCoderProvider();
      await expect(unconfiguredProvider.reviewCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should review TypeScript code', async () => {
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: JSON.stringify({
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
            finish_reason: 'stop',
          },
        ],
      } as never);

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

    it('should identify issues in bad code', async () => {
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: JSON.stringify({
                issues: [
                  {
                    severity: 'error',
                    message: 'var is outdated, use const or let instead',
                    line: 3,
                  },
                  {
                    severity: 'warning',
                    message: 'Missing type annotations',
                    line: 2,
                  },
                ],
                suggestions: [
                  {
                    message: 'Use const or let instead of var',
                  },
                  {
                    message: 'Add type annotations',
                  },
                ],
                overallScore: 5,
                summary: 'Code has several issues that should be fixed',
              }),
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      const badCode = `
function test(x) {
  var y = x + 1;
  console.log(y);
  return y;
}
`;

      const result = await provider.reviewCode(badCode, 'javascript');

      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.issues[0].severity).toMatch(/error|warning|info/);
      expect(result.issues[0].message).toBeTruthy();
    });

    it('should provide suggestions for improvement', async () => {
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: JSON.stringify({
                issues: [],
                suggestions: [
                  {
                    message: 'Consider adding JSDoc comments for documentation',
                  },
                  {
                    message: 'Function could benefit from input validation',
                  },
                ],
                overallScore: 7,
                summary: 'Code is clean, but could benefit from better documentation',
              }),
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      const code = `
function calculate(a, b, c) {
  return a + b + c;
}
`;

      const result = await provider.reviewCode(code, 'typescript');

      expect(result.suggestions).toBeInstanceOf(Array);
      if (result.suggestions.length > 0) {
        expect(result.suggestions[0].message).toBeTruthy();
      }
    });

    it('should handle errors during code review', async () => {
      // Mock API error
      mockCreate.mockRejectedValueOnce(
        new OpenAI.APIError('Rate limit exceeded', 429, 'rate_limit_error')
      );

      await expect(provider.reviewCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should handle empty response from API', async () => {
      // Mock empty response
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: '',
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      // Should use fallback values
      expect(result.issues).toEqual([]);
      expect(result.suggestions).toEqual([]);
      expect(result.overallScore).toBe(5.0);
      expect(result.summary).toBe('Code review completed.');
    });

    it('should handle partial response from API', async () => {
      // Mock partial response (missing optional fields)
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: JSON.stringify({
                issues: [
                  {
                    // Missing line, column, code
                  },
                ],
                suggestions: [
                  {
                    // Missing line, replacement
                  },
                ],
                // Missing overallScore and summary
              }),
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      const result = await provider.reviewCode('const x = 1;', 'javascript');

      // Should use fallback values for missing fields
      expect(result.issues[0].severity).toBe('info');
      expect(result.issues[0].message).toBe('');
      expect(result.suggestions[0].message).toBe('');
      expect(result.overallScore).toBe(5.0);
      expect(result.summary).toBe('Code review completed.');
    });
  });

  describe('explainCode', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'sk-test-key',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfiguredProvider = new DeepSeekCoderProvider();
      await expect(unconfiguredProvider.explainCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should explain simple TypeScript code', async () => {
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content:
                'This is a recursive implementation of the fibonacci sequence. The function takes a number n and returns the nth fibonacci number. It uses a base case where if n is less than or equal to 1, it returns n. Otherwise, it recursively calls itself to calculate fibonacci(n-1) and fibonacci(n-2) and returns their sum.',
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      const code = `
const fibonacci = (n: number): number => {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
};
`;

      const explanation = await provider.explainCode(code, 'typescript');

      expect(explanation).toBeTruthy();
      expect(typeof explanation).toBe('string');
      expect(explanation.length).toBeGreaterThan(50);
      expect(explanation.toLowerCase()).toContain('fibonacci');
    });

    it('should explain Python code', async () => {
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content:
                'This is an implementation of the quicksort algorithm. It recursively divides an array into smaller subarrays based on a pivot element. It selects the middle element as the pivot, then partitions the array into three parts: elements less than the pivot (left), elements equal to the pivot (middle), and elements greater than the pivot (right). Finally, it recursively sorts the left and right parts and concatenates them together with the middle part.',
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      const code = `
def quicksort(arr):
    if len(arr) <= 1:
        return arr
    pivot = arr[len(arr) // 2]
    left = [x for x in arr if x < pivot]
    middle = [x for x in arr if x == pivot]
    right = [x for x in arr if x > pivot]
    return quicksort(left) + middle + quicksort(right)
`;

      const explanation = await provider.explainCode(code, 'python');

      expect(explanation).toBeTruthy();
      expect(typeof explanation).toBe('string');
      expect(explanation.length).toBeGreaterThan(50);
    });

    it('should explain complex algorithm', async () => {
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content:
                'This function implements the binary search algorithm to find a target value in a sorted array. It maintains two pointers: left and right, starting at the beginning and end of the array. In each iteration, it calculates the middle index and compares the element at that position with the target. If they match, the function returns the index. If the middle element is less than the target, it moves the left pointer to the right. If the middle element is greater than the target, it moves the right pointer to the left. This process continues until the target is found or the search space is exhausted. If the target is not found, it returns -1. Time complexity is O(log n).',
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      const code = `
function binarySearch(arr: number[], target: number): number {
  let left = 0;
  let right = arr.length - 1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) left = mid + 1;
    else right = mid - 1;
  }

  return -1;
}
`;

      const explanation = await provider.explainCode(code, 'typescript');

      expect(explanation).toBeTruthy();
      expect(explanation.toLowerCase()).toContain('binary search');
    });

    it('should handle errors during code explanation', async () => {
      // Mock API error
      mockCreate.mockRejectedValueOnce(
        new OpenAI.APIError('Service unavailable', 503, 'service_unavailable')
      );

      await expect(provider.explainCode('const x = 1;', 'javascript')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should handle empty explanation response', async () => {
      // Mock empty response
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: '',
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      const explanation = await provider.explainCode('const x = 1;', 'javascript');

      // Should use fallback value
      expect(explanation).toBe('Unable to explain code.');
    });
  });

  describe('healthCheck', () => {
    it('should return false when not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true when configured with valid API key', async () => {
      mockCreate.mockResolvedValueOnce({
        id: 'test-id',
        object: 'chat.completion',
        created: Date.now(),
        model: 'deepseek-coder',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: 'Health check passed',
            },
            finish_reason: 'stop',
          },
        ],
      } as never);

      provider.configure({
        apiKey: 'sk-test-key',
      });

      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });

    it('should return false when configured with invalid API key', async () => {
      // Mock API error for invalid key
      mockCreate.mockRejectedValueOnce(
        new OpenAI.APIError(
          '401 Authentication Fails, Your api key: sk-invalid-key-12345 is invalid',
          401,
          'invalid_api_key'
        )
      );

      provider.configure({
        apiKey: 'sk-invalid-key-12345',
      });

      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });
  });

  describe('error handling', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'sk-invalid-key',
      });
    });

    it('should handle API errors gracefully', async () => {
      // Mock API error
      mockCreate.mockRejectedValueOnce(new OpenAI.APIError('API Error', 500, 'api_error'));

      await expect(
        provider.completeCode({
          code: 'test',
          language: 'typescript',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should include provider name in errors', async () => {
      // Mock API error
      mockCreate.mockRejectedValueOnce(new OpenAI.APIError('API Error', 500, 'api_error'));

      try {
        await provider.completeCode({
          code: 'test',
          language: 'typescript',
        });
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        expect((error as AIProviderError).provider).toBe('DeepSeek Coder');
      }
    });

    it('should handle non-OpenAI errors', async () => {
      // Mock generic Error
      mockCreate.mockRejectedValueOnce(new Error('Generic error'));

      await expect(
        provider.completeCode({
          code: 'test',
          language: 'typescript',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should handle unknown errors', async () => {
      // Mock unknown error type
      mockCreate.mockRejectedValueOnce('string error');

      await expect(
        provider.completeCode({
          code: 'test',
          language: 'typescript',
        })
      ).rejects.toThrow(AIProviderError);
    });
  });

  describe('index.ts exports', () => {
    it('should export DeepSeekCoderProvider', async () => {
      const { DeepSeekCoderProvider: ExportedProvider } = await import('../src/index.js');
      expect(ExportedProvider).toBeDefined();
      expect(new ExportedProvider()).toBeInstanceOf(DeepSeekCoderProvider);
    });
  });
});
