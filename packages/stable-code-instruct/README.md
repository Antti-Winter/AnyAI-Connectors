# @anyai/stable-code-instruct

Stable Code Instruct 3B provider for AnyAI - Instruction-tuned code generation model by Stability AI via Hugging Face Inference API.

## Features

- **Instruction-tuned**: DPO + SFT training for high-accuracy instruction following
- **ChatML prompt format**: Natural instruction format with system/user/assistant roles
- **Fill-in-the-Middle (FIM)**: StarCoder-compatible FIM tokens for intelligent code insertion
- **Code generation**: Natural language to code generation
- **Code review**: Automated structured code review with JSON output
- **Code explanation**: Clear natural language explanations of code
- **16K context window**: 16,384 token context for substantial code context
- **Compact 2.7B model**: Designed for edge and laptop deployment
- **Free via Hugging Face**: No cost through Hugging Face Inference API (with rate limits)
- **SQL generation**: Explicit support for SQL query generation
- **Multi-language**: 13 programming languages supported

## Installation

```bash
pnpm add @anyai/stable-code-instruct
# or
npm install @anyai/stable-code-instruct
```

## Quick Start

```typescript
import { StableCodeInstructProvider } from '@anyai/stable-code-instruct';

const provider = new StableCodeInstructProvider();

provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  model: 'stabilityai/stable-code-instruct-3b',
});

// Code completion with ChatML instruction format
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

### `configure(config: StableCodeInstructProviderConfig): void`

Configure the provider with API key and options.

**Config options:**

- `apiKey` (required): Hugging Face API key
- `model` (optional): Model ID on Hugging Face (default: `stabilityai/stable-code-instruct-3b`)
- `maxCompletions` (optional): Maximum number of completions to return (default: 1)
- `timeout` (optional): Request timeout in ms (default: 30000)
- `temperature` (optional): Sampling temperature 0.0-1.0 (default: 0.2)
- `maxTokens` (optional): Maximum tokens to generate (default: 512)
- `baseURL` (optional): Custom base URL for the API endpoint

### `completeCode(request: CodeCompletionRequest): Promise<CodeCompletionResponse>`

Complete code using ChatML instruction prompts. Automatically switches to FIM when cursor is in the middle of code.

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

Review code and provide structured feedback using ChatML instruction prompting.

**Response:**

- `issues`: Array of issues (errors, warnings, info) with severity, message, line, column, code
- `suggestions`: Improvement suggestions with message, line, replacement
- `overallScore`: Quality score (0-10)
- `summary`: Review summary

### `explainCode(code: string, language: ProgrammingLanguage): Promise<string>`

Explain what the code does in natural language using ChatML instruction prompting.

### `healthCheck(): Promise<boolean>`

Check if provider is configured and API is accessible.

### `validateConfig(config: CodeGenProviderConfig): boolean`

Validate the provider configuration without applying it.

## Advanced Usage

### ChatML Instruction Format

Unlike the base Stable Code model, this instruction-tuned variant uses ChatML format with system/user/assistant roles for superior instruction following:

```typescript
const completion = await provider.completeCode({
  code: 'function sort(arr: number[]) {',
  language: 'typescript',
  context: 'Implement an efficient quicksort algorithm',
});
```

The provider automatically constructs prompts like:

```
<|im_start|>system
You are a helpful and accurate coding assistant...<|im_end|>
<|im_start|>user
Complete this typescript code:
function sort(arr: number[]) {<|im_end|>
<|im_start|>assistant
```

### Fill-in-the-Middle (FIM)

FIM is automatically enabled when the cursor position is in the middle of code:

```typescript
const completion = await provider.completeCode({
  code: 'function calculate() {\n  // TODO: implement\n  return result;\n}',
  language: 'typescript',
  cursor: 40,
  fillInMiddle: true,
});
```

FIM uses StarCoder-compatible tokens (`<fim_prefix>`, `<fim_suffix>`, `<fim_middle>`).

### Code Review

Get structured code review with issues and suggestions:

```typescript
const review = await provider.reviewCode('function add(a, b) {\n  return a + b;\n}', 'typescript');

console.log('Score: ' + String(review.overallScore) + '/10');
console.log('Summary: ' + review.summary);

for (const issue of review.issues) {
  console.log('[' + issue.severity + '] Line ' + String(issue.line) + ': ' + issue.message);
}

for (const suggestion of review.suggestions) {
  console.log('Suggestion: ' + suggestion.message);
}
```

### Code Explanation

Get natural language explanations of code:

```typescript
const explanation = await provider.explainCode(
  'function add(a: number, b: number): number {\n  return a + b;\n}',
  'typescript'
);

console.log(explanation);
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
  console.log('Score: ' + String(c.score) + ' - ' + c.text);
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

## Stable Code Base vs Instruct

| Feature          | Base (`@anyai/stable-code`)     | Instruct (`@anyai/stable-code-instruct`) |
| ---------------- | ------------------------------- | ---------------------------------------- |
| Prompt format    | Simple left-to-right completion | ChatML instruction format                |
| Training         | Base model                      | DPO + SFT instruction tuning             |
| Code review      | Completion-style prompting      | Structured ChatML prompting              |
| Code explanation | Comment-style prompting         | Instruction-based prompting              |
| SQL generation   | Limited                         | Explicit support                         |
| Best for         | Fast autocomplete               | Instruction-following tasks              |

## License

MIT

## Links

- [Stable Code Instruct on Hugging Face](https://huggingface.co/stabilityai/stable-code-instruct-3b)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/stable-code-instruct-capabilities` - Metadata and capabilities information
- `@anyai/stable-code` - Base model variant (without instruction tuning)
- `@anyai/core` - Core interfaces and types
