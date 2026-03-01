# @anyai/pinecone-capabilities

Capabilities metadata for Pinecone vector database provider - Machine-readable provider information for AI-to-AI communication.

## Installation

```bash
npm install @anyai/pinecone-capabilities
# or
pnpm add @anyai/pinecone-capabilities
# or
yarn add @anyai/pinecone-capabilities
```

## Features

- **JSON-based metadata**: All provider capabilities in structured JSON format
- **AI-readable descriptions**: Formatted descriptions for AI consumption
- **Cost estimation**: Calculate costs based on usage patterns
- **Model recommendations**: Get optimal index type based on requirements
- **Internationalization**: Support for English, Finnish, and Swedish
- **Auto-registration**: Automatically registers with AnyAI capabilities registry
- **Feature comparison**: Compare Pinecone with other semantic search providers

## Quick Start

```typescript
import { PineconeCapabilities } from '@anyai/pinecone-capabilities';

// Create capabilities instance
const capabilities = new PineconeCapabilities();

// Get AI-readable description
const description = capabilities.getAIReadableDescription('en');
console.log(description);
// Provider: Pinecone
// Version: 1.0.0 (API: 2025-04)
//
// Key Features:
//   - Serverless auto-scaling indexes
//   - Pod-based dedicated indexes
//   - Hybrid search (semantic + keyword)
//   - Advanced metadata filtering
//   ...

// Check if a feature is supported
if (capabilities.hasFeature('hybridSearch')) {
  console.log('Pinecone supports hybrid search!');
}

// Get specific model information
const serverless = capabilities.getModel('serverless');
console.log(serverless);
// {
//   id: 'serverless',
//   name: 'Serverless Index',
//   description: '...',
//   pricing: { ... }
// }
```

## Cost Estimation

Estimate costs based on usage:

```typescript
import { PineconeCapabilities } from '@anyai/pinecone-capabilities';

const capabilities = new PineconeCapabilities();

// Estimate serverless costs
// Storage: 10GB, Read: 5M units, Write: 2M units
const cost = capabilities.estimateCost('serverless', 10, 5, 2);
console.log(`Estimated monthly cost: $${cost.toFixed(2)}`);
// Estimated monthly cost: $91.30

// Estimate pod-based costs
const podCost = capabilities.estimateCost('pod-p1-x1');
console.log(`Pod monthly cost: $${podCost}`);
// Pod monthly cost: $70
```

## Model Recommendations

Get recommended index type based on requirements:

```typescript
// Recommend for cost optimization
const costOptimized = capabilities.getRecommendedModel({
  prioritizeCost: true,
  expectedVectorCount: 500000,
  expectedQueriesPerSecond: 5,
});
console.log(costOptimized); // 'serverless'

// Recommend for latency optimization
const latencyOptimized = capabilities.getRecommendedModel({
  prioritizeLatency: true,
});
console.log(latencyOptimized); // 'pod-p1-x1'

// Recommend for large-scale storage
const largeScale = capabilities.getRecommendedModel({
  expectedVectorCount: 20000000,
  prioritizeCost: true,
});
console.log(largeScale); // 'pod-s1-x1'

// Recommend for specific requirements
const customReq = capabilities.getRecommendedModel({
  requiresServerless: true,
  requiresHybridSearch: true,
  prioritizeCost: false,
});
console.log(customReq); // 'serverless-enterprise'
```

## Feature Checking

Check for specific features:

```typescript
// Check individual features
console.log(capabilities.hasFeature('serverlessArchitecture')); // true
console.log(capabilities.hasFeature('hybridSearch')); // true
console.log(capabilities.hasFeature('metadataFiltering')); // true

// Get all features
const features = capabilities.getFeatures();
console.log(Object.keys(features));
// [
//   'serverlessArchitecture',
//   'podBasedIndexes',
//   'hybridSearch',
//   'metadataFiltering',
//   'namespaces',
//   'reranking',
//   'backupsAndRestores',
//   'vectorOperations',
//   'similarityMetrics',
//   'multiCloudSupport',
//   'realTimeIndexing',
//   'sdkSupport',
//   'securityAndCompliance',
//   'monitoringAndObservability'
// ]
```

## Internationalization

Get descriptions in multiple languages:

```typescript
// English (default)
const enDesc = capabilities.getAIReadableDescription('en');

// Finnish
const fiDesc = capabilities.getAIReadableDescription('fi');

// Swedish
const svDesc = capabilities.getAIReadableDescription('sv');

// Resolve specific i18n keys
const providerName = capabilities.resolveI18nKey('provider.name', 'fi');
console.log(providerName); // 'Pinecone'

const featureDesc = capabilities.resolveI18nKey('features.hybridSearch.description', 'fi');
// Returns Finnish description of hybrid search feature
```

## Provider Comparison

Compare Pinecone with other providers:

```typescript
import { PineconeCapabilities } from '@anyai/pinecone-capabilities';
import { WeaviateCapabilities } from '@anyai/weaviate-capabilities';

const pinecone = new PineconeCapabilities();
const weaviate = new WeaviateCapabilities();

const comparison = pinecone.compareTo(weaviate);
console.log(comparison);
// {
//   betterAt: ['feature1', 'feature2', ...],
//   worseAt: ['feature3', ...],
//   similar: ['feature4', 'feature5', ...]
// }
```

## Deprecation Checking

Check for deprecated models:

```typescript
const deprecationStatus = capabilities.checkDeprecationStatus();
console.log(deprecationStatus);
// {
//   hasDeprecated: false,
//   deprecatedModels: [],
//   warnings: []
// }
```

## Auto-Registration

The capabilities automatically register with the global registry on import:

```typescript
import { registry } from '@anyai/core';
import '@anyai/pinecone-capabilities'; // Auto-registers

// Retrieve from registry
const capabilities = registry.get('semanticsearch', 'Pinecone');
console.log(capabilities.providerName); // 'Pinecone'

// List all semantic search providers
const allProviders = registry.listAll();
const searchProviders = allProviders['semanticsearch'];
console.log(searchProviders.map((p) => p.providerName));
// ['Pinecone', 'Weaviate', 'Algolia', ...]
```

## JSON Metadata Structure

The capabilities are defined in JSON files:

### manifest.json

Provider metadata, authentication, supported languages, rate limits

### models.json

Index types with pricing, capabilities, and specifications

### pricing.json

Detailed pricing tiers (Starter, Standard, Enterprise) and cost breakdown

### features.json

Feature definitions with descriptions and capabilities

### i18n/

Internationalization files for multiple languages (en, fi, sv)

## API Reference

### PineconeCapabilities

#### Constructor

```typescript
constructor();
```

Creates a new PineconeCapabilities instance with auto-loaded metadata.

#### Methods

**getAIReadableDescription(language?: string): string**

- Returns formatted description for AI consumption
- Default language: 'en'

**estimateCost(modelId: string, storageGB?: number, readUnitsMillions?: number, writeUnitsMillions?: number): number**

- Estimates monthly cost in USD
- For serverless: provide storage, reads, writes
- For pods: only modelId needed
- Applies minimum monthly charges

**getRecommendedModel(recommendation: PineconeRecommendation): string**

- Returns recommended index type based on requirements
- Considers cost, latency, scale, and specific requirements

**hasFeature(featureId: string): boolean**

- Checks if a specific feature is supported

**getFeatures(): Record<string, unknown>**

- Returns all features

**getModel(modelId: string): CapabilitiesModelInfo | undefined**

- Returns specific model/index information

**getModels(): { models: CapabilitiesModelInfo[] }**

- Returns all models/index types

**getPricing(): Record<string, unknown>**

- Returns pricing information

**getManifest(): Record<string, unknown>**

- Returns provider manifest

**compareTo(other: BaseProviderCapabilities): ComparisonResult**

- Compares with another provider

**checkDeprecationStatus(): DeprecationStatus**

- Checks for deprecated models

## TypeScript Types

All types are fully typed with TypeScript:

```typescript
interface PineconeRecommendation {
  requiresServerless?: boolean;
  requiresPodBased?: boolean;
  requiresHighPerformance?: boolean;
  requiresStorageOptimization?: boolean;
  requiresHybridSearch?: boolean;
  requiresMetadataFiltering?: boolean;
  expectedVectorCount?: number;
  expectedQueriesPerSecond?: number;
  prioritizeCost?: boolean;
  prioritizeLatency?: boolean;
}

interface SemanticSearchModelInfo extends CapabilitiesModelInfo {
  pricing?: {
    currency: string;
    unit: string;
    storage?: {
      perGBPerMonth?: number;
      unit: string;
    };
    readUnits?: {
      perMillion?: number;
      unit: string;
    };
    writeUnits?: {
      perMillion?: number;
      unit: string;
    };
    perPodPerHour?: number;
    estimatedMonthly?: number;
    minimumMonthly?: number;
  };
}
```

## Testing

Run tests:

```bash
pnpm test
```

Run tests with coverage:

```bash
pnpm test:coverage
```

**Test Results**: 48/48 tests passing, 95% code coverage

## License

MIT

## Links

- [Pinecone Website](https://www.pinecone.io)
- [Pinecone Documentation](https://docs.pinecone.io)
- [Pinecone Pricing](https://www.pinecone.io/pricing/)
- [AnyAI Core](https://github.com/anyai/core)
- [@anyai/pinecone](https://www.npmjs.com/package/@anyai/pinecone)

## Support

For issues and questions:

- GitHub Issues: [AnyAI Issues](https://github.com/anyai/anyai/issues)
- Pinecone Support: [Pinecone Support Portal](https://support.pinecone.io)
