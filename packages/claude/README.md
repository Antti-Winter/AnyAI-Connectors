# @anyai/claude

Anthropic Claude provider for the AnyAI platform. Provides integration with Claude's state-of-the-art language models including vision, tool use, and prompt caching capabilities.

## Features

- ✅ **Chat Completions**: Claude Sonnet 4.5, Opus 4.1, Haiku 3.5, and more
- ✅ **Tool Use**: Native function calling with parallel execution
- ✅ **Vision**: Multimodal image understanding across all models
- ✅ **Prompt Caching**: Reduce costs and latency with intelligent caching
- ✅ **Streaming**: Real-time response streaming
- ✅ **Extended Thinking**: Claude 3.7 Sonnet with enhanced reasoning
- ✅ **Token Counting**: Approximate token counting utility

## Installation

```bash
pnpm add @anyai/claude @anyai/core
```

## Basic Usage

```typescript
import { ClaudeProvider } from '@anyai/claude';

// Initialize provider
const provider = new ClaudeProvider();

// Configure with API key
provider.configure({
  apiKey: process.env.ANTHROPIC_API_KEY,
  model: 'claude-sonnet-4-5-20250929',
  maxTokens: 4096,
  temperature: 1.0,
});

// Send a message
const response = await provider.sendMessage({
  messages: [
    { role: 'system', content: 'You are a helpful assistant.' },
    { role: 'user', content: 'Explain quantum computing in simple terms.' },
  ],
});

console.log(response.content);
```

## Advanced Features

### Tool Use (Function Calling)

```typescript
const response = await provider.sendMessage({
  messages: [{ role: 'user', content: 'What is the weather in Paris?' }],
  tools: [
    {
      name: 'get_weather',
      description: 'Get the current weather in a location',
      inputSchema: {
        type: 'object',
        properties: {
          location: {
            type: 'string',
            description: 'City name, e.g., Paris, France',
          },
          unit: {
            type: 'string',
            enum: ['celsius', 'fahrenheit'],
            description: 'Temperature unit',
          },
        },
        required: ['location'],
      },
    },
  ],
});

if (response.toolCalls) {
  console.log('Tool calls:', response.toolCalls);
  // [{ id: '...', name: 'get_weather', input: { location: 'Paris, France', unit: 'celsius' } }]
}
```

### Vision (Multimodal)

```typescript
const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: [
        { type: 'text', text: 'What is in this image?' },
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

### Prompt Caching

Reduce costs and latency by caching frequently used content:

```typescript
const response = await provider.sendMessage({
  messages: [
    { role: 'system', content: 'Large system prompt with documentation...' },
    { role: 'user', content: 'Answer based on the documentation.' },
  ],
  cacheControl: {
    system: true, // Cache the system message
    lastNMessages: 2, // Cache the last 2 messages
    tools: true, // Cache tool definitions
  },
  tools: [
    // Tool definitions will be cached
    {
      name: 'search',
      description: 'Search the documentation',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string' },
        },
        required: ['query'],
      },
    },
  ],
});

// Check cache usage
console.log('Cache read tokens:', response.usage.cacheReadInputTokens);
console.log('Cache creation tokens:', response.usage.cacheCreationInputTokens);
```

### Streaming

```typescript
for await (const chunk of provider.sendMessageStream({
  messages: [{ role: 'user', content: 'Write a short story.' }],
})) {
  if (chunk.type === 'content' && chunk.content) {
    process.stdout.write(chunk.content);
  }

  if (chunk.type === 'done') {
    console.log('\n\nTokens used:', chunk.usage);
  }
}
```

### Token Counting

```typescript
const text = 'This is a sample text to count tokens for.';
const tokenCount = provider.countTokens(text);
console.log(`Estimated tokens: ${tokenCount}`);
```

## Configuration Options

```typescript
interface ClaudeProviderConfig {
  apiKey: string; // Required: Anthropic API key
  model?: string; // Default: 'claude-sonnet-4-5-20250929'
  maxTokens?: number; // Default: 4096
  temperature?: number; // Range: 0.0-1.0, Default: 1.0
  topP?: number; // Range: 0.0-1.0
  topK?: number; // Range: 0+
  stopSequences?: string[]; // Custom stop sequences
  baseURL?: string; // Custom API endpoint
  timeout?: number; // Request timeout in ms
}
```

## Available Models

- **claude-sonnet-4-5-20250929**: Highest intelligence across most tasks (200K context, 8K output)
- **claude-opus-4-1-20250805**: Exceptional for specialized complex tasks (200K context, 16K output)
- **claude-sonnet-4-20250514**: Balanced performance and cost (200K context, 8K output)
- **claude-3-7-sonnet-20250219**: Extended thinking capabilities (200K context, 8K output)
- **claude-3-5-haiku-20241022**: Fastest model for simple tasks (200K context, 8K output)
- **claude-3-haiku-20240307**: Cost-effective for high-volume tasks (200K context, 4K output)

## API Reference

### Methods

#### `configure(config: ClaudeProviderConfig): void`

Configure the provider with API credentials and settings.

#### `sendMessage(request: LLMRequest): Promise<LLMResponse>`

Send a message and receive a complete response.

**Request Options:**

- `messages`: Array of messages (system, user, assistant)
- `tools`: Optional array of tool definitions
- `cacheControl`: Optional prompt caching configuration

**Response:**

- `content`: Response text
- `toolCalls`: Array of tool calls (if any)
- `usage`: Token usage information
- `model`: Model used for the response
- `finishReason`: Reason for completion

#### `sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk>`

Send a message and receive a streaming response.

**Chunk Types:**

- `content`: Text content chunks
- `done`: Final chunk with usage information

#### `listModels(): Promise<ModelInfo[]>`

List available models with their capabilities.

#### `healthCheck(): Promise<boolean>`

Check if the provider is configured and accessible.

#### `validateConfig(config: LLMProviderConfig): boolean`

Validate provider configuration.

#### `countTokens(text: string, model?: string): number`

Estimate token count for text (approximate, ~4 characters per token).

## Error Handling

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.sendMessage({
    messages: [{ role: 'user', content: 'Hello' }],
  });
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Provider error:', error.message);
    console.error('Error code:', error.code);
    console.error('Status:', error.statusCode);
    console.error('Provider:', error.provider);
  }
}
```

## Prompt Caching Best Practices

1. **Cache Long Content**: System prompts, documentation, examples
2. **Cache Frequently Used Tools**: Tool definitions that don't change
3. **Cache Conversation History**: Recent messages in long conversations
4. **Minimum Cache Size**: Content must be ≥1024 tokens to be cached
5. **Cache Lifetime**: 5 minutes of inactivity

## Testing

```bash
# Run tests (requires ANTHROPIC_API_KEY environment variable)
pnpm test

# Run tests in watch mode
pnpm test:watch

# Check code coverage
pnpm test:coverage
```

## API Key

Get your Anthropic API key from [Anthropic Console](https://console.anthropic.com/).

Set it as an environment variable:

```bash
export ANTHROPIC_API_KEY=your-api-key
```

Or pass it directly in configuration:

```typescript
provider.configure({
  apiKey: process.env.ANTHROPIC_API_KEY,
});
```

## License

MIT

## Related Packages

- [@anyai/core](../core) - Core interfaces and types
- [@anyai/claude-capabilities](../claude-capabilities) - Claude capabilities metadata

## Documentation

For more information about Claude capabilities:

- [Anthropic Documentation](https://docs.anthropic.com/)
- [Prompt Caching](https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching)
- [Tool Use](https://docs.anthropic.com/en/docs/build-with-claude/tool-use)
- [Vision](https://docs.anthropic.com/en/docs/build-with-claude/vision)
