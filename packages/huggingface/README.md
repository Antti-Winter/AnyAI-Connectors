# @anyai/huggingface

HuggingFace provider for the AnyAI platform. Provides integration with HuggingFace's Inference API, offering access to 100K+ open-source models including Mistral, Llama, Gemma, Qwen, and Phi-3.

## Features

- ✅ **100K+ Models**: Access to HuggingFace's vast model hub
- ✅ **Popular Models**: Mistral 7B, Llama 3.1 (8B/70B), Gemma 2, Qwen 2.5, Phi-3
- ✅ **Function Calling**: Tool use support across compatible models
- ✅ **Streaming**: Real-time response streaming
- ✅ **Large Context Windows**: Up to 128K tokens (Llama 3.1)
- ✅ **Serverless Inference**: Pay-per-use with automatic scaling
- ✅ **Dedicated Endpoints**: Deploy custom models with private compute
- ✅ **Multilingual**: Support for 100+ languages across models

## Installation

```bash
pnpm add @anyai/huggingface @anyai/core
```

## Basic Usage

```typescript
import { HuggingFaceProvider } from '@anyai/huggingface';

// Initialize provider
const provider = new HuggingFaceProvider();

// Configure with API key
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY,
  model: 'mistralai/Mistral-7B-Instruct-v0.3',
  maxTokens: 1024,
  temperature: 0.7,
});

// Send a message
const response = await provider.sendMessage({
  messages: [
    { role: 'system', content: 'You are a helpful assistant.' },
    { role: 'user', content: 'Explain machine learning in simple terms.' },
  ],
});

console.log(response.content);
```

## Advanced Features

### Function Calling

```typescript
const response = await provider.sendMessage({
  messages: [{ role: 'user', content: 'What is the weather in Tokyo?' }],
  tools: [
    {
      name: 'get_weather',
      description: 'Get the current weather in a location',
      inputSchema: {
        type: 'object',
        properties: {
          location: {
            type: 'string',
            description: 'City name, e.g., Tokyo, Japan',
          },
          units: {
            type: 'string',
            enum: ['celsius', 'fahrenheit'],
            description: 'Temperature units',
          },
        },
        required: ['location'],
      },
    },
  ],
});

if (response.toolCalls) {
  console.log('Tool calls:', response.toolCalls);
  // [{ id: '...', name: 'get_weather', input: { location: 'Tokyo, Japan', units: 'celsius' } }]
}
```

### Streaming

```typescript
for await (const chunk of provider.sendMessageStream({
  messages: [{ role: 'user', content: 'Write a detailed essay about artificial intelligence.' }],
})) {
  if (chunk.type === 'content' && chunk.content) {
    process.stdout.write(chunk.content);
  }

  if (chunk.type === 'done') {
    console.log('\n\nTokens used:', chunk.usage);
    console.log('Finish reason:', chunk.finishReason);
  }
}
```

### Using Different Models

HuggingFace provides access to thousands of models. Simply specify the model ID:

```typescript
// Use Llama 3.1 8B for long-context tasks
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY,
  model: 'meta-llama/Meta-Llama-3.1-8B-Instruct',
  maxTokens: 2048,
});

// Use Phi-3 Mini for efficient inference
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY,
  model: 'microsoft/Phi-3-mini-4k-instruct',
  temperature: 0.8,
});

// Use Qwen 2.5 for multilingual tasks
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY,
  model: 'Qwen/Qwen2.5-7B-Instruct',
});
```

## Configuration Options

```typescript
interface HuggingFaceProviderConfig {
  apiKey: string; // Required: HuggingFace API token
  model?: string; // Default: 'mistralai/Mistral-7B-Instruct-v0.3'
  maxTokens?: number; // Maximum tokens to generate
  temperature?: number; // Range: 0.0-2.0, Default: 0.7
  topP?: number; // Range: 0.0-1.0, Nucleus sampling
  topK?: number; // Range: 0-500, Top-K sampling
  stopSequences?: string[]; // Custom stop sequences
  baseURL?: string; // Custom API endpoint
  timeout?: number; // Request timeout in ms
}
```

## Available Models

### Mistral Models

- **mistralai/Mistral-7B-Instruct-v0.3**: Balanced 7B instruction-tuned model
  - Context: 32,768 tokens
  - Output: 4,096 tokens
  - Pricing: $0.15 input / $0.15 output per 1M tokens
  - Best for: General-purpose chat, instruction following

### Meta Llama Models

- **meta-llama/Meta-Llama-3.1-8B-Instruct**: Long-context 8B model
  - Context: 128,000 tokens
  - Output: 8,192 tokens
  - Pricing: $0.18 input / $0.18 output per 1M tokens
  - Best for: Long-context tasks, complex reasoning

- **meta-llama/Meta-Llama-3.1-70B-Instruct**: Advanced 70B model
  - Context: 128,000 tokens
  - Output: 8,192 tokens
  - Pricing: $0.65 input / $0.80 output per 1M tokens
  - Best for: Advanced reasoning, enterprise applications

### Google Gemma Models

- **google/gemma-2-9b-it**: Efficient 9B instruction-tuned model
  - Context: 8,192 tokens
  - Output: 2,048 tokens
  - Pricing: $0.27 input / $0.27 output per 1M tokens
  - Best for: Efficient inference, balanced performance

### Alibaba Qwen Models

- **Qwen/Qwen2.5-7B-Instruct**: Multilingual 7B model
  - Context: 32,768 tokens
  - Output: 4,096 tokens
  - Pricing: $0.18 input / $0.18 output per 1M tokens
  - Best for: Multilingual tasks, code generation

### Microsoft Phi Models

- **microsoft/Phi-3-mini-4k-instruct**: Compact and efficient
  - Context: 4,096 tokens
  - Output: 2,048 tokens
  - Pricing: $0.12 input / $0.12 output per 1M tokens
  - Best for: Edge deployment, cost-effective solutions

## API Reference

### Methods

#### `configure(config: HuggingFaceProviderConfig): void`

Configure the provider with API credentials and settings.

```typescript
provider.configure({
  apiKey: process.env.HUGGINGFACE_API_KEY,
  model: 'meta-llama/Meta-Llama-3.1-8B-Instruct',
  temperature: 0.7,
});
```

#### `sendMessage(request: LLMRequest): Promise<LLMResponse>`

Send a message and receive a complete response.

```typescript
const response = await provider.sendMessage({
  messages: [{ role: 'user', content: 'Hello!' }],
});
```

#### `sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk>`

Send a message and receive a streaming response.

```typescript
for await (const chunk of provider.sendMessageStream(request)) {
  if (chunk.type === 'content') console.log(chunk.content);
}
```

#### `listModels(): Promise<ModelInfo[]>`

List featured available models with their capabilities.

```typescript
const models = await provider.listModels();
// Returns: [{ id: 'mistralai/Mistral-7B-Instruct-v0.3', name: 'Mistral 7B Instruct v0.3', ... }]
```

#### `healthCheck(): Promise<boolean>`

Check if the provider is configured and accessible.

```typescript
const isHealthy = await provider.healthCheck();
```

#### `validateConfig(config: LLMProviderConfig): boolean`

Validate provider configuration.

```typescript
const isValid = provider.validateConfig({ apiKey: 'test-key' });
```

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
    console.error('Provider:', error.provider);
  }
}
```

## Best Practices

### Model Selection

1. **Long Context**: Use Llama 3.1 (8B/70B) for tasks requiring large context windows (128K tokens)
2. **Cost-Effective**: Use Phi-3 Mini or Mistral 7B for efficient, cost-effective inference
3. **Multilingual**: Use Qwen 2.5 for multilingual applications and code generation
4. **Advanced Reasoning**: Use Llama 3.1 70B for complex reasoning and enterprise applications

### Performance Optimization

1. **Serverless vs Dedicated**: Use serverless for variable workloads, dedicated endpoints for consistent high-volume production
2. **Streaming**: Enable streaming for better user experience in chat applications
3. **Token Management**: Monitor `maxTokens` to balance quality and cost
4. **Temperature Tuning**: Lower temperature (0.2-0.5) for factual tasks, higher (0.7-1.0) for creative tasks

### HuggingFace Hub

1. **Explore Models**: Browse [HuggingFace Hub](https://huggingface.co/models) for 100K+ models
2. **Model Cards**: Read model cards for usage guidelines and limitations
3. **Community Models**: Test community-contributed models for specialized use cases
4. **Dedicated Endpoints**: Deploy any model with dedicated compute for production

## Testing

```bash
# Run tests (requires HUGGINGFACE_API_KEY environment variable)
pnpm test

# Run tests in watch mode
pnpm test:watch

# Check code coverage
pnpm test:coverage
```

## Environment Variables

```bash
# Required for API access
HUGGINGFACE_API_KEY=your-api-token-here

# Optional: Custom API endpoint
HUGGINGFACE_BASE_URL=https://api-inference.huggingface.co
```

## Serverless Inference

HuggingFace provides serverless inference with:

- **Auto-scaling**: Automatic scaling based on demand
- **Pay-per-use**: Only pay for actual usage
- **Cold starts**: First request may be slower
- **Free tier**: 1000 requests per month

## Dedicated Endpoints

For production workloads, deploy dedicated endpoints:

1. **Private compute**: Exclusive GPU/CPU resources
2. **No cold starts**: Always ready for requests
3. **Custom models**: Deploy any model from the Hub
4. **Custom pricing**: Based on compute requirements

Visit [HuggingFace Inference Endpoints](https://huggingface.co/inference-endpoints) for details.

## License

MIT

## Related Packages

- [@anyai/core](../core) - Core interfaces and types
- [@anyai/huggingface-capabilities](../huggingface-capabilities) - HuggingFace capabilities metadata

## Resources

- [HuggingFace Documentation](https://huggingface.co/docs)
- [Inference API](https://huggingface.co/docs/api-inference)
- [Model Hub](https://huggingface.co/models)
- [Inference Endpoints](https://huggingface.co/inference-endpoints)
- [Pricing](https://huggingface.co/pricing)
