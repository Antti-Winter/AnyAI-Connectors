# @anyai/cohere-capabilities

Capabilities metadata for the Cohere provider in the AnyAI platform. Provides structured information about Cohere models, features, pricing, and supported languages.

## Features

- ✅ **Provider Metadata**: Comprehensive Cohere capabilities
- ✅ **Model Information**: Command R+, Command R, embeddings, rerank
- ✅ **Feature Definitions**: RAG, multilingual, streaming, embeddings
- ✅ **Pricing Data**: Up-to-date Cohere pricing
- ✅ **Internationalization**: Multi-language support (en, fi, sv)
- ✅ **Auto-Registration**: Automatically registers with AnyAI registry

## Installation

```bash
pnpm add @anyai/cohere-capabilities @anyai/core
```

## Basic Usage

```typescript
import { CohereCapabilities } from '@anyai/cohere-capabilities';

// Create capabilities instance
const capabilities = new CohereCapabilities();

// Get provider information
console.log(capabilities.providerName); // "Cohere"
console.log(capabilities.providerVersion); // "1.0.0"
```

## Features

### Model Information

```typescript
const models = capabilities.getModels();
const commandR = capabilities.getModel('command-r-plus');
console.log(commandR?.contextWindow); // 128000
```

### Feature Detection

```typescript
console.log(capabilities.hasFeature('rag')); // true
console.log(capabilities.hasFeature('multilingual')); // true
console.log(capabilities.hasFeature('embeddings')); // true
console.log(capabilities.hasFeature('rerank')); // true
```

### Pricing Information

```typescript
const cost = capabilities.estimateCost('command-r-plus', 1000, 500);
console.log(`Estimated cost: $${cost.toFixed(4)}`);
```

### Model Recommendations

```typescript
const model = capabilities.getRecommendedModel({
  requiresRAG: true,
  requiresMultilingual: true,
});
console.log(model); // "command-r-plus"
```

## API Reference

### Methods

- `getManifest()`: Get provider manifest
- `getModels()`: Get all models
- `getModel(modelId)`: Get specific model
- `getPricing()`: Get pricing data
- `getFeatures()`: Get feature definitions
- `hasFeature(name)`: Check feature support
- `estimateCost(model, input, output)`: Estimate costs
- `getRecommendedModel(useCase)`: Get recommended model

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
- [@anyai/cohere](../cohere) - Cohere provider

## Documentation

- [Cohere Documentation](https://docs.cohere.com/)
