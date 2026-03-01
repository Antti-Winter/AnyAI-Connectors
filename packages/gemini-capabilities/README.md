# @anyai/gemini-capabilities

Capabilities metadata for the Google Gemini provider in the AnyAI platform. Provides structured information about Gemini models, features, pricing, and supported languages.

## Features

- ✅ **Provider Metadata**: Comprehensive information about Gemini capabilities
- ✅ **Model Information**: Details for Gemini 2.0 Flash, 1.5 Pro, 1.5 Flash, and more
- ✅ **Feature Definitions**: Multimodal support, streaming, tool use, context caching, code execution
- ✅ **Pricing Data**: Up-to-date pricing for all models and features
- ✅ **Internationalization**: Support for multiple languages (en, fi, sv)
- ✅ **Auto-Registration**: Automatically registers with AnyAI capabilities registry

## Installation

```bash
pnpm add @anyai/gemini-capabilities @anyai/core
```

## Basic Usage

```typescript
import { GeminiCapabilities } from '@anyai/gemini-capabilities';

// Create capabilities instance
const capabilities = new GeminiCapabilities();

// Get provider information
console.log(capabilities.providerName); // "Google Gemini"
console.log(capabilities.providerVersion); // "1.0.0"

// Get manifest
const manifest = capabilities.getManifest();
console.log(manifest.modalities); // ["text", "image", "video", "audio"]
```

## Features

### Model Information

```typescript
// List all models
const models = capabilities.getModels();
console.log(models.models.length); // 5

// Get specific model
const flash = capabilities.getModel('gemini-1.5-flash');
console.log(flash?.name); // "Gemini 1.5 Flash"
console.log(flash?.contextWindow); // 1048576 (1M tokens)
console.log(flash?.supportedModalities); // ["text", "image", "video", "audio"]
```

### Feature Detection

```typescript
// Check feature support
console.log(capabilities.hasFeature('streaming')); // true
console.log(capabilities.hasFeature('toolUse')); // true
console.log(capabilities.hasFeature('multimodal')); // true
console.log(capabilities.hasFeature('contextCaching')); // true
console.log(capabilities.hasFeature('codeExecution')); // true
console.log(capabilities.hasFeature('massiveContext')); // true (2M tokens)

// Get feature details
const features = capabilities.getFeatures();
console.log(features.multimodal.supportedTypes); // ["text", "image", "video", "audio"]
console.log(features.contextWindow.max); // 2097152 (2M tokens)
```

### Pricing Information

```typescript
const pricing = capabilities.getPricing();

// Get model pricing
const flashPricing = pricing.models['gemini-1.5-flash'];
console.log(flashPricing.input); // Price per 1M tokens
console.log(flashPricing.output); // Price per 1M tokens

// Estimate costs
const cost = capabilities.estimateCost('gemini-1.5-flash', 1000, 500);
console.log(`Estimated cost: $${cost.toFixed(4)}`);
```

### Model Recommendations

```typescript
// Get cheapest model
const cheapest = capabilities.getRecommendedModel({
  prioritizeCost: true,
});
console.log(cheapest); // "gemini-1.5-flash-8b"

// Get model with multimodal support
const multimodal = capabilities.getRecommendedModel({
  requiresMultimodal: true,
  requiresVideo: true,
});
console.log(multimodal); // "gemini-1.5-pro"

// Get model with massive context
const largeContext = capabilities.getRecommendedModel({
  requiresMassiveContext: true,
});
console.log(largeContext); // "gemini-1.5-pro" (2M tokens)
```

### AI-Readable Descriptions

```typescript
// Get description for AI consumption
const description = capabilities.getAIReadableDescription('en');
console.log(description);
/*
Provider: Google Gemini
Version: 1.0.0

Key Features:
  - Native multimodal (text, image, video, audio)
  - Massive context window (up to 2M tokens)
  - Real-time streaming
  - Tool use and function calling
  - Code execution
  - Context caching

Available Models:
  - Gemini 1.5 Pro: Most capable model with 2M context
  ...
*/
```

### Internationalization

```typescript
// Get translations
const enValue = capabilities.resolveI18nKey('provider.name', 'en');
console.log(enValue); // "Google Gemini"

const fiValue = capabilities.resolveI18nKey('features.multimodal', 'fi');
console.log(fiValue); // "Natiivi multimodaalisuus"
```

## Auto-Registration

```typescript
import '@anyai/gemini-capabilities';
import { registry } from '@anyai/core';

// Capabilities automatically registered
const capabilities = registry.get('llm', 'Google Gemini');
console.log(capabilities?.providerName); // "Google Gemini"
```

## API Reference

### Properties

- `providerName: string` - "Google Gemini"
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

Estimate costs.

#### `getRecommendedModel(useCase: UseCaseOptions): string`

Get recommended model.

**Use Case Options:**

- `requiresMultimodal?: boolean` - Requires multimodal support
- `requiresVideo?: boolean` - Requires video support
- `requiresAudio?: boolean` - Requires audio support
- `requiresMassiveContext?: boolean` - Requires 2M+ context
- `requiresCodeExecution?: boolean` - Requires code execution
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
- [@anyai/gemini](../gemini) - Gemini provider

## Documentation

- [Google AI Documentation](https://ai.google.dev/docs)
- [Model Comparison](https://ai.google.dev/models/gemini)
