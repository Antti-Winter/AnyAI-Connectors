# @anyai/embeddings

Unified embeddings provider for AnyAI - supports OpenAI, Cohere, Gemini, and AWS Bedrock embedding models through a consistent interface.

## Features

- **Multi-provider support**: OpenAI, Cohere, Gemini, and AWS Bedrock in one package
- **Unified interface**: Consistent `IEmbeddingsProvider` API across all providers
- **Batch embeddings**: Process multiple texts in a single request
- **Dimension reduction**: Reduce embedding dimensions for storage efficiency (provider-dependent)
- **Cosine similarity**: Built-in vector similarity calculation on every provider
- **Health checks**: Verify API connectivity before processing
- **Model listing**: Discover available models and their capabilities
- **Custom base URLs**: Support for proxies and self-hosted endpoints
- **Configurable timeouts**: Per-provider request timeout settings
- **AWS Signature V4**: Native AWS authentication for Bedrock (no SDK dependency)

## Installation

```bash
pnpm add @anyai/embeddings
# or
npm install @anyai/embeddings
```

## Quick Start

```typescript
import { OpenAIEmbeddingsProvider } from '@anyai/embeddings';

const provider = new OpenAIEmbeddingsProvider();

provider.configure({
  apiKey: process.env.OPENAI_API_KEY!,
});

// Create embeddings for a single text
const result = await provider.createEmbeddings({
  input: 'The quick brown fox jumps over the lazy dog',
});

console.log('Dimensions: ' + result.embeddings[0]!.dimensions);
console.log('Tokens used: ' + result.usage.totalTokens);
```

## Supported Providers

### OpenAI

| Model                  | Dimensions | Max Tokens | Dimension Reduction |
| ---------------------- | ---------- | ---------- | ------------------- |
| text-embedding-3-small | 1536       | 8191       | Yes                 |
| text-embedding-3-large | 3072       | 8191       | Yes                 |
| text-embedding-ada-002 | 1536       | 8191       | No                  |

### Cohere

| Model                   | Dimensions | Max Tokens | Dimension Reduction |
| ----------------------- | ---------- | ---------- | ------------------- |
| embed-english-v4.0      | 1024       | 512        | No                  |
| embed-multilingual-v3.0 | 1024       | 512        | No                  |
| embed-english-v3.0      | 1024       | 512        | No                  |

### Gemini

| Model              | Dimensions | Max Tokens | Dimension Reduction |
| ------------------ | ---------- | ---------- | ------------------- |
| text-embedding-004 | 768        | 2048       | Yes                 |
| embedding-001      | 768        | 2048       | No                  |

### AWS Bedrock

| Model                        | Dimensions | Max Tokens | Dimension Reduction |
| ---------------------------- | ---------- | ---------- | ------------------- |
| amazon.titan-embed-text-v2:0 | 1024       | 8192       | Yes                 |
| amazon.titan-embed-text-v1   | 1536       | 8192       | No                  |

## API Reference

### `configure(config: EmbeddingsProviderConfig): void`

Configure the provider with credentials and options.

**Config options (OpenAI / Cohere / Gemini):**

- `apiKey` (required): API key for the provider
- `model` (optional): Default model to use
- `baseURL` (optional): Custom API base URL
- `timeout` (optional): Request timeout in milliseconds (default: 30000)

**Config options (Bedrock):**

- `credentials.accessKeyId` (required): AWS access key ID
- `credentials.secretAccessKey` (required): AWS secret access key
- `region` (optional): AWS region (default: `'us-east-1'`)
- `model` (optional): Default model to use
- `timeout` (optional): Request timeout in milliseconds (default: 30000)

### `validateConfig(config: EmbeddingsProviderConfig): boolean`

Validate whether a configuration object is valid.

**Returns:**

- `true` if the configuration contains all required fields

### `createEmbeddings(request: EmbeddingsRequest): Promise<EmbeddingsResponse>`

Create embeddings for one or more texts.

**Request:**

- `input` (required): Single string or array of strings to embed
- `model` (optional): Model to use (overrides configured default)
- `dimensions` (optional): Output dimensions (only supported by some models)
- `encodingFormat` (optional): Encoding format (OpenAI only, e.g., `'float'`)
- `inputType` (optional): Input type (Cohere only, e.g., `'search_document'`, `'search_query'`)

**Response:**

- `embeddings`: Array of embedding objects, each with `index`, `embedding` (number[]), and `dimensions`
- `model`: Model used for the embeddings
- `usage.totalTokens`: Total tokens consumed

### `listModels(): Promise<EmbeddingModelInfo[]>`

List available embedding models.

**Returns:**

- Array of model info objects with `id`, `name`, `description`, `dimensions`, `maxInputTokens`, and `supportsDimensionReduction`

### `cosineSimilarity(a: number[], b: number[]): number`

Calculate cosine similarity between two embedding vectors.

**Parameters:**

- `a` (required): First embedding vector
- `b` (required): Second embedding vector

**Returns:**

- Cosine similarity score between -1 and 1

**Throws:**

- `AIProviderError` if vectors have different dimensions

### `healthCheck(): Promise<boolean>`

Check if the provider is configured and the API is accessible.

**Returns:**

- `true` if the provider is healthy and responsive

## Advanced Usage

### Batch Embeddings

```typescript
import { OpenAIEmbeddingsProvider } from '@anyai/embeddings';

const provider = new OpenAIEmbeddingsProvider();
provider.configure({ apiKey: process.env.OPENAI_API_KEY! });

const result = await provider.createEmbeddings({
  input: ['Hello world', 'How are you?', 'Machine learning is fascinating'],
});

console.log('Embeddings count: ' + result.embeddings.length); // 3
for (const embedding of result.embeddings) {
  console.log('Index ' + embedding.index + ': ' + embedding.dimensions + ' dimensions');
}
```

### Semantic Similarity Search

```typescript
import { OpenAIEmbeddingsProvider } from '@anyai/embeddings';

const provider = new OpenAIEmbeddingsProvider();
provider.configure({ apiKey: process.env.OPENAI_API_KEY! });

const queryResult = await provider.createEmbeddings({
  input: 'What is artificial intelligence?',
});
const query = queryResult.embeddings[0]!.embedding;

const documentsResult = await provider.createEmbeddings({
  input: [
    'AI is the simulation of human intelligence by machines.',
    'The weather today is sunny and warm.',
    'Deep learning is a subset of machine learning.',
  ],
});

for (const doc of documentsResult.embeddings) {
  const similarity = provider.cosineSimilarity(query, doc.embedding);
  console.log('Document ' + doc.index + ' similarity: ' + similarity.toFixed(4));
}
```

### Dimension Reduction

```typescript
import { OpenAIEmbeddingsProvider } from '@anyai/embeddings';

const provider = new OpenAIEmbeddingsProvider();
provider.configure({ apiKey: process.env.OPENAI_API_KEY! });

// Reduce dimensions for more efficient storage
const result = await provider.createEmbeddings({
  input: 'Hello world',
  model: 'text-embedding-3-small',
  dimensions: 256, // Reduced from default 1536
});

console.log('Dimensions: ' + result.embeddings[0]!.dimensions); // 256
```

### Using Cohere with Input Types

```typescript
import { CohereEmbeddingsProvider } from '@anyai/embeddings';

const provider = new CohereEmbeddingsProvider();
provider.configure({ apiKey: process.env.COHERE_API_KEY! });

// Embed documents for indexing
const docs = await provider.createEmbeddings({
  input: ['Document text here'],
  inputType: 'search_document',
});

// Embed queries for searching
const query = await provider.createEmbeddings({
  input: 'search query here',
  inputType: 'search_query',
});
```

### Using Gemini

```typescript
import { GeminiEmbeddingsProvider } from '@anyai/embeddings';

const provider = new GeminiEmbeddingsProvider();
provider.configure({ apiKey: process.env.GOOGLE_API_KEY! });

const result = await provider.createEmbeddings({
  input: ['Hello world', 'Batch support included'],
  model: 'text-embedding-004',
  dimensions: 256,
});

console.log('Model: ' + result.model);
console.log('Embeddings: ' + result.embeddings.length);
```

### Using AWS Bedrock

```typescript
import { BedrockEmbeddingsProvider } from '@anyai/embeddings';

const provider = new BedrockEmbeddingsProvider();
provider.configure({
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
  region: 'us-east-1',
});

const result = await provider.createEmbeddings({
  input: 'Embed this text with Titan',
  model: 'amazon.titan-embed-text-v2:0',
  dimensions: 512,
});

console.log('Dimensions: ' + result.embeddings[0]!.dimensions);
```

## Error Handling

All methods throw `AIProviderError` on failure:

```typescript
import { OpenAIEmbeddingsProvider } from '@anyai/embeddings';
import { AIProviderError } from '@anyai/core';

const provider = new OpenAIEmbeddingsProvider();
provider.configure({ apiKey: 'invalid-key' });

try {
  await provider.createEmbeddings({ input: 'test' });
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Provider: ' + error.provider);
    console.error('Code: ' + error.code);
    console.error('Message: ' + error.message);
    console.error('HTTP Status: ' + error.statusCode);
  }
}
```

Common error codes:

- `INVALID_CONFIG` - Missing or invalid configuration
- `NOT_CONFIGURED` - Provider not configured (call `configure()` first)
- `API_ERROR` - API returned an error response
- `NETWORK_ERROR` - Network connectivity issue
- `INVALID_INPUT` - Invalid input (e.g., mismatched vector dimensions)

## License

MIT

## Links

- [OpenAI Embeddings API](https://platform.openai.com/docs/guides/embeddings)
- [Cohere Embed API](https://docs.cohere.com/reference/embed)
- [Gemini Embeddings](https://ai.google.dev/gemini-api/docs/embeddings)
- [AWS Bedrock Titan Embeddings](https://docs.aws.amazon.com/bedrock/latest/userguide/titan-embedding-models.html)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/core` - Core interfaces and types
- `@anyai/openai` - OpenAI LLM provider
- `@anyai/cohere` - Cohere LLM provider
- `@anyai/gemini` - Gemini LLM provider
- `@anyai/aws-bedrock` - AWS Bedrock LLM provider
