# @anyai/replit-code-capabilities

Replit Code v1.5 3B capabilities metadata for AnyAI - JSON-based provider capabilities for the Replit Code open-source code completion models with GQA architecture and broad language support.

## Features

- **Manifest metadata**: Provider name, version, API version, authentication, and rate limits
- **Model information**: Replit Code v1.5 3B (4,096 context) and Replit Code v1 3B (2,048 context)
- **Pricing data**: v1.5 free via self-hosting (Apache-2.0), v1 available via AIML API at $0.105/1M tokens
- **Feature flags**: Code completion, generation, review, explanation, GQA, ALiBi, Flash Attention, local deployment
- **i18n support**: English (en), Finnish (fi), and Swedish (sv) translations
- **AI-readable descriptions**: Generate provider summaries for AI consumption
- **Provider comparison**: Compare capabilities with other providers
- **Deprecation checks**: Detect outdated models based on training data cutoff
- **Cost estimation**: Estimate usage costs per model
- **Use case recommendations**: Get recommended settings for code-completion, code-generation, code-review, and code-explanation
- **Auto-registration**: Automatically registers with the AnyAI capabilities registry on import

## Installation

```bash
pnpm add @anyai/replit-code-capabilities @anyai/core
# or
npm install @anyai/replit-code-capabilities @anyai/core
```

## Quick Start

```typescript
import { ReplitCodeCapabilities } from '@anyai/replit-code-capabilities';

const capabilities = new ReplitCodeCapabilities();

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

**Note:** The model was trained on 30 programming languages (including CSS, HTML, Shell, Scala, Lua, Perl, Haskell, Julia, OCaml, Solidity, Scheme, R, Zig, SQL, Racket, D, JSX), but the AnyAI provider interface supports 13 primary languages.

## API Reference

### `constructor()`

Creates a new ReplitCodeCapabilities instance. Loads all capability data from the `capabilities/` directory.

### `getManifest(): ProviderManifest`

Returns the provider manifest with metadata, modalities, supported languages, authentication, and rate limits.

**Returns:**

- `provider`: Provider name (`ReplitCode`), version (`1.0.0`), and API version (`v1`)
- `modalities`: Supported modalities (`code`)
- `supportedLanguages`: Array of 13 programming languages
- `authentication`: API key authentication details (Bearer token)
- `rateLimits`: 100 requests/minute, 100K tokens/minute

### `getModels(): ModelsData`

Returns information about available models.

**Returns:**

- `models`: Array containing 2 Replit Code models
  - `replit/replit-code-v1_5-3b` - 3.3B parameter model with GQA, trained on 1T tokens across 30 languages (4,096 context, 2,048 max output)
  - `replit/replit-code-v1-3b` - 2.7B parameter predecessor model, trained on 525B tokens across 20 languages (2,048 context, 1,024 max output)

### `getPricing(): PricingData`

Returns pricing information for all models.

**Returns:**

- `currency`: `USD`
- `unit`: `1M tokens`
- `models`:
  - `replit/replit-code-v1_5-3b`: Free ($0.00/1M tokens) via self-hosting or Hugging Face
  - `replit/replit-code-v1-3b`: $0.105/1M tokens input, $0.105/1M tokens output via AIML API
- `features`: Free tier details for v1.5
- `notes`: Pricing notes about self-hosting, AIML API, GGUF quantizations, and Ollama support

### `getFeatures(): FeaturesData`

Returns feature support flags.

**Supported features:**

- `codeCompletion` - Left-to-right code completion with high accuracy across 30 programming languages
- `codeGeneration` - Code generation from code context and comments
- `codeReview` - Code review via completion-style prompting
- `codeExplanation` - Code explanation via completion-style prompting
- `groupedQueryAttention` - GQA with 24 query heads and 8 KV heads for efficient inference
- `alibiPositions` - ALiBi positional embeddings for variable-length context support
- `flashAttention` - Flash Attention support via Triton kernels for optimized GPU inference
- `multiLanguageSupport` - Support for 30 programming languages
- `streaming` - Real-time streaming responses for code generation
- `contextWindow` - 4K token context window (v1.5)
- `localDeployment` - Designed for local and edge deployment with compact 3.3B parameter model
- `customizableParameters` - Configurable temperature, top_p, top_k, and max tokens
- `apacheLicense` - Apache-2.0 license for both code and model weights (v1.5)

### `getAIReadableDescription(language?: string): string`

Generate an AI-readable description of Replit Code capabilities.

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

**Note:** Both Replit Code models have training data cutoffs in 2023, so they will be flagged as deprecated after 2025.

### `estimateCost(modelId: string, inputTokens: number, outputTokens: number): number`

Estimate usage cost in USD.

**Parameters:**

- `modelId` (required): Model ID (e.g., `replit/replit-code-v1_5-3b`)
- `inputTokens` (required): Number of input tokens
- `outputTokens` (required): Number of output tokens

**Returns:** Cost in USD (0 for free v1.5 model, calculated for v1 model). Throws if model ID is unknown.

### `getRecommendedSettings(useCase: string): Record<string, string | number | boolean>`

Get recommended configuration for a specific use case.

**Use cases:**

- `code-completion` - Fast completion with Replit recommended parameters (temp: 0.2, max: 512, topP: 0.95, topK: 4)
- `code-generation` - Code generation with broad language support (temp: 0.3, max: 1024, topP: 0.95, topK: 4)
- `code-review` - Code review via completion-style prompting (temp: 0.3, max: 1024, topP: 0.95, topK: 4)
- `code-explanation` - Clear explanations via completion-style prompting (temp: 0.5, max: 512, topP: 0.95, topK: 4)

## Advanced Usage

### Auto-Registration

The package auto-registers with the AnyAI capabilities registry when imported:

```typescript
import '@anyai/replit-code-capabilities';
import { registry } from '@anyai/core';

// Replit Code capabilities are now available in the registry
const isRegistered = registry.has('codegen', 'ReplitCode');
console.log('Registered: ' + isRegistered); // true
```

### Provider Comparison

```typescript
import { ReplitCodeCapabilities } from '@anyai/replit-code-capabilities';
import { PolyCoderCapabilities } from '@anyai/polycoder-capabilities';

const replit = new ReplitCodeCapabilities();
const polycoder = new PolyCoderCapabilities();

const comparison = replit.compareTo(polycoder);
console.log('Better at: ' + comparison.betterAt.join(', '));
console.log('Worse at: ' + comparison.worseAt.join(', '));
console.log('Similar: ' + comparison.similar.join(', '));
```

### Deprecation Monitoring

```typescript
const capabilities = new ReplitCodeCapabilities();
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
const capabilities = new ReplitCodeCapabilities();

// v1.5 is free via self-hosting
const costV15 = capabilities.estimateCost('replit/replit-code-v1_5-3b', 10000, 5000);
console.log('v1.5 cost: $' + costV15.toFixed(4)); // $0.0000

// v1.0 has paid pricing via AIML API
const costV1 = capabilities.estimateCost('replit/replit-code-v1-3b', 1000000, 1000000);
console.log('v1.0 cost: $' + costV1.toFixed(4)); // $0.2100
```

### Multilingual Descriptions

```typescript
const capabilities = new ReplitCodeCapabilities();

// English
console.log(capabilities.getAIReadableDescription('en'));

// Finnish
console.log(capabilities.getAIReadableDescription('fi'));

// Swedish
console.log(capabilities.getAIReadableDescription('sv'));
```

## Error Handling

```typescript
import { ReplitCodeCapabilities } from '@anyai/replit-code-capabilities';

const capabilities = new ReplitCodeCapabilities();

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
- Context windows (4,096 for v1.5, 2,048 for v1)
- Max output tokens (2,048 for v1.5, 1,024 for v1)
- Training data cutoff dates

### Features (`capabilities/features.json`)

- Code completion, code generation, code review, code explanation
- GQA, ALiBi, Flash Attention architecture features
- Local deployment, streaming, customizable parameters
- Apache-2.0 license, context window information

### Pricing (`capabilities/pricing.json`)

- Free-tier pricing for v1.5 model
- Paid pricing for v1 model ($0.105/1M tokens)
- Free tier feature details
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

- [Replit Code v1.5 3B on Hugging Face](https://huggingface.co/replit/replit-code-v1_5-3b)
- [Replit Code v1.5 Blog Post](https://blog.replit.com/replit-code-v1_5)
- [Hugging Face Inference API Docs](https://huggingface.co/docs/api-inference)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/replit-code` - Replit Code provider implementation
- `@anyai/core` - Core interfaces and types
