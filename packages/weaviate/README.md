# @anyai/weaviate

> Weaviate Provider for AnyAI - Open-source vector database with GraphQL API and hybrid search

## Features

- ✅ **Open Source** - BSD-3-Clause license, no vendor lock-in
- ✅ **Hybrid Search** - Semantic vector + keyword BM25 search
- ✅ **GraphQL API** - Flexible, precise data retrieval
- ✅ **gRPC API** - High-performance operations (v3 client)
- ✅ **Self-Hosted** - Deploy on your own infrastructure (FREE)
- ✅ **Managed Cloud** - Serverless and enterprise options
- ✅ **Multi-Vectors** - Multiple embeddings per object
- ✅ **Metadata Filtering** - Advanced filtering with boolean operators
- ✅ **Multi-Tenancy** - Data isolation for SaaS applications
- ✅ **Replication** - High availability and fault tolerance

## Installation

```bash
pnpm add @anyai/weaviate
# or
npm install @anyai/weaviate
```

## Quick Start

```typescript
import { WeaviateProvider } from '@anyai/weaviate';

// Local instance (no API key needed)
const weaviate = new WeaviateProvider();
weaviate.configure({
  baseURL: 'http://localhost:8080',
});

// Weaviate Cloud (with API key)
const weaviateCloud = new WeaviateProvider();
weaviateCloud.configure({
  baseURL: 'your-cluster.weaviate.network',
  apiKey: process.env.WEAVIATE_API_KEY,
});

// Create a collection
await weaviate.createIndex({
  name: 'Articles',
  dimensions: 1536,
  metric: 'cosine',
});

// Upsert documents
await weaviate.upsertDocuments('Articles', [
  {
    id: '1',
    text: 'Weaviate is an open-source vector database',
    embedding: [...], // 1536-dimensional vector
    metadata: { category: 'tech', author: 'Alice' },
  },
]);

// Semantic search
const results = await weaviate.search({
  query: 'What is Weaviate?',
  indexName: 'Articles',
  topK: 5,
  includeMetadata: true,
});

// Hybrid search (semantic + keyword)
const hybridResults = await weaviate.search({
  query: 'open source vector database',
  indexName: 'Articles',
  topK: 5,
  hybridSearch: true,
  filters: { alpha: 0.7 }, // 0.7 = 70% semantic, 30% keyword
});
```

## Configuration

| Option     | Type                | Required | Description                                              |
| ---------- | ------------------- | -------- | -------------------------------------------------------- |
| `baseURL`  | string              | Yes      | Weaviate instance URL (e.g., `http://localhost:8080`)    |
| `apiKey`   | string              | No       | API key for cloud instances (not needed for self-hosted) |
| `scheme`   | `'http' \| 'https'` | No       | Connection scheme (default: auto-detected)               |
| `grpcPort` | number              | No       | gRPC port (default: 50051)                               |

## Deployment Options

### 1. Self-Hosted (FREE)

```bash
docker run -p 8080:8080 -p 50051:50051 semitechnologies/weaviate:latest
```

### 2. Weaviate Cloud Serverless

- **Pricing**: $0.095 per million vector dimensions
- **Minimum**: $25/month
- **Free Trial**: 14-day sandbox

### 3. Enterprise Cloud

- **Pricing**: Custom (starts ~$10,000/year)
- **Features**: 99.95% SLA, premium support, dedicated resources

## Hybrid Search

Weaviate's unique hybrid search combines semantic and keyword matching:

```typescript
// Pure keyword search (BM25)
await weaviate.search({
  query: 'exact keyword match',
  hybridSearch: true,
  filters: { alpha: 0 }, // 0 = 100% keyword
});

// Balanced hybrid
await weaviate.search({
  query: 'semantic with keywords',
  hybridSearch: true,
  filters: { alpha: 0.5 }, // 50/50 mix
});

// Pure vector search
await weaviate.search({
  query: 'semantic similarity',
  hybridSearch: true,
  filters: { alpha: 1 }, // 1 = 100% semantic
});
```

## Distance Metrics

- **cosine** - Best for normalized embeddings (default)
- **euclidean** (l2-squared) - Absolute distance
- **dotproduct** (dot) - Inner product similarity

## Testing

```bash
# Run tests (19 pass without credentials)
pnpm test

# With Weaviate instance
export WEAVIATE_HOST=http://localhost:8080
pnpm test # All 39 tests pass
```

## API Reference

See TypeScript types in `src/WeaviateProvider.ts` for full API documentation.

## Links

- [Weaviate Documentation](https://weaviate.io/developers/weaviate)
- [TypeScript Client v3](https://weaviate.io/developers/weaviate/client-libraries/typescript)
- [GitHub](https://github.com/weaviate/weaviate)

## License

MIT
