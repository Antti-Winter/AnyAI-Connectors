# @anyai/deepseek-coder

DeepSeek Coder provider for AnyAI - Ultra-low cost code generation with OpenAI-compatible API.

## Features

- ✅ **Ultra-low cost**: $0.07/M cache hit, $0.27/M input, $1.10/M output
- ✅ **128K context window**: Handle large codebases
- ✅ **Dual-mode**: `deepseek-chat` (fast) and `deepseek-reasoner` (thinking)
- ✅ **FIM support**: Fill-in-the-Middle for intelligent code completion
- ✅ **Context caching**: 10x cost reduction on repeated prompts
- ✅ **Off-peak discounts**: 50-75% savings during 16:30-00:30 UTC
- ✅ **Function calling**: Tool use and structured outputs
- ✅ **Multi-language**: 13 programming languages supported
- ✅ **OpenAI-compatible**: Drop-in replacement for OpenAI API

## Installation

```bash
pnpm add @anyai/deepseek-coder
# or
npm install @anyai/deepseek-coder
```

## Quick Start

```typescript
import { DeepSeekCoderProvider } from '@anyai/deepseek-coder';

const provider = new DeepSeekCoderProvider();

provider.configure({
  apiKey: process.env.DEEPSEEK_API_KEY!,
  model: 'deepseek-chat', // or 'deepseek-reasoner' for thinking mode
});

// Code completion
const completion = await provider.completeCode({
  code: 'function fibonacci(n: number) {',
  language: 'typescript',
  cursor: 30,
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

### `configure(config: DeepSeekCoderProviderConfig): void`

Configure the provider with API key and options.

**Config options:**

- `apiKey` (required): DeepSeek API key
- `model` (optional): Model to use (`deepseek-chat` or `deepseek-reasoner`)
- `maxCompletions` (optional): Maximum number of completions (default: 1)
- `timeout` (optional): Request timeout in ms
- `temperature` (optional): Sampling temperature (0-1)
- `topP` (optional): Nucleus sampling parameter
- `enableCaching` (optional): Enable context caching (default: true)
- `useOffPeakPricing` (optional): Prefer off-peak hours (default: false)

### `completeCode(request: CodeCompletionRequest): Promise<CodeCompletionResponse>`

Complete code based on context.

**Request:**

- `code` (required): Code to complete
- `language` (required): Programming language
- `cursor` (optional): Cursor position in code
- `context` (optional): Additional context
- `maxCompletions` (optional): Number of completions
- `fillInMiddle` (optional): Use FIM mode (default: auto-detect)

**Response:**

- `completions`: Array of code completions with scores
- `model`: Model used
- `cached` (optional): Whether response was cached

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

### Using Reasoning Mode

For complex algorithmic problems, use `deepseek-reasoner`:

```typescript
provider.configure({
  apiKey: process.env.DEEPSEEK_API_KEY!,
  model: 'deepseek-reasoner',
  temperature: 0.6,
});

const result = await provider.completeCode({
  code: '// Implement a thread-safe LRU cache',
  language: 'typescript',
  context: 'Need efficient caching with O(1) operations',
});
```

### Fill-in-the-Middle (FIM)

FIM is automatically enabled when cursor position is in the middle of code:

```typescript
const completion = await provider.completeCode({
  code: 'function calculate() {\n  // TODO: implement\n  return result;\n}',
  language: 'typescript',
  cursor: 40, // Position after "// TODO: implement"
  fillInMiddle: true, // Explicitly enable FIM
});
```

### Context Caching

Context caching is enabled by default and automatically caches prompts for repeated use:

```typescript
provider.configure({
  apiKey: process.env.DEEPSEEK_API_KEY!,
  enableCaching: true, // Default
});

// First call: full cost
const result1 = await provider.completeCode({
  code: largeCodebase,
  language: 'typescript',
});

// Second call with same context: 10x cheaper!
const result2 = await provider.completeCode({
  code: largeCodebase + '\n// new line',
  language: 'typescript',
});
```

### Off-Peak Pricing

Save 50-75% by scheduling requests during off-peak hours (16:30-00:30 UTC):

```typescript
provider.configure({
  apiKey: process.env.DEEPSEEK_API_KEY!,
  useOffPeakPricing: true, // Indicates preference for off-peak hours
});

// Check if current time is in off-peak window
if (provider.isOffPeakTime()) {
  console.log('Currently in off-peak hours (16:30-00:30 UTC) - 50-75% discount active');
  const result = await provider.completeCode({
    code: 'function example() {',
    language: 'typescript',
  });
}
```

**Note:** Off-peak discounts are automatically applied by DeepSeek API when requests are made during off-peak hours (16:30-00:30 UTC). Use `isOffPeakTime()` to check the current window.

### Function Calling

Use structured outputs and tool calling:

```typescript
const result = await provider.completeCode({
  code: 'Calculate the factorial of a number',
  language: 'typescript',
  tools: [
    {
      name: 'calculate_factorial',
      description: 'Calculate factorial of n',
      inputSchema: {
        type: 'object',
        properties: {
          n: { type: 'number', description: 'Number to calculate factorial for' },
        },
        required: ['n'],
      },
    },
  ],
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
  }
}
```

## Cost Optimization Tips

1. **Enable caching**: Reduces costs by 10x for repeated prompts
2. **Use off-peak hours**: Save 50-75% during 16:30-00:30 UTC
3. **Choose the right model**:
   - `deepseek-chat`: Fast, cost-effective for most tasks
   - `deepseek-reasoner`: More expensive but better for complex reasoning
4. **Adjust temperature**: Lower values (0.1-0.3) for deterministic code, higher (0.5-0.7) for creative solutions

## Performance

- **Latency**: ~500ms average response time
- **Context window**: 128K tokens
- **Max output**: 8K tokens
- **Throughput**: 60 requests/minute

## License

MIT

## Links

- [DeepSeek Documentation](https://api-docs.deepseek.com)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/deepseek-coder-capabilities` - Metadata and capabilities information
- `@anyai/core` - Core interfaces and types
