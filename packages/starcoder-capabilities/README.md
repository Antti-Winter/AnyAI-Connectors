# @anyai/starcoder-capabilities

Capabilities metadata for the StarCoder provider in the AnyAI platform. Provides structured information about StarCoder/StarCoder2 models, features, pricing, and supported languages.

## Features

- ✅ **Provider Metadata**: Comprehensive information about StarCoder capabilities
- ✅ **Model Information**: Details for StarCoder, StarCoder2 3B, 7B, and 15B
- ✅ **Feature Definitions**: FIM support, code completion, multi-language, Grouped Query Attention
- ✅ **Pricing Data**: Free-tier pricing for all models via Hugging Face
- ✅ **Internationalization**: Support for multiple languages (en, fi, sv)
- ✅ **Auto-Registration**: Automatically registers with AnyAI capabilities registry
- ✅ **Cost Estimation**: Estimate usage costs (always $0 for free-tier models)
- ✅ **Deprecation Checking**: Detect models with outdated training data

## Installation

```bash
pnpm add @anyai/starcoder-capabilities @anyai/core
# or
npm install @anyai/starcoder-capabilities @anyai/core
```

## Basic Usage

```typescript
import { StarCoderCapabilities } from '@anyai/starcoder-capabilities';

// Create capabilities instance
const capabilities = new StarCoderCapabilities();

// Get provider information
console.log(capabilities.providerName); // "StarCoder"
console.log(capabilities.providerVersion); // "1.0.0"

// Get manifest
const manifest = capabilities.getManifest();
console.log(manifest.modalities); // ["code"]
console.log(manifest.supportedLanguages);
```

## Features

### Model Information

```typescript
// List all models
const models = capabilities.getModels();
console.log(models.models.length); // 4

// Available models:
// - bigcode/starcoder2-15b (16,384 context window)
// - bigcode/starcoder2-7b (16,384 context window)
// - bigcode/starcoder2-3b (16,384 context window)
// - bigcode/starcoder (8,192 context window)
```

### Feature Detection

```typescript
const features = capabilities.getFeatures();

console.log(features['codeCompletion']?.supported); // true
console.log(features['fillInTheMiddle']?.supported); // true
console.log(features['multipleModelSizes']?.supported); // true
console.log(features['groupedQueryAttention']?.supported); // true
console.log(features['contextWindow']['contextWindow']); // 16384
```

### Pricing Information

```typescript
const pricing = capabilities.getPricing();

// All StarCoder models are free via Hugging Face
console.log(pricing.models['bigcode/starcoder2-15b'].input); // 0
console.log(pricing.models['bigcode/starcoder2-15b'].output); // 0
console.log(pricing.currency); // "USD"

// Estimate cost (always 0 for free models)
const cost = capabilities.estimateCost('bigcode/starcoder2-15b', 1000, 500);
console.log(cost); // 0
```

### Recommended Settings

```typescript
// Get recommended settings for different use cases
const completionSettings = capabilities.getRecommendedSettings('code-completion');
// { model: 'bigcode/starcoder2-15b', temperature: 0.2, maxTokens: 512, ... }

const edgeSettings = capabilities.getRecommendedSettings('edge-deployment');
// { model: 'bigcode/starcoder2-3b', temperature: 0.2, maxTokens: 256, ... }

// Supported use cases:
// - 'code-completion' - Fast code completion
// - 'code-generation' - Code generation with FIM
// - 'code-review' - Code review
// - 'code-explanation' - Code explanation
// - 'edge-deployment' - Edge deployment with compact 3B model
```

### AI-Readable Descriptions

```typescript
// Get description for AI consumption
const description = capabilities.getAIReadableDescription('en');
console.log(description);
// Provider: StarCoder
// Version: 1.0.0 (API: v1)
//
// Key Features:
//   - Code completion with FIM support
//   - Code generation across 600+ languages
//   ...

// Also supports Finnish and Swedish
const fiFDesc = capabilities.getAIReadableDescription('fi');
const svDesc = capabilities.getAIReadableDescription('sv');
```

### Provider Comparison

```typescript
import { StarCoderCapabilities } from '@anyai/starcoder-capabilities';

const starcoder = new StarCoderCapabilities();
const other = new StarCoderCapabilities(); // or another provider's capabilities

const comparison = starcoder.compareTo(other);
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
// Original StarCoder (2023 training data) may be flagged as outdated
```

## Auto-Registration

The capabilities automatically register with the global AnyAI registry on import:

```typescript
import '@anyai/starcoder-capabilities';
import { registry } from '@anyai/core';

// Capabilities are now available in the registry
const capabilities = registry.get('codegen', 'StarCoder');
console.log(capabilities?.providerName); // "StarCoder"
```

## Capabilities Structure

### Manifest (`capabilities/manifest.json`)

- Provider name, version, and API version
- Supported modalities (code)
- Supported languages
- Authentication and rate limit information

### Models (`capabilities/models.json`)

- Model IDs, names, and descriptions
- Context window and max output tokens
- Training data cutoff dates

### Features (`capabilities/features.json`)

- Code completion, code generation, FIM support
- Grouped Query Attention, multiple model sizes
- Context window information, streaming support

### Pricing (`capabilities/pricing.json`)

- Free-tier pricing for all models
- Currency and unit information
- Pricing notes

### i18n (`capabilities/i18n/`)

- Translations for provider, models, and features
- Support for English (en), Finnish (fi), and Swedish (sv)

## API Reference

### Properties

- `providerName: string` - Provider name ("StarCoder")
- `providerVersion: string` - Provider version ("1.0.0")

### Methods

#### `getManifest(): Manifest`

Get the provider manifest with metadata.

#### `getModels(): Models`

Get all available models with their specifications.

#### `getPricing(): Pricing`

Get pricing information for all models.

#### `getFeatures(): Features`

Get all feature definitions.

#### `getAIReadableDescription(language?: string): string`

Get AI-readable description of capabilities. Supports `en`, `fi`, and `sv`.

#### `estimateCost(modelId: string, inputTokens: number, outputTokens: number): number`

Estimate cost for token usage. Returns 0 for all free-tier models. Throws if model ID is unknown.

#### `getRecommendedSettings(useCase: string): Record<string, string | number | boolean>`

Get recommended configuration for a specific use case.

#### `compareTo(other: BaseProviderCapabilities): Comparison`

Compare capabilities with another provider.

**Returns:** `{ betterAt: string[], worseAt: string[], similar: string[] }`

#### `checkDeprecationStatus(): DeprecationStatus`

Check for deprecated models and warnings based on training data cutoff dates.

**Returns:** `{ hasDeprecated: boolean, deprecatedModels: string[], warnings: string[] }`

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

## Links

- [StarCoder2 on Hugging Face](https://huggingface.co/bigcode/starcoder2-15b)
- [BigCode Project](https://www.bigcode-project.org/)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/starcoder` - StarCoder provider implementation
- `@anyai/core` - Core interfaces and types
