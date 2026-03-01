# @anyai/grok

xAI Grok provider for the AnyAI platform. Provides integration with Grok's state-of-the-art language models including vision, tool use, and real-time information capabilities.

## Features

- ✅ **Chat Completions**: Grok 4 Fast (with reasoning and non-reasoning modes)
- ✅ **Tool Use**: Native function calling with parallel execution
- ✅ **Vision**: Multimodal image understanding
- ✅ **Streaming**: Real-time response streaming
- ✅ **2M Context Window**: Massive context for long-form content
- ✅ **Real-time Information**: Integration with X (formerly Twitter) and web search
- ✅ **JSON Mode**: Structured output generation
- ✅ **Code Interpreter**: Built-in code execution capabilities

## Installation

```bash
pnpm add @anyai/grok @anyai/core
```

## Basic Usage

```typescript
import { GrokProvider } from '@anyai/grok';

// Initialize provider
const provider = new GrokProvider();

// Configure with API key
provider.configure({
  apiKey: process.env.XAI_API_KEY,
  model: 'grok-4-fast-reasoning',
  maxTokens: 4096,
  temperature: 0.7,
});

// Send a message
const response = await provider.sendMessage({
  messages: [
    { role: 'system', content: 'You are a helpful assistant.' },
    { role: 'user', content: 'Explain quantum entanglement.' },
  ],
});

console.log(response.content);
```

## Available Models

### Grok 4 Fast (Reasoning)

```typescript
provider.configure({
  apiKey: process.env.XAI_API_KEY,
  model: 'grok-4-fast-reasoning', // Default
});
```

- **Best for**: Complex reasoning, analysis, problem-solving
- **Context Window**: 2M tokens
- **Features**: Enhanced reasoning capabilities, step-by-step thinking

### Grok 4 Fast (Non-Reasoning)

```typescript
provider.configure({
  apiKey: process.env.XAI_API_KEY,
  model: 'grok-4-fast',
});
```

- **Best for**: Quick responses, simple queries, high throughput
- **Context Window**: 2M tokens
- **Features**: Faster response times, lower latency

## Advanced Features

### Tool Use (Function Calling)

```typescript
const response = await provider.sendMessage({
  messages: [{ role: 'user', content: 'What is the weather in Tokyo?' }],
  tools: [
    {
      name: 'get_weather',
      description: 'Get current weather for a location',
      inputSchema: {
        type: 'object',
        properties: {
          location: {
            type: 'string',
            description: 'City name',
          },
          unit: {
            type: 'string',
            enum: ['celsius', 'fahrenheit'],
          },
        },
        required: ['location'],
      },
    },
  ],
});

if (response.toolCalls) {
  console.log('Tool calls:', response.toolCalls);
  // [{ id: '...', name: 'get_weather', input: { location: 'Tokyo', unit: 'celsius' } }]
}
```

### Vision (Multimodal)

```typescript
const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: [
        { type: 'text', text: 'Describe this image in detail.' },
        {
          type: 'image',
          source: {
            type: 'url',
            data: 'https://example.com/image.jpg',
          },
        },
      ],
    },
  ],
});

console.log(response.content);
```

### Streaming Responses

```typescript
const stream = provider.sendMessageStream({
  messages: [{ role: 'user', content: 'Write a short story about AI.' }],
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
      content: 'List 3 programming languages with their paradigms.',
    },
  ],
  responseFormat: { type: 'json_object' },
});

const data = JSON.parse(response.content);
console.log(data);
// { "languages": [{ "name": "Python", "paradigm": "multi-paradigm" }, ...] }
```

### Real-time Information (X/Web Search)

Grok has built-in integration with X (formerly Twitter) and web search:

```typescript
const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: 'What are people saying about AI on X right now?',
    },
  ],
});

console.log(response.content);
// Grok automatically searches X and incorporates real-time information
```

## Configuration Options

```typescript
provider.configure({
  apiKey: 'your-xai-api-key',
  model: 'grok-4-fast-reasoning', // or 'grok-4-fast'
  maxTokens: 4096,
  temperature: 0.7, // 0.0 - 2.0
  topP: 0.9, // 0.0 - 1.0
  frequencyPenalty: 0.0, // -2.0 - 2.0
  presencePenalty: 0.0, // -2.0 - 2.0
  stopSequences: ['STOP', 'END'], // Optional stop sequences
  timeout: 60000, // Request timeout in milliseconds
});
```

## API Reference

### `sendMessage(request: LLMRequest): Promise<LLMResponse>`

Send a message to Grok and get a response.

**Parameters:**

- `messages`: Array of messages (system, user, assistant)
- `tools`: (Optional) Array of tool definitions for function calling
- `responseFormat`: (Optional) Force JSON output: `{ type: 'json_object' }`

**Returns:**

- `content`: The response text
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

Get available Grok models.

**Returns:**

- Array of model information (id, name, context window, etc.)

### `healthCheck(): Promise<boolean>`

Check if the xAI API is accessible.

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
    console.error('Provider:', error.provider); // 'xAI Grok'
    console.error('Status:', error.statusCode); // HTTP status code
  }
}
```

## Common Error Codes

- `INVALID_CONFIG`: Invalid API key or configuration
- `NOT_CONFIGURED`: Provider not configured (call `configure()` first)
- `API_ERROR`: xAI API error (rate limits, invalid request, etc.)
- `INVALID_REQUEST`: Invalid request parameters
- `RATE_LIMIT_EXCEEDED`: Too many requests
- `QUOTA_EXCEEDED`: Monthly quota exceeded

## Pricing

xAI Grok pricing (as of January 2025):

- **Input tokens**: Competitive pricing per million tokens
- **Output tokens**: Competitive pricing per million tokens
- **Real-time search**: $25 per 1,000 search sources accessed

Visit https://x.ai for current pricing details.

## Getting an API Key

1. Visit https://console.x.ai
2. Sign up for an xAI account
3. Navigate to API keys section
4. Create a new API key
5. Use the API key in your configuration

## Comparison with Other LLM Providers

| Feature        | Grok 4 Fast | Claude Sonnet 4.5 | GPT-4o      | Gemini Pro |
| -------------- | ----------- | ----------------- | ----------- | ---------- |
| Context Window | 2M tokens   | 200K tokens       | 128K tokens | 2M tokens  |
| Tool Use       | ✅ Yes      | ✅ Yes            | ✅ Yes      | ✅ Yes     |
| Vision         | ✅ Yes      | ✅ Yes            | ✅ Yes      | ✅ Yes     |
| Streaming      | ✅ Yes      | ✅ Yes            | ✅ Yes      | ✅ Yes     |
| JSON Mode      | ✅ Yes      | ❌ No             | ✅ Yes      | ✅ Yes     |
| Real-time Info | ✅ X/Web    | ❌ No             | ❌ No       | ❌ No      |
| Reasoning Mode | ✅ Dual     | ✅ Extended       | ❌ No       | ❌ No      |

Grok is recommended for:

- Applications requiring real-time information from X/web
- Large context window requirements (2M tokens)
- Dual-mode reasoning (fast vs. thorough)
- Integration with X platform
- Code generation and interpretation

## Use Cases

### Real-time Social Media Analysis

```typescript
const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: 'Analyze sentiment about #AI on X in the last hour',
    },
  ],
});
```

### Long-form Content with Large Context

```typescript
// Grok supports 2M token context
const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: `[Paste entire book chapter here]\n\nSummarize the key themes.`,
    },
  ],
});
```

### Code Generation with Reasoning

```typescript
const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content:
        'Design a scalable microservices architecture for an e-commerce platform. Explain your reasoning.',
    },
  ],
});
```

## Best Practices

1. **Choose the Right Model**: Use `grok-4-fast-reasoning` for complex tasks, `grok-4-fast` for speed
2. **Leverage Real-time Data**: Take advantage of X/web integration for current information
3. **Use Streaming**: For long responses, use streaming for better UX
4. **Structured Output**: Use JSON mode for reliable structured data extraction
5. **Context Management**: With 2M tokens, you can include extensive context
6. **Error Handling**: Always implement comprehensive error handling
7. **Rate Limiting**: Implement rate limiting to avoid quota issues

## License

MIT

## Links

- [xAI Platform](https://x.ai)
- [API Documentation](https://docs.x.ai)
- [Console](https://console.x.ai)
- [Pricing](https://x.ai/pricing)
