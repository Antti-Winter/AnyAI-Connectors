# @anyai/code-llama-capabilities

Capabilities metadata for the Code Llama provider in the AnyAI platform. Provides structured information about Code Llama models, features, pricing, and supported languages.

## Features

- **Provider Metadata**: Comprehensive information about Code Llama capabilities
- **Model Information**: Details for Code Llama 7B, 13B, 34B, and 70B parameter models
- **Feature Definitions**: FIM support, code completion, code generation, code review, code explanation, multi-language, streaming
- **Pricing Data**: Free-tier pricing for all models via Hugging Face Inference API
- **Internationalization**: Support for multiple languages (en, fi, sv)
- **Auto-Registration**: Automatically registers with AnyAI capabilities registry
- **Cost Estimation**: Estimate usage costs (always $0 for free-tier models)
- **Deprecation Checking**: Detect models with outdated training data
- **Use Case Recommendations**: Get recommended settings for code-completion, code-generation, code-review, complex-tasks, and code-explanation

## Installation

```bash
pnpm add @anyai/code-llama-capabilities @anyai/core
# or
npm install @anyai/code-llama-capabilities @anyai/core
```

## Quick Start

```typescript
import { CodeLlamaCapabilities } from '@anyai/code-llama-capabilities';

const capabilities = new CodeLlamaCapabilities();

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

Creates a new CodeLlamaCapabilities instance. Loads all capability data from the `capabilities/` directory.

### `getManifest(): ProviderManifest`

Returns the provider manifest with metadata, modalities, supported languages, authentication, and rate limits.

**Returns:**

- `provider`: Provider name (`Code Llama`), version (`1.0.0`), and API version (`v1`)
- `modalities`: Supported modalities (`code`)
- `supportedLanguages`: Array of 13 programming languages
- `authentication`: API key authentication details (Bearer token)
- `rateLimits`: 100 requests/minute, 100K tokens/minute

### `getModels(): ModelsData`

Returns information about available models.

**Returns:**

- `models`: Array containing 4 Code Llama models
  - `codellama/CodeLlama-7b-hf` - 7B parameters, 16,384 context window, 4,096 max output tokens
  - `codellama/CodeLlama-13b-hf` - 13B parameters, 16,384 context window, 4,096 max output tokens
  - `codellama/CodeLlama-34b-hf` - 34B parameters, 16,384 context window, 4,096 max output tokens
  - `codellama/CodeLlama-70b-hf` - 70B parameters, 16,384 context window, 4,096 max output tokens

### `getPricing(): PricingData`

Returns pricing information for all models.

**Returns:**

- `currency`: `USD`
- `unit`: `1M tokens`
- `models`: Pricing per model (all free: $0.00/1M tokens)
- `notes`: Pricing notes including free tier, self-hosting, and commercial pricing options

### `getFeatures(): FeaturesData`

Returns feature support flags.

**Supported features:**

- `codeCompletion` - Intelligent code completion with Fill-in-the-Middle (FIM) support
- `codeGeneration` - Generate complete code functions and classes from natural language
- `codeReview` - Automated code review with issue detection and suggestions
- `codeExplanation` - Explain code functionality in natural language
- `fillInTheMiddle` - FIM support for inline code completion and infilling
- `multiLanguageSupport` - Support for 13+ programming languages
- `streaming` - Real-time streaming responses for code generation
- `openSource` - Open-source model by Meta, free to use with various hosting options
- `multipleModelSizes` - Available in 7B, 13B, 34B, and 70B parameter sizes
- `contextWindow` - 16K token context window for base models
- `huggingFaceIntegration` - Seamless integration via Hugging Face Inference API
- `customizableParameters` - Control temperature, max tokens, and multiple completion candidates
- `lowLatency` - Fast inference times, especially with smaller models (7B, 13B)

### `getAIReadableDescription(language?: string): string`

Generate an AI-readable description of Code Llama capabilities.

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

**Note:** Code Llama's training data cutoff is 2023-09, so models will be flagged as deprecated after 2025.

### `estimateCost(modelId: string, inputTokens: number, outputTokens: number): number`

Estimate usage cost in USD.

**Parameters:**

- `modelId` (required): Model ID (e.g., `codellama/CodeLlama-7b-hf`)
- `inputTokens` (required): Number of input tokens
- `outputTokens` (required): Number of output tokens

**Returns:** Cost in USD (always 0 for free models). Throws if model ID is unknown.

### `getRecommendedSettings(useCase: string): Record<string, string | number | boolean>`

Get recommended configuration for a specific use case.

**Use cases:**

- `code-completion` - Fast code completion with 7B model (temp: 0.2, max: 512)
- `code-generation` - Balanced generation with 13B model (temp: 0.3, max: 1024)
- `code-review` - Comprehensive review with 34B model (temp: 0.3, max: 2048)
- `complex-tasks` - Complex tasks with 70B model (temp: 0.4, max: 4096)
- `code-explanation` - Clear explanations with 13B model (temp: 0.5, max: 1024)

## Advanced Usage

### Auto-Registration

The package auto-registers with the AnyAI capabilities registry when imported:

```typescript
import '@anyai/code-llama-capabilities';
import { registry } from '@anyai/core';

// Code Llama capabilities are now available in the registry
const isRegistered = registry.has('codegen', 'Code Llama');
console.log('Registered: ' + isRegistered); // true
```

### Provider Comparison

```typescript
import { CodeLlamaCapabilities } from '@anyai/code-llama-capabilities';
import { StarCoderCapabilities } from '@anyai/starcoder-capabilities';

const codellama = new CodeLlamaCapabilities();
const starcoder = new StarCoderCapabilities();

const comparison = codellama.compareTo(starcoder);
console.log('Better at: ' + comparison.betterAt.join(', '));
console.log('Worse at: ' + comparison.worseAt.join(', '));
console.log('Similar: ' + comparison.similar.join(', '));
```

### Deprecation Monitoring

```typescript
const capabilities = new CodeLlamaCapabilities();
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
const capabilities = new CodeLlamaCapabilities();

// Code Llama is free via Hugging Face
const cost = capabilities.estimateCost('codellama/CodeLlama-7b-hf', 10000, 5000);
console.log('Estimated cost: $' + cost.toFixed(4)); // $0.0000
```

### Multilingual Descriptions

```typescript
const capabilities = new CodeLlamaCapabilities();

// English
console.log(capabilities.getAIReadableDescription('en'));

// Finnish
console.log(capabilities.getAIReadableDescription('fi'));

// Swedish
console.log(capabilities.getAIReadableDescription('sv'));
```

## Error Handling

```typescript
import { CodeLlamaCapabilities } from '@anyai/code-llama-capabilities';

const capabilities = new CodeLlamaCapabilities();

try {
  const cost = capabilities.estimateCost('unknown-model', 1000, 500);
} catch (error) {
  if (error instanceof Error) {
    console.error('Error: ' + error.message);
  }
}
```

## Capabilities Structure

### Manifest (`capabilities/manifest.json`)

- Provider name, version, and API version
- Supported modalities (code)
- Supported languages
- Authentication and rate limit information

### Models (`capabilities/models.json`)

- Model IDs, names, and descriptions
- Context window (16,384 tokens) and max output tokens (4,096)
- Training data cutoff dates (2023-09)

### Features (`capabilities/features.json`)

- Code completion, code generation, FIM support
- Code review, code explanation
- Multiple model sizes, streaming, open-source
- Context window information

### Pricing (`capabilities/pricing.json`)

- Free-tier pricing for all models
- Currency and unit information
- Pricing notes

### i18n (`capabilities/i18n/`)

- Translations for provider, models, and features
- Support for English (en), Finnish (fi), and Swedish (sv)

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

- [Code Llama on Hugging Face](https://huggingface.co/codellama)
- [Meta AI - Code Llama](https://ai.meta.com/llama/)
- [Code Llama Documentation](https://huggingface.co/docs/transformers/model_doc/code_llama)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/code-llama` - Code Llama provider implementation
- `@anyai/core` - Core interfaces and types
