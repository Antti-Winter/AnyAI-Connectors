# @anyai/polycoder-capabilities

PolyCoder capabilities metadata for AnyAI - JSON-based provider capabilities for the PolyCoder 2.7B open-source code generation model.

## Features

- **Manifest metadata**: Provider name, version, API version, authentication, and rate limits
- **Model information**: PolyCoder 2.7B with 2048 token context window and 1024 max output tokens
- **Pricing data**: Free via Hugging Face Inference API (rate-limited)
- **Feature flags**: Code completion, generation, review, explanation, local deployment, batch processing, containerization
- **i18n support**: English (en), Finnish (fi), and Swedish (sv) translations
- **AI-readable descriptions**: Generate provider summaries for AI consumption
- **Provider comparison**: Compare capabilities with other providers
- **Deprecation checks**: Detect outdated models based on training data cutoff
- **Cost estimation**: Estimate usage costs per model
- **Use case recommendations**: Get recommended settings for code-completion, code-generation, code-review, code-explanation, and batch-processing
- **Auto-registration**: Automatically registers with the AnyAI capabilities registry on import

## Installation

```bash
pnpm add @anyai/polycoder-capabilities
# or
npm install @anyai/polycoder-capabilities
```

## Quick Start

```typescript
import { PolyCoderCapabilities } from '@anyai/polycoder-capabilities';

const capabilities = new PolyCoderCapabilities();

// Get provider manifest
const manifest = capabilities.getManifest();
console.log('Provider: ' + manifest.provider.name);
console.log('Supported languages: ' + manifest.supportedLanguages.join(', '));

// Get AI-readable description
const description = capabilities.getAIReadableDescription('en');
console.log(description);

// Get recommended settings for a use case
const settings = capabilities.getRecommendedSettings('code-completion');
console.log('Recommended model: ' + settings.model);
console.log('Temperature: ' + settings.temperature);
```

## Supported Languages

- C
- C#
- C++
- Go
- Java
- JavaScript
- PHP
- Python
- Ruby
- Rust
- Scala
- TypeScript
- Haskell

## API Reference

### `constructor()`

Creates a new PolyCoderCapabilities instance. Loads all capability data from the `capabilities/` directory.

### `getManifest(): ProviderManifest`

Returns the provider manifest with metadata, modalities, supported languages, authentication, and rate limits.

**Returns:**

- `provider`: Provider name (`PolyCoder`), version, and API version
- `modalities`: Supported modalities (`code`)
- `supportedLanguages`: Array of 13 programming languages
- `authentication`: API key authentication details (Bearer token)
- `rateLimits`: 100 requests/minute, 100K tokens/minute

### `getModels(): ModelsData`

Returns information about available models.

**Returns:**

- `models`: Array containing PolyCoder 2.7B model
  - `id`: `NinedayWang/PolyCoder-2.7B`
  - `contextWindow`: 2048
  - `maxOutputTokens`: 1024
  - `trainingDataCutoff`: `2022-06`

### `getPricing(): PricingData`

Returns pricing information for all models.

**Returns:**

- `currency`: `USD`
- `models`: Pricing per model (all free: $0.00/1M tokens)
- `notes`: Pricing notes including free tier, self-hosting, and MIT license details

### `getFeatures(): FeaturesData`

Returns feature support flags.

**Supported features:**

- `codeCompletion` - Code completion using GPT-2 architecture trained on 249GB of code
- `codeGeneration` - Generate code functions across 12 programming languages
- `codeReview` - Basic code review with pattern-based issue detection
- `codeExplanation` - Code explanation based on learned code patterns
- `multiLanguageSupport` - Support for 12 programming languages
- `streaming` - Real-time streaming responses
- `contextWindow` - 2048 token context window
- `localDeployment` - Full local deployment with open-source MIT-licensed weights
- `mitLicense` - MIT license for free commercial and non-commercial use
- `containerizable` - Deployable in Docker containers
- `batchProcessing` - Batch processing support for multiple requests

### `getAIReadableDescription(language?: string): string`

Generate an AI-readable description of PolyCoder capabilities.

**Parameters:**

- `language` (optional): Language code (`en`, `fi`, `sv`). Defaults to `en`.

**Returns:** Formatted description string including provider info, key features, available models, and supported languages.

### `compareTo(other: BaseProviderCapabilities): ComparisonResult`

Compare this provider's capabilities with another.

**Parameters:**

- `other` (required): Another provider's capabilities instance

**Returns:**

- `betterAt`: Features this provider supports but the other does not
- `worseAt`: Features the other supports but this provider does not
- `similar`: Features both providers support

### `checkDeprecationStatus(): DeprecationStatus`

Check if any models have outdated training data (more than 2 years old).

**Returns:**

- `hasDeprecated`: Whether any models are flagged
- `deprecatedModels`: Array of deprecated model IDs
- `warnings`: Human-readable warning messages

**Note:** PolyCoder's training data cutoff is 2022-06, so it will be flagged as deprecated after 2024.

### `estimateCost(modelId: string, inputTokens: number, outputTokens: number): number`

Estimate usage cost in USD.

**Parameters:**

- `modelId` (required): Model ID (e.g., `NinedayWang/PolyCoder-2.7B`)
- `inputTokens` (required): Number of input tokens
- `outputTokens` (required): Number of output tokens

**Returns:** Cost in USD (always 0 for free models). Throws if model ID is unknown.

### `getRecommendedSettings(useCase: string): Record<string, string | number | boolean>`

Get recommended configuration for a specific use case.

**Use cases:**

- `code-completion` - Fast completion with 2.7B model (temp: 0.2, max: 256)
- `code-generation` - Code generation across 12 languages (temp: 0.3, max: 512)
- `code-review` - Basic review with pattern-based detection (temp: 0.3, max: 512)
- `code-explanation` - Code explanation from learned patterns (temp: 0.5, max: 512)
- `batch-processing` - Batch processing multiple requests (temp: 0.2, max: 256)

## Advanced Usage

### Auto-Registration

The package auto-registers with the AnyAI capabilities registry when imported:

```typescript
import '@anyai/polycoder-capabilities';
import { registry } from '@anyai/core';

// PolyCoder capabilities are now available in the registry
const isRegistered = registry.has('codegen', 'PolyCoder');
console.log('Registered: ' + isRegistered); // true
```

### Provider Comparison

```typescript
import { PolyCoderCapabilities } from '@anyai/polycoder-capabilities';
import { CodeGeeXCapabilities } from '@anyai/codegeex-capabilities';

const polycoder = new PolyCoderCapabilities();
const codegeex = new CodeGeeXCapabilities();

const comparison = polycoder.compareTo(codegeex);
console.log('Better at: ' + comparison.betterAt.join(', '));
console.log('Worse at: ' + comparison.worseAt.join(', '));
console.log('Similar: ' + comparison.similar.join(', '));
```

### Deprecation Monitoring

```typescript
const capabilities = new PolyCoderCapabilities();
const status = capabilities.checkDeprecationStatus();

if (status.hasDeprecated) {
  console.warn('Deprecated models found:');
  for (const warning of status.warnings) {
    console.warn('  ' + warning);
  }
}
```

### Cost Estimation

```typescript
const capabilities = new PolyCoderCapabilities();

// PolyCoder is free via Hugging Face
const cost = capabilities.estimateCost('NinedayWang/PolyCoder-2.7B', 10000, 5000);
console.log('Estimated cost: $' + cost.toFixed(4)); // $0.0000
```

### Multilingual Descriptions

```typescript
const capabilities = new PolyCoderCapabilities();

// English
console.log(capabilities.getAIReadableDescription('en'));

// Finnish
console.log(capabilities.getAIReadableDescription('fi'));

// Swedish
console.log(capabilities.getAIReadableDescription('sv'));
```

## Error Handling

```typescript
import { PolyCoderCapabilities } from '@anyai/polycoder-capabilities';

const capabilities = new PolyCoderCapabilities();

try {
  const cost = capabilities.estimateCost('unknown-model', 1000, 500);
} catch (error) {
  if (error instanceof Error) {
    console.error('Error: ' + error.message);
  }
}
```

## License

MIT

## Links

- [PolyCoder on Hugging Face](https://huggingface.co/NinedayWang/PolyCoder-2.7B)
- [PolyCoder GitHub (Code-LMs)](https://github.com/VHellendoorn/Code-LMs)
- [Hugging Face Inference API Docs](https://huggingface.co/docs/api-inference)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/polycoder` - PolyCoder provider implementation
- `@anyai/core` - Core interfaces and types
