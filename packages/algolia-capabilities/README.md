# @anyai/algolia-capabilities

Algolia capabilities metadata for AnyAI - provides AI-readable information about Algolia's AI Search platform, pricing, features, and plan recommendations.

## Features

- **Plan Information**: 4 plans (Build free, Grow PAYG, Grow Plus, Elevate)
- **Cost Estimation**: Calculate monthly costs based on searches and records
- **Smart Recommendations**: Get the best plan for your requirements
- **Feature Detection**: Check what features are available
- **Internationalization**: Support for English, Finnish, and Swedish
- **Provider Comparison**: Compare Algolia with other providers
- **Deprecation Checking**: Track deprecated plans and features

## Installation

```bash
npm install @anyai/algolia-capabilities @anyai/core
# or
pnpm add @anyai/algolia-capabilities @anyai/core
# or
yarn add @anyai/algolia-capabilities @anyai/core
```

## Quick Start

```typescript
import { AlgoliaCapabilities } from '@anyai/algolia-capabilities';

const capabilities = new AlgoliaCapabilities();

// Get provider information
console.log(capabilities.providerName); // "Algolia"
console.log(capabilities.providerVersion); // "1.0.0"

// Get manifest
const manifest = capabilities.getManifest();
console.log(manifest.provider.apiVersion); // "v5"

// List all plans
const models = capabilities.getModels();
console.log(models.models.length); // 4 plans
```

## Cost Estimation

```typescript
// Build plan (FREE)
const freeCost = capabilities.estimateCost('build-free', 5000, 500000);
console.log(freeCost); // 0 (always free)

// Grow plan (Pay-as-you-go)
const growCost = capabilities.estimateCost('grow-payg', 100000, 500000);
// 100K searches: (100K - 10K free) × $0.50/1K = $45
// 500K records: (500K - 100K free) × $0.40/1K = $160
// Total: $205/month
console.log(growCost); // 205

// Within free tier
const withinFreeCost = capabilities.estimateCost('grow-payg', 5000, 50000);
console.log(withinFreeCost); // 0 (within free limits)

// Contact sales plans return 0
const growPlusCost = capabilities.estimateCost('grow-plus', 1000000, 10000000);
console.log(growPlusCost); // 0 (contact sales)
```

## Plan Recommendations

```typescript
// Development/testing
const devPlan = capabilities.getRecommendedModel({
  isDevelopment: true,
});
console.log(devPlan); // 'build-free'

// Small scale
const smallPlan = capabilities.getRecommendedModel({
  expectedSearches: 5000,
  expectedRecords: 500000,
});
console.log(smallPlan); // 'build-free'

// Medium scale
const mediumPlan = capabilities.getRecommendedModel({
  expectedSearches: 50000,
  expectedRecords: 500000,
});
console.log(mediumPlan); // 'grow-payg'

// AI/Semantic search
const aiPlan = capabilities.getRecommendedModel({
  requiresNeuralSearch: true,
});
console.log(aiPlan); // 'grow-plus'

// Enterprise
const enterprisePlan = capabilities.getRecommendedModel({
  requiresEnterprise: true,
  requiresSLA: true,
});
console.log(enterprisePlan); // 'elevate'

// Large scale
const largePlan = capabilities.getRecommendedModel({
  expectedSearches: 10000000,
  expectedRecords: 100000000,
});
console.log(largePlan); // 'elevate'
```

## Plans Overview

### Build (Free)

- **Searches**: 10,000/month
- **Records**: 1 million
- **Cost**: FREE forever
- **Best For**: Development, testing, small projects

### Grow (Pay-as-you-go)

- **Searches**: $0.50/1K (after 10K free)
- **Records**: $0.40/1K/month (after 100K free)
- **Features**: Personalization, Geo-search
- **Best For**: Growing applications, flexible needs

### Grow Plus

- **Cost**: Contact sales
- **Features**: NeuralSearch, AI re-ranking, Analytics
- **Best For**: AI-powered semantic search

### Elevate

- **Cost**: Annual contract
- **Features**: All Grow Plus + Neural hashing, Smart Groups, AI Collections
- **SLA**: 99.99%
- **Best For**: Enterprise, mission-critical search

## Feature Detection

```typescript
// Check features
console.log(capabilities.hasFeature('neuralsearch')); // true
console.log(capabilities.hasFeature('neural-hashing')); // true
console.log(capabilities.hasFeature('instant-search')); // true
console.log(capabilities.hasFeature('typo-tolerance')); // true
console.log(capabilities.hasFeature('faceting')); // true
console.log(capabilities.hasFeature('multilingual')); // true
console.log(capabilities.hasFeature('personalization')); // true
console.log(capabilities.hasFeature('geo-search')); // true
console.log(capabilities.hasFeature('ai-reranking')); // true
console.log(capabilities.hasFeature('analytics')); // true

// Get all features
const features = capabilities.getFeatures();
Object.keys(features).forEach((feature) => {
  console.log(`${feature}: ${features[feature].supported}`);
});
```

## Internationalization

```typescript
// English (default)
const enDescription = capabilities.getAIReadableDescription('en');
console.log(enDescription);

// Finnish
const fiDescription = capabilities.getAIReadableDescription('fi');
console.log(fiDescription);

// Swedish
const svDescription = capabilities.getAIReadableDescription('sv');
console.log(svDescription);

// Get supported languages
const languages = capabilities.getSupportedLanguages();
console.log(languages); // ['en', 'fi', 'sv']
```

## Provider Comparison

```typescript
import { AlgoliaCapabilities } from '@anyai/algolia-capabilities';
import { WeaviateCapabilities } from '@anyai/weaviate-capabilities';

const algolia = new AlgoliaCapabilities();
const weaviate = new WeaviateCapabilities();

const comparison = algolia.compareTo(weaviate);

console.log('Better at:', comparison.betterAt);
console.log('Worse at:', comparison.worseAt);
console.log('Similar:', comparison.similar);
```

## Deprecation Checking

```typescript
const status = capabilities.checkDeprecationStatus();

console.log('Has deprecated:', status.hasDeprecated); // false
console.log('Deprecated models:', status.deprecatedModels); // []
console.log('Warnings:', status.warnings); // []
```

## AI-Readable Description

```typescript
const description = capabilities.getAIReadableDescription('en');
console.log(description);
/*
Provider: Algolia
Version: 1.0.0 (API: v5)

Key Features:
  - NeuralSearch: Hybrid vector + keyword in single API
  - Neural hashing: 10x compression, no GPU
  - Instant search: <1ms latency
  - Typo tolerance: Legendary accuracy
  - Faceting: Advanced filtering
  - Multilingual: 45+ languages
  - Personalization: Real-time
  - Geo-search: Location-based

Available Plans:
  - Build (Free) (build-free): Free tier for development and small projects | FREE
  - Grow (Pay-as-you-go) (grow-payg): Flexible pay-as-you-go pricing for growing applications | $0.5/1K searches
  - Grow Plus (grow-plus): Advanced AI features including NeuralSearch | Contact sales
  - Elevate (elevate): Full AI Search offering with enterprise features | Contact sales
*/
```

## JSON Metadata Structure

The capabilities package includes structured JSON metadata:

- **manifest.json**: Provider information, API version, supported languages, authentication
- **models.json**: 4 plans with detailed specifications
- **pricing.json**: Pricing tiers with examples and notes
- **features.json**: 14 features with detailed descriptions
- **i18n/\*.json**: Translations for en, fi, sv

## API Reference

### `AlgoliaCapabilities`

```typescript
class AlgoliaCapabilities extends BaseProviderCapabilities {
  // Get cost estimate
  estimateCost(modelId: string, searches: number, records: number): number;

  // Get recommended plan
  getRecommendedModel(recommendation: AlgoliaRecommendation): string;

  // Get AI-readable description
  getAIReadableDescription(language?: string): string;

  // Compare with another provider
  compareTo(other: BaseProviderCapabilities): {
    betterAt: string[];
    worseAt: string[];
    similar: string[];
  };

  // Check deprecation status
  checkDeprecationStatus(): {
    hasDeprecated: boolean;
    deprecatedModels: string[];
    warnings: string[];
  };
}
```

### `AlgoliaRecommendation`

```typescript
interface AlgoliaRecommendation {
  isDevelopment?: boolean;
  requiresNeuralSearch?: boolean;
  requiresSemanticSearch?: boolean;
  requiresEnterprise?: boolean;
  requiresSLA?: boolean;
  expectedSearches?: number;
  expectedRecords?: number;
  prioritizeCost?: boolean;
  prioritizePerformance?: boolean;
}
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

**Test Results**: 56/56 tests pass (100%), 98.06% coverage

## License

MIT
