# @anyai/gemini

Google Gemini provider for the AnyAI platform. Provides integration with Gemini's state-of-the-art multimodal models featuring 2M token context windows and native support for text, images, video, and audio.

## Features

- ✅ **Native Multimodal**: Text, images, video (up to 6h), and audio in a single model
- ✅ **Massive Context**: Up to 2M tokens (2,097,152 tokens) context window
- ✅ **Tool Use**: Function calling with code execution support
- ✅ **JSON Mode**: Guaranteed valid JSON outputs
- ✅ **Streaming**: Real-time response streaming
- ✅ **Context Caching**: Reduce costs with intelligent content caching
- ✅ **Safety Controls**: Configurable content filtering
- ✅ **Accurate Token Counting**: Native SDK token counting API

## Installation

```bash
pnpm add @anyai/gemini @anyai/core
```

## Basic Usage

```typescript
import { GeminiProvider } from '@anyai/gemini';

// Initialize provider
const provider = new GeminiProvider();

// Configure with API key
provider.configure({
  apiKey: process.env.GOOGLE_API_KEY,
  model: 'gemini-1.5-flash',
  maxTokens: 8192,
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

### Multimodal (Image)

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
            type: 'base64',
            mimeType: 'image/jpeg',
            data: 'base64-encoded-image-data',
          },
        },
      ],
    },
  ],
});

console.log(response.content);
```

### Multimodal (Video)

```typescript
const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: [
        { type: 'text', text: 'Summarize what happens in this video.' },
        {
          type: 'video',
          source: {
            type: 'url',
            data: 'https://example.com/video.mp4',
            mimeType: 'video/mp4',
          },
        },
      ],
    },
  ],
});

console.log(response.content);
```

### Multimodal (Audio)

```typescript
const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: [
        { type: 'text', text: 'Transcribe and summarize this audio.' },
        {
          type: 'audio',
          source: {
            type: 'base64',
            mimeType: 'audio/mp3',
            data: 'base64-encoded-audio-data',
          },
        },
      ],
    },
  ],
});

console.log(response.content);
```

### Function Calling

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
  console.log('Function calls:', response.toolCalls);
}
```

### Code Execution

```typescript
const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: 'Calculate the first 10 fibonacci numbers.',
    },
  ],
  tools: [
    {
      name: 'code_execution',
      description: 'Execute Python code',
      inputSchema: { type: 'object', properties: {} },
    },
  ],
});

console.log(response.content);
```

### JSON Mode

```typescript
const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: 'Generate a JSON object with name, age, and hobbies for a random person.',
    },
  ],
  responseFormat: { type: 'json_object' },
});

const data = JSON.parse(response.content);
console.log(data); // { name: "...", age: ..., hobbies: [...] }
```

### Streaming

```typescript
for await (const chunk of provider.sendMessageStream({
  messages: [{ role: 'user', content: 'Write a short story about space exploration.' }],
})) {
  if (chunk.type === 'content' && chunk.content) {
    process.stdout.write(chunk.content);
  }

  if (chunk.type === 'done') {
    console.log('\n\nTokens used:', chunk.usage);
  }
}
```

### Accurate Token Counting

```typescript
// Count tokens for a string
const tokenCount = await provider.countTokens('This is a sample text.');
console.log(`Tokens: ${tokenCount}`);

// Count tokens for messages
const messageTokens = await provider.countTokens([
  { role: 'system', content: 'You are a helpful assistant.' },
  { role: 'user', content: 'Hello!' },
]);
console.log(`Message tokens: ${messageTokens}`);
```

### Context Caching

```typescript
// Get cache manager
const cacheManager = provider.getCacheManager();

// Create a cached content
const cache = await cacheManager.create({
  model: 'gemini-1.5-flash',
  contents: [
    {
      role: 'user',
      parts: [{ text: 'Large document or system prompt...' }],
    },
  ],
});

console.log('Cache name:', cache.name);
console.log('Expires:', cache.expireTime);
```

### Safety Settings

```typescript
import { HarmCategory, HarmBlockThreshold } from '@google/generative-ai';

provider.configure({
  apiKey: process.env.GOOGLE_API_KEY,
  model: 'gemini-1.5-flash',
  safetySettings: [
    {
      category: HarmCategory.HARM_CATEGORY_HARASSMENT,
      threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
      threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    },
  ],
});
```

## Configuration Options

```typescript
interface GeminiProviderConfig {
  apiKey: string; // Required: Google AI API key
  model?: string; // Default: 'gemini-1.5-flash'
  maxTokens?: number; // Default: 8192
  temperature?: number; // Range: 0.0-2.0, Default: 1.0
  topP?: number; // Range: 0.0-1.0
  topK?: number; // Range: 0+
  stopSequences?: string[]; // Custom stop sequences
  timeout?: number; // Request timeout in ms
  safetySettings?: GeminiSafetySetting[]; // Content filtering
}
```

## Available Models

- **gemini-2.0-flash-exp**: Next-generation experimental model (1M context, text/image/video/audio)
- **gemini-exp-1206**: Experimental model with advanced reasoning (2M context, text/image)
- **gemini-1.5-pro**: Most capable model (2M context, text/image/video/audio)
- **gemini-1.5-flash**: Fast and efficient model (1M context, text/image/video/audio)
- **gemini-1.5-flash-8b**: Smallest and fastest model (1M context, text/image/video/audio)

## API Reference

### Methods

#### `configure(config: GeminiProviderConfig): void`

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

#### `countTokens(input: string | LLMMessage[]): Promise<number>`

Count tokens accurately using Gemini's native API.

#### `getCacheManager(): GoogleAICacheManager`

Get the cache manager for managing context caches.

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

## Supported Media Formats

### Images

- JPEG, PNG, WebP, HEIC, HEIF

### Video

- MP4, MPEG, MOV, AVI, FLV, MPG, WebM, WMV, 3GPP
- Maximum duration: ~6 hours

### Audio

- WAV, MP3, AIFF, AAC, OGG, FLAC

## Testing

```bash
# Run tests (requires GOOGLE_API_KEY environment variable)
pnpm test

# Run tests in watch mode
pnpm test:watch

# Check code coverage
pnpm test:coverage
```

## API Key

Get your Google AI API key from [Google AI Studio](https://makersuite.google.com/app/apikey).

Set it as an environment variable:

```bash
export GOOGLE_API_KEY=your-api-key
```

Or pass it directly in configuration:

```typescript
provider.configure({
  apiKey: process.env.GOOGLE_API_KEY,
});
```

## License

MIT

## Related Packages

- [@anyai/core](../core) - Core interfaces and types
- [@anyai/gemini-capabilities](../gemini-capabilities) - Gemini capabilities metadata

## Documentation

For more information about Gemini capabilities:

- [Google AI Documentation](https://ai.google.dev/docs)
- [Gemini API Reference](https://ai.google.dev/api/rest)
- [Multimodal Capabilities](https://ai.google.dev/tutorials/multimodal)
- [Context Caching](https://ai.google.dev/docs/caching)
- [Safety Settings](https://ai.google.dev/docs/safety_setting_gemini)
