# @anyai/perplexity-capabilities

Capabilities metadata for the Perplexity AI provider in the AnyAI platform. Provides structured information about Perplexity Sonar models, features, pricing, and supported languages.

## Features

- ✅ **Provider Metadata**: Comprehensive information about Perplexity capabilities
- ✅ **Model Information**: Details for Sonar and Sonar Pro models
- ✅ **Feature Definitions**: Web search, citations, domain filtering, recency filtering
- ✅ **Pricing Data**: Token pricing and search costs
- ✅ **Internationalization**: Support for multiple languages (en, fi, sv)
- ✅ **Auto-Registration**: Automatically registers with AnyAI capabilities registry

## Installation

```bash
pnpm add @anyai/perplexity-capabilities @anyai/core
```

## Basic Usage

```typescript
import { PerplexityCapabilities } from '@anyai/perplexity-capabilities';

// Create capabilities instance
const capabilities = new PerplexityCapabilities();

// Get provider information
console.log(capabilities.providerName); // "Perplexity"
console.log(capabilities.providerVersion); // "1.0.0"

// Get manifest
const manifest = capabilities.getManifest();
console.log(manifest.modalities); // ["text"]
```

## Features

### Model Information

```typescript
// List all models
const models = capabilities.getModels();
console.log(models.models.length); // 2

// Get specific model
const sonarPro = capabilities.getModel('sonar-pro');
console.log(sonarPro?.name); // "Sonar Pro"
console.log(sonarPro?.contextWindow); // 200000
console.log(sonarPro?.capabilities.citations); // "enhanced"
```

### Feature Detection

```typescript
// Check feature support
console.log(capabilities.hasFeature('webSearch')); // true
console.log(capabilities.hasFeature('citations')); // true
console.log(capabilities.hasFeature('domainFiltering')); // true
console.log(capabilities.hasFeature('recencyFiltering')); // true
console.log(capabilities.hasFeature('streaming')); // true

// Get feature details
const features = capabilities.getFeatures();
console.log(features.domainFiltering.examples); // ["arxiv.org", "sec.gov", ...]
console.log(features.recencyFiltering.options); // ["hour", "day", "week", "month", "year"]
```

### Pricing Information

```typescript
const pricing = capabilities.getPricing();

// Get model pricing
const sonarPricing = pricing.models['sonar'];
console.log(sonarPricing.input); // 1.33 (per 1M tokens)
console.log(sonarPricing.output); // 1.33 (per 1M tokens)
console.log(sonarPricing.searchCost); // $5 per 1000 searches

// Estimate costs (token costs only, excludes search cost)
const cost = capabilities.estimateCost('sonar', 1000, 500);
console.log(`Estimated token cost: $${cost.toFixed(4)}`);
```

### Model Recommendations

```typescript
// Get cheapest model
const cheapest = capabilities.getRecommendedModel({
  prioritizeCost: true,
});
console.log(cheapest); // "sonar"

// Get model with enhanced citations
const enhanced = capabilities.getRecommendedModel({
  requiresEnhancedCitations: true,
});
console.log(enhanced); // "sonar-pro"

// Get model for academic research
const academic = capabilities.getRecommendedModel({
  requiresDomainFiltering: true,
  requiresEnhancedCitations: true,
});
console.log(academic); // "sonar-pro"
```

### AI-Readable Descriptions

```typescript
// Get description for AI consumption
const description = capabilities.getAIReadableDescription('en');
console.log(description);
/*
Provider: Perplexity
Version: 1.0.0

Key Features:
  - Real-time web search with grounding
  - Automatic citations for all results
  - Domain filtering (academic sources, SEC filings, trusted domains)
  - Recency filtering (hour, day, week, month, year)
  - Real-time streaming responses
  - Related questions generation
  - Image results from search

Available Models:
  - Sonar (sonar): Lightweight, cost-effective search model | $1.33/$1.33 per 1M tokens
  - Sonar Pro (sonar-pro): Advanced search with double citations | $4.0/$20.0 per 1M tokens
*/
```

### Internationalization

```typescript
// Get translations
const enValue = capabilities.resolveI18nKey('provider.name', 'en');
console.log(enValue); // "Perplexity"

const fiValue = capabilities.resolveI18nKey('features.webSearch', 'fi');
console.log(fiValue); // "Reaaliaikainen verkkohaku"

// Get supported languages
const languages = capabilities.getSupportedLanguages();
console.log(languages); // ["en", "fi", "sv"]
```

## Auto-Registration

```typescript
import '@anyai/perplexity-capabilities';
import { registry } from '@anyai/core';

// Capabilities automatically registered
const capabilities = registry.get('llm', 'Perplexity');
console.log(capabilities?.providerName); // "Perplexity"
```

## API Reference

### Properties

- `providerName: string` - "Perplexity"
- `providerVersion: string` - "1.0.0"

### Methods

#### `getManifest(): Manifest`

Get provider manifest with metadata.

#### `getModels(): Models`

Get all available models.

#### `getModel(modelId: string): Model | undefined`

Get specific model by ID.

#### `getPricing(): Pricing`

Get pricing information.

#### `getFeatures(): Features`

Get feature definitions.

#### `hasFeature(featureName: string): boolean`

Check feature support.

#### `getAIReadableDescription(language?: string): string`

Get AI-readable description.

#### `estimateCost(modelId: string, inputTokens: number, outputTokens: number): number`

Estimate token costs (excludes search cost).

#### `getRecommendedModel(useCase: UseCaseOptions): string`

Get recommended model.

**Use Case Options:**

- `requiresCitations?: boolean` - Requires citations
- `requiresEnhancedCitations?: boolean` - Requires sonar-pro citations
- `requiresDomainFiltering?: boolean` - Requires domain filtering
- `requiresRecencyFiltering?: boolean` - Requires recency filtering
- `prioritizeCost?: boolean` - Prioritize cost
- `prioritizeSpeed?: boolean` - Prioritize speed

#### `compareTo(other: BaseProviderCapabilities): Comparison`

Compare with another provider.

#### `checkDeprecationStatus(): DeprecationStatus`

Check for deprecated models.

## Testing

```bash
pnpm test
pnpm test:watch
pnpm test:coverage
```

## License

MIT

## Related Packages

- [@anyai/core](../core) - Core interfaces
- [@anyai/perplexity](../perplexity) - Perplexity provider

## Documentation

- [Perplexity API Documentation](https://docs.perplexity.ai/)
- [Model Comparison](https://docs.perplexity.ai/docs/model-cards)
