# @anyai/polycoder

PolyCoder 2.7B provider for AnyAI - Open-source GPT-2 based code generation model trained on 249GB of code across 12 programming languages.

## Features

- **2.7B parameters**: GPT-2 architecture trained specifically on code
- **249GB training data**: Trained on diverse code from 12 programming languages
- **Free via Hugging Face**: No cost through Hugging Face Inference API (rate-limited)
- **MIT licensed**: Fully open-source for commercial and non-commercial use
- **Code completion**: Left-to-right code completion (no instruction tuning, no FIM)
- **Code review**: Basic code review with pattern-based detection
- **Code explanation**: Explain code functionality based on learned patterns
- **2048 token context**: Compact context window suitable for function-level completion
- **Multi-language**: 13 programming languages supported
- **Self-hostable**: Local deployment available via Hugging Face Transformers
- **Competitive on C**: Particularly strong performance on C programming language

## Installation

```bash
pnpm add @anyai/polycoder
# or
npm install @anyai/polycoder
```

## Quick Start

```typescript
import { PolyCoderProvider } from '@anyai/polycoder';

const provider = new PolyCoderProvider();

provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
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

### `configure(config: PolyCoderProviderConfig): void`

Configure the provider with API key and options.

**Config options:**

- `apiKey` (required): Hugging Face API key
- `model` (optional): Model ID (default: `NinedayWang/PolyCoder-2.7B`)
- `maxCompletions` (optional): Maximum number of completions to return (default: 1)
- `timeout` (optional): Request timeout in ms (default: 30000)
- `temperature` (optional): Sampling temperature 0.0-1.0 (default: 0.2)
- `maxTokens` (optional): Maximum tokens to generate (default: 256)
- `baseURL` (optional): Custom API base URL

### `validateConfig(config: CodeGenProviderConfig): boolean`

Validate a provider configuration object.

**Parameters:**

- `config` (required): Configuration object to validate

**Returns:** `true` if the configuration has a valid non-empty API key.

### `completeCode(request: CodeCompletionRequest): Promise<CodeCompletionResponse>`

Complete code based on context. Uses simple left-to-right completion (no instruction format, no FIM).

**Request:**

- `code` (required): Code to complete
- `language` (required): Programming language
- `cursor` (optional): Cursor position in code (uses code up to cursor as prefix)
- `context` (optional): Additional context (prepended as a comment)
- `maxCompletions` (optional): Number of completions

**Response:**

- `completions`: Array of code completions with text, score, and optional range
- `model`: Model used for generation

### `reviewCode(code: string, language: ProgrammingLanguage): Promise<CodeReviewResult>`

Review code and provide feedback using completion-style prompting.

**Parameters:**

- `code` (required): Code to review
- `language` (required): Programming language

**Response:**

- `issues`: Array of issues with severity (`error`, `warning`, `info`), message, line, column, code
- `suggestions`: Improvement suggestions with message, line, replacement
- `overallScore`: Quality score (0-10)
- `summary`: Review summary

### `explainCode(code: string, language: ProgrammingLanguage): Promise<string>`

Explain what the code does in natural language using completion-style prompting.

**Parameters:**

- `code` (required): Code to explain
- `language` (required): Programming language

**Returns:** Explanation string.

### `healthCheck(): Promise<boolean>`

Check if provider is configured and API is accessible.

**Returns:** `true` if the API responds successfully, `false` otherwise.

## Advanced Usage

### Custom Model Selection

```typescript
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  model: 'NinedayWang/PolyCoder-2.7B',
  temperature: 0.3,
  maxTokens: 512,
});

const result = await provider.completeCode({
  code: 'def merge_sort(arr):',
  language: 'python',
});
```

### Code Completion with Context

Context is prepended as a comment to guide the completion:

```typescript
const completion = await provider.completeCode({
  code: 'const result = ',
  language: 'javascript',
  context: 'This function processes an array of numbers and returns the sum',
});
```

### Cursor-Based Completion

When cursor is provided, PolyCoder uses the code up to the cursor position as the prefix:

```typescript
const completion = await provider.completeCode({
  code: 'function add(a, b) {\n  return ;\n}',
  language: 'javascript',
  cursor: 30,
});

// The range in the response reflects the cursor position
console.log(completion.completions[0].range);
```

### Multiple Completions

```typescript
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  maxCompletions: 3,
});

const result = await provider.completeCode({
  code: 'function sort(arr) {',
  language: 'javascript',
  maxCompletions: 3,
});

for (const completion of result.completions) {
  console.log('Score: ' + completion.score + ' - ' + completion.text);
}
```

### Custom API Endpoint

```typescript
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  baseURL: 'https://custom-inference-api.example.com/models',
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

- PolyCoder uses **simple left-to-right completion** only. It does not support instruction tuning or ChatML format.
- **No FIM support**: Fill-in-the-Middle is not available. When a cursor position is provided, the code up to the cursor is used as a prefix for standard completion.
- **2048 token context window**: Best suited for function-level and snippet-level completion rather than full-file analysis.
- **Pattern-based review**: Code review and explanation capabilities rely on completion-style prompting rather than instruction following, so results may vary.

## License

MIT

## Links

- [PolyCoder on Hugging Face](https://huggingface.co/NinedayWang/PolyCoder-2.7B)
- [PolyCoder GitHub (Code-LMs)](https://github.com/VHellendoorn/Code-LMs)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/polycoder-capabilities` - Metadata and capabilities information
- `@anyai/core` - Core interfaces and types
