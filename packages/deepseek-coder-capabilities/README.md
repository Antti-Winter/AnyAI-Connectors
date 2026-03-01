# @anyai/deepseek-coder-capabilities

Capabilities metadata for the DeepSeek Coder provider in the AnyAI platform. Provides structured information about DeepSeek Coder models, features, pricing (with context caching), and supported languages.

## Features

- **Provider Metadata**: Comprehensive information about DeepSeek Coder capabilities
- **Model Information**: Details for DeepSeek Chat and DeepSeek Reasoner models
- **Feature Definitions**: Code completion, FIM, context caching, reasoning, function calling, JSON output, off-peak discounts
- **Pricing Data**: Detailed pricing with context caching support (up to 74% cost reduction)
- **Internationalization**: Support for multiple languages (en, fi, sv)
- **Auto-Registration**: Automatically registers with AnyAI capabilities registry
- **Cost Estimation**: Estimate usage costs with configurable cache hit rates
- **Deprecation Checking**: Detect models with outdated training data
- **Use Case Recommendations**: Get recommended settings for code-completion, code-generation, code-review, complex-reasoning, and code-explanation

## Installation

```bash
pnpm add @anyai/deepseek-coder-capabilities @anyai/core
# or
npm install @anyai/deepseek-coder-capabilities @anyai/core
```

## Quick Start

```typescript
import { DeepSeekCoderCapabilities } from '@anyai/deepseek-coder-capabilities';

const capabilities = new DeepSeekCoderCapabilities();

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

Creates a new DeepSeekCoderCapabilities instance. Loads all capability data from the `capabilities/` directory.

### `getManifest(): ProviderManifest`

Returns the provider manifest with metadata, modalities, supported languages, authentication, and rate limits.

**Returns:**

- `provider`: Provider name (`DeepSeek Coder`), version (`1.0.0`), and API version (`v1`)
- `modalities`: Supported modalities (`code`)
- `supportedLanguages`: Array of 13 programming languages
- `authentication`: API key authentication details (Bearer token)
- `rateLimits`: 60 requests/minute, 1M tokens/minute

### `getModels(): ModelsData`

Returns information about available models.

**Returns:**

- `models`: Array containing 2 DeepSeek Coder models
  - `deepseek-chat` - Fast, non-thinking mode for code completion and generation (128K context, 8,192 max output)
  - `deepseek-reasoner` - Thinking mode with exposed reasoning process for complex code problems (128K context, 8,192 max output)

### `getPricing(): PricingData`

Returns pricing information for all models.

**Returns:**

- `currency`: `USD`
- `unit`: `1M tokens`
- `models`:
  - `deepseek-chat`: Input $0.27/1M, Output $1.10/1M, Cached Input $0.07/1M
  - `deepseek-reasoner`: Input $0.55/1M, Output $2.19/1M, Cached Input $0.14/1M
- `features`: Context caching (74% discount), off-peak discounts (50-75% during 16:30-00:30 UTC)
- `notes`: Pricing notes about caching and off-peak discounts

### `getFeatures(): FeaturesData`

Returns feature support flags.

**Supported features:**

- `codeCompletion` - Intelligent code completion with FIM (Fill-in-the-Middle)
- `codeGeneration` - Generate complete code functions and classes from natural language
- `codeReview` - Automated code review with issue detection and suggestions
- `codeExplanation` - Explain code functionality in natural language
- `fillInTheMiddle` - FIM support for inline code completion
- `contextCaching` - Built-in context caching for up to 74% cost reduction
- `reasoning` - Advanced reasoning mode with exposed thought process (deepseek-reasoner model)
- `functionCalling` - OpenAI-compatible function calling
- `jsonOutput` - Structured JSON output mode
- `offPeakDiscounts` - 50-75% cost reduction during off-peak hours (16:30-00:30 UTC)
- `multiLanguageSupport` - Support for 13+ programming languages
- `longContext` - 128K token context window
- `streaming` - Real-time streaming responses
- `openaiCompatible` - OpenAI-compatible API for easy migration

### `getAIReadableDescription(language?: string): string`

Generate an AI-readable description of DeepSeek Coder capabilities.

**Parameters:**

- `language` (optional): Language code (`en`, `fi`, `sv`). Defaults to `en`.

**Returns:** Formatted description string including provider info, key features, available models with pricing, and supported languages.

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

**Note:** DeepSeek Coder's training data cutoff is 2024-10, so models will not be flagged until after 2026.

### `estimateCost(modelId: string, inputTokens: number, outputTokens: number, cacheHitRate?: number): number`

Estimate usage cost in USD with context caching support.

**Parameters:**

- `modelId` (required): Model ID (e.g., `deepseek-chat`)
- `inputTokens` (required): Number of input tokens
- `outputTokens` (required): Number of output tokens
- `cacheHitRate` (optional): Cache hit rate from 0.0 to 1.0 (default: 0.5)

**Returns:** Cost in USD. Throws if model ID is unknown.

### `getRecommendedSettings(useCase: string): Record<string, string | number | boolean>`

Get recommended configuration for a specific use case.

**Use cases:**

- `code-completion` - Fast completion with deepseek-chat (temp: 0.3, max: 500)
- `code-generation` - Balanced creativity with deepseek-chat (temp: 0.5, max: 2000)
- `code-review` - Consistent review with deepseek-chat (temp: 0.3, max: 2000)
- `complex-reasoning` - Advanced reasoning with deepseek-reasoner (temp: 0.6, max: 4000)
- `code-explanation` - Clear explanations with deepseek-chat (temp: 0.5, max: 1500)

## Advanced Usage

### Auto-Registration

The package auto-registers with the AnyAI capabilities registry when imported:

```typescript
import '@anyai/deepseek-coder-capabilities';
import { registry } from '@anyai/core';

// DeepSeek Coder capabilities are now available in the registry
const isRegistered = registry.has('codegen', 'DeepSeek Coder');
console.log('Registered: ' + isRegistered); // true
```

### Provider Comparison

```typescript
import { DeepSeekCoderCapabilities } from '@anyai/deepseek-coder-capabilities';
import { CodeLlamaCapabilities } from '@anyai/code-llama-capabilities';

const deepseek = new DeepSeekCoderCapabilities();
const codellama = new CodeLlamaCapabilities();

const comparison = deepseek.compareTo(codellama);
console.log('Better at: ' + comparison.betterAt.join(', '));
console.log('Worse at: ' + comparison.worseAt.join(', '));
console.log('Similar: ' + comparison.similar.join(', '));
```

### Deprecation Monitoring

```typescript
const capabilities = new DeepSeekCoderCapabilities();
const status = capabilities.checkDeprecationStatus();

if (status.hasDeprecated) {
  console.warn('Deprecated models found:');
  for (const warning of status.warnings) {
    console.warn('  ' + warning);
  }
}
```

### Cost Estimation with Caching

```typescript
const capabilities = new DeepSeekCoderCapabilities();

// Cost without caching (0% cache hits)
const costNoCaching = capabilities.estimateCost('deepseek-chat', 1000000, 500000, 0);
console.log('Without caching: $' + costNoCaching.toFixed(4));

// Cost with 50% cache hits (default)
const costWithCaching = capabilities.estimateCost('deepseek-chat', 1000000, 500000, 0.5);
console.log('With 50% caching: $' + costWithCaching.toFixed(4));

// Cost with 100% cache hits
const costFullCaching = capabilities.estimateCost('deepseek-chat', 1000000, 500000, 1.0);
console.log('With 100% caching: $' + costFullCaching.toFixed(4));
```

### Multilingual Descriptions

```typescript
const capabilities = new DeepSeekCoderCapabilities();

// English
console.log(capabilities.getAIReadableDescription('en'));

// Finnish
console.log(capabilities.getAIReadableDescription('fi'));

// Swedish
console.log(capabilities.getAIReadableDescription('sv'));
```

## Error Handling

```typescript
import { DeepSeekCoderCapabilities } from '@anyai/deepseek-coder-capabilities';

const capabilities = new DeepSeekCoderCapabilities();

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
- Context window (128,000 tokens) and max output tokens (8,192)
- Training data cutoff dates (2024-10)
- Per-model pricing with cached input prices

### Features (`capabilities/features.json`)

- Code completion, code generation, FIM support
- Context caching, reasoning, function calling, JSON output
- Off-peak discounts, OpenAI compatibility
- Context window information, streaming support

### Pricing (`capabilities/pricing.json`)

- Per-model pricing with input, output, and cached input rates
- Context caching feature (74% discount)
- Off-peak discount feature (50-75% during 16:30-00:30 UTC)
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

- [DeepSeek Coder](https://www.deepseek.com)
- [DeepSeek API Documentation](https://api-docs.deepseek.com)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/deepseek-coder` - DeepSeek Coder provider implementation
- `@anyai/core` - Core interfaces and types
