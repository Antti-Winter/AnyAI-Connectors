# @anyai/codegeex

CodeGeeX4-ALL-9B code generation provider for AnyAI - Multilingual 9B parameter code generation model with ChatML prompt format, FIM support, and 128K context window via Hugging Face Inference API.

## Features

- **9B parameter model**: CodeGeeX4-ALL-9B multilingual code generation model by THUDM
- **128K context window**: Large context for understanding and generating code in complex projects
- **ChatML prompt format**: Structured conversation format with `<|system|>`, `<|user|>`, `<|assistant|>` tokens
- **FIM support**: Fill-in-the-Middle with CodeGeeX-specific tokens (`<|code_suffix|>`, `<|code_prefix|>`, `<|code_middle|>`)
- **Code completion**: Intelligent code completion with context-aware generation
- **Code review**: Automated code review with JSON-structured feedback
- **Code explanation**: Natural language explanations of code snippets
- **Multi-language**: 13 programming languages supported
- **Free via Hugging Face**: No cost through Hugging Face Inference API
- **Custom base URL**: Support for self-hosted or custom API endpoints

## Installation

```bash
pnpm add @anyai/codegeex
# or
npm install @anyai/codegeex
```

## Quick Start

```typescript
import { CodeGeeXProvider } from '@anyai/codegeex';

const provider = new CodeGeeXProvider();

provider.configure({
  apiKey: process.env.HF_API_KEY!,
  model: 'THUDM/codegeex4-all-9b', // default
});

// Code completion
const completion = await provider.completeCode({
  code: 'function fibonacci(n: number) {',
  language: 'typescript',
});

console.log(completion.completions[0].text);
```

## Supported Languages

- TypeScript
- JavaScript
- Python
- Java
- C#
- Go
- Rust
- C++
- C
- Ruby
- PHP
- Swift
- Kotlin

## API Reference

### `configure(config: CodeGeeXProviderConfig): void`

Configure the provider with API key and options.

**Config options:**

- `apiKey` (required): Hugging Face API key
- `model` (optional): Model identifier (default: `THUDM/codegeex4-all-9b`)
- `maxCompletions` (optional): Maximum number of completions to generate (default: 1)
- `timeout` (optional): Request timeout in ms (default: 30000)
- `temperature` (optional): Sampling temperature 0.0-1.0 (default: 0.2)
- `maxTokens` (optional): Maximum new tokens to generate (default: 512)
- `baseURL` (optional): Custom base URL for the API endpoint

### `validateConfig(config: CodeGenProviderConfig): boolean`

Validate a provider configuration object.

**Parameters:**

- `config` (required): Configuration object to validate

**Returns:** `true` if the configuration has a valid non-empty API key.

### `completeCode(request: CodeCompletionRequest): Promise<CodeCompletionResponse>`

Complete code based on context. Supports both standard ChatML completion and Fill-in-the-Middle (FIM) mode.

FIM is automatically enabled when:

- `fillInMiddle` is set to `true` in the request
- A `cursor` position is provided that is before the end of the code

**Request:**

- `code` (required): Code to complete
- `language` (required): Programming language
- `cursor` (optional): Cursor position in code
- `context` (optional): Additional context
- `maxCompletions` (optional): Number of completions
- `fillInMiddle` (optional): Explicitly enable FIM mode (auto-detected by default)

**Response:**

- `completions`: Array of code completions with `text`, `score`, and optional `range`
- `model`: Model used for generation

### `reviewCode(code: string, language: ProgrammingLanguage): Promise<CodeReviewResult>`

Review code and provide structured feedback using ChatML prompt format.

**Parameters:**

- `code` (required): Code to review
- `language` (required): Programming language

**Response:**

- `issues`: Array of issues with `severity` (error/warning/info), `message`, `line`, `column`, `code`
- `suggestions`: Array of suggestions with `message`, `line`, `replacement`
- `overallScore`: Quality score (0-10)
- `summary`: Review summary

### `explainCode(code: string, language: ProgrammingLanguage): Promise<string>`

Explain what the code does in natural language using ChatML prompt format.

**Parameters:**

- `code` (required): Code to explain
- `language` (required): Programming language

**Returns:** Explanation string.

### `healthCheck(): Promise<boolean>`

Check if provider is configured and API is accessible.

**Returns:** `true` if the API responds successfully, `false` otherwise.

## Advanced Usage

### Fill-in-the-Middle (FIM)

FIM is automatically enabled when the cursor position is in the middle of the code:

```typescript
const completion = await provider.completeCode({
  code: 'function calculate() {\n  // implement\n  return result;\n}',
  language: 'typescript',
  cursor: 35, // Position in the middle
  fillInMiddle: true, // Explicitly enable FIM
});
```

FIM uses CodeGeeX-specific tokens:

- `<|code_suffix|>` before the suffix code
- `<|code_prefix|>` before the prefix code
- `<|code_middle|>` where the model should generate

### ChatML Prompt Format

CodeGeeX uses ChatML-style tokens for structured prompts:

```
<|system|>
You are an intelligent programming assistant.
<|user|>
Complete this typescript code:
function add(a, b) {
<|assistant|>
```

### Context-Aware Completion

Provide additional context for more relevant completions:

```typescript
const completion = await provider.completeCode({
  code: 'const result = ',
  language: 'javascript',
  context: 'This function processes an array of numbers and returns the sum',
});
```

### Multiple Completions

Generate multiple completion alternatives:

```typescript
provider.configure({
  apiKey: process.env.HF_API_KEY!,
  maxCompletions: 3,
});

const completion = await provider.completeCode({
  code: 'function sort(arr) {',
  language: 'javascript',
});

// Each completion has a score (1.0 for best, decreasing by 0.1)
for (const c of completion.completions) {
  console.log('Score: ' + c.score + ' - ' + c.text);
}
```

### Custom API Endpoint

Use a self-hosted or custom inference endpoint:

```typescript
provider.configure({
  apiKey: process.env.HF_API_KEY!,
  baseURL: 'https://your-custom-endpoint.com/models',
  model: 'THUDM/codegeex4-all-9b',
});
```

### Code Review

```typescript
const review = await provider.reviewCode('function add(a, b) {\n  return a + b;\n}', 'typescript');

console.log('Score: ' + review.overallScore);
console.log('Summary: ' + review.summary);

for (const issue of review.issues) {
  console.log(issue.severity + ': ' + issue.message);
}
```

### Code Explanation

```typescript
const explanation = await provider.explainCode(
  'function fibonacci(n) {\n  if (n <= 1) return n;\n  return fibonacci(n - 1) + fibonacci(n - 2);\n}',
  'javascript'
);

console.log(explanation);
```

## Error Handling

All methods throw `AIProviderError` on failure:

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const result = await provider.completeCode({
    code: 'function test() {',
    language: 'javascript',
  });
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Provider error: ' + error.message);
    console.error('Error code: ' + error.code);
    console.error('HTTP status: ' + error.statusCode);
    console.error('Provider: ' + error.provider);
  }
}
```

**Error codes:**

- `NOT_CONFIGURED` - Provider not configured; call `configure()` first
- `INVALID_CONFIG` - Invalid configuration (e.g., missing API key)
- `API_ERROR` - HTTP error from the Hugging Face API
- `INVALID_RESPONSE` - Unexpected response format from the API
- `UNKNOWN_ERROR` - Unexpected error

## Important Notes

- CodeGeeX uses **ChatML prompt format** for structured conversations, unlike base models that use simple left-to-right completion.
- **FIM support**: Fill-in-the-Middle uses CodeGeeX-specific tokens (`<|code_suffix|>`, `<|code_prefix|>`, `<|code_middle|>`) rather than standard FIM tokens.
- **128K context window**: Suitable for large code files and multi-file context.
- **9B parameters**: A single model size offering a good balance of quality and performance.

## License

MIT

## Links

- [CodeGeeX4-ALL-9B on Hugging Face](https://huggingface.co/THUDM/codegeex4-all-9b)
- [CodeGeeX Project](https://codegeex.cn)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/codegeex-capabilities` - Metadata and capabilities information
- `@anyai/core` - Core interfaces and types
