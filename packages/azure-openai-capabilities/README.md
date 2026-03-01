# @anyai/azure-openai-capabilities

Capabilities metadata for the Azure OpenAI provider in the AnyAI platform. Provides structured information about Azure-deployed OpenAI models, features, pricing, and supported languages.

## Features

- ✅ **Provider Metadata**: Enterprise Azure OpenAI capabilities
- ✅ **Model Information**: GPT-4o, GPT-4 Turbo, GPT-3.5, embeddings
- ✅ **Feature Definitions**: Same as OpenAI with Azure enterprise features
- ✅ **Pricing Data**: Azure-specific pricing
- ✅ **Internationalization**: Multi-language support (en, fi, sv)
- ✅ **Auto-Registration**: Automatically registers with AnyAI registry

## Installation

```bash
pnpm add @anyai/azure-openai-capabilities @anyai/core
```

## Basic Usage

```typescript
import { AzureOpenAICapabilities } from '@anyai/azure-openai-capabilities';

// Create capabilities instance
const capabilities = new AzureOpenAICapabilities();

// Get provider information
console.log(capabilities.providerName); // "Azure OpenAI"
console.log(capabilities.providerVersion); // "1.0.0"

// Get manifest
const manifest = capabilities.getManifest();
console.log(manifest.modalities); // ["text", "image"]
```

## Features

### Model Information

```typescript
const models = capabilities.getModels();
const gpt4o = capabilities.getModel('gpt-4o');
console.log(gpt4o?.contextWindow); // 128000
```

### Feature Detection

```typescript
console.log(capabilities.hasFeature('streaming')); // true
console.log(capabilities.hasFeature('toolUse')); // true
console.log(capabilities.hasFeature('vision')); // true
console.log(capabilities.hasFeature('contentFiltering')); // true (Azure-specific)
```

### Pricing Information

```typescript
const cost = capabilities.estimateCost('gpt-4o', 1000, 500);
console.log(`Estimated cost: $${cost.toFixed(4)}`);
```

### Model Recommendations

```typescript
const model = capabilities.getRecommendedModel({
  requiresVision: true,
  prioritizeCost: true,
});
console.log(model); // "gpt-4o-mini"
```

## API Reference

### Methods

Same as `@anyai/openai-capabilities` with Azure-specific features.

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
- [@anyai/azure-openai](../azure-openai) - Azure OpenAI provider

## Documentation

- [Azure OpenAI Documentation](https://learn.microsoft.com/en-us/azure/ai-services/openai/)
