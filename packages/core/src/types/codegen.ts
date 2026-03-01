/**
 * Code Generation Provider types
 * @packageDocumentation
 */

import type { AIProviderConfig } from './common.js';

/**
 * Interface for Code Generation providers
 */
export interface ICodeGenProvider {
  readonly name: string;
  readonly version: string;
  readonly supportedLanguages: readonly ProgrammingLanguage[];

  configure(config: CodeGenProviderConfig): void;
  completeCode(request: CodeCompletionRequest): Promise<CodeCompletionResponse>;
  reviewCode(code: string, language: ProgrammingLanguage): Promise<CodeReviewResult>;
  explainCode(code: string, language: ProgrammingLanguage): Promise<string>;
  validateConfig(config: CodeGenProviderConfig): boolean;
  healthCheck(): Promise<boolean>;
}

export interface CodeGenProviderConfig extends AIProviderConfig {
  model?: string;
  defaultLanguage?: ProgrammingLanguage;
  maxCompletions?: number;
  enableCaching?: boolean;
  useOffPeakPricing?: boolean;
}

export interface Tool {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, { type: string; description?: string }>;
    required?: string[];
  };
}

export interface CodeCompletionRequest {
  code: string;
  language: ProgrammingLanguage;
  cursor?: number;
  context?: string;
  maxCompletions?: number;
  fillInMiddle?: boolean;
  tools?: Tool[];
}

export interface CodeCompletionResponse {
  completions: CodeCompletion[];
  model: string;
}

export interface CodeCompletion {
  text: string;
  score: number;
  range?: {
    start: number;
    end: number;
  };
}

export interface CodeReviewResult {
  issues: CodeIssue[];
  suggestions: CodeSuggestion[];
  overallScore: number;
  summary: string;
}

export interface CodeIssue {
  severity: 'error' | 'warning' | 'info';
  message: string;
  line?: number;
  column?: number;
  code?: string;
}

export interface CodeSuggestion {
  message: string;
  line?: number;
  replacement?: string;
}

export type ProgrammingLanguage =
  | 'typescript'
  | 'javascript'
  | 'python'
  | 'java'
  | 'csharp'
  | 'go'
  | 'rust'
  | 'cpp'
  | 'c'
  | 'ruby'
  | 'php'
  | 'swift'
  | 'kotlin';
