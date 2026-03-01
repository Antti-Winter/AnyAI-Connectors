# @anyai/deepseek-r1-distill-qwen-coder

DeepSeek R1 Distill Qwen Coder provider for AnyAI - Reasoning-enhanced code generation with chain-of-thought via distilled R1 model, 128K context window, and OpenAI-compatible chat API.

## Features

- **Reasoning-enhanced**: Chain-of-thought reasoning via `<think>` tokens, automatically stripped from output
- **128K context window**: Large context for understanding complex codebases
- **OpenAI-compatible API**: Uses chat completions format (messages array with role/content)
- **32B parameters**: Distilled from DeepSeek R1 into Qwen 32B architecture
- **Code completion**: Context-aware code completion with reasoning
- **Code review**: Automated code review with JSON-structured feedback
- **Code explanation**: Natural language explanations of code snippets
- **No FIM support**: Chat-based reasoning model without Fill-in-the-Middle
- **Multi-language**: 13 programming languages supported
- **Custom base URL**: Support for self-hosted or custom API endpoints

## Installation

```bash
pnpm add @anyai/deepseek-r1-distill-qwen-coder
# or
npm install @anyai/deepseek-r1-distill-qwen-coder
```

## Quick Start

```typescript
import { DeepSeekR1DistillQwenCoderProvider } from '@anyai/deepseek-r1-distill-qwen-coder';

const provider = new DeepSeekR1DistillQwenCoderProvider();

provider.configure({
  apiKey: process.env.DEEPSEEK_API_KEY!,
  model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B', // default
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

### `configure(config: DeepSeekR1DistillQwenCoderProviderConfig): void`

Configure the provider with API key and options.

**Config options:**

- `apiKey` (required): API key for authenticating with the DeepSeek API
- `model` (optional): Model identifier (default: `deepseek-ai/DeepSeek-R1-Distill-Qwen-32B`)
- `maxCompletions` (optional): Maximum number of completions to generate (default: 1)
- `timeout` (optional): Request timeout in ms
- `temperature` (optional): Sampling temperature 0.0-2.0 (default: 0.3)
- `maxTokens` (optional): Maximum tokens to generate (default: 1000)
- `baseURL` (optional): Custom base URL for the API (default: `https://api.deepseek.com/v1`)

### `validateConfig(config: CodeGenProviderConfig): boolean`

Validate a provider configuration object.

**Parameters:**

- `config` (required): Configuration object to validate

**Returns:** `true` if the configuration has a valid non-empty API key.

### `completeCode(request: CodeCompletionRequest): Promise<CodeCompletionResponse>`

Complete code based on context using OpenAI-compatible chat completions API. This model does NOT support FIM (Fill-in-the-Middle). Reasoning tokens (`<think>...</think>`) are automatically stripped from the response.

**Request:**

- `code` (required): Code to complete
- `language` (required): Programming language
- `cursor` (optional): Cursor position in code
- `context` (optional): Additional context
- `maxCompletions` (optional): Number of completions

**Response:**

- `completions`: Array of code completions with `text`, `score`, and optional `range`
- `model`: Model used for generation

### `reviewCode(code: string, language: ProgrammingLanguage): Promise<CodeReviewResult>`

Review code and provide structured feedback. Reasoning tokens (`<think>...</think>`) are automatically stripped from the response.

**Parameters:**

- `code` (required): Code to review
- `language` (required): Programming language

**Response:**

- `issues`: Array of issues with `severity` (error/warning/info), `message`, `line`, `column`, `code`
- `suggestions`: Array of suggestions with `message`, `line`, `replacement`
- `overallScore`: Quality score (0-10)
- `summary`: Review summary

### `explainCode(code: string, language: ProgrammingLanguage): Promise<string>`

Explain what the code does in natural language. Reasoning tokens (`<think>...</think>`) are automatically stripped from the response.

**Parameters:**

- `code` (required): Code to explain
- `language` (required): Programming language

**Returns:** Explanation string.

### `healthCheck(): Promise<boolean>`

Check if provider is configured and API is accessible.

**Returns:** `true` if the API responds successfully, `false` otherwise.

### `stripThinkTokens(content: string): string`

Strip `<think>...</think>` reasoning blocks from the response content. DeepSeek R1 Distill models include reasoning tokens that should be removed from the final output.

**Parameters:**

- `content` (required): Raw response content that may contain think tokens

**Returns:** Cleaned content with think blocks removed.

### `getDefaultBaseURL(): string`

Get the default base URL for the DeepSeek API.

**Returns:** `https://api.deepseek.com/v1`

### `getDefaultModel(): string`

Get the default model identifier.

**Returns:** `deepseek-ai/DeepSeek-R1-Distill-Qwen-32B`

### `getContextWindowSize(): number`

Get the context window size in tokens.

**Returns:** `128000`

### `supportsFIM(): boolean`

Check if this provider supports Fill-in-the-Middle (FIM).

**Returns:** `false` - this is a chat-based reasoning model without FIM support.

## Advanced Usage

### Reasoning Token Stripping

The provider automatically strips `<think>...</think>` reasoning blocks from all responses:

```typescript
// The model may internally generate:
// <think>I need to implement fibonacci recursively...</think>
// function fibonacci(n) { if (n <= 1) return n; ... }

// But the response will only contain the clean code:
const result = await provider.completeCode({
  code: 'function fibonacci(n) {',
  language: 'javascript',
});
// result.completions[0].text will NOT contain <think> blocks
```

You can also use the public method directly:

```typescript
const cleaned = provider.stripThinkTokens('<think>reasoning here</think>actual content');
console.log(cleaned); // "actual content"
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
  apiKey: process.env.DEEPSEEK_API_KEY!,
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
  apiKey: process.env.DEEPSEEK_API_KEY!,
  baseURL: 'https://your-custom-endpoint.com/v1',
  model: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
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
- `API_ERROR` - HTTP error from the DeepSeek API
- `INVALID_RESPONSE` - Unexpected response format from the API (e.g., missing choices array)
- `UNKNOWN_ERROR` - Unexpected error

## Important Notes

- This model does **NOT support FIM** (Fill-in-the-Middle). It is a chat-based reasoning model that uses OpenAI-compatible chat completions API.
- **Reasoning tokens** (`<think>...</think>`) are automatically stripped from all responses. The provider returns only the clean output.
- **128K context window**: Suitable for large codebases and multi-file context.
- **OpenAI-compatible API**: Uses the standard chat completions endpoint format with messages array.
- The default API endpoint is `https://api.deepseek.com/v1`, but can be customized with the `baseURL` config option.

## License

MIT

## Links

- [DeepSeek R1 Distill Qwen](https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Qwen-32B)
- [DeepSeek API Documentation](https://api-docs.deepseek.com)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/deepseek-r1-distill-qwen-coder-capabilities` - Metadata and capabilities information
- `@anyai/core` - Core interfaces and types
