# @anyai/azure-openai

Azure OpenAI provider for the AnyAI platform. Provides enterprise-grade access to OpenAI models through Microsoft Azure, with enhanced security, compliance, and regional availability.

## Features

- ✅ **Enterprise Security**: Azure AD authentication and VNet support
- ✅ **Regional Deployment**: Deploy models in your preferred Azure region
- ✅ **SLA and Support**: Enterprise-grade reliability and Microsoft support
- ✅ **Compliance**: GDPR, HIPAA, SOC 2 compliant
- ✅ **All OpenAI Features**: GPT-4o, function calling, vision, embeddings, streaming
- ✅ **Content Filtering**: Built-in Azure content safety features
- ✅ **Model Versioning**: Control which model version you use

## Installation

```bash
pnpm add @anyai/azure-openai @anyai/core
```

## Basic Usage

```typescript
import { AzureOpenAIProvider } from '@anyai/azure-openai';

// Initialize provider
const provider = new AzureOpenAIProvider();

// Configure with Azure credentials
provider.configure({
  apiKey: process.env.AZURE_OPENAI_API_KEY,
  resourceName: 'your-resource-name', // From Azure portal
  deploymentName: 'gpt-4o-deployment', // Your deployment name
  apiVersion: '2024-02-15-preview', // API version
  maxTokens: 4096,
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
  messages: [{ role: 'user', content: 'What is the weather in Seattle?' }],
  tools: [
    {
      name: 'get_weather',
      description: 'Get current weather',
      inputSchema: {
        type: 'object',
        properties: {
          location: { type: 'string', description: 'City name' },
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
        { type: 'text', text: 'Describe this image.' },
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
      content: 'Generate a JSON object with name and age for a random person.',
    },
  ],
  responseFormat: { type: 'json_object' },
});

const data = JSON.parse(response.content);
```

### Streaming

```typescript
for await (const chunk of provider.sendMessageStream({
  messages: [{ role: 'user', content: 'Write a story.' }],
})) {
  if (chunk.type === 'content') {
    process.stdout.write(chunk.content || '');
  }
  if (chunk.type === 'done') {
    console.log('\nTokens:', chunk.usage);
  }
}
```

### Embeddings

```typescript
const result = await provider.createEmbeddings('Hello world', 'text-embedding-ada-002');
console.log(result.embeddings[0]); // Vector array
console.log(result.usage.totalTokens); // Token usage
```

## Configuration Options

```typescript
interface AzureOpenAIProviderConfig {
  apiKey: string; // Required: Azure OpenAI API key
  resourceName: string; // Required: Azure resource name
  deploymentName: string; // Required: Deployment name in Azure
  apiVersion?: string; // Default: '2024-02-15-preview'
  maxTokens?: number; // Default: 4096
  temperature?: number; // Range: 0.0-2.0
  topP?: number; // Range: 0.0-1.0
  frequencyPenalty?: number; // Range: -2.0-2.0
  presencePenalty?: number; // Range: -2.0-2.0
  stopSequences?: string[]; // Custom stop sequences
  timeout?: number; // Request timeout in ms
}
```

## Azure Deployment Setup

1. **Create Azure OpenAI Resource**:
   - Go to Azure Portal
   - Create "Azure OpenAI" resource
   - Note your resource name and region

2. **Deploy a Model**:
   - Go to Azure OpenAI Studio
   - Navigate to "Deployments"
   - Deploy a model (e.g., gpt-4o)
   - Note the deployment name

3. **Get API Key**:
   - Go to "Keys and Endpoint" in Azure Portal
   - Copy "KEY 1" or "KEY 2"

4. **Configure Provider**:
   ```typescript
   provider.configure({
     apiKey: 'your-api-key',
     resourceName: 'your-resource-name',
     deploymentName: 'your-deployment-name',
   });
   ```

## Available Models

Depends on your Azure region and quota. Common deployments:

- **gpt-4o**: Most capable multimodal model
- **gpt-4o-mini**: Fast and affordable
- **gpt-4-turbo**: Previous generation flagship
- **gpt-4**: Original GPT-4
- **gpt-35-turbo**: Cost-effective option
- **text-embedding-ada-002**: Embeddings
- **text-embedding-3-small**: Latest embeddings
- **text-embedding-3-large**: High-dimensional embeddings

## API Versions

Use latest API version for newest features:

- `2024-02-15-preview`: Latest (recommended)
- `2023-12-01-preview`: Stable
- `2023-05-15`: Legacy

## API Reference

### Methods

#### `configure(config: AzureOpenAIProviderConfig): void`

Configure provider with Azure credentials.

#### `sendMessage(request: LLMRequest): Promise<LLMResponse>`

Send a message.

#### `sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk>`

Send a streaming message.

#### `listModels(): Promise<ModelInfo[]>`

List deployed models (returns curated list).

#### `healthCheck(): Promise<boolean>`

Check provider health.

#### `validateConfig(config: LLMProviderConfig): boolean`

Validate configuration.

#### `countTokens(text: string, model?: string): number`

Estimate tokens (~4 chars per token).

#### `createEmbeddings(text: string | string[], model?: string): Promise<EmbeddingsResult>`

Create embeddings.

## Error Handling

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.sendMessage({
    messages: [{ role: 'user', content: 'Hello' }],
  });
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Error:', error.message);
    console.error('Code:', error.code);
    console.error('Status:', error.statusCode);
  }
}
```

## Testing

```bash
# Requires Azure OpenAI credentials
pnpm test
pnpm test:watch
pnpm test:coverage
```

## Environment Variables

```bash
export AZURE_OPENAI_API_KEY=your-api-key
export AZURE_OPENAI_RESOURCE_NAME=your-resource-name
export AZURE_OPENAI_DEPLOYMENT_NAME=your-deployment-name
```

## License

MIT

## Related Packages

- [@anyai/core](../core) - Core interfaces
- [@anyai/azure-openai-capabilities](../azure-openai-capabilities) - Capabilities metadata

## Documentation

- [Azure OpenAI Documentation](https://learn.microsoft.com/en-us/azure/ai-services/openai/)
- [Azure OpenAI Studio](https://oai.azure.com/)
- [Quickstart Guide](https://learn.microsoft.com/en-us/azure/ai-services/openai/quickstart)
