# @anyai/stable-code

Stable Code 3B base provider for AnyAI - Code completion model by Stability AI via Hugging Face Inference API.

## Features

- **Compact 2.7B model**: Designed for edge and laptop deployment
- **Fill-in-the-Middle (FIM)**: StarCoder-compatible FIM tokens for intelligent code insertion
- **16K context window**: 16,384 token context for substantial code context
- **Free via Hugging Face**: No cost through Hugging Face Inference API (with rate limits)
- **Simple completion mode**: Left-to-right code completion without instruction tuning
- **Multi-language**: 13 programming languages supported
- **Custom base URL**: Support for self-hosted or alternative endpoints

## Installation

```bash
pnpm add @anyai/stable-code
# or
npm install @anyai/stable-code
```

## Quick Start

```typescript
import { StableCodeProvider } from '@anyai/stable-code';

const provider = new StableCodeProvider();

provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  model: 'stabilityai/stable-code-3b',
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

### `configure(config: StableCodeProviderConfig): void`

Configure the provider with API key and options.

**Config options:**

- `apiKey` (required): Hugging Face API key
- `model` (optional): Model ID on Hugging Face (default: `stabilityai/stable-code-3b`)
- `maxCompletions` (optional): Maximum number of completions to return (default: 1)
- `timeout` (optional): Request timeout in ms (default: 30000)
- `temperature` (optional): Sampling temperature 0.0-1.0 (default: 0.2)
- `maxTokens` (optional): Maximum tokens to generate (default: 512)
- `baseURL` (optional): Custom base URL for the API endpoint

### `completeCode(request: CodeCompletionRequest): Promise<CodeCompletionResponse>`

Complete code based on context. Automatically uses FIM when cursor is in the middle of code.

**Request:**

- `code` (required): Code to complete
- `language` (required): Programming language
- `cursor` (optional): Cursor position in code
- `context` (optional): Additional context
- `maxCompletions` (optional): Number of completions
- `fillInMiddle` (optional): Explicitly enable FIM mode

**Response:**

- `completions`: Array of code completions with text, score, and optional range
- `model`: Model used

### `reviewCode(code: string, language: ProgrammingLanguage): Promise<CodeReviewResult>`

Review code and provide feedback using completion-style prompting.

**Response:**

- `issues`: Array of issues (errors, warnings, info) with severity, message, line, column, code
- `suggestions`: Improvement suggestions with message, line, replacement
- `overallScore`: Quality score (0-10)
- `summary`: Review summary

### `explainCode(code: string, language: ProgrammingLanguage): Promise<string>`

Explain what the code does in natural language using completion-style prompting.

### `healthCheck(): Promise<boolean>`

Check if provider is configured and API is accessible.

### `validateConfig(config: CodeGenProviderConfig): boolean`

Validate the provider configuration without applying it.

## Advanced Usage

### Fill-in-the-Middle (FIM)

FIM is automatically enabled when the cursor position is in the middle of code:

```typescript
const completion = await provider.completeCode({
  code: 'function calculate() {\n  // TODO: implement\n  return result;\n}',
  language: 'typescript',
  cursor: 40, // Position after "// TODO: implement"
  fillInMiddle: true, // Explicitly enable FIM
});
```

FIM uses StarCoder-compatible tokens (`<fim_prefix>`, `<fim_suffix>`, `<fim_middle>`).

### Using Context

Provide additional context for better completions:

```typescript
const completion = await provider.completeCode({
  code: 'const result = ',
  language: 'javascript',
  context: 'This function processes an array of numbers',
});
```

### Custom Base URL

Use a self-hosted or alternative endpoint:

```typescript
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  baseURL: 'https://my-custom-endpoint.example.com/models',
});
```

### Multiple Completions

Request multiple completion candidates:

```typescript
const completion = await provider.completeCode({
  code: 'function sort(arr) {',
  language: 'javascript',
  maxCompletions: 3,
});

// Completions are scored: 1.0, 0.9, 0.8, ...
for (const c of completion.completions) {
  console.log('Score: ' + c.score + ' - ' + c.text);
}
```

## Error Handling

All methods throw `AIProviderError` on failure:

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const result = await provider.completeCode(request);
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Provider error: ' + error.message);
    console.error('Error code: ' + error.code);
    console.error('HTTP status: ' + String(error.statusCode));
  }
}
```

**Error codes:**

- `INVALID_CONFIG`: Configuration is missing or invalid
- `NOT_CONFIGURED`: Provider has not been configured yet
- `API_ERROR`: HTTP error from the Hugging Face API
- `INVALID_RESPONSE`: Unexpected response format from the API
- `UNKNOWN_ERROR`: Unexpected error

## Important Notes

- This is a **base model** (not instruction-tuned). It uses simple left-to-right completion without ChatML or instruction prompts.
- For instruction-following capabilities, use `@anyai/stable-code-instruct` instead.
- The model is free via Hugging Face Inference API but subject to rate limits.

## License

MIT

## Links

- [Stable Code on Hugging Face](https://huggingface.co/stabilityai/stable-code-3b)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/stable-code-capabilities` - Metadata and capabilities information
- `@anyai/stable-code-instruct` - Instruction-tuned variant with ChatML support
- `@anyai/core` - Core interfaces and types
