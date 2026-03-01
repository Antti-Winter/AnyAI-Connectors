/**
 * Tests for Code Generation types
 */

import { describe, it, expect } from 'vitest';
import type {
  ICodeGenProvider,
  CodeGenProviderConfig,
  CodeCompletionRequest,
  CodeCompletionResponse,
  CodeCompletion,
  CodeReviewResult,
  CodeIssue,
  CodeSuggestion,
  ProgrammingLanguage,
} from '../../src/types/codegen.js';

describe('Code Generation Types', () => {
  describe('ICodeGenProvider interface', () => {
    it('should enforce required properties', () => {
      const mockProvider: ICodeGenProvider = {
        name: 'TestCodeGenProvider',
        version: '1.0.0',
        supportedLanguages: ['typescript', 'javascript', 'python'],
        configure: () => {},
        completeCode: async () => ({
          completions: [{ text: 'console.log("test")', score: 0.95 }],
          model: 'test-model',
        }),
        reviewCode: async () => ({
          issues: [],
          suggestions: [],
          overallScore: 0.9,
          summary: 'Code looks good',
        }),
        explainCode: async () => 'This code does something',
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      expect(mockProvider.name).toBe('TestCodeGenProvider');
      expect(mockProvider.version).toBe('1.0.0');
      expect(mockProvider.supportedLanguages).toHaveLength(3);
    });

    it('should support all programming languages', () => {
      const languages: ProgrammingLanguage[] = [
        'typescript',
        'javascript',
        'python',
        'java',
        'csharp',
        'go',
        'rust',
        'cpp',
        'c',
        'ruby',
        'php',
        'swift',
        'kotlin',
      ];

      expect(languages).toHaveLength(13);
      expect(languages).toContain('typescript');
      expect(languages).toContain('python');
      expect(languages).toContain('rust');
    });
  });

  describe('CodeGenProviderConfig', () => {
    it('should extend AIProviderConfig with code generation options', () => {
      const config: CodeGenProviderConfig = {
        apiKey: 'test-key',
        model: 'codegen-v1',
        defaultLanguage: 'typescript',
        maxCompletions: 5,
      };

      expect(config.apiKey).toBe('test-key');
      expect(config.model).toBe('codegen-v1');
      expect(config.defaultLanguage).toBe('typescript');
      expect(config.maxCompletions).toBe(5);
    });

    it('should allow minimal config with just apiKey', () => {
      const minimalConfig: CodeGenProviderConfig = {
        apiKey: 'test-key',
      };

      expect(minimalConfig.apiKey).toBe('test-key');
      expect(minimalConfig.model).toBeUndefined();
      expect(minimalConfig.defaultLanguage).toBeUndefined();
    });

    it('should support maxCompletions range', () => {
      const configs: CodeGenProviderConfig[] = [
        { apiKey: 'key', maxCompletions: 1 },
        { apiKey: 'key', maxCompletions: 5 },
        { apiKey: 'key', maxCompletions: 10 },
      ];

      configs.forEach((config) => {
        expect(config.maxCompletions).toBeGreaterThan(0);
      });
    });
  });

  describe('CodeCompletionRequest', () => {
    it('should require code and language', () => {
      const request: CodeCompletionRequest = {
        code: 'function hello() {',
        language: 'javascript',
      };

      expect(request.code).toBe('function hello() {');
      expect(request.language).toBe('javascript');
    });

    it('should support all optional parameters', () => {
      const request: CodeCompletionRequest = {
        code: 'const result = ',
        language: 'typescript',
        cursor: 15,
        context: 'This is a function that calculates sum',
        maxCompletions: 3,
      };

      expect(request.code).toBe('const result = ');
      expect(request.language).toBe('typescript');
      expect(request.cursor).toBe(15);
      expect(request.context).toBe('This is a function that calculates sum');
      expect(request.maxCompletions).toBe(3);
    });

    it('should support multi-line code', () => {
      const request: CodeCompletionRequest = {
        code: 'function sum(a: number, b: number) {\n  return ',
        language: 'typescript',
      };

      expect(request.code).toContain('\n');
    });
  });

  describe('CodeCompletionResponse', () => {
    it('should require completions and model', () => {
      const response: CodeCompletionResponse = {
        completions: [
          { text: 'a + b;', score: 0.95 },
          { text: 'a + b', score: 0.85 },
        ],
        model: 'codegen-model-v1',
      };

      expect(response.completions).toHaveLength(2);
      expect(response.model).toBe('codegen-model-v1');
    });

    it('should support empty completions array', () => {
      const response: CodeCompletionResponse = {
        completions: [],
        model: 'test-model',
      };

      expect(response.completions).toHaveLength(0);
    });
  });

  describe('CodeCompletion', () => {
    it('should require text and score', () => {
      const completion: CodeCompletion = {
        text: 'console.log("Hello, world!");',
        score: 0.92,
      };

      expect(completion.text).toBe('console.log("Hello, world!");');
      expect(completion.score).toBe(0.92);
    });

    it('should validate score is between 0 and 1', () => {
      const completions: CodeCompletion[] = [
        { text: 'test1', score: 0.0 },
        { text: 'test2', score: 0.5 },
        { text: 'test3', score: 1.0 },
      ];

      completions.forEach((completion) => {
        expect(completion.score).toBeGreaterThanOrEqual(0);
        expect(completion.score).toBeLessThanOrEqual(1);
      });
    });

    it('should support optional range', () => {
      const completion: CodeCompletion = {
        text: 'a + b',
        score: 0.88,
        range: {
          start: 10,
          end: 15,
        },
      };

      expect(completion.range?.start).toBe(10);
      expect(completion.range?.end).toBe(15);
    });
  });

  describe('CodeReviewResult', () => {
    it('should require issues, suggestions, overallScore, and summary', () => {
      const result: CodeReviewResult = {
        issues: [
          {
            severity: 'warning',
            message: 'Unused variable',
            line: 10,
          },
        ],
        suggestions: [
          {
            message: 'Consider using const instead of let',
            line: 5,
          },
        ],
        overallScore: 0.85,
        summary: 'Good code with minor improvements needed',
      };

      expect(result.issues).toHaveLength(1);
      expect(result.suggestions).toHaveLength(1);
      expect(result.overallScore).toBe(0.85);
      expect(result.summary).toBe('Good code with minor improvements needed');
    });

    it('should validate overallScore is between 0 and 1', () => {
      const results: CodeReviewResult[] = [
        {
          issues: [],
          suggestions: [],
          overallScore: 0.0,
          summary: 'Poor',
        },
        {
          issues: [],
          suggestions: [],
          overallScore: 0.5,
          summary: 'Average',
        },
        {
          issues: [],
          suggestions: [],
          overallScore: 1.0,
          summary: 'Perfect',
        },
      ];

      results.forEach((result) => {
        expect(result.overallScore).toBeGreaterThanOrEqual(0);
        expect(result.overallScore).toBeLessThanOrEqual(1);
      });
    });

    it('should support empty issues and suggestions', () => {
      const result: CodeReviewResult = {
        issues: [],
        suggestions: [],
        overallScore: 1.0,
        summary: 'Perfect code with no issues',
      };

      expect(result.issues).toHaveLength(0);
      expect(result.suggestions).toHaveLength(0);
    });
  });

  describe('CodeIssue', () => {
    it('should require severity and message', () => {
      const issue: CodeIssue = {
        severity: 'error',
        message: 'Syntax error: unexpected token',
      };

      expect(issue.severity).toBe('error');
      expect(issue.message).toBe('Syntax error: unexpected token');
    });

    it('should support all severity levels', () => {
      const severities: Array<CodeIssue['severity']> = ['error', 'warning', 'info'];

      severities.forEach((severity) => {
        const issue: CodeIssue = {
          severity,
          message: 'Test issue',
        };

        expect(issue.severity).toBe(severity);
      });
    });

    it('should support optional line, column, and code', () => {
      const issue: CodeIssue = {
        severity: 'warning',
        message: 'Variable is never used',
        line: 42,
        column: 8,
        code: 'UNUSED_VAR',
      };

      expect(issue.line).toBe(42);
      expect(issue.column).toBe(8);
      expect(issue.code).toBe('UNUSED_VAR');
    });
  });

  describe('CodeSuggestion', () => {
    it('should require message', () => {
      const suggestion: CodeSuggestion = {
        message: 'Consider adding error handling',
      };

      expect(suggestion.message).toBe('Consider adding error handling');
    });

    it('should support optional line and replacement', () => {
      const suggestion: CodeSuggestion = {
        message: 'Use arrow function',
        line: 15,
        replacement: 'const myFunc = () => {}',
      };

      expect(suggestion.line).toBe(15);
      expect(suggestion.replacement).toBe('const myFunc = () => {}');
    });
  });

  describe('Type Guards and Validation', () => {
    it('should validate ProgrammingLanguage types', () => {
      const validLanguages: ProgrammingLanguage[] = [
        'typescript',
        'javascript',
        'python',
        'java',
        'csharp',
        'go',
        'rust',
        'cpp',
        'c',
        'ruby',
        'php',
        'swift',
        'kotlin',
      ];

      const expectedLanguages = [
        'typescript',
        'javascript',
        'python',
        'java',
        'csharp',
        'go',
        'rust',
        'cpp',
        'c',
        'ruby',
        'php',
        'swift',
        'kotlin',
      ];

      validLanguages.forEach((lang) => {
        expect(expectedLanguages).toContain(lang);
      });
    });

    it('should validate severity types', () => {
      type Severity = CodeIssue['severity'];
      const validSeverities: Severity[] = ['error', 'warning', 'info'];

      validSeverities.forEach((severity) => {
        expect(['error', 'warning', 'info']).toContain(severity);
      });
    });
  });

  describe('ICodeGenProvider methods', () => {
    it('should validate configure method signature', () => {
      const mockProvider: ICodeGenProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['typescript'],
        configure: (config: CodeGenProviderConfig) => {
          expect(config).toBeDefined();
          expect(config.apiKey).toBe('test-key');
        },
        completeCode: async () => ({
          completions: [],
          model: 'test',
        }),
        reviewCode: async () => ({
          issues: [],
          suggestions: [],
          overallScore: 0.9,
          summary: 'Good',
        }),
        explainCode: async () => 'Explanation',
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      mockProvider.configure({ apiKey: 'test-key' });
    });

    it('should validate completeCode returns Promise<CodeCompletionResponse>', async () => {
      const mockProvider: ICodeGenProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['typescript', 'javascript'],
        configure: () => {},
        completeCode: async (request: CodeCompletionRequest) => {
          expect(request.code).toBe('const x = ');
          expect(request.language).toBe('typescript');
          return {
            completions: [
              { text: '42;', score: 0.95 },
              { text: '"hello";', score: 0.85 },
              { text: 'true;', score: 0.75 },
            ],
            model: 'codegen-v1',
          };
        },
        reviewCode: async () => ({
          issues: [],
          suggestions: [],
          overallScore: 0.9,
          summary: 'Good',
        }),
        explainCode: async () => 'Explanation',
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const response = await mockProvider.completeCode({
        code: 'const x = ',
        language: 'typescript',
      });

      expect(response.completions).toHaveLength(3);
      expect(response.completions[0]?.score).toBe(0.95);
      expect(response.model).toBe('codegen-v1');
    });

    it('should validate reviewCode returns Promise<CodeReviewResult>', async () => {
      const mockProvider: ICodeGenProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['python'],
        configure: () => {},
        completeCode: async () => ({
          completions: [],
          model: 'test',
        }),
        reviewCode: async (code: string, language: ProgrammingLanguage) => {
          expect(code).toContain('def');
          expect(language).toBe('python');
          return {
            issues: [
              {
                severity: 'warning',
                message: 'Missing docstring',
                line: 1,
              },
            ],
            suggestions: [
              {
                message: 'Add type hints',
                line: 1,
              },
            ],
            overallScore: 0.75,
            summary: 'Good code but could use better documentation',
          };
        },
        explainCode: async () => 'Explanation',
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const result = await mockProvider.reviewCode('def hello():\n  pass', 'python');

      expect(result.issues).toHaveLength(1);
      expect(result.suggestions).toHaveLength(1);
      expect(result.overallScore).toBe(0.75);
    });

    it('should validate explainCode returns Promise<string>', async () => {
      const mockProvider: ICodeGenProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['javascript'],
        configure: () => {},
        completeCode: async () => ({
          completions: [],
          model: 'test',
        }),
        reviewCode: async () => ({
          issues: [],
          suggestions: [],
          overallScore: 0.9,
          summary: 'Good',
        }),
        explainCode: async (code: string, language: ProgrammingLanguage) => {
          expect(code).toContain('function');
          expect(language).toBe('javascript');
          return 'This function adds two numbers together and returns the result.';
        },
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const explanation = await mockProvider.explainCode(
        'function add(a, b) { return a + b; }',
        'javascript'
      );

      expect(explanation).toContain('adds two numbers');
    });

    it('should validate validateConfig returns boolean', () => {
      const mockProvider: ICodeGenProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['typescript'],
        configure: () => {},
        completeCode: async () => ({
          completions: [],
          model: 'test',
        }),
        reviewCode: async () => ({
          issues: [],
          suggestions: [],
          overallScore: 0.9,
          summary: 'Good',
        }),
        explainCode: async () => 'Explanation',
        validateConfig: (config: CodeGenProviderConfig) => {
          return config.apiKey !== undefined && config.apiKey.length > 0;
        },
        healthCheck: async () => true,
      };

      expect(mockProvider.validateConfig({ apiKey: 'valid-key' })).toBe(true);
      expect(mockProvider.validateConfig({ apiKey: '' })).toBe(false);
    });

    it('should validate healthCheck returns Promise<boolean>', async () => {
      const mockProvider: ICodeGenProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedLanguages: ['rust'],
        configure: () => {},
        completeCode: async () => ({
          completions: [],
          model: 'test',
        }),
        reviewCode: async () => ({
          issues: [],
          suggestions: [],
          overallScore: 0.9,
          summary: 'Good',
        }),
        explainCode: async () => 'Explanation',
        validateConfig: () => true,
        healthCheck: async () => {
          // Simulate health check
          return true;
        },
      };

      const isHealthy = await mockProvider.healthCheck();
      expect(isHealthy).toBe(true);
    });
  });

  describe('Real-world scenarios', () => {
    it('should handle TypeScript code completion', async () => {
      const request: CodeCompletionRequest = {
        code: 'interface User {\n  name: string;\n  ',
        language: 'typescript',
        cursor: 35,
      };

      expect(request.code).toContain('interface User');
      expect(request.language).toBe('typescript');
    });

    it('should handle Python code review with multiple issues', () => {
      const result: CodeReviewResult = {
        issues: [
          {
            severity: 'error',
            message: 'SyntaxError: invalid syntax',
            line: 5,
            column: 10,
            code: 'E0001',
          },
          {
            severity: 'warning',
            message: 'Unused import',
            line: 1,
            code: 'W0611',
          },
          {
            severity: 'info',
            message: 'Line too long',
            line: 15,
            code: 'C0301',
          },
        ],
        suggestions: [
          {
            message: 'Use list comprehension',
            line: 10,
            replacement: 'result = [x * 2 for x in numbers]',
          },
        ],
        overallScore: 0.65,
        summary: 'Code has syntax errors and style issues that need attention',
      };

      expect(result.issues).toHaveLength(3);
      expect(result.issues.filter((i) => i.severity === 'error')).toHaveLength(1);
      expect(result.overallScore).toBeLessThan(0.7);
    });

    it('should handle multi-language code completion', () => {
      const languages: ProgrammingLanguage[] = ['typescript', 'python', 'rust', 'go'];

      languages.forEach((language) => {
        const request: CodeCompletionRequest = {
          code: 'function test() {',
          language,
        };

        expect(request.language).toBe(language);
      });
    });

    it('should handle completions with ranges', () => {
      const response: CodeCompletionResponse = {
        completions: [
          {
            text: 'console.log("debug");',
            score: 0.95,
            range: { start: 0, end: 20 },
          },
          {
            text: 'console.error("error");',
            score: 0.85,
            range: { start: 0, end: 22 },
          },
        ],
        model: 'completion-model-v2',
      };

      expect(response.completions[0]?.range?.end).toBe(20);
      expect(response.completions[1]?.range?.end).toBe(22);
    });
  });
});
