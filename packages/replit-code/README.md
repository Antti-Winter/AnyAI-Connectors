# @anyai/replit-code

Replit Code v1.5 3B provider for AnyAI - Efficient code completion model by Replit with GQA architecture and 30 programming language support.

## Features

- **3.3B parameters**: MPT architecture with Grouped Query Attention (GQA) and ALiBi positional embeddings
- **Trained on 1T tokens**: Diverse code sources across 30 programming languages
- **4096 token context**: Extended context window for larger code blocks
- **GQA architecture**: 24 query heads and 8 KV heads for efficient inference
- **ALiBi embeddings**: Variable-length context support
- **Flash Attention**: Optimized GPU inference via Triton kernels
- **Apache-2.0 license**: Free for commercial use
- **Code completion**: Left-to-right code completion (no instruction tuning, no FIM)
- **Code review**: Code review via completion-style prompting
- **Code explanation**: Code explanation via completion-style prompting
- **Multi-language**: 13 primary programming languages supported through AnyAI interface
- **Self-hostable**: Designed for fast inference on consumer hardware
- **Free via Hugging Face**: No cost through Hugging Face Inference API (rate-limited)

## Installation

```bash
pnpm add @anyai/replit-code
# or
npm install @anyai/replit-code
```

## Quick Start

```typescript
import { ReplitCodeProvider } from '@anyai/replit-code';

const provider = new ReplitCodeProvider();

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

### `configure(config: ReplitCodeProviderConfig): void`

Configure the provider with API key and options.

**Config options:**

- `apiKey` (required): Hugging Face API key
- `model` (optional): Model ID (default: `replit/replit-code-v1_5-3b`)
- `maxCompletions` (optional): Maximum number of completions to return (default: 1)
- `timeout` (optional): Request timeout in ms (default: 30000)
- `temperature` (optional): Sampling temperature 0.0-1.0 (default: 0.2)
- `maxTokens` (optional): Maximum tokens to generate (default: 512)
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

### Model Selection

Replit Code offers multiple model versions:

```typescript
// Use the latest v1.5 (default, recommended)
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  model: 'replit/replit-code-v1_5-3b',
});

// Use the older v1.0
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  model: 'replit/replit-code-v1-3b',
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

When cursor is provided, Replit Code uses the code up to the cursor position as the prefix:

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

### Custom Temperature and Token Limits

```typescript
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  temperature: 0.8,
  maxTokens: 1024,
});

const result = await provider.completeCode({
  code: '// Generate a creative sorting algorithm\nfunction sort(arr) {',
  language: 'javascript',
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

- Replit Code uses **simple left-to-right completion** only. It does not support instruction tuning or ChatML format.
- **No FIM support**: Fill-in-the-Middle is not available. When a cursor position is provided, the code up to the cursor is used as a prefix for standard completion.
- **Replit-recommended parameters**: Uses `top_p: 0.95` and `top_k: 4` by default, matching Replit's recommended inference parameters.
- **4096 token context window** (v1.5): Suitable for function-level and small file-level completion.
- **Pattern-based review**: Code review and explanation capabilities rely on completion-style prompting, so results may vary.

## License

MIT

## Links

- [Replit Code v1.5 Blog Post](https://blog.replit.com/replit-code-v1_5)
- [Replit Code v1.5 on Hugging Face](https://huggingface.co/replit/replit-code-v1_5-3b)
- [Hugging Face Inference API Docs](https://huggingface.co/docs/api-inference)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/replit-code-capabilities` - Metadata and capabilities information
- `@anyai/core` - Core interfaces and types
