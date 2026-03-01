# @anyai/codegeex-capabilities

CodeGeeX4 capabilities metadata for AnyAI - JSON-based provider capabilities for the CodeGeeX code generation model by Tsinghua University.

## Features

- **Manifest metadata**: Provider name, version, API version, authentication, and rate limits
- **Model information**: CodeGeeX4 All 9B with 128K context window and 4096 max output tokens
- **Pricing data**: Free via Hugging Face Inference API (rate-limited)
- **Feature flags**: Code completion, generation, review, explanation, FIM, function calling, repository QA, code interpreter
- **i18n support**: English (en), Finnish (fi), and Swedish (sv) translations
- **AI-readable descriptions**: Generate provider summaries for AI consumption
- **Provider comparison**: Compare capabilities with other providers
- **Deprecation checks**: Detect outdated models based on training data cutoff
- **Cost estimation**: Estimate usage costs per model
- **Use case recommendations**: Get recommended settings for code-completion, code-generation, code-review, repository-qa, and code-explanation
- **Auto-registration**: Automatically registers with the AnyAI capabilities registry on import

## Installation

```bash
pnpm add @anyai/codegeex-capabilities
# or
npm install @anyai/codegeex-capabilities
```

## Quick Start

```typescript
import { CodeGeeXCapabilities } from '@anyai/codegeex-capabilities';

const capabilities = new CodeGeeXCapabilities();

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

- TypeScript
- JavaScript
- Python
- Java
- C#
- Go
- Rust
- C++
- C
- Ruby
- PHP
- Swift
- Kotlin

## API Reference

### `constructor()`

Creates a new CodeGeeXCapabilities instance. Loads all capability data from the `capabilities/` directory.

### `getManifest(): ProviderManifest`

Returns the provider manifest with metadata, modalities, supported languages, authentication, and rate limits.

**Returns:**

- `provider`: Provider name (`CodeGeeX`), version, and API version
- `modalities`: Supported modalities (`code`)
- `supportedLanguages`: Array of 13 programming languages
- `authentication`: API key authentication details (Bearer token)
- `rateLimits`: 100 requests/minute, 100K tokens/minute

### `getModels(): ModelsData`

Returns information about available models.

**Returns:**

- `models`: Array containing CodeGeeX4 All 9B model
  - `id`: `THUDM/codegeex4-all-9b`
  - `contextWindow`: 131072 (128K)
  - `maxOutputTokens`: 4096
  - `trainingDataCutoff`: `2024-06`

### `getPricing(): PricingData`

Returns pricing information for all models.

**Returns:**

- `currency`: `USD`
- `models`: Pricing per model (all free: $0.00/1M tokens)
- `notes`: Pricing notes including free tier details and self-hosting options

### `getFeatures(): FeaturesData`

Returns feature support flags.

**Supported features:**

- `codeCompletion` - Intelligent code completion with GLM-4-9B backbone
- `codeGeneration` - Natural language to code generation
- `codeReview` - Automated code review with issue detection
- `codeExplanation` - Code explanation in natural language
- `fillInTheMiddle` - FIM support with CodeGeeX FIM tokens
- `instructionTuned` - ChatML format instruction tuning
- `functionCalling` - Tool-augmented code generation
- `repositoryQA` - Repository-level question answering
- `codeInterpreter` - Built-in code interpreter
- `contextWindow` - 128K token context window
- `streaming` - Real-time streaming responses
- `multiLanguageSupport` - 300+ programming languages

### `getAIReadableDescription(language?: string): string`

Generate an AI-readable description of CodeGeeX capabilities.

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

### `estimateCost(modelId: string, inputTokens: number, outputTokens: number): number`

Estimate usage cost in USD.

**Parameters:**

- `modelId` (required): Model ID (e.g., `THUDM/codegeex4-all-9b`)
- `inputTokens` (required): Number of input tokens
- `outputTokens` (required): Number of output tokens

**Returns:** Cost in USD (always 0 for free models). Throws if model ID is unknown.

### `getRecommendedSettings(useCase: string): Record<string, string | number | boolean>`

Get recommended configuration for a specific use case.

**Use cases:**

- `code-completion` - Fast completion with 9B model (temp: 0.2, max: 512)
- `code-generation` - Code generation with instruction tuning (temp: 0.3, max: 2048)
- `code-review` - Comprehensive review with ChatML (temp: 0.3, max: 2048)
- `repository-qa` - Repository-level Q&A with 128K context (temp: 0.4, max: 2048)
- `code-explanation` - Clear explanations (temp: 0.5, max: 1024)

## Advanced Usage

### Auto-Registration

The package auto-registers with the AnyAI capabilities registry when imported:

```typescript
import '@anyai/codegeex-capabilities';
import { registry } from '@anyai/core';

// CodeGeeX capabilities are now available in the registry
const isRegistered = registry.has('codegen', 'CodeGeeX');
console.log('Registered: ' + isRegistered); // true
```

### Provider Comparison

```typescript
import { CodeGeeXCapabilities } from '@anyai/codegeex-capabilities';
import { PolyCoderCapabilities } from '@anyai/polycoder-capabilities';

const codegeex = new CodeGeeXCapabilities();
const polycoder = new PolyCoderCapabilities();

const comparison = codegeex.compareTo(polycoder);
console.log('Better at: ' + comparison.betterAt.join(', '));
console.log('Worse at: ' + comparison.worseAt.join(', '));
console.log('Similar: ' + comparison.similar.join(', '));
```

### Deprecation Monitoring

```typescript
const capabilities = new CodeGeeXCapabilities();
const status = capabilities.checkDeprecationStatus();

if (status.hasDeprecated) {
  for (const warning of status.warnings) {
    console.warn(warning);
  }
}
```

### Cost Estimation

```typescript
const capabilities = new CodeGeeXCapabilities();

// CodeGeeX4 is free via Hugging Face
const cost = capabilities.estimateCost('THUDM/codegeex4-all-9b', 10000, 5000);
console.log('Estimated cost: $' + cost.toFixed(4)); // $0.0000
```

### Multilingual Descriptions

```typescript
const capabilities = new CodeGeeXCapabilities();

// English
console.log(capabilities.getAIReadableDescription('en'));

// Finnish
console.log(capabilities.getAIReadableDescription('fi'));

// Swedish
console.log(capabilities.getAIReadableDescription('sv'));
```

## Error Handling

```typescript
import { CodeGeeXCapabilities } from '@anyai/codegeex-capabilities';

const capabilities = new CodeGeeXCapabilities();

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

- [CodeGeeX Homepage](https://codegeex.cn)
- [CodeGeeX4 on Hugging Face](https://huggingface.co/THUDM/codegeex4-all-9b)
- [Hugging Face Inference API Docs](https://huggingface.co/docs/api-inference)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/codegeex` - CodeGeeX provider implementation
- `@anyai/core` - Core interfaces and types
