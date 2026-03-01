# @anyai/aws-bedrock

AWS Bedrock provider for the AnyAI platform. Provides integration with multiple foundation models through AWS Bedrock, including Anthropic Claude, Amazon Nova, and Amazon Titan models.

## Features

- ✅ **Multiple Model Families**: Claude, Nova, and Titan models
- ✅ **Claude 3.5 Sonnet**: Most intelligent Claude model with 200K context
- ✅ **Amazon Nova**: Multimodal models with video understanding (300K context)
- ✅ **Function Calling**: Native tool use support with Claude models
- ✅ **Vision**: Multimodal image understanding with Claude 3 and Nova
- ✅ **Video**: Video understanding with Nova models (up to 6 hours)
- ✅ **Streaming**: Real-time response streaming
- ✅ **AWS Guardrails**: Built-in content filtering and safety controls
- ✅ **Enterprise Features**: VPC integration, IAM access control, CloudWatch integration
- ✅ **Batch Inference**: 50% cost reduction for non-real-time workloads
- ✅ **Token Counting**: Approximate token counting utility

## Installation

```bash
pnpm add @anyai/aws-bedrock @anyai/core
```

## Basic Usage

```typescript
import { BedrockProvider } from '@anyai/aws-bedrock';

// Initialize provider
const provider = new BedrockProvider();

// Configure with AWS credentials
provider.configure({
  region: 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
  model: 'anthropic.claude-3-5-sonnet-20240620-v1:0',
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

### Function Calling (Claude Models)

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
            type: 'base64',
            mimeType: 'image/jpeg',
            data: base64ImageData,
          },
        },
      ],
    },
  ],
});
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

### AWS Guardrails

```typescript
provider.configure({
  region: 'us-east-1',
  credentials: awsCredentials,
  model: 'anthropic.claude-3-5-sonnet-20240620-v1:0',
  guardrailIdentifier: 'your-guardrail-id',
  guardrailVersion: '1',
});

// Requests will now be filtered by the guardrail
const response = await provider.sendMessage({
  messages: [{ role: 'user', content: 'Your message here' }],
});
```

### Amazon Nova (Multimodal)

```typescript
provider.configure({
  region: 'us-east-1',
  credentials: awsCredentials,
  model: 'amazon.nova-pro-v1:0', // or nova-lite-v1:0
  maxTokens: 5000,
});

const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: [
        { type: 'text', text: 'Describe what happens in this video.' },
        {
          type: 'image', // Note: Video support requires specific SDK configuration
          source: { type: 'base64', mimeType: 'video/mp4', data: videoData },
        },
      ],
    },
  ],
});
```

### Token Counting

```typescript
const text = 'This is a sample text to count tokens for.';
const tokenCount = provider.countTokens(text);
console.log(`Estimated tokens: ${tokenCount}`);
```

## Configuration Options

```typescript
interface BedrockProviderConfig {
  region: string; // Required: AWS region (e.g., "us-east-1")
  credentials: AWSCredentials; // Required: AWS credentials
  model?: string; // Default: 'anthropic.claude-3-haiku-20240307-v1:0'
  maxTokens?: number; // Default: 4096
  temperature?: number; // Range: 0.0-1.0
  topP?: number; // Range: 0.0-1.0
  topK?: number; // Top-K sampling
  stopSequences?: string[]; // Custom stop sequences
  guardrailIdentifier?: string; // AWS Bedrock Guardrail ID
  guardrailVersion?: string; // Guardrail version
  timeout?: number; // Request timeout in ms
}

interface AWSCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string; // Optional: for temporary credentials
}
```

## Available Models

### Anthropic Claude Models

- **anthropic.claude-3-5-sonnet-20240620-v1:0**: Most intelligent, 200K context, $3/$15 per 1M tokens
- **anthropic.claude-3-opus-20240229-v1:0**: Most powerful Claude 3, 200K context, $15/$75 per 1M tokens
- **anthropic.claude-3-sonnet-20240229-v1:0**: Balanced performance, 200K context, $3/$15 per 1M tokens
- **anthropic.claude-3-haiku-20240307-v1:0**: Fastest and cheapest, 200K context, $0.25/$1.25 per 1M tokens

### Amazon Nova Models

- **amazon.nova-pro-v1:0**: Highest capability multimodal, 300K context, $0.8/$3.2 per 1M tokens
- **amazon.nova-lite-v1:0**: Multimodal with low cost, 300K context, $0.06/$0.24 per 1M tokens
- **amazon.nova-micro-v1:0**: Text-only, lowest cost, 128K context, $0.035/$0.14 per 1M tokens

### Amazon Titan Models

- **amazon.titan-text-express-v1**: Fast and cost-effective, 8K context, $0.2/$0.6 per 1M tokens
- **amazon.titan-text-lite-v1**: Lightweight text model, 4K context, $0.15/$0.2 per 1M tokens

## API Reference

### Methods

#### `configure(config: BedrockProviderConfig): void`

Configure the provider with AWS credentials and settings.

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
    console.error('Provider:', error.provider);
  }
}
```

## AWS IAM Permissions

The provider requires the following IAM permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"],
      "Resource": [
        "arn:aws:bedrock:*::foundation-model/anthropic.claude-*",
        "arn:aws:bedrock:*::foundation-model/amazon.nova-*",
        "arn:aws:bedrock:*::foundation-model/amazon.titan-*"
      ]
    }
  ]
}
```

For guardrails, add:

```json
{
  "Effect": "Allow",
  "Action": ["bedrock:ApplyGuardrail"],
  "Resource": "arn:aws:bedrock:*:*:guardrail/*"
}
```

## Testing

```bash
# Run tests (requires AWS credentials)
# Set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY environment variables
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
- [@anyai/aws-bedrock-capabilities](../aws-bedrock-capabilities) - AWS Bedrock capabilities metadata
