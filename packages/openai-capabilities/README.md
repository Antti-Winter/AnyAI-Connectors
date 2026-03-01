# @anyai/openai-capabilities

Capabilities metadata for the OpenAI provider in the AnyAI platform. Provides structured information about OpenAI models, features, pricing, and supported languages.

## Features

- ✅ **Provider Metadata**: Comprehensive information about OpenAI capabilities
- ✅ **Model Information**: Details for GPT-4o, GPT-4o Mini, GPT-4 Turbo, and more
- ✅ **Feature Definitions**: Streaming, function calling, vision, JSON mode, embeddings
- ✅ **Pricing Data**: Up-to-date pricing for all models and features
- ✅ **Internationalization**: Support for multiple languages (en, fi, sv)
- ✅ **Auto-Registration**: Automatically registers with AnyAI capabilities registry

## Installation

```bash
pnpm add @anyai/openai-capabilities @anyai/core
```

## Basic Usage

```typescript
import { OpenAICapabilities } from '@anyai/openai-capabilities';

// Create capabilities instance
const capabilities = new OpenAICapabilities();

// Get provider information
console.log(capabilities.providerName); // "OpenAI"
console.log(capabilities.providerVersion); // "1.0.0"

// Get manifest
const manifest = capabilities.getManifest();
console.log(manifest.modalities); // ["text", "image"]
console.log(manifest.supportedLanguages); // ["en", "fi", "sv", ...]
```

## Features

### Model Information

```typescript
// List all models
const models = capabilities.getModels();
console.log(models.models.length); // 5

// Get specific model
const gpt4o = capabilities.getModel('gpt-4o');
console.log(gpt4o?.name); // "GPT-4o"
console.log(gpt4o?.contextWindow); // 128000
console.log(gpt4o?.maxOutputTokens); // 16384
```

### Feature Detection

```typescript
// Check feature support
console.log(capabilities.hasFeature('streaming')); // true
console.log(capabilities.hasFeature('toolUse')); // true
console.log(capabilities.hasFeature('vision')); // true
console.log(capabilities.hasFeature('jsonMode')); // true
console.log(capabilities.hasFeature('structuredOutputs')); // true
console.log(capabilities.hasFeature('embeddings')); // true

// Get feature details
const features = capabilities.getFeatures();
console.log(features.toolUse.maxToolsPerRequest); // 128
console.log(features.vision.maxImagesPerRequest); // 10
console.log(features.embeddings.models); // ["text-embedding-3-small", ...]
```

### Pricing Information

```typescript
const pricing = capabilities.getPricing();

// Get model pricing
const gpt4oPricing = pricing.models['gpt-4o'];
console.log(gpt4oPricing.input); // 2.5 (per 1M tokens)
console.log(gpt4oPricing.output); // 10.0 (per 1M tokens)

// Estimate costs
const cost = capabilities.estimateCost('gpt-4o', 1000, 500);
console.log(`Estimated cost: $${cost.toFixed(4)}`); // $0.0075
```

### Model Recommendations

```typescript
// Get cheapest model
const cheapest = capabilities.getRecommendedModel({
  prioritizeCost: true,
});
console.log(cheapest); // "gpt-4o-mini"

// Get fastest model
const fastest = capabilities.getRecommendedModel({
  prioritizeSpeed: true,
});
console.log(fastest); // "gpt-4o-mini"

// Get model with specific requirements
const visionModel = capabilities.getRecommendedModel({
  requiresVision: true,
  requiresTools: true,
  prioritizeCost: true,
});
console.log(visionModel); // "gpt-4o-mini"

// Get model with JSON mode
const jsonModel = capabilities.getRecommendedModel({
  requiresJsonMode: true,
  prioritizeCost: true,
});

// Get model with structured outputs
const structuredModel = capabilities.getRecommendedModel({
  requiresStructuredOutputs: true,
});
console.log(structuredModel); // "gpt-4o" or "gpt-4o-mini"
```

### AI-Readable Descriptions

```typescript
// Get description for AI consumption
const description = capabilities.getAIReadableDescription('en');
console.log(description);
/*
Provider: OpenAI
Version: 1.0.0 (API: v1)

Key Features:
  - Real-time streaming
  - Function calling and tool use
  - Image understanding and analysis
  - Large context window (128K tokens)
  - JSON mode for structured outputs
  - Structured outputs with strict schemas
  - Text embeddings for semantic search

Available Models:
  - GPT-4o (gpt-4o): Most capable multimodal model | $2.5/$10.0 per 1M tokens
  ...
*/
```

### Internationalization

```typescript
// Get translations in different languages
const enValue = capabilities.resolveI18nKey('provider.name', 'en');
console.log(enValue); // "OpenAI"

const fiValue = capabilities.resolveI18nKey('provider.description', 'fi');
console.log(fiValue); // "Johtava tekoälyalusta OpenAI:lta"

const svValue = capabilities.resolveI18nKey('features.streaming', 'sv');
console.log(svValue); // "Realtidsströmning av svar"

// Get supported languages
const languages = capabilities.getSupportedLanguages();
console.log(languages); // ["en", "fi", "sv", "de", "fr", ...]
```

### Provider Comparison

```typescript
import { ClaudeCapabilities } from '@anyai/claude-capabilities';

const openai = new OpenAICapabilities();
const claude = new ClaudeCapabilities();

const comparison = openai.compareTo(claude);
console.log('Better at:', comparison.betterAt);
console.log('Worse at:', comparison.worseAt);
console.log('Similar:', comparison.similar);
```

### Deprecation Checking

```typescript
const status = capabilities.checkDeprecationStatus();
console.log('Has deprecated models:', status.hasDeprecated);
console.log('Deprecated models:', status.deprecatedModels);
console.log('Warnings:', status.warnings);
```

## Auto-Registration

The capabilities automatically register with the global AnyAI registry on import:

```typescript
import '@anyai/openai-capabilities';
import { registry } from '@anyai/core';

// Capabilities are now available in the registry
const capabilities = registry.get('llm', 'OpenAI');
console.log(capabilities?.providerName); // "OpenAI"
```

## Capabilities Structure

### Manifest (`capabilities/manifest.json`)

- Provider name, version, and API version
- Supported modalities (text, image)
- Supported languages
- Metadata (homepage, documentation)

### Models (`capabilities/models.json`)

- Model IDs, names, and descriptions
- Context window and max output tokens
- Supported modalities per model
- Model-specific capabilities
- Pricing information
- Training data cutoff dates

### Features (`capabilities/features.json`)

- Feature support flags
- Feature-specific parameters and limits
- Supported models per feature
- Pricing for embeddings

### Pricing (`capabilities/pricing.json`)

- Input/output token prices
- Currency and unit information
- Model-specific pricing
- Feature pricing notes

### i18n (`capabilities/i18n/`)

- Translations for provider, models, and features
- Support for multiple languages (en, fi, sv)

## API Reference

### Properties

- `providerName: string` - Provider name ("OpenAI")
- `providerVersion: string` - Provider version ("1.0.0")

### Methods

#### `getManifest(): Manifest`

Get the provider manifest with metadata.

#### `getModels(): Models`

Get all available models with their specifications.

#### `getModel(modelId: string): Model | undefined`

Get specific model information by ID.

#### `getPricing(): Pricing`

Get pricing information for all models.

#### `getFeatures(): Features`

Get all feature definitions.

#### `hasFeature(featureName: string): boolean`

Check if a feature is supported.

#### `getSupportedLanguages(): string[]`

Get list of supported language codes.

#### `resolveI18nKey(key: string, language: string): string`

Get translated value for a key.

#### `getAIReadableDescription(language?: string): string`

Get AI-readable description of capabilities.

#### `estimateCost(modelId: string, inputTokens: number, outputTokens: number): number`

Estimate cost for token usage.

#### `getRecommendedModel(useCase: UseCaseOptions): string`

Get recommended model for specific requirements.

#### `compareTo(other: BaseProviderCapabilities): Comparison`

Compare capabilities with another provider.

#### `checkDeprecationStatus(): DeprecationStatus`

Check for deprecated models and warnings.

## Testing

```bash
# Run tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Check code coverage
pnpm test:coverage
```

## License

MIT

## Related Packages

- [@anyai/core](../core) - Core interfaces and types
- [@anyai/openai](../openai) - OpenAI provider implementation
