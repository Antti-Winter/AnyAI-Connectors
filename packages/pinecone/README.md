# @anyai/pinecone

Pinecone provider for AnyAI - Managed vector database for RAG and semantic search applications.

## Installation

```bash
npm install @anyai/pinecone
# or
pnpm add @anyai/pinecone
# or
yarn add @anyai/pinecone
```

## Features

- **Serverless Architecture**: Auto-scaling serverless indexes that scale independently
- **Pod-Based Indexes**: Dedicated resources with predictable performance
- **Hybrid Search**: Combine semantic vector search with keyword BM25 search
- **Metadata Filtering**: Advanced filtering with complex boolean logic
- **Namespaces**: Logical partitions for multi-tenancy and data isolation
- **Reranking**: Boost relevance with cross-encoder models
- **Multi-Cloud Support**: Deploy on AWS, Azure, or Google Cloud Platform
- **Real-Time Indexing**: Sub-100ms latency from upsert to query
- **Backups and Restores**: Point-in-time backups with cross-region restore

## Supported Index Types

1. **Serverless Index** ($50/mo minimum) - Auto-scaling, pay-per-use
   - Storage: $0.33/GB/month
   - Read units: $16/million
   - Write units: $4/million

2. **Serverless Enterprise** ($500/mo minimum) - 99.95% SLA, pro support
   - Storage: $0.33/GB/month
   - Read units: $24/million
   - Write units: $6/million

3. **Pod Index (p1.x1)** (~$70/mo) - Performance-optimized with dedicated resources

4. **Pod Index (s1.x1)** (~$70/mo) - Storage-optimized for cost-effective large datasets

## Quick Start

```typescript
import { PineconeProvider } from '@anyai/pinecone';

// Configure the provider
const provider = new PineconeProvider();
provider.configure({
  apiKey: 'your-pinecone-api-key',
  indexName: 'my-index', // Optional default index
});

// Create an index
await provider.createIndex({
  name: 'my-index',
  dimensions: 1536, // Match your embedding model
  metric: 'cosine', // or 'euclidean', 'dotproduct'
  metadata: {
    cloud: 'aws', // or 'gcp', 'azure'
    region: 'us-east-1',
    type: 'serverless', // or 'pod'
  },
});

// Upsert documents with embeddings
await provider.upsertDocuments('my-index', [
  {
    id: 'doc1',
    text: 'This is my first document',
    embedding: [0.1, 0.2, 0.3, ...], // 1536-dimensional vector
    metadata: {
      category: 'example',
      author: 'John Doe',
    },
  },
  {
    id: 'doc2',
    text: 'This is my second document',
    embedding: [0.2, 0.3, 0.4, ...],
    metadata: {
      category: 'example',
      author: 'Jane Smith',
    },
  },
]);

// Search for similar vectors
const results = await provider.search({
  query: 'search query',
  indexName: 'my-index',
  topK: 10,
  includeMetadata: true,
  filters: {
    category: 'example',
  },
});

console.log(results);
// [
//   {
//     id: 'doc1',
//     score: 0.95,
//     text: 'This is my first document',
//     metadata: { category: 'example', author: 'John Doe' }
//   },
//   ...
// ]
```

## Advanced Usage

### Hybrid Search

Combine semantic search with keyword search:

```typescript
const results = await provider.search({
  query: 'machine learning algorithms',
  indexName: 'my-index',
  topK: 10,
  hybridSearch: true, // Enable hybrid search
  includeMetadata: true,
});
```

### Metadata Filtering

Use advanced filters with operators:

```typescript
const results = await provider.search({
  query: 'search query',
  indexName: 'my-index',
  topK: 10,
  filters: {
    category: { $eq: 'tech' },
    score: { $gte: 0.8 },
    tags: { $in: ['ai', 'ml', 'nlp'] },
  },
});
```

### Namespace Support

Use namespaces for multi-tenancy:

```typescript
// Configure with namespace
provider.configure({
  apiKey: 'your-api-key',
  indexName: 'my-index',
  namespace: 'tenant-123', // Logical partition
});

// All operations will use this namespace
await provider.upsertDocuments('my-index', documents);
const results = await provider.search(request);
```

### Delete Index

```typescript
const success = await provider.deleteIndex('my-index');
console.log(success); // true
```

## Configuration Options

```typescript
interface PineconeConfig {
  apiKey: string; // Required: Pinecone API key
  indexName?: string; // Optional: Default index name
  dimensions?: number; // Optional: Default vector dimensions (1536)
  namespace?: string; // Optional: Namespace for multi-tenancy
}
```

## Supported Document Types

The provider accepts documents with the following structure:

```typescript
interface Document {
  id: string; // Unique document ID
  text: string; // Document text content
  embedding?: number[]; // Optional: Pre-computed embedding vector
  metadata?: Record<string, unknown>; // Optional: Document metadata
}
```

## Similarity Metrics

- **cosine**: Measures angle between vectors (default, normalized)
- **euclidean**: Measures distance between vectors
- **dotproduct**: Measures inner product of vectors

## Cloud Providers and Regions

### AWS Regions

- us-east-1 (North Virginia)
- us-west-2 (Oregon)
- eu-west-1 (Ireland)
- ap-southeast-1 (Singapore)

### Azure Regions

- eastus (East US)
- westeurope (West Europe)

### GCP Regions

- us-central1 (Iowa)
- europe-west1 (Belgium)

## Authentication

Get your API key from the [Pinecone Console](https://console.pinecone.io/):

1. Sign up for a Pinecone account
2. Create a new project or select existing
3. Copy your API key from the API Keys section
4. Use it in your configuration

## Pricing

### Starter (Free)

- Up to 2GB storage
- 2M write units/month
- 1M read units/month
- AWS us-east-1 only

### Standard ($50/month minimum)

- $0.33/GB/month storage
- $16/million read units
- $4/million write units
- All cloud regions
- 3-week trial with $300 credit

### Enterprise ($500/month minimum)

- $0.33/GB/month storage
- $24/million read units
- $6/million write units
- 99.95% uptime SLA
- Pro support included

### Pod-Based

- Fixed hourly cost per pod
- ~$70/month per pod (p1.x1 or s1.x1)
- Predictable pricing regardless of usage

## Testing

Run tests:

```bash
pnpm test
```

Run tests with coverage:

```bash
pnpm test:coverage
```

**Note**: Some tests require a valid Pinecone API key set in `PINECONE_API_KEY` environment variable.

## Type Definitions

This package is written in TypeScript and includes full type definitions. All interfaces are exported for your convenience.

## License

MIT

## Links

- [Pinecone Website](https://www.pinecone.io)
- [Pinecone Documentation](https://docs.pinecone.io)
- [Pinecone API Reference](https://docs.pinecone.io/reference/api/introduction)
- [Pinecone Pricing](https://www.pinecone.io/pricing/)
- [AnyAI Core](https://github.com/anyai/core)

## Support

For issues and questions:

- GitHub Issues: [AnyAI Issues](https://github.com/anyai/anyai/issues)
- Pinecone Support: [Pinecone Support Portal](https://support.pinecone.io)
