# @anyai/wizardcoder-capabilities

Capabilities metadata for the WizardCoder provider in the AnyAI platform. Provides structured information about WizardCoder models, features, pricing, and supported languages.

## Features

- ✅ **Provider Metadata**: Comprehensive information about WizardCoder capabilities
- ✅ **Model Information**: Details for WizardCoder 15B V1.0, Python 34B, and 33B V1.1
- ✅ **Feature Definitions**: Instruction tuning, FIM support, code review, boilerplate generation
- ✅ **Pricing Data**: Free-tier pricing for all models via Hugging Face
- ✅ **Internationalization**: Support for multiple languages (en, fi, sv)
- ✅ **Auto-Registration**: Automatically registers with AnyAI capabilities registry
- ✅ **Cost Estimation**: Estimate usage costs (always $0 for free-tier models)
- ✅ **Deprecation Checking**: Detect models with outdated training data

## Installation

```bash
pnpm add @anyai/wizardcoder-capabilities @anyai/core
# or
npm install @anyai/wizardcoder-capabilities @anyai/core
```

## Basic Usage

```typescript
import { WizardCoderCapabilities } from '@anyai/wizardcoder-capabilities';

// Create capabilities instance
const capabilities = new WizardCoderCapabilities();

// Get provider information
console.log(capabilities.providerName); // "WizardCoder"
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
console.log(models.models.length); // 3

// Available models:
// - WizardLM/WizardCoder-15B-V1.0 (8,192 context window)
// - WizardLM/WizardCoder-Python-34B-V1.0 (16,384 context window)
// - WizardLM/WizardCoder-33B-V1.1 (16,384 context window)

// All models have 4,096 max output tokens
```

### Feature Detection

```typescript
const features = capabilities.getFeatures();

console.log(features['codeCompletion']?.supported); // true
console.log(features['codeGeneration']?.supported); // true
console.log(features['codeReview']?.supported); // true
console.log(features['codeExplanation']?.supported); // true
console.log(features['instructionTuned']?.supported); // true
console.log(features['fillInTheMiddle']?.supported); // true
console.log(features['multipleModelSizes']?.supported); // true
console.log(features['automatedBoilerplate']?.supported); // true
console.log(features['contextWindow']['contextWindow']); // 16384
```

### Pricing Information

```typescript
const pricing = capabilities.getPricing();

// All WizardCoder models are free via Hugging Face
console.log(pricing.models['WizardLM/WizardCoder-15B-V1.0'].input); // 0
console.log(pricing.models['WizardLM/WizardCoder-Python-34B-V1.0'].input); // 0
console.log(pricing.models['WizardLM/WizardCoder-33B-V1.1'].input); // 0
console.log(pricing.currency); // "USD"

// Estimate cost (always 0 for free models)
const cost = capabilities.estimateCost('WizardLM/WizardCoder-15B-V1.0', 1000, 500);
console.log(cost); // 0
```

### Recommended Settings

```typescript
// Get recommended settings for different use cases
const completionSettings = capabilities.getRecommendedSettings('code-completion');
// { model: 'WizardLM/WizardCoder-15B-V1.0', temperature: 0.2, maxTokens: 512, ... }

const generationSettings = capabilities.getRecommendedSettings('code-generation');
// { model: 'WizardLM/WizardCoder-33B-V1.1', temperature: 0.3, maxTokens: 1024, ... }

const complexSettings = capabilities.getRecommendedSettings('complex-tasks');
// { model: 'WizardLM/WizardCoder-Python-34B-V1.0', temperature: 0.4, maxTokens: 4096, ... }

// Supported use cases:
// - 'code-completion' - Fast code completion with 15B model
// - 'code-generation' - High-quality generation with 33B model
// - 'code-review' - Comprehensive review with 33B model
// - 'complex-tasks' - Complex Python tasks with 34B model
// - 'code-explanation' - Clear explanations with 15B model
```

### AI-Readable Descriptions

```typescript
// Get description for AI consumption
const description = capabilities.getAIReadableDescription('en');
console.log(description);
// Provider: WizardCoder
// Version: 1.0.0 (API: v1)
//
// Key Features:
//   - Intelligent code completion with instruction-tuned accuracy
//   - Natural language to code generation
//   ...

// Also supports Finnish and Swedish
const fiDesc = capabilities.getAIReadableDescription('fi');
const svDesc = capabilities.getAIReadableDescription('sv');
```

### Provider Comparison

```typescript
import { WizardCoderCapabilities } from '@anyai/wizardcoder-capabilities';

const wizardcoder = new WizardCoderCapabilities();
const other = new WizardCoderCapabilities(); // or another provider's capabilities

const comparison = wizardcoder.compareTo(other);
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
// Models with 2023 training data may be flagged as outdated
```

## Auto-Registration

The capabilities automatically register with the global AnyAI registry on import:

```typescript
import '@anyai/wizardcoder-capabilities';
import { registry } from '@anyai/core';

// Capabilities are now available in the registry
const capabilities = registry.get('codegen', 'WizardCoder');
console.log(capabilities?.providerName); // "WizardCoder"
```

## Capabilities Structure

### Manifest (`capabilities/manifest.json`)

- Provider name, version, and API version
- Supported modalities (code)
- Supported languages (13 programming languages)
- Authentication and rate limit information

### Models (`capabilities/models.json`)

- Model IDs, names, and descriptions
- Context window and max output tokens
- Training data cutoff dates

### Features (`capabilities/features.json`)

- Code completion, generation, review, explanation
- Instruction tuning, FIM, automated boilerplate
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

- `providerName: string` - Provider name ("WizardCoder")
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

- [WizardCoder on Hugging Face](https://huggingface.co/WizardLM/WizardCoder-15B-V1.0)
- [WizardCoder Paper](https://arxiv.org/abs/2306.08568)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/wizardcoder` - WizardCoder provider implementation
- `@anyai/core` - Core interfaces and types
