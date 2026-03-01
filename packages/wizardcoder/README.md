# @anyai/wizardcoder

WizardCoder provider for AnyAI - High-accuracy instruction-tuned code generation model via Hugging Face Inference API.

## Features

- ✅ **Instruction-tuned**: Evol-Instruct training for superior code understanding
- ✅ **Multiple model sizes**: 15B V1.0, Python 34B, and 33B V1.1 variants
- ✅ **FIM support**: Fill-in-the-Middle with StarCoder-compatible tokens
- ✅ **Instruction format**: Alpaca-style `### Instruction:` / `### Response:` prompts
- ✅ **Code review**: Automated code review with structured JSON feedback
- ✅ **Code explanation**: Natural language explanations using instruction prompts
- ✅ **Multi-language**: 13 programming languages supported
- ✅ **Free via Hugging Face**: No cost through Hugging Face Inference API
- ✅ **Custom base URL**: Support for self-hosted or custom API endpoints

## Installation

```bash
pnpm add @anyai/wizardcoder
# or
npm install @anyai/wizardcoder
```

## Quick Start

```typescript
import { WizardCoderProvider } from '@anyai/wizardcoder';

const provider = new WizardCoderProvider();

provider.configure({
  apiKey: process.env.HF_API_KEY!,
  model: 'WizardLM/WizardCoder-15B-V1.0', // default
});

// Code completion with instruction-tuned prompt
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

### `configure(config: WizardCoderProviderConfig): void`

Configure the provider with API key and options.

**Config options:**

- `apiKey` (required): Hugging Face API key
- `model` (optional): Model ID (default: `WizardLM/WizardCoder-15B-V1.0`)
- `maxCompletions` (optional): Maximum number of completions to generate (default: 1)
- `timeout` (optional): Request timeout in ms (default: 30000)
- `temperature` (optional): Sampling temperature 0.0-1.0 (default: 0.2)
- `maxTokens` (optional): Maximum tokens to generate (default: 512)
- `baseURL` (optional): Custom base URL for the API endpoint

### `validateConfig(config: CodeGenProviderConfig): boolean`

Validate a provider configuration object.

**Returns:** `true` if the configuration is valid.

### `completeCode(request: CodeCompletionRequest): Promise<CodeCompletionResponse>`

Complete code based on context. Uses instruction-tuned prompt format for standard completion and StarCoder-compatible FIM tokens for fill-in-the-middle.

**Request:**

- `code` (required): Code to complete
- `language` (required): Programming language
- `cursor` (optional): Cursor position in code
- `context` (optional): Additional context
- `maxCompletions` (optional): Number of completions (overrides config)
- `fillInMiddle` (optional): Explicitly enable FIM mode

**Response:**

- `completions`: Array of code completions with `text`, `score`, and optional `range`
- `model`: Model used for generation

### `reviewCode(code: string, language: ProgrammingLanguage): Promise<CodeReviewResult>`

Review code and provide structured feedback using instruction-tuned prompts for accurate, JSON-formatted responses.

**Response:**

- `issues`: Array of issues with `severity` (error/warning/info), `message`, `line`, `column`, `code`
- `suggestions`: Array of suggestions with `message`, `line`, `replacement`
- `overallScore`: Quality score (0-10)
- `summary`: Review summary

### `explainCode(code: string, language: ProgrammingLanguage): Promise<string>`

Explain what the code does in natural language using instruction-tuned prompts.

### `healthCheck(): Promise<boolean>`

Check if provider is configured and API is accessible.

## Advanced Usage

### Instruction-Tuned Prompt Format

WizardCoder uses the Alpaca instruction format for superior code understanding:

```typescript
const completion = await provider.completeCode({
  code: 'function calculateTax(income: number) {',
  language: 'typescript',
  context: 'Progressive tax calculation with brackets',
});

// The provider automatically formats the prompt as:
// Below is an instruction that describes a task...
// ### Instruction:
// Context: Progressive tax calculation with brackets
// Complete this typescript code:
// function calculateTax(income: number) {
//
// ### Response:
```

### Fill-in-the-Middle (FIM)

FIM is automatically activated when the cursor is in the middle of the code:

```typescript
const completion = await provider.completeCode({
  code: 'function add(a, b) {\n  return ;\n}',
  language: 'javascript',
  cursor: 30,
});

// Uses StarCoder-compatible FIM tokens:
// <fim_prefix>...<fim_suffix>...<fim_middle>
```

You can also explicitly enable FIM:

```typescript
const completion = await provider.completeCode({
  code: 'function test() {\n\n}',
  language: 'typescript',
  fillInMiddle: true,
  cursor: 19,
});
```

### Using Different Model Variants

WizardCoder offers specialized variants for different needs:

```typescript
// General purpose - 15B V1.0 (default)
provider.configure({
  apiKey: process.env.HF_API_KEY!,
  model: 'WizardLM/WizardCoder-15B-V1.0',
});

// Python specialist - 34B parameters
provider.configure({
  apiKey: process.env.HF_API_KEY!,
  model: 'WizardLM/WizardCoder-Python-34B-V1.0',
});

// Latest general model - 33B V1.1
provider.configure({
  apiKey: process.env.HF_API_KEY!,
  model: 'WizardLM/WizardCoder-33B-V1.1',
});
```

### Code Review

Get structured code review feedback:

```typescript
const review = await provider.reviewCode('function add(a, b) {\n  return a + b;\n}', 'typescript');

console.log('Score: ' + review.overallScore);
console.log('Summary: ' + review.summary);

for (const issue of review.issues) {
  console.log(issue.severity + ': ' + issue.message + ' (line ' + issue.line + ')');
}

for (const suggestion of review.suggestions) {
  console.log('Suggestion: ' + suggestion.message);
  if (suggestion.replacement) {
    console.log('Replace with: ' + suggestion.replacement);
  }
}
```

### Multiple Completions

Generate multiple completion alternatives:

```typescript
const completion = await provider.completeCode({
  code: 'def sort(arr):',
  language: 'python',
  maxCompletions: 3,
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
  model: 'WizardLM/WizardCoder-15B-V1.0',
});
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
    console.error('Provider: ' + error.provider);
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

- [WizardCoder on Hugging Face](https://huggingface.co/WizardLM/WizardCoder-15B-V1.0)
- [WizardCoder Paper](https://arxiv.org/abs/2306.08568)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/wizardcoder-capabilities` - Metadata and capabilities information
- `@anyai/core` - Core interfaces and types
