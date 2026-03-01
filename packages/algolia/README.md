# @anyai/algolia

Algolia AI Search provider for AnyAI - NeuralSearch with hybrid vector + keyword search in <1ms latency.

## Features

- **NeuralSearch**: Hybrid vector + keyword search in single API
- **Neural Hashing**: 10x compression without GPU (proprietary technology)
- **Instant Search**: <1ms query latency for real-time search
- **Typo Tolerance**: Legendary typo tolerance across all languages
- **Faceting**: Advanced faceting and filtering
- **Multilingual**: 45+ languages with single index
- **Personalization**: Real-time user behavior personalization
- **Geo-Search**: Location-based search with radius filtering
- **AI Re-ranking**: Dynamic AI-powered re-ranking
- **Scalability**: Auto-scaling to billions of records

## Installation

```bash
npm install @anyai/algolia @anyai/core
# or
pnpm add @anyai/algolia @anyai/core
# or
yarn add @anyai/algolia @anyai/core
```

## Quick Start

```typescript
import { AlgoliaProvider } from '@anyai/algolia';

// Initialize provider
const provider = new AlgoliaProvider();

// Configure with Application ID and API Key
provider.configure({
  baseURL: 'https://YOUR-APP-ID.algolia.net', // or just 'YOUR-APP-ID'
  apiKey: 'your-admin-api-key',
});

// Create an index
await provider.createIndex({
  name: 'products',
});

// Upsert documents
await provider.upsertDocuments('products', [
  {
    id: '1',
    text: 'Apple MacBook Pro 16-inch',
    metadata: {
      category: 'laptops',
      price: 2499,
      brand: 'Apple',
    },
  },
  {
    id: '2',
    text: 'Dell XPS 15',
    metadata: {
      category: 'laptops',
      price: 1799,
      brand: 'Dell',
    },
  },
]);

// Keyword search
const results = await provider.search({
  indexName: 'products',
  query: 'macbook',
  topK: 10,
});

// Hybrid search (NeuralSearch) - requires Grow Plus or Elevate plan
const semanticResults = await provider.search({
  indexName: 'products',
  query: 'best laptop for developers',
  hybridSearch: true,
  topK: 10,
});

// Search with filters
const filteredResults = await provider.search({
  indexName: 'products',
  query: 'laptop',
  filters: {
    category: 'laptops',
    price: { $gte: 1000, $lte: 2000 },
  },
  topK: 10,
});
```

## Configuration Options

| Option         | Type     | Required | Description                                                              |
| -------------- | -------- | -------- | ------------------------------------------------------------------------ |
| `baseURL`      | `string` | Yes      | Algolia Application ID or full URL (`https://APP-ID.algolia.net`)        |
| `apiKey`       | `string` | Yes      | API Key (Admin Key for write operations, Search Key for read operations) |
| `adminApiKey`  | `string` | No       | Separate Admin API Key for write operations                              |
| `searchApiKey` | `string` | No       | Separate Search API Key for read operations                              |

## Plans and Pricing

### Build (Free)

- 10,000 searches/month
- 1 million records
- Free forever
- All core features

### Grow (Pay-as-you-go)

- $0.50 per 1K searches (after 10K free)
- $0.40 per 1K records/month (after 100K free)
- Personalization
- Geo-search

### Grow Plus

- All Grow features
- **NeuralSearch** (hybrid vector + keyword)
- AI-powered re-ranking
- Advanced analytics
- Pricing on request

### Elevate

- All Grow Plus features
- Neural hashing (10x compression)
- Smart Groups
- AI Collections
- Enterprise SLA (99.99%)
- Annual commitment

## Advanced Usage

### Faceted Search

```typescript
const results = await provider.search({
  indexName: 'products',
  query: 'laptop',
  filters: {
    facets: ['category', 'brand'],
  },
  topK: 10,
});
```

### Geo-Search

```typescript
const results = await provider.search({
  indexName: 'restaurants',
  query: 'pizza',
  filters: {
    aroundLatLng: '48.8588443,2.2943506', // Paris coordinates
    aroundRadius: 5000, // 5km radius
  },
  topK: 10,
});
```

### Personalization

```typescript
const results = await provider.search({
  indexName: 'products',
  query: 'laptop',
  filters: {
    userToken: 'user-123', // User identifier for personalization
  },
  topK: 10,
});
```

## Testing

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Run ESLint
pnpm lint
```

**Note**: Most tests require valid Algolia credentials (Application ID and API Key). Without credentials, only configuration and validation tests will run.

## License

MIT
