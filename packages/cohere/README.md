# @anyai/cohere

Cohere provider for the AnyAI platform. Provides integration with Cohere's enterprise AI platform, including Command R+/A chat models, Embed v4 embeddings with Matryoshka support, and Rerank 3.5 for optimized RAG workflows.

## Features

- ✅ **Command A**: Advanced model with 256K context window, RAG-optimized
- ✅ **Command R+**: Enhanced model for complex reasoning tasks
- ✅ **Command R**: Balanced model for cost-effective general tasks
- ✅ **Function Calling**: Native tool use support
- ✅ **Embed v4**: Best-in-class embeddings with Matryoshka support (256-1536 dimensions)
- ✅ **Rerank 3.5**: State-of-the-art document reranking for search and RAG
- ✅ **Streaming**: Real-time response streaming
- ✅ **RAG Optimization**: Citation support and grounding features
- ✅ **Multilingual**: Support for 100+ languages
- ✅ **Token Counting**: Approximate token counting utility

## Installation

```bash
pnpm add @anyai/cohere @anyai/core
```

## Basic Usage

```typescript
import { CohereProvider } from '@anyai/cohere';

// Initialize provider
const provider = new CohereProvider();

// Configure with API key
provider.configure({
  apiKey: process.env.COHERE_API_KEY,
  model: 'command-a-03-2025',
  maxTokens: 2000,
  temperature: 0.7,
});

// Send a message
const response = await provider.sendMessage({
  messages: [
    { role: 'system', content: 'You are a helpful assistant.' },
    { role: 'user', content: 'Explain retrieval-augmented generation in simple terms.' },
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
  // [{ id: '...', name: 'get_weather', input: { location: 'Paris, France', units: 'celsius' } }]
}
```

### Streaming

```typescript
for await (const chunk of provider.sendMessageStream({
  messages: [{ role: 'user', content: 'Write a comprehensive essay about quantum computing.' }],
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

### Embeddings with Matryoshka Support

Cohere's Embed v4 supports Matryoshka embeddings, allowing you to use different embedding dimensions (256, 512, 1024, 1536) from the same model for flexibility and efficiency.

```typescript
// Single text with default settings
const result = await provider.createEmbeddings('Hello world');
console.log(result.embeddings[0]); // [0.123, -0.456, ...]
console.log(result.usage.totalTokens); // Tokens used

// Multiple texts with custom configuration
const result = await provider.createEmbeddings(
  ['First document', 'Second document', 'Third document'],
  {
    model: 'embed-english-v4.0', // or 'embed-multilingual-v4.0' for 100+ languages
    inputType: 'search_document', // 'search_query', 'classification', 'clustering'
    embeddingTypes: ['float'], // 'int8', 'uint8', 'binary', 'ubinary'
    truncate: 'END', // 'NONE', 'START'
  }
);

console.log(result.embeddings.length); // 3
console.log(result.embeddings[0].length); // 1024 (default dimension)
```

#### Embedding Input Types

- **search_document**: Use for indexing documents in a search system
- **search_query**: Use for user search queries
- **classification**: Use for classification tasks
- **clustering**: Use for clustering/grouping similar texts

#### Embedding Types

- **float**: Standard floating-point embeddings (highest precision)
- **int8**: 8-bit integer embeddings (4x compression)
- **uint8**: Unsigned 8-bit integer embeddings
- **binary**: Binary embeddings (32x compression)
- **ubinary**: Unsigned binary embeddings

### Document Reranking

Rerank 3.5 improves search relevance by reordering results based on semantic similarity to the query.

```typescript
const query = 'What are the health benefits of green tea?';
const documents = [
  'Green tea contains antioxidants that may help prevent cell damage.',
  'Coffee is a popular morning beverage around the world.',
  'Regular consumption of green tea may support heart health.',
  'Tea ceremonies are an important cultural tradition in Japan.',
  'Studies suggest green tea can boost metabolism and aid weight loss.',
];

const result = await provider.rerank(query, documents, {
  model: 'rerank-v3.5',
  topN: 3, // Return top 3 most relevant documents
  returnDocuments: true, // Include document text in results
});

console.log('Reranked results:');
result.results.forEach((item) => {
  console.log(`Relevance: ${item.relevanceScore.toFixed(3)} | ${item.document}`);
});
// Output (sorted by relevance):
// Relevance: 0.987 | Green tea contains antioxidants...
// Relevance: 0.945 | Regular consumption of green tea...
// Relevance: 0.892 | Studies suggest green tea can boost...
```

### RAG (Retrieval-Augmented Generation)

Combine embeddings and reranking for powerful RAG workflows:

```typescript
// 1. Create embeddings for your documents
const documents = ['Document 1 content...', 'Document 2 content...', 'Document 3 content...'];

const embeddingResult = await provider.createEmbeddings(documents, {
  inputType: 'search_document',
});

// Store embeddings in your vector database...

// 2. When user asks a question, create query embedding
const query = 'User question here';
const queryEmbedding = await provider.createEmbeddings(query, {
  inputType: 'search_query',
});

// 3. Retrieve top candidates from vector database (e.g., top 20)
// const candidates = await vectorDB.search(queryEmbedding, topK=20);

// 4. Rerank for best results
const reranked = await provider.rerank(query, candidates, {
  topN: 5,
});

// 5. Use reranked documents as context
const response = await provider.sendMessage({
  messages: [
    {
      role: 'system',
      content: `Answer based on the following context:\n\n${reranked.results
        .map((r) => r.document)
        .join('\n\n')}`,
    },
    { role: 'user', content: query },
  ],
});
```

### Token Counting

```typescript
const text = 'This is a sample text to count tokens for.';
const tokenCount = provider.countTokens(text);
console.log(`Estimated tokens: ${tokenCount}`);

// Note: Uses ~4 characters per token approximation
// Cohere API doesn't provide a native token counting endpoint
```

## Configuration Options

```typescript
interface CohereProviderConfig {
  apiKey: string; // Required: Cohere API key
  model?: string; // Default: 'command-a-03-2025'
  maxTokens?: number; // Maximum tokens to generate
  temperature?: number; // Range: 0.0-1.0, Default: 0.3
  topP?: number; // Range: 0.0-1.0, Nucleus sampling
  topK?: number; // Range: 0-500, Top-K sampling
  stopSequences?: string[]; // Custom stop sequences (max 5)
  baseURL?: string; // Custom API endpoint
  timeout?: number; // Request timeout in ms
}

interface CohereEmbeddingConfig {
  model?: string; // Default: 'embed-english-v4.0'
  inputType?: 'search_document' | 'search_query' | 'classification' | 'clustering';
  embeddingTypes?: Array<'float' | 'int8' | 'uint8' | 'binary' | 'ubinary'>;
  truncate?: 'NONE' | 'START' | 'END'; // How to truncate long texts
}

interface CohereRerankConfig {
  model?: string; // Default: 'rerank-v3.5'
  topN?: number; // Number of documents to return
  returnDocuments?: boolean; // Include document text in response
}
```

## Available Models

### Chat Models

- **command-a-03-2025**: Advanced model with 256K context, RAG-optimized
  - Context: 256,000 tokens
  - Output: 4,096 tokens
  - Pricing: $2.50 input / $10.00 output per 1M tokens
  - Best for: RAG, complex search, enterprise applications

- **command-r-plus**: Enhanced model for complex reasoning
  - Context: 128,000 tokens
  - Output: 4,096 tokens
  - Pricing: $2.50 input / $10.00 output per 1M tokens
  - Best for: Advanced reasoning, multi-step workflows

- **command-r**: Balanced model for general tasks
  - Context: 128,000 tokens
  - Output: 4,096 tokens
  - Pricing: $0.15 input / $0.60 output per 1M tokens
  - Best for: General-purpose chat, cost-effective solutions

### Embedding Models

- **embed-english-v4.0**: Best-in-class English embeddings
  - Dimensions: 1024 (Matryoshka: 256/512/1024/1536)
  - Pricing: $0.10 per 1M tokens
  - Best for: English semantic search, document similarity

- **embed-multilingual-v4.0**: Multilingual embeddings for 100+ languages
  - Dimensions: 1024 (Matryoshka: 256/512/1024/1536)
  - Pricing: $0.10 per 1M tokens
  - Best for: Cross-lingual search, multilingual applications

### Reranking Model

- **rerank-v3.5**: State-of-the-art reranking
  - Max documents: 1000
  - Pricing: $2.00 per 1M tokens
  - Best for: Search result reranking, RAG optimization

## API Reference

### Methods

#### `configure(config: CohereProviderConfig): void`

Configure the provider with API credentials and settings.

```typescript
provider.configure({
  apiKey: process.env.COHERE_API_KEY,
  model: 'command-a-03-2025',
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

List available models with their capabilities.

```typescript
const models = await provider.listModels();
// Returns: [{ id: 'command-a-03-2025', name: 'Command A', ... }]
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

#### `countTokens(text: string, model?: string): number`

Estimate token count for text (approximate, ~4 characters per token).

```typescript
const tokens = provider.countTokens('Hello world');
```

#### `createEmbeddings(text: string | string[], config?: CohereEmbeddingConfig): Promise<{ embeddings: number[][], usage: { totalTokens: number } }>`

Create embeddings for text or array of texts using Embed v4.

```typescript
const result = await provider.createEmbeddings(['text1', 'text2'], {
  model: 'embed-english-v4.0',
  inputType: 'search_document',
});
```

#### `rerank(query: string, documents: string[], config?: CohereRerankConfig): Promise<{ results: Array<{ index: number, relevanceScore: number, document?: string }>, usage: { totalTokens: number } }>`

Rerank documents based on relevance to query using Rerank 3.5.

```typescript
const result = await provider.rerank('query', ['doc1', 'doc2', 'doc3'], {
  topN: 3,
  returnDocuments: true,
});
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

### RAG Workflows

1. **Use Command A for RAG**: Optimized for retrieval-augmented generation with 256K context
2. **Rerank before generation**: Use Rerank 3.5 to filter top candidates before feeding to LLM
3. **Choose appropriate input types**: Use `search_document` for indexing, `search_query` for queries
4. **Batch embeddings**: Create embeddings for multiple texts at once for efficiency

### Cost Optimization

1. **Use Command R for general tasks**: 10x cheaper than Command A/R+ for similar quality
2. **Leverage Matryoshka embeddings**: Use lower dimensions (256/512) when appropriate
3. **Batch processing**: Process multiple texts in a single API call
4. **Rerank smart**: Use `topN` to limit reranking to only the documents you need

### Multilingual Support

1. **Use embed-multilingual-v4.0**: Supports 100+ languages with strong cross-lingual performance
2. **Rerank 3.5 is multilingual**: Works across all supported languages
3. **Command models support 100+ languages**: No special configuration needed

## Testing

```bash
# Run tests (requires COHERE_API_KEY environment variable)
pnpm test

# Run tests in watch mode
pnpm test:watch

# Check code coverage
pnpm test:coverage
```

## Environment Variables

```bash
# Required for API access
COHERE_API_KEY=your-api-key-here

# Optional: Custom API endpoint
COHERE_BASE_URL=https://api.cohere.ai
```

## License

MIT

## Related Packages

- [@anyai/core](../core) - Core interfaces and types
- [@anyai/cohere-capabilities](../cohere-capabilities) - Cohere capabilities metadata

## Resources

- [Cohere Documentation](https://docs.cohere.com)
- [Cohere API Reference](https://docs.cohere.com/reference)
- [Command Models](https://docs.cohere.com/docs/models)
- [Embed v4](https://docs.cohere.com/docs/embed-v4)
- [Rerank 3.5](https://docs.cohere.com/docs/rerank-3-5)
- [RAG Best Practices](https://docs.cohere.com/docs/retrieval-augmented-generation-rag)
