# @anyai/huggingface-capabilities

Capabilities metadata for the HuggingFace provider in the AnyAI platform. Provides structured information about HuggingFace models, features, pricing, and supported languages.

## Features

- ✅ **Provider Metadata**: Comprehensive HuggingFace capabilities
- ✅ **Model Information**: Mistral, Llama, Gemma, Qwen, Phi-3, and more
- ✅ **Feature Definitions**: Streaming, tool use, model hub, serverless inference
- ✅ **Pricing Data**: Up-to-date HuggingFace Inference API pricing
- ✅ **Internationalization**: Multi-language support (en, fi, sv)
- ✅ **Auto-Registration**: Automatically registers with AnyAI registry

## Installation

```bash
pnpm add @anyai/huggingface-capabilities @anyai/core
```

## Basic Usage

```typescript
import { HuggingFaceCapabilities } from '@anyai/huggingface-capabilities';

// Create capabilities instance
const capabilities = new HuggingFaceCapabilities();

// Get provider information
console.log(capabilities.providerName); // "HuggingFace"
console.log(capabilities.providerVersion); // "1.0.0"
```

## Features

### Model Information

```typescript
const models = capabilities.getModels();
const llama = capabilities.getModel('meta-llama/Meta-Llama-3.1-8B-Instruct');
console.log(llama?.contextWindow); // 128000
```

### Feature Detection

```typescript
console.log(capabilities.hasFeature('streaming')); // true
console.log(capabilities.hasFeature('toolUse')); // true
console.log(capabilities.hasFeature('modelHub')); // true
console.log(capabilities.hasFeature('serverlessInference')); // true
```

### Pricing Information

```typescript
const cost = capabilities.estimateCost('mistralai/Mistral-7B-Instruct-v0.3', 1000, 500);
console.log(`Estimated cost: $${cost.toFixed(6)}`);
```

### Model Recommendations

```typescript
// Get cheapest model
const cheapModel = capabilities.getRecommendedModel({
  prioritizeCost: true,
});
console.log(cheapModel); // "microsoft/Phi-3-mini-4k-instruct"

// Get model with largest context window
const longContextModel = capabilities.getRecommendedModel({
  prioritizeContextWindow: true,
});
console.log(longContextModel); // "meta-llama/Meta-Llama-3.1-8B-Instruct"
```

### AI-Readable Description

```typescript
const description = capabilities.getAIReadableDescription('en');
console.log(description);
// Provider: HuggingFace
// Version: 1.0.0 (API: inference-api)
//
// Key Features:
//   - Real-time streaming
//   - Function calling and tool use
//   - Access to 100K+ open-source models
//   ...
```

### Internationalization

```typescript
// English
const enName = capabilities.resolveI18nKey('provider.name', 'en');
console.log(enName); // "HuggingFace"

// Finnish
const fiDescription = capabilities.getAIReadableDescription('fi');
console.log(fiDescription); // Returns Finnish description

// Swedish
const svName = capabilities.resolveI18nKey('provider.name', 'sv');
console.log(svName); // "HuggingFace"
```

### Deprecation Status

```typescript
const status = capabilities.checkDeprecationStatus();
if (status.hasDeprecated) {
  console.log('Deprecated models:', status.deprecatedModels);
  console.log('Warnings:', status.warnings);
}
```

### Capability Comparison

```typescript
import { OtherProviderCapabilities } from '@anyai/other-provider-capabilities';

const otherCapabilities = new OtherProviderCapabilities();
const comparison = capabilities.compareTo(otherCapabilities);

console.log('Better at:', comparison.betterAt); // Features HuggingFace excels at
console.log('Worse at:', comparison.worseAt); // Features other provider excels at
console.log('Similar:', comparison.similar); // Common features
```

## API Reference

### Methods

- `getManifest()`: Get provider manifest with metadata
- `getModels()`: Get all featured models
- `getModel(modelId)`: Get specific model information
- `getPricing()`: Get pricing data for all models
- `getFeatures()`: Get feature definitions and capabilities
- `hasFeature(name)`: Check if a feature is supported
- `estimateCost(model, input, output)`: Estimate cost in USD
- `getRecommendedModel(useCase)`: Get recommended model for use case
- `getAIReadableDescription(lang)`: Get human/AI-readable description
- `checkDeprecationStatus()`: Check for deprecated models
- `compareTo(other)`: Compare with another provider
- `resolveI18nKey(key, lang)`: Resolve internationalized string

## Available Models

The capabilities package includes information for these featured models:

- **mistralai/Mistral-7B-Instruct-v0.3**: Balanced 7B model
- **meta-llama/Meta-Llama-3.1-8B-Instruct**: Long-context 8B model (128K)
- **meta-llama/Meta-Llama-3.1-70B-Instruct**: Advanced 70B model (128K)
- **google/gemma-2-9b-it**: Efficient 9B instruction-tuned model
- **Qwen/Qwen2.5-7B-Instruct**: Multilingual 7B model
- **microsoft/Phi-3-mini-4k-instruct**: Compact and efficient

## Supported Features

- **streaming**: Real-time response streaming
- **toolUse**: Function calling and tool use
- **modelHub**: Access to 100K+ open-source models
- **contextWindow**: Large context windows (up to 128K tokens)
- **serverlessInference**: Pay-per-use serverless inference
- **dedicatedEndpoints**: Deploy custom models with dedicated compute
- **multilingualSupport**: Support for 100+ languages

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
- [@anyai/huggingface](../huggingface) - HuggingFace provider

## Documentation

- [HuggingFace Documentation](https://huggingface.co/docs)
- [Inference API](https://huggingface.co/docs/api-inference)
- [Model Hub](https://huggingface.co/models)
