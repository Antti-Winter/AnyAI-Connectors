# @anyai/openai

OpenAI provider for the AnyAI platform. Provides integration with OpenAI's GPT models, embeddings, and multimodal capabilities.

## Features

- ✅ **Chat Completions**: GPT-4o, GPT-4o Mini, GPT-4 Turbo, GPT-3.5 Turbo
- ✅ **Function Calling**: Native tool use support with parallel execution
- ✅ **Vision**: Multimodal image understanding with GPT-4o and GPT-4 Turbo
- ✅ **JSON Mode**: Guaranteed valid JSON outputs
- ✅ **Structured Outputs**: Strict schema-based generation with JSON Schema
- ✅ **Embeddings**: text-embedding-3-small, text-embedding-3-large, ada-002
- ✅ **Streaming**: Real-time response streaming
- ✅ **Token Counting**: Approximate token counting utility

## Installation

```bash
pnpm add @anyai/openai @anyai/core
```

## Basic Usage

```typescript
import { OpenAIProvider } from '@anyai/openai';

// Initialize provider
const provider = new OpenAIProvider();

// Configure with API key
provider.configure({
  apiKey: process.env.OPENAI_API_KEY,
  model: 'gpt-4o-mini',
  maxTokens: 1000,
  temperature: 0.7,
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

### Function Calling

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
        },
        required: ['location'],
      },
    },
  ],
});

if (response.toolCalls) {
  console.log('Tool calls:', response.toolCalls);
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
```

### JSON Mode

```typescript
const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: 'Generate a JSON object with name and age fields for a random person.',
    },
  ],
  responseFormat: { type: 'json_object' },
});

const data = JSON.parse(response.content);
console.log(data); // { name: "...", age: ... }
```

### Structured Outputs

```typescript
const response = await provider.sendMessage({
  messages: [{ role: 'user', content: 'Give me information about the color blue.' }],
  responseFormat: {
    type: 'json_schema',
    json_schema: {
      name: 'color_info',
      strict: true,
      schema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          hex: { type: 'string' },
          rgb: {
            type: 'object',
            properties: {
              r: { type: 'number' },
              g: { type: 'number' },
              b: { type: 'number' },
            },
            required: ['r', 'g', 'b'],
            additionalProperties: false,
          },
        },
        required: ['name', 'hex', 'rgb'],
        additionalProperties: false,
      },
    },
  },
});

const colorData = JSON.parse(response.content);
console.log(colorData); // Guaranteed to match schema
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

### Embeddings

```typescript
// Single text
const result = await provider.createEmbeddings('Hello world');
console.log(result.embeddings[0]); // [0.123, -0.456, ...]

// Multiple texts
const result = await provider.createEmbeddings(
  ['First text', 'Second text', 'Third text'],
  'text-embedding-3-large'
);
console.log(result.embeddings.length); // 3
console.log(result.usage.totalTokens); // Total tokens used
```

### Token Counting

```typescript
const text = 'This is a sample text to count tokens for.';
const tokenCount = provider.countTokens(text);
console.log(`Estimated tokens: ${tokenCount}`);
```

## Configuration Options

```typescript
interface OpenAIProviderConfig {
  apiKey: string; // Required: OpenAI API key
  model?: string; // Default: 'gpt-4o-mini'
  maxTokens?: number; // Default: 4096
  temperature?: number; // Range: 0.0-2.0, Default: 1.0
  topP?: number; // Range: 0.0-1.0, Default: 1.0
  frequencyPenalty?: number; // Range: -2.0-2.0, Default: 0.0
  presencePenalty?: number; // Range: -2.0-2.0, Default: 0.0
  stopSequences?: string[]; // Custom stop sequences
  baseURL?: string; // Custom API endpoint
  timeout?: number; // Request timeout in ms
}
```

## Available Models

- **gpt-4o**: Most capable multimodal model (128K context)
- **gpt-4o-mini**: Fast and affordable small model (128K context)
- **gpt-4-turbo**: Previous generation flagship (128K context)
- **gpt-4**: Original GPT-4 (8K context)
- **gpt-3.5-turbo**: Fast and cost-effective (16K context)

## Embedding Models

- **text-embedding-3-small**: 1536 dimensions, $0.02/1M tokens
- **text-embedding-3-large**: 3072 dimensions, $0.13/1M tokens
- **text-embedding-ada-002**: 1536 dimensions, $0.10/1M tokens

## API Reference

### Methods

#### `configure(config: OpenAIProviderConfig): void`

Configure the provider with API credentials and settings.

#### `sendMessage(request: LLMRequest): Promise<LLMResponse>`

Send a message and receive a complete response.

#### `sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk>`

Send a message and receive a streaming response.

#### `listModels(): Promise<ModelInfo[]>`

List available models with their capabilities.

#### `healthCheck(): Promise<boolean>`

Check if the provider is configured and accessible.

#### `validateConfig(config: LLMProviderConfig): boolean`

Validate provider configuration.

#### `countTokens(text: string, model?: string): number`

Estimate token count for text (approximate).

#### `createEmbeddings(text: string | string[], model?: string): Promise<{ embeddings: number[][], usage: { totalTokens: number } }>`

Create embeddings for text or array of texts.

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
  }
}
```

## Testing

```bash
# Run tests (requires OPENAI_API_KEY environment variable)
pnpm test

# Run tests in watch mode
pnpm test:watch

# Check code coverage
pnpm test:coverage
```

## License

MIT

## Related Packages

- [@anyai/core](../core) - Core interfaces and types
- [@anyai/openai-capabilities](../openai-capabilities) - OpenAI capabilities metadata
