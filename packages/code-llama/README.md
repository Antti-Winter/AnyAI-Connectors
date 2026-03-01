# @anyai/code-llama

Code Llama provider for AnyAI - Open-source Meta code generation model with multi-language support.

## Features

- ✅ **Open-source**: Meta's Code Llama models (7B-70B parameters)
- ✅ **Multiple model sizes**: Choose from 7B, 13B, 34B, or 70B parameter models
- ✅ **Multi-language**: 13 programming languages supported
- ✅ **Hugging Face API**: Access via Hugging Face Inference API
- ✅ **Code completion**: Intelligent code generation and completion
- ✅ **Code review**: Automated code analysis and feedback
- ✅ **Code explanation**: Natural language code explanations
- ✅ **Fine-tuning available**: Customize for domain-specific tasks
- ✅ **Free tier**: Available on Hugging Face Inference API

## Installation

```bash
pnpm add @anyai/code-llama
# or
npm install @anyai/code-llama
```

## Quick Start

```typescript
import { CodeLlamaProvider } from '@anyai/code-llama';

const provider = new CodeLlamaProvider();

provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  model: 'codellama/CodeLlama-7b-hf', // or 13b, 34b, 70b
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

### `configure(config: CodeLlamaProviderConfig): void`

Configure the provider with API key and options.

**Config options:**

- `apiKey` (required): Hugging Face API key
- `model` (optional): Model to use (default: `codellama/CodeLlama-7b-hf`)
- `maxCompletions` (optional): Maximum number of completions (default: 1)
- `timeout` (optional): Request timeout in ms
- `temperature` (optional): Sampling temperature 0-1 (default: 0.2)
- `maxTokens` (optional): Maximum tokens to generate (default: 512)
- `baseURL` (optional): Custom API base URL (default: Hugging Face Inference API)

### `completeCode(request: CodeCompletionRequest): Promise<CodeCompletionResponse>`

Complete code based on context.

**Request:**

- `code` (required): Code to complete
- `language` (required): Programming language
- `cursor` (optional): Cursor position in code
- `context` (optional): Additional context
- `maxCompletions` (optional): Number of completions

**Response:**

- `completions`: Array of code completions with scores
- `model`: Model used

### `reviewCode(code: string, language: ProgrammingLanguage): Promise<CodeReviewResult>`

Review code and provide feedback.

**Response:**

- `issues`: Array of issues (errors, warnings, info)
- `suggestions`: Improvement suggestions
- `overallScore`: Quality score (0-10)
- `summary`: Review summary

### `explainCode(code: string, language: ProgrammingLanguage): Promise<string>`

Explain what the code does in natural language.

### `healthCheck(): Promise<boolean>`

Check if provider is configured and API is accessible.

## Advanced Usage

### Model Selection

Code Llama offers multiple model sizes for different use cases:

```typescript
// 7B model - Fast, efficient for most tasks
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  model: 'codellama/CodeLlama-7b-hf',
});

// 13B model - Better quality, still efficient
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  model: 'codellama/CodeLlama-13b-hf',
});

// 34B model - High quality, more resource intensive
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  model: 'codellama/CodeLlama-34b-hf',
});

// 70B model - Highest quality, most resource intensive
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  model: 'codellama/CodeLlama-70b-hf',
});
```

### Code Completion with Context

Provide additional context for more accurate completions:

```typescript
const completion = await provider.completeCode({
  code: 'function processData(data) {',
  language: 'javascript',
  context: 'This is a data processing utility for handling user analytics',
});
```

### Code Review

Get automated code review with issues and suggestions:

```typescript
const review = await provider.reviewCode(
  `
function calculateTotal(items) {
  let total = 0;
  for (var i = 0; i < items.length; i++) {
    total += items[i].price;
  }
  return total;
}
`,
  'javascript'
);

console.log('Issues:', review.issues);
console.log('Suggestions:', review.suggestions);
console.log('Overall Score:', review.overallScore);
console.log('Summary:', review.summary);
```

### Code Explanation

Get natural language explanations of code:

```typescript
const explanation = await provider.explainCode(
  `
const fibonacci = (n) => {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
};
`,
  'javascript'
);

console.log(explanation);
// Output: "This code implements a recursive Fibonacci function..."
```

### Temperature Control

Adjust temperature for different use cases:

```typescript
// Low temperature (0.1-0.3) - Deterministic, focused completions
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  temperature: 0.2, // Default
});

// Medium temperature (0.4-0.6) - Balanced creativity and accuracy
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  temperature: 0.5,
});

// High temperature (0.7-1.0) - Creative, diverse completions
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY!,
  temperature: 0.8,
});
```

### Custom API Endpoint

Use alternative endpoints (Ollama, Replicate, Clarifai):

```typescript
// Using Ollama locally
provider.configure({
  apiKey: 'ollama',
  baseURL: 'http://localhost:11434/api',
  model: 'codellama',
});

// Using Replicate
provider.configure({
  apiKey: process.env.REPLICATE_API_KEY!,
  baseURL: 'https://api.replicate.com/v1',
  model: 'meta/codellama-7b',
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
    console.error(`Provider error: ${error.message}`);
    console.error(`Error code: ${error.code}`);
    console.error(`HTTP status: ${error.statusCode}`);
    console.error(`Provider: ${error.provider}`);
  }
}
```

## Model Comparison

| Model | Parameters | Speed  | Quality | Use Case                                |
| ----- | ---------- | ------ | ------- | --------------------------------------- |
| 7B    | 7 billion  | Fast   | Good    | Quick completions, prototyping          |
| 13B   | 13 billion | Medium | Better  | Production code, balanced quality/speed |
| 34B   | 34 billion | Slow   | High    | Complex logic, high-quality generation  |
| 70B   | 70 billion | Slower | Highest | Critical code, maximum quality          |

## Best Practices

1. **Choose the right model size**: Start with 7B for development, upgrade to 13B/34B for production
2. **Use low temperature**: 0.2-0.3 for deterministic code generation
3. **Provide context**: Include relevant context for better completions
4. **Handle errors**: Always catch `AIProviderError` and handle gracefully
5. **Test locally**: Use Ollama for local development and testing

## Performance

- **Latency**: Varies by model size (7B: ~500ms, 70B: ~2s)
- **Context window**: 16K tokens
- **Max output**: Up to 4K tokens (configurable via `maxTokens`)
- **Throughput**: Rate limits vary by Hugging Face tier

## Getting Started with Hugging Face

1. Sign up at [huggingface.co](https://huggingface.co)
2. Get API key from [Settings > Access Tokens](https://huggingface.co/settings/tokens)
3. Set environment variable:
   ```bash
   export HUGGINGFACE_API_KEY=your_api_key_here
   ```

## License

MIT

## Links

- [Code Llama Documentation](https://huggingface.co/codellama)
- [Hugging Face Inference API](https://huggingface.co/docs/api-inference)
- [Meta Code Llama Research](https://ai.meta.com/blog/code-llama-large-language-model-coding/)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/core` - Core interfaces and types
- `@anyai/deepseek-coder` - Alternative code generation provider
