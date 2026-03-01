# @anyai/claude-capabilities

Capabilities metadata for the Anthropic Claude provider in the AnyAI platform. Provides structured information about Claude models, features, pricing, and supported languages.

## Features

- ✅ **Provider Metadata**: Comprehensive information about Claude capabilities
- ✅ **Model Information**: Details for Sonnet 4.5, Opus 4.1, Haiku 3.5, and more
- ✅ **Feature Definitions**: Streaming, tool use, vision, prompt caching, extended thinking
- ✅ **Pricing Data**: Up-to-date pricing for all models and features
- ✅ **Internationalization**: Support for multiple languages (en, fi, sv)
- ✅ **Auto-Registration**: Automatically registers with AnyAI capabilities registry

## Installation

```bash
pnpm add @anyai/claude-capabilities @anyai/core
```

## Basic Usage

```typescript
import { ClaudeCapabilities } from '@anyai/claude-capabilities';

// Create capabilities instance
const capabilities = new ClaudeCapabilities();

// Get provider information
console.log(capabilities.providerName); // "Anthropic Claude"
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
console.log(models.models.length); // 6

// Get specific model
const sonnet45 = capabilities.getModel('claude-sonnet-4-5-20250929');
console.log(sonnet45?.name); // "Claude Sonnet 4.5"
console.log(sonnet45?.contextWindow); // 200000
console.log(sonnet45?.maxOutputTokens); // 8192
```

### Feature Detection

```typescript
// Check feature support
console.log(capabilities.hasFeature('streaming')); // true
console.log(capabilities.hasFeature('toolUse')); // true
console.log(capabilities.hasFeature('vision')); // true
console.log(capabilities.hasFeature('promptCaching')); // true
console.log(capabilities.hasFeature('extendedThinking')); // true

// Get feature details
const features = capabilities.getFeatures();
console.log(features.toolUse.maxToolsPerRequest); // 64
console.log(features.vision.maxImagesPerRequest); // 20
console.log(features.promptCaching.minCacheSize); // 1024 tokens
```

### Pricing Information

```typescript
const pricing = capabilities.getPricing();

// Get model pricing
const sonnet45Pricing = pricing.models['claude-sonnet-4-5-20250929'];
console.log(sonnet45Pricing.input); // 3.0 (per 1M tokens)
console.log(sonnet45Pricing.output); // 15.0 (per 1M tokens)

// Estimate costs
const cost = capabilities.estimateCost('claude-sonnet-4-5-20250929', 1000, 500);
console.log(`Estimated cost: $${cost.toFixed(4)}`); // $0.0105
```

### Model Recommendations

```typescript
// Get cheapest model
const cheapest = capabilities.getRecommendedModel({
  prioritizeCost: true,
});
console.log(cheapest); // "claude-3-haiku-20240307"

// Get fastest model
const fastest = capabilities.getRecommendedModel({
  prioritizeSpeed: true,
});
console.log(fastest); // "claude-3-5-haiku-20241022"

// Get model with specific requirements
const visionModel = capabilities.getRecommendedModel({
  requiresVision: true,
  requiresTools: true,
  prioritizeCost: true,
});
console.log(visionModel); // "claude-3-haiku-20240307"

// Get model with extended thinking
const thinkingModel = capabilities.getRecommendedModel({
  requiresExtendedThinking: true,
});
console.log(thinkingModel); // "claude-3-7-sonnet-20250219"

// Get model with prompt caching
const cachingModel = capabilities.getRecommendedModel({
  requiresPromptCaching: true,
  prioritizeCost: true,
});
console.log(cachingModel); // All models support caching
```

### AI-Readable Descriptions

```typescript
// Get description for AI consumption
const description = capabilities.getAIReadableDescription('en');
console.log(description);
/*
Provider: Anthropic Claude
Version: 1.0.0 (API: 2023-06-01)

Key Features:
  - Real-time streaming
  - Tool use and function calling
  - Multimodal vision
  - Prompt caching for cost reduction
  - Extended thinking capabilities
  - Large context windows (200K tokens)

Available Models:
  - Claude Sonnet 4.5 (claude-sonnet-4-5-20250929): Highest intelligence across most tasks | $3.0/$15.0 per 1M tokens
  ...
*/
```

### Internationalization

```typescript
// Get translations in different languages
const enValue = capabilities.resolveI18nKey('provider.name', 'en');
console.log(enValue); // "Anthropic Claude"

const fiValue = capabilities.resolveI18nKey('provider.description', 'fi');
console.log(fiValue); // "Edistyneet tekoälym Anthropic Claude"

const svValue = capabilities.resolveI18nKey('features.streaming', 'sv');
console.log(svValue); // "Realtidsströmning"

// Get supported languages
const languages = capabilities.getSupportedLanguages();
console.log(languages); // ["en", "fi", "sv"]
```

### Provider Comparison

```typescript
import { OpenAICapabilities } from '@anyai/openai-capabilities';

const claude = new ClaudeCapabilities();
const openai = new OpenAICapabilities();

const comparison = claude.compareTo(openai);
console.log('Better at:', comparison.betterAt); // ["promptCaching", "extendedThinking"]
console.log('Worse at:', comparison.worseAt); // ["embeddings"]
console.log('Similar:', comparison.similar); // ["streaming", "toolUse", "vision"]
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
import '@anyai/claude-capabilities';
import { registry } from '@anyai/core';

// Capabilities are now available in the registry
const capabilities = registry.get('llm', 'Anthropic Claude');
console.log(capabilities?.providerName); // "Anthropic Claude"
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
- Model-specific capabilities (thinking, caching)
- Pricing information
- Training data cutoff dates

### Features (`capabilities/features.json`)

- Feature support flags
- Feature-specific parameters and limits
- Supported models per feature
- Prompt caching configuration
- Extended thinking parameters

### Pricing (`capabilities/pricing.json`)

- Input/output token prices
- Cached token prices (90% discount)
- Currency and unit information
- Model-specific pricing

### i18n (`capabilities/i18n/`)

- Translations for provider, models, and features
- Support for multiple languages (en, fi, sv)

## API Reference

### Properties

- `providerName: string` - Provider name ("Anthropic Claude")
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

**Use Case Options:**

- `requiresVision?: boolean` - Requires image understanding
- `requiresTools?: boolean` - Requires tool use
- `requiresPromptCaching?: boolean` - Requires prompt caching
- `requiresExtendedThinking?: boolean` - Requires extended thinking
- `prioritizeCost?: boolean` - Prioritize lower cost
- `prioritizeSpeed?: boolean` - Prioritize faster responses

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
- [@anyai/claude](../claude) - Claude provider implementation

## Documentation

For more information about Claude capabilities:

- [Anthropic Documentation](https://docs.anthropic.com/)
- [Model Comparison](https://docs.anthropic.com/en/docs/about-claude/models)
- [Prompt Caching](https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching)
