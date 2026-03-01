# @anyai/starcoder

StarCoder/StarCoder2 code generation provider for AnyAI - Open-source BigCode models with FIM support and 16K context window via Hugging Face Inference API.

## Features

- ✅ **Open-source BigCode models**: StarCoder2 3B, 7B, and 15B parameter variants
- ✅ **16K context window**: 16,384 token context for StarCoder2 models
- ✅ **FIM support**: Fill-in-the-Middle with `<fim_prefix>`, `<fim_suffix>`, `<fim_middle>` tokens
- ✅ **600+ languages**: Trained on The Stack v2 dataset covering 600+ programming languages
- ✅ **No instruction format**: Pure left-to-right code completion (base model)
- ✅ **Code review**: Automated code review with issue detection and scoring
- ✅ **Code explanation**: Natural language explanations of code snippets
- ✅ **Multi-language**: 13 primary programming languages supported
- ✅ **Free via Hugging Face**: No cost through Hugging Face Inference API
- ✅ **Custom base URL**: Support for self-hosted or custom API endpoints

## Installation

```bash
pnpm add @anyai/starcoder
# or
npm install @anyai/starcoder
```

## Quick Start

```typescript
import { StarCoderProvider } from '@anyai/starcoder';

const provider = new StarCoderProvider();

provider.configure({
  apiKey: process.env.HF_API_KEY!,
  model: 'bigcode/starcoder2-15b', // default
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

### `configure(config: StarCoderProviderConfig): void`

Configure the provider with API key and options.

**Config options:**

- `apiKey` (required): Hugging Face API key
- `model` (optional): Model identifier (default: `bigcode/starcoder2-15b`)
- `maxCompletions` (optional): Maximum number of completions to generate (default: 1)
- `timeout` (optional): Request timeout in ms (default: 30000)
- `temperature` (optional): Sampling temperature 0.0-1.0 (default: 0.2)
- `maxTokens` (optional): Maximum new tokens to generate (default: 512)
- `baseURL` (optional): Custom base URL for the API endpoint

### `validateConfig(config: CodeGenProviderConfig): boolean`

Validate a provider configuration object.

**Returns:** `true` if the configuration is valid.

### `completeCode(request: CodeCompletionRequest): Promise<CodeCompletionResponse>`

Complete code based on context. Supports both standard left-to-right completion and Fill-in-the-Middle (FIM) mode.

**Request:**

- `code` (required): Code to complete
- `language` (required): Programming language
- `cursor` (optional): Cursor position in code
- `context` (optional): Additional context
- `maxCompletions` (optional): Number of completions
- `fillInMiddle` (optional): Explicitly enable/disable FIM mode (auto-detected by default)

**Response:**

- `completions`: Array of code completions with `text`, `score`, and optional `range`
- `model`: Model used for generation

### `reviewCode(code: string, language: ProgrammingLanguage): Promise<CodeReviewResult>`

Review code and provide feedback. Uses a comment-based prompt since StarCoder is a base model without instruction tuning.

**Response:**

- `issues`: Array of issues with `severity` (error/warning/info), `message`, `line`, `column`, `code`
- `suggestions`: Array of suggestions with `message`, `line`, `replacement`
- `overallScore`: Quality score (0-10)
- `summary`: Review summary

### `explainCode(code: string, language: ProgrammingLanguage): Promise<string>`

Explain what the code does in natural language.

### `healthCheck(): Promise<boolean>`

Check if provider is configured and API is accessible.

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

FIM uses StarCoder-specific tokens:

- `<fim_prefix>` before the prefix code
- `<fim_suffix>` before the suffix code
- `<fim_middle>` where the model should generate

### Using Different Model Sizes

StarCoder2 comes in three sizes for different use cases:

```typescript
// Lightweight - fast, resource-efficient
provider.configure({
  apiKey: process.env.HF_API_KEY!,
  model: 'bigcode/starcoder2-3b',
  temperature: 0.2,
});

// Balanced - good quality/speed tradeoff
provider.configure({
  apiKey: process.env.HF_API_KEY!,
  model: 'bigcode/starcoder2-7b',
  temperature: 0.2,
});

// Full - highest quality completions
provider.configure({
  apiKey: process.env.HF_API_KEY!,
  model: 'bigcode/starcoder2-15b',
  temperature: 0.2,
});
```

### Custom API Endpoint

Use a self-hosted or custom inference endpoint:

```typescript
provider.configure({
  apiKey: process.env.HF_API_KEY!,
  baseURL: 'https://your-custom-endpoint.com/models',
  model: 'bigcode/starcoder2-15b',
});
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
    console.error('HTTP status: ' + error.statusCode);
  }
}
```

**Error codes:**

- `INVALID_CONFIG` - Invalid configuration provided
- `NOT_CONFIGURED` - Provider not configured (call `configure()` first)
- `API_ERROR` - HTTP error from the Hugging Face API
- `INVALID_RESPONSE` - Unexpected API response format
- `UNKNOWN_ERROR` - Unexpected error

## License

MIT

## Links

- [StarCoder2 on Hugging Face](https://huggingface.co/bigcode/starcoder2-15b)
- [BigCode Project](https://www.bigcode-project.org/)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/starcoder-capabilities` - Metadata and capabilities information
- `@anyai/core` - Core interfaces and types
