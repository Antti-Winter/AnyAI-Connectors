# @anyai/weaviate-capabilities

> Capabilities metadata for Weaviate vector database provider

## Overview

This package provides JSON-based capabilities metadata for the Weaviate vector database, enabling AI-to-AI communication, cost estimation, and intelligent deployment selection.

## Features

- ✅ **AI-Readable Descriptions** - Generate human and AI-friendly capability descriptions
- ✅ **Cost Estimation** - Calculate monthly costs for different deployment options
- ✅ **Smart Recommendations** - Get deployment recommendations based on requirements
- ✅ **Multi-Language Support** - English, Finnish, Swedish translations
- ✅ **Feature Detection** - Check which features are available
- ✅ **Provider Comparison** - Compare Weaviate with other vector databases

## Installation

```bash
pnpm add @anyai/weaviate-capabilities
# or
npm install @anyai/weaviate-capabilities
```

## Quick Start

```typescript
import { WeaviateCapabilities } from '@anyai/weaviate-capabilities';

const capabilities = new WeaviateCapabilities();

// Get AI-readable description
const description = capabilities.getAIReadableDescription('en');
console.log(description);
/*
Provider: Weaviate
Version: 1.0.0 (API: v3)

Key Features:
  - Open source (BSD-3-Clause license)
  - Self-hosted deployment option
  - Hybrid search (semantic + BM25)
  - GraphQL API for flexible queries
  ...
*/

// Check features
if (capabilities.hasFeature('hybrid-search')) {
  console.log('Hybrid search is supported!');
}

// Estimate costs
const monthlyCost = capabilities.estimateCost(
  'serverless-standard', // Model ID
  1000000, // Objects
  1536 // Dimensions
);
console.log(`Monthly cost: $${monthlyCost.toFixed(2)}`);
// Output: Monthly cost: $145.92

// Get deployment recommendation
const recommendation = capabilities.getRecommendedModel({
  prioritizeCost: true,
  requiresManaged: true,
  expectedVectorCount: 500000,
});
console.log(`Recommended: ${recommendation}`);
// Output: Recommended: serverless-standard
```

## Deployment Options

| ID                     | Name                      | Pricing             | Best For                   |
| ---------------------- | ------------------------- | ------------------- | -------------------------- |
| `self-hosted`          | Self-Hosted (Open Source) | **FREE**            | Full control, cost savings |
| `serverless-sandbox`   | Weaviate Cloud Sandbox    | **FREE (14 days)**  | Learning, prototyping      |
| `serverless-standard`  | Serverless Cloud          | $0.095/M dimensions | Variable workloads         |
| `enterprise-dedicated` | Enterprise Cloud          | ~$10,000/year       | High availability, SLA     |
| `byoc`                 | Bring Your Own Cloud      | Custom              | Data residency, compliance |

## Cost Estimation

```typescript
// Serverless pricing: (objects × dimensions) / 1,000,000 × $0.095
const cost1 = capabilities.estimateCost('serverless-standard', 1000000, 1536);
// = 1,000,000 × 1536 / 1,000,000 × $0.095 = $145.92

// Small workload (minimum $25 applies)
const cost2 = capabilities.estimateCost('serverless-standard', 100000, 768);
// = $7.30 calculated, but $25 minimum = $25.00

// Self-hosted (FREE)
const cost3 = capabilities.estimateCost('self-hosted', 10000000, 1536);
// = $0.00 (you pay for infrastructure separately)
```

## Smart Recommendations

```typescript
// For cost-sensitive projects
const rec1 = capabilities.getRecommendedModel({
  prioritizeCost: true,
  expectedVectorCount: 50000,
});
// Returns: 'self-hosted' (free)

// For managed with cost priority
const rec2 = capabilities.getRecommendedModel({
  prioritizeCost: true,
  requiresManaged: true,
});
// Returns: 'serverless-standard' (cheapest managed)

// For data residency requirements
const rec3 = capabilities.getRecommendedModel({
  requiresDataResidency: true,
});
// Returns: 'byoc' (Bring Your Own Cloud)

// For high availability
const rec4 = capabilities.getRecommendedModel({
  requiresHighAvailability: true,
});
// Returns: 'enterprise-dedicated' (99.95% SLA)
```

## Feature Detection

```typescript
// Check if specific features are supported
capabilities.hasFeature('open-source'); // true
capabilities.hasFeature('hybrid-search'); // true
capabilities.hasFeature('graphql-api'); // true
capabilities.hasFeature('multi-vectors'); // true
capabilities.hasFeature('self-hosted'); // true

// Get all features
const features = capabilities.getFeatures();
Object.keys(features).forEach((feature) => {
  if (features[feature].supported) {
    console.log(`${feature}: ${features[feature].description}`);
  }
});
```

## Internationalization

```typescript
// English (default)
const enDesc = capabilities.getAIReadableDescription('en');

// Finnish
const fiDesc = capabilities.getAIReadableDescription('fi');

// Swedish
const svDesc = capabilities.getAIReadableDescription('sv');
```

## JSON Metadata

All capabilities are stored as JSON files in `capabilities/`:

- **manifest.json** - Provider info, authentication, features
- **models.json** - 5 deployment options with pricing
- **pricing.json** - Detailed pricing tiers and examples
- **features.json** - 15 supported features
- **i18n/\*.json** - Translations (en, fi, sv)

## Provider Comparison

```typescript
import { PineconeCapabilities } from '@anyai/pinecone-capabilities';

const weaviate = new WeaviateCapabilities();
const pinecone = new PineconeCapabilities();

const comparison = weaviate.compareTo(pinecone);

console.log('Better at:', comparison.betterAt);
// ['open-source', 'self-hosted', 'graphql-api', 'modules', ...]

console.log('Similar:', comparison.similar);
// ['hybrid-search', 'metadata-filtering', 'multi-cloud', ...]
```

## Deprecation Checking

```typescript
const status = capabilities.checkDeprecationStatus();

console.log('Has deprecated:', status.hasDeprecated); // false
console.log('Warnings:', status.warnings);
// ['Weaviate TypeScript client v2 is deprecated']
```

## API Reference

### WeaviateCapabilities

- **getAIReadableDescription(language?: string): string**
- **estimateCost(modelId: string, objectCount: number, dimensions: number): number**
- **getRecommendedModel(recommendation: WeaviateRecommendation): string**
- **hasFeature(featureId: string): boolean**
- **getManifest(): Manifest**
- **getModels(): Models**
- **getPricing(): Pricing**
- **getFeatures(): Features**
- **compareTo(other: BaseProviderCapabilities): Comparison**
- **checkDeprecationStatus(): DeprecationStatus**

### WeaviateRecommendation

```typescript
interface WeaviateRecommendation {
  requiresSelfHosted?: boolean;
  requiresManaged?: boolean;
  requiresOpenSource?: boolean;
  requiresHighAvailability?: boolean;
  requiresDataResidency?: boolean;
  requiresHybridSearch?: boolean;
  expectedVectorCount?: number;
  expectedQueriesPerSecond?: number;
  vectorDimensions?: number;
  prioritizeCost?: boolean;
  prioritizeControl?: boolean;
  prioritizeLatency?: boolean;
}
```

## Testing

```bash
pnpm test          # Run tests (59/59 pass)
pnpm test:coverage # Check coverage (94.31%)
```

## License

MIT
