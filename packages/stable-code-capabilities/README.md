# @anyai/stable-code-capabilities

Stable Code 3B base capabilities metadata for AnyAI - JSON-based provider capabilities and i18n support.

## Features

- **JSON-based capabilities**: Machine-readable manifest, models, pricing, and features data
- **i18n support**: Translations in English, Finnish, and Swedish
- **Auto-registration**: Automatically registers with the AnyAI capability registry on import
- **AI-readable descriptions**: Generate provider descriptions for AI consumption
- **Provider comparison**: Compare capabilities with other providers
- **Deprecation checking**: Detect outdated models based on training data cutoff
- **Cost estimation**: Estimate usage costs (free via Hugging Face)
- **Recommended settings**: Get optimal configuration for different use cases

## Installation

```bash
pnpm add @anyai/stable-code-capabilities @anyai/core
# or
npm install @anyai/stable-code-capabilities @anyai/core
```

## Quick Start

```typescript
import { StableCodeCapabilities } from '@anyai/stable-code-capabilities';

const capabilities = new StableCodeCapabilities();

// Get provider manifest
const manifest = capabilities.getManifest();
console.log('Provider: ' + manifest.provider.name);
console.log('Version: ' + manifest.provider.version);

// Get available models
const models = capabilities.getModels();
for (const model of models.models) {
  console.log('Model: ' + model.name + ' (' + model.id + ')');
  console.log('Context window: ' + String(model.contextWindow));
}

// Get AI-readable description
const description = capabilities.getAIReadableDescription('en');
console.log(description);
```

## API Reference

### `constructor()`

Creates a new StableCodeCapabilities instance. Loads all capability data from the `capabilities/` directory.

### `getManifest(): ProviderManifest`

Get the provider manifest with metadata, authentication info, modalities, supported languages, and rate limits.

### `getModels(): ModelsData`

Get available models with context window, max output tokens, training data cutoff, and pricing information.

**Available models:**

- `stabilityai/stable-code-3b` - Stable Code 3B base model (16,384 context window)

### `getPricing(): PricingData`

Get pricing information. Stable Code is free via Hugging Face Inference API (with rate limits).

### `getFeatures(): FeaturesData`

Get supported features including code completion, FIM, edge deployment, context window, and streaming.

### `getAIReadableDescription(language?: string): string`

Generate an AI-readable description of the provider capabilities. Supports `en`, `fi`, and `sv` language codes.

### `compareTo(other: BaseProviderCapabilities): ComparisonResult`

Compare this provider's capabilities with another provider.

**Returns:**

- `betterAt`: Features this provider supports but the other does not
- `worseAt`: Features the other provider supports but this one does not
- `similar`: Features both providers support

### `checkDeprecationStatus(): DeprecationStatus`

Check if any models have outdated training data (more than 2 years old).

**Returns:**

- `hasDeprecated`: Whether any models are considered outdated
- `deprecatedModels`: Array of outdated model IDs
- `warnings`: Array of warning messages

### `estimateCost(modelId: string, inputTokens: number, outputTokens: number): number`

Estimate cost for a given usage. Returns 0 for all models (free tier).

### `getRecommendedSettings(useCase: string): Record<string, string | number | boolean>`

Get recommended configuration for a specific use case.

**Supported use cases:**

- `code-completion` - Fast code completion (temperature: 0.2, maxTokens: 512)
- `code-generation` - Code generation with FIM (temperature: 0.3, maxTokens: 1024)
- `code-review` - Code review via completion (temperature: 0.3, maxTokens: 1024)
- `code-explanation` - Code explanation (temperature: 0.5, maxTokens: 512)

## Advanced Usage

### Auto-Registration

The capabilities are automatically registered with the AnyAI registry when the package is imported:

```typescript
import '@anyai/stable-code-capabilities';
import { registry } from '@anyai/core';

// Capabilities are now available in the registry
const isRegistered = registry.has('codegen', 'StableCode');
console.log('Registered: ' + String(isRegistered)); // true
```

### Provider Comparison

Compare Stable Code with another provider:

```typescript
import { StableCodeCapabilities } from '@anyai/stable-code-capabilities';

const stableCode = new StableCodeCapabilities();
const otherProvider = getOtherProviderCapabilities();

const comparison = stableCode.compareTo(otherProvider);
console.log('Better at: ' + comparison.betterAt.join(', '));
console.log('Worse at: ' + comparison.worseAt.join(', '));
console.log('Similar: ' + comparison.similar.join(', '));
```

### Multilingual Descriptions

Get provider descriptions in different languages:

```typescript
const capabilities = new StableCodeCapabilities();

// English
console.log(capabilities.getAIReadableDescription('en'));

// Finnish
console.log(capabilities.getAIReadableDescription('fi'));

// Swedish
console.log(capabilities.getAIReadableDescription('sv'));
```

## Error Handling

```typescript
try {
  const cost = capabilities.estimateCost('unknown-model', 1000, 500);
} catch (error) {
  console.error('Error: ' + (error as Error).message);
  // "Pricing not available for model unknown-model"
}
```

## License

MIT

## Links

- [Stable Code on Hugging Face](https://huggingface.co/stabilityai/stable-code-3b)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/stable-code` - Stable Code 3B base provider implementation
- `@anyai/stable-code-instruct-capabilities` - Instruction-tuned variant capabilities
- `@anyai/core` - Core interfaces and types
