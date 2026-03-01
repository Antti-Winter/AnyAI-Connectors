# @anyai/deepseek

DeepSeek provider for the AnyAI platform. Provides integration with DeepSeek's advanced language models featuring dual-mode operation (thinking/non-thinking), ultra-low cost, and powerful reasoning capabilities.

## Features

- ✅ **Dual-Mode Operation**: Fast mode (deepseek-chat) and Thinking mode (deepseek-reasoner)
- ✅ **Ultra-Low Cost**: $0.07/M tokens for cache hits, extremely cost-effective
- ✅ **Tool Use**: Native function calling with parallel execution
- ✅ **Streaming**: Real-time response streaming
- ✅ **128K Context Window**: Large context for comprehensive tasks
- ✅ **JSON Mode**: Structured output generation
- ✅ **System Prompts**: Support for system-level instructions
- ✅ **R1 Reasoning Model**: Advanced reasoning with exposed thought process

## Installation

```bash
pnpm add @anyai/deepseek @anyai/core
```

## Basic Usage

```typescript
import { DeepSeekProvider } from '@anyai/deepseek';

// Initialize provider
const provider = new DeepSeekProvider();

// Configure with API key
provider.configure({
  apiKey: process.env.DEEPSEEK_API_KEY,
  model: 'deepseek-chat', // Fast mode (default)
  maxTokens: 4096,
  temperature: 0.7,
});

// Send a message
const response = await provider.sendMessage({
  messages: [
    { role: 'system', content: 'You are a helpful coding assistant.' },
    { role: 'user', content: 'Explain how async/await works in JavaScript.' },
  ],
});

console.log(response.content);
```

## Available Models

### DeepSeek Chat (Fast Mode)

```typescript
provider.configure({
  apiKey: process.env.DEEPSEEK_API_KEY,
  model: 'deepseek-chat', // Default
});
```

- **Best for**: Quick responses, general queries, high throughput
- **Context Window**: 128K tokens
- **Features**: Fast, cost-effective, standard LLM capabilities
- **Pricing**: Ultra-low cost

### DeepSeek Reasoner (Thinking Mode)

```typescript
provider.configure({
  apiKey: process.env.DEEPSEEK_API_KEY,
  model: 'deepseek-reasoner',
});
```

- **Best for**: Complex reasoning, problem-solving, analysis
- **Context Window**: 128K tokens
- **Features**: Exposed reasoning process (R1), step-by-step thinking
- **Pricing**: Competitive for reasoning capabilities

## Advanced Features

### Thinking Mode (Reasoner)

DeepSeek Reasoner exposes its reasoning process:

```typescript
const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content:
        "Solve this logic puzzle: Three friends have different favorite colors (red, blue, green). Alice doesn't like red. Bob likes blue. What is Charlie's favorite color?",
    },
  ],
});

// Response includes both reasoning process and final answer
console.log(response.content);
// "Let me think through this step by step...
// 1. Alice doesn't like red, so she likes either blue or green
// 2. Bob likes blue
// 3. Therefore Alice must like green (since Bob has blue)
// 4. Charlie must like red (the only color left)
//
// Answer: Charlie's favorite color is red."
```

### Tool Use (Function Calling)

```typescript
const response = await provider.sendMessage({
  messages: [{ role: 'user', content: 'Calculate the area of a circle with radius 5' }],
  tools: [
    {
      name: 'calculate_area',
      description: 'Calculate the area of a circle',
      inputSchema: {
        type: 'object',
        properties: {
          radius: {
            type: 'number',
            description: 'Circle radius',
          },
        },
        required: ['radius'],
      },
    },
  ],
});

if (response.toolCalls) {
  console.log('Tool calls:', response.toolCalls);
  // [{ id: '...', name: 'calculate_area', input: { radius: 5 } }]
}
```

### Streaming Responses

```typescript
const stream = provider.sendMessageStream({
  messages: [{ role: 'user', content: 'Write a Python function to calculate Fibonacci numbers.' }],
});

for await (const chunk of stream) {
  if (chunk.type === 'content') {
    process.stdout.write(chunk.content);
  } else if (chunk.type === 'done') {
    console.log('\n\nUsage:', chunk.usage);
  }
}
```

### JSON Mode

Force structured JSON output:

```typescript
const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: 'List 3 popular programming languages with their release years.',
    },
  ],
  responseFormat: { type: 'json_object' },
});

const data = JSON.parse(response.content);
console.log(data);
// { "languages": [{ "name": "Python", "year": 1991 }, ...] }
```

### System Prompts

```typescript
const response = await provider.sendMessage({
  messages: [
    {
      role: 'system',
      content: 'You are an expert Python developer specializing in data science.',
    },
    {
      role: 'user',
      content: 'How should I process a large CSV file efficiently?',
    },
  ],
});
```

## Configuration Options

```typescript
provider.configure({
  apiKey: 'your-deepseek-api-key',
  model: 'deepseek-chat', // or 'deepseek-reasoner'
  maxTokens: 4096, // Max response length
  temperature: 0.7, // 0.0 - 2.0 (creativity)
  topP: 0.9, // 0.0 - 1.0 (nucleus sampling)
  frequencyPenalty: 0.0, // -2.0 - 2.0 (reduce repetition)
  presencePenalty: 0.0, // -2.0 - 2.0 (encourage new topics)
  stopSequences: ['STOP', 'END'], // Optional stop sequences
  timeout: 60000, // Request timeout in milliseconds
});
```

## API Reference

### `sendMessage(request: LLMRequest): Promise<LLMResponse>`

Send a message to DeepSeek and get a response.

**Parameters:**

- `messages`: Array of messages (system, user, assistant)
- `tools`: (Optional) Array of tool definitions for function calling
- `responseFormat`: (Optional) Force JSON output: `{ type: 'json_object' }`

**Returns:**

- `content`: The response text (includes reasoning for deepseek-reasoner)
- `toolCalls`: Array of tool calls (if any)
- `usage`: Token usage statistics
- `model`: Model used
- `finishReason`: Why the response ended

### `sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk>`

Send a message and get a streaming response.

**Parameters:**

- Same as `sendMessage()`

**Yields:**

- `{ type: 'content', content: string }`: Text chunks
- `{ type: 'done', usage, finishReason }`: Final chunk with metadata

### `listModels(): Promise<ModelInfo[]>`

Get available DeepSeek models.

**Returns:**

- Array of model information (id, name, context window, etc.)

### `healthCheck(): Promise<boolean>`

Check if the DeepSeek API is accessible.

**Returns:**

- `true` if healthy, `false` otherwise

## Error Handling

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.sendMessage({
    messages: [{ role: 'user', content: 'Hello' }],
  });
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Error code:', error.code);
    console.error('Error message:', error.message);
    console.error('Provider:', error.provider); // 'DeepSeek'
    console.error('Status:', error.statusCode); // HTTP status code
  }
}
```

## Common Error Codes

- `INVALID_CONFIG`: Invalid API key or configuration
- `NOT_CONFIGURED`: Provider not configured (call `configure()` first)
- `API_ERROR`: DeepSeek API error (rate limits, invalid request, etc.)
- `INVALID_REQUEST`: Invalid request parameters
- `RATE_LIMIT_EXCEEDED`: Too many requests
- `QUOTA_EXCEEDED`: Monthly quota exceeded

## Pricing

DeepSeek offers extremely competitive pricing:

- **Cache Hits**: $0.07 per million tokens (ultra-low cost)
- **Input Tokens**: Competitive pricing per million tokens
- **Output Tokens**: Competitive pricing per million tokens

DeepSeek is one of the most cost-effective LLM providers, especially for cached content and high-volume applications.

Visit https://www.deepseek.com for current pricing details.

## Getting an API Key

1. Visit https://platform.deepseek.com
2. Sign up for a DeepSeek account
3. Navigate to API keys section
4. Create a new API key
5. Use the API key in your configuration

## Comparison with Other LLM Providers

| Feature        | DeepSeek    | Claude Sonnet 4.5 | GPT-4o      | Grok 4    |
| -------------- | ----------- | ----------------- | ----------- | --------- |
| Context Window | 128K tokens | 200K tokens       | 128K tokens | 2M tokens |
| Dual Mode      | ✅ Yes      | ❌ No             | ❌ No       | ✅ Yes    |
| Tool Use       | ✅ Yes      | ✅ Yes            | ✅ Yes      | ✅ Yes    |
| Streaming      | ✅ Yes      | ✅ Yes            | ✅ Yes      | ✅ Yes    |
| JSON Mode      | ✅ Yes      | ❌ No             | ✅ Yes      | ✅ Yes    |
| Cost (Cache)   | $0.07/M     | N/A               | N/A         | N/A       |
| Reasoning      | ✅ R1       | ✅ Extended       | ❌ No       | ✅ Yes    |

DeepSeek is recommended for:

- Cost-sensitive applications (ultra-low pricing)
- Complex reasoning tasks (R1 model)
- High-volume workloads with caching
- Dual-mode flexibility (fast vs. reasoning)
- Code generation and analysis
- Sparse attention architecture (DSA) benefits

## Use Cases

### Cost-Optimized High-Volume Processing

```typescript
// Extremely cost-effective for large-scale processing
const results = await Promise.all(
  documents.map((doc) =>
    provider.sendMessage({
      messages: [{ role: 'user', content: `Summarize: ${doc}` }],
    })
  )
);
```

### Complex Reasoning with R1

```typescript
provider.configure({
  model: 'deepseek-reasoner', // Enable reasoning mode
});

const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content:
        'Design a database schema for a social media platform with 100M users. Consider scalability, performance, and data consistency.',
    },
  ],
});
```

### Code Generation

```typescript
const response = await provider.sendMessage({
  messages: [
    {
      role: 'system',
      content: 'You are an expert software architect.',
    },
    {
      role: 'user',
      content: 'Implement a rate limiter using the token bucket algorithm in TypeScript.',
    },
  ],
});
```

## Best Practices

1. **Choose the Right Model**: Use `deepseek-chat` for speed, `deepseek-reasoner` for complex reasoning
2. **Leverage Caching**: Take advantage of ultra-low cache pricing ($0.07/M tokens)
3. **Use Streaming**: For long responses, use streaming for better UX
4. **Structured Output**: Use JSON mode for reliable data extraction
5. **System Prompts**: Use system prompts to set context and behavior
6. **Error Handling**: Always implement comprehensive error handling
7. **Cost Optimization**: DeepSeek's pricing makes it ideal for high-volume workloads

## Sparse Attention (DSA)

DeepSeek V3.2-Exp uses Diversified Sparse Attention (DSA) architecture:

- More efficient than dense attention
- Maintains quality while reducing computational cost
- Enables lower pricing
- Better scaling for long contexts

## License

MIT

## Links

- [DeepSeek Platform](https://www.deepseek.com)
- [API Documentation](https://platform.deepseek.com/api-docs)
- [Console](https://platform.deepseek.com)
- [Pricing](https://www.deepseek.com/pricing)
- [R1 Reasoning Model](https://www.deepseek.com/r1)
