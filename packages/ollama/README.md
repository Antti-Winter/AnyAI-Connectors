# @anyai/ollama

Ollama provider for AnyAI platform - Local LLM execution with zero cost and complete privacy.

## Features

- ✅ **Zero Cost**: Run LLMs locally without API costs
- ✅ **Complete Privacy**: All data stays on your machine
- ✅ **Offline Capable**: Works without internet after model download
- ✅ **Streaming Support**: Real-time response streaming
- ✅ **Tool Use**: Function calling capabilities
- ✅ **Vision Models**: Image understanding with llama3.2-vision and llava
- ✅ **Embeddings**: Text embeddings with nomic-embed-text
- ✅ **Model Management**: Pull, list, and delete models
- ✅ **No API Key Required**: Local execution, no authentication needed

## Prerequisites

Before using this package, you must have Ollama installed and running on your system.

### Installing Ollama

#### macOS and Linux

```bash
curl -fsSL https://ollama.com/install.sh | sh
```

#### Windows

Download and install from [https://ollama.com/download/windows](https://ollama.com/download/windows)

### Verify Installation

```bash
ollama --version
```

### Start Ollama Service

```bash
ollama serve
```

The Ollama API will be available at `http://localhost:11434`

## Installation

```bash
npm install @anyai/ollama @anyai/core
```

or

```bash
pnpm add @anyai/ollama @anyai/core
```

## Quick Start

```typescript
import { OllamaProvider } from '@anyai/ollama';

// Create provider instance
const provider = new OllamaProvider();

// Configure (model is optional, baseURL defaults to http://localhost:11434)
provider.configure({
  model: 'llama3.1',
  maxTokens: 2048,
  temperature: 0.7,
});

// Send a message
const response = await provider.sendMessage({
  messages: [{ role: 'user', content: 'Hello! How are you?' }],
});

console.log(response.content);
```

## Usage Examples

### Basic Chat

```typescript
import { OllamaProvider } from '@anyai/ollama';

const provider = new OllamaProvider();
provider.configure({ model: 'llama3.1' });

const response = await provider.sendMessage({
  messages: [
    { role: 'system', content: 'You are a helpful assistant.' },
    { role: 'user', content: 'Explain quantum computing in simple terms.' },
  ],
});

console.log(response.content);
console.log('Tokens used:', response.usage.totalTokens);
```

### Streaming Responses

```typescript
const provider = new OllamaProvider();
provider.configure({ model: 'llama3.1' });

const stream = provider.sendMessageStream({
  messages: [{ role: 'user', content: 'Write a short poem about coding.' }],
});

for await (const chunk of stream) {
  if (chunk.type === 'content' && chunk.content) {
    process.stdout.write(chunk.content);
  } else if (chunk.type === 'done') {
    console.log('\n\nUsage:', chunk.usage);
  }
}
```

### Vision - Image Understanding

```typescript
const provider = new OllamaProvider();
provider.configure({ model: 'llama3.2-vision' });

const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: [
        { type: 'text', text: 'What do you see in this image?' },
        {
          type: 'image',
          source: {
            type: 'base64',
            data: 'iVBORw0KGgoAAAANSUhEUgAA...', // base64 image data
            mimeType: 'image/jpeg',
          },
        },
      ],
    },
  ],
});

console.log(response.content);
```

### Tool Use / Function Calling

```typescript
const provider = new OllamaProvider();
provider.configure({ model: 'llama3.1' });

const tools = [
  {
    name: 'get_weather',
    description: 'Get current weather for a location',
    inputSchema: {
      type: 'object',
      properties: {
        location: { type: 'string', description: 'City name' },
        unit: { type: 'string', enum: ['celsius', 'fahrenheit'] },
      },
      required: ['location'],
    },
  },
];

const response = await provider.sendMessage({
  messages: [{ role: 'user', content: 'What is the weather in Paris?' }],
  tools,
});

if (response.toolCalls) {
  console.log('Tool calls:', response.toolCalls);
  // Execute tool and continue conversation...
}
```

### Text Embeddings

```typescript
const provider = new OllamaProvider();
provider.configure({ model: 'llama3.1' });

const embeddings = await provider.createEmbeddings({
  texts: ['The quick brown fox jumps over the lazy dog', 'Machine learning is fascinating'],
  model: 'nomic-embed-text',
});

console.log('Embeddings:', embeddings);
// Use embeddings for semantic search, clustering, etc.
```

### Model Management

```typescript
const provider = new OllamaProvider();
provider.configure({});

// List installed models
const models = await provider.listModels();
console.log('Installed models:', models);

// Pull a new model
await provider.pullModel('deepseek-r1:8b', (progress) => {
  console.log(`Downloading: ${progress.status} - ${progress.completed}/${progress.total}`);
});

// Delete a model
await provider.deleteModel('old-model:7b');
```

### Custom Ollama Host

```typescript
const provider = new OllamaProvider();
provider.configure({
  baseURL: 'http://192.168.1.100:11434', // Remote Ollama server
  model: 'llama3.1',
});

const response = await provider.sendMessage({
  messages: [{ role: 'user', content: 'Hello from remote!' }],
});
```

### Health Check

```typescript
const provider = new OllamaProvider();
provider.configure({ model: 'llama3.1' });

const isHealthy = await provider.healthCheck();
console.log('Ollama is', isHealthy ? 'running' : 'not available');
```

## Configuration Options

```typescript
interface OllamaProviderConfig {
  // Base URL for Ollama API (default: 'http://localhost:11434')
  baseURL?: string;

  // Model to use (e.g., 'llama3.1', 'deepseek-r1', 'qwen3')
  model?: string;

  // Maximum number of tokens to generate
  maxTokens?: number;

  // Sampling temperature (0.0 to 2.0)
  temperature?: number;

  // Top-p sampling
  topP?: number;

  // Top-k sampling
  topK?: number;

  // Stop sequences
  stopSequences?: string[];

  // Request timeout in milliseconds (default: 30000)
  timeout?: number;

  // Keep model loaded in memory (minutes, -1 for indefinitely, default: 5)
  keepAlive?: number;
}
```

## Available Models

Ollama supports numerous models. Popular options include:

### Text Models

- `llama3.1:8b` - Meta Llama 3.1 8B (fast, general purpose)
- `llama3.1:70b` - Meta Llama 3.1 70B (high quality reasoning)
- `llama3.1:405b` - Meta Llama 3.1 405B (best quality, requires significant resources)
- `deepseek-r1:8b` - DeepSeek R1 8B (reasoning optimized)
- `qwen3:8b` - Qwen 3 8B (multilingual)
- `mistral:7b` - Mistral 7B (balanced performance)
- `phi4:14b` - Microsoft Phi-4 14B (compact, efficient)

### Vision Models

- `llama3.2-vision:11b` - Llama 3.2 with vision capabilities
- `llava:7b` - LLaVA 7B vision model

### Embedding Models

- `nomic-embed-text` - Nomic Embed text embeddings

### Downloading Models

```bash
# Download a model
ollama pull llama3.1

# List installed models
ollama list

# Remove a model
ollama rm old-model
```

Or use the provider's model management methods (see examples above).

## Error Handling

```typescript
import { OllamaProvider } from '@anyai/ollama';
import { AIProviderError } from '@anyai/core';

const provider = new OllamaProvider();

try {
  provider.configure({ model: 'llama3.1' });
  const response = await provider.sendMessage({
    messages: [{ role: 'user', content: 'Hello!' }],
  });
  console.log(response.content);
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Provider error:', error.message);
    console.error('Error code:', error.code);
    console.error('Status code:', error.statusCode);
  } else {
    console.error('Unexpected error:', error);
  }
}
```

## Hardware Requirements

Model sizes and approximate RAM requirements:

- **8B models** (e.g., llama3.1:8b): ~8 GB RAM
- **70B models** (e.g., llama3.1:70b): ~40 GB RAM
- **405B models** (e.g., llama3.1:405b): ~240 GB RAM

For faster inference, GPU acceleration is recommended:

- NVIDIA GPU with CUDA support
- Apple Silicon (M1/M2/M3) with Metal
- AMD GPU with ROCm support

## Testing

```bash
# Run tests (requires Ollama running)
pnpm test

# Run tests with coverage
pnpm test:coverage

# Run linter
pnpm lint

# Build
pnpm build
```

## License

MIT

## Related Packages

- [@anyai/core](../core) - Core types and interfaces
- [@anyai/ollama-capabilities](../ollama-capabilities) - Ollama provider capabilities metadata

## Resources

- [Ollama Official Website](https://ollama.com)
- [Ollama GitHub](https://github.com/ollama/ollama)
- [Ollama Model Library](https://ollama.com/library)
- [AnyAI Documentation](../../README.md)
