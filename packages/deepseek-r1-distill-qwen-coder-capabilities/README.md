# @anyai/deepseek-r1-distill-qwen-coder-capabilities

Capabilities metadata for DeepSeek R1 Distill Qwen Coder provider - reasoning-enhanced code generation distilled from DeepSeek-R1.

## Features

- **Chain-of-thought reasoning**: Built-in `<think>` tokens for transparent problem solving
- **Multiple model sizes**: 1.5B, 7B, 14B, 32B, and 70B parameter variants
- **128K context window**: Handle large codebases with 131,072 token context
- **Competitive programming**: CodeForces 1691 rating on the 70B model
- **OpenAI-compatible API**: Drop-in replacement for OpenAI API endpoints
- **Instruction-tuned**: Knowledge distilled from DeepSeek-R1 for superior code understanding
- **13 programming languages**: TypeScript, JavaScript, Python, Java, C#, Go, Rust, C++, C, Ruby, PHP, Swift, Kotlin
- **i18n support**: English, Finnish, and Swedish localizations
- **Cost estimation**: Built-in pricing calculator for all model variants
- **Use case recommendations**: Pre-configured settings for code completion, generation, review, and competitive programming

## Installation

```bash
pnpm add @anyai/deepseek-r1-distill-qwen-coder-capabilities
# or
npm install @anyai/deepseek-r1-distill-qwen-coder-capabilities
```

## Quick Start

```typescript
import { DeepSeekR1DistillQwenCoderCapabilities } from '@anyai/deepseek-r1-distill-qwen-coder-capabilities';

const capabilities = new DeepSeekR1DistillQwenCoderCapabilities();

// Get provider manifest
const manifest = capabilities.getManifest();
console.log('Provider: ' + manifest.provider.name);
console.log('API Version: ' + manifest.provider.apiVersion);

// List available models
const models = capabilities.getModels();
for (const model of models.models) {
  console.log(model.name + ' (' + model.id + ') - ' + model.contextWindow + ' tokens');
}

// Get AI-readable description
const description = capabilities.getAIReadableDescription('en');
console.log(description);
```

## Available Models

| Model                         | Parameters | Input Price | Output Price | Context |
| ----------------------------- | ---------- | ----------- | ------------ | ------- |
| DeepSeek-R1-Distill-Qwen-1.5B | 1.5B       | $0.18/M     | $0.18/M      | 128K    |
| DeepSeek-R1-Distill-Qwen-7B   | 7B         | $0.27/M     | $0.27/M      | 128K    |
| DeepSeek-R1-Distill-Qwen-14B  | 14B        | $0.27/M     | $0.27/M      | 128K    |
| DeepSeek-R1-Distill-Qwen-32B  | 32B        | $0.27/M     | $0.27/M      | 128K    |
| DeepSeek-R1-Distill-Qwen-70B  | 70B        | $0.72/M     | $0.72/M      | 128K    |

## API Reference

### `constructor()`

Creates a new DeepSeekR1DistillQwenCoderCapabilities instance. Loads capability metadata from JSON files including manifest, models, pricing, features, and i18n data.

### `getManifest(): ProviderManifest`

Returns the provider manifest with metadata, authentication, rate limits, and supported modalities.

**Returns:**

- `provider`: Provider name, version, and API version
- `modalities`: Supported modalities (e.g., `['code']`)
- `supportedLanguages`: List of supported programming languages
- `authentication`: API authentication details
- `rateLimits`: Request and token rate limits

### `getModels(): ModelsData`

Returns information about all available models.

**Returns:**

- `models`: Array of model objects with id, name, description, context window, max output tokens, capabilities, and pricing

### `getPricing(): PricingData`

Returns pricing information for all models.

**Returns:**

- `currency`: Pricing currency (USD)
- `models`: Map of model ID to input/output pricing per million tokens
- `notes`: Additional pricing notes

### `getFeatures(): Record<string, FeatureInfo>`

Returns supported features and their descriptions.

**Returns:**

- Map of feature names to feature info objects with `supported` flag and `description`

### `getAIReadableDescription(language?: string): string`

Generates a human/AI-readable text description of the provider capabilities.

**Parameters:**

- `language` (optional): Language code (`'en'`, `'fi'`, `'sv'`). Defaults to `'en'`

**Returns:**

- Multi-line string describing the provider, features, and available models

### `compareTo(other: BaseProviderCapabilities): ComparisonResult`

Compares this provider's features against another provider.

**Parameters:**

- `other` (required): Another BaseProviderCapabilities instance to compare against

**Returns:**

- `betterAt`: Features this provider supports that the other does not
- `worseAt`: Features the other provider supports that this does not
- `similar`: Features both providers support

### `checkDeprecationStatus(): DeprecationStatus`

Checks if any models have outdated training data.

**Returns:**

- `hasDeprecated`: Whether any models are potentially outdated
- `deprecatedModels`: List of model IDs with old training data
- `warnings`: Human-readable warning messages

### `estimateCost(modelId: string, inputTokens: number, outputTokens: number): number`

Estimates the cost for a given number of input and output tokens.

**Parameters:**

- `modelId` (required): The model ID (e.g., `'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B'`)
- `inputTokens` (required): Number of input tokens
- `outputTokens` (required): Number of output tokens

**Returns:**

- Estimated cost in USD

**Throws:**

- `Error` if pricing is not available for the specified model

### `getRecommendedSettings(useCase: string): Record<string, string | number | boolean>`

Returns recommended configuration settings for a specific use case.

**Parameters:**

- `useCase` (required): One of `'code-completion'`, `'code-generation'`, `'code-review'`, `'code-explanation'`, `'competitive-programming'`, `'edge-deployment'`

**Returns:**

- Object with `model`, `temperature`, `maxTokens`, and `description` fields

## Advanced Usage

### Cost Estimation

```typescript
const capabilities = new DeepSeekR1DistillQwenCoderCapabilities();

// Estimate cost for 1M input tokens and 500K output tokens on 32B model
const cost = capabilities.estimateCost('deepseek-ai/DeepSeek-R1-Distill-Qwen-32B', 1000000, 500000);
console.log('Estimated cost: $' + cost.toFixed(4));
```

### Comparing Providers

```typescript
const r1Capabilities = new DeepSeekR1DistillQwenCoderCapabilities();
const otherCapabilities = new SomeOtherCapabilities();

const comparison = r1Capabilities.compareTo(otherCapabilities);
console.log('Better at: ' + comparison.betterAt.join(', '));
console.log('Worse at: ' + comparison.worseAt.join(', '));
console.log('Similar: ' + comparison.similar.join(', '));
```

### Use Case Recommendations

```typescript
const capabilities = new DeepSeekR1DistillQwenCoderCapabilities();

// Get settings for competitive programming
const settings = capabilities.getRecommendedSettings('competitive-programming');
console.log('Model: ' + settings.model); // deepseek-ai/DeepSeek-R1-Distill-Qwen-70B
console.log('Temperature: ' + settings.temperature); // 0.2

// Get settings for edge deployment
const edge = capabilities.getRecommendedSettings('edge-deployment');
console.log('Model: ' + edge.model); // deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B
```

### i18n Support

```typescript
const capabilities = new DeepSeekR1DistillQwenCoderCapabilities();

// English description
console.log(capabilities.getAIReadableDescription('en'));

// Finnish description
console.log(capabilities.getAIReadableDescription('fi'));

// Swedish description
console.log(capabilities.getAIReadableDescription('sv'));
```

### Auto-Registration

The package auto-registers with the AnyAI capabilities registry on import:

```typescript
import '@anyai/deepseek-r1-distill-qwen-coder-capabilities';
import { registry } from '@anyai/core';

// Capabilities are now available in the registry
const hasProvider = registry.has('codegen', 'DeepSeekR1DistillQwenCoder');
console.log('Registered: ' + hasProvider); // true
```

## Error Handling

Methods throw standard JavaScript errors on failure:

```typescript
import { DeepSeekR1DistillQwenCoderCapabilities } from '@anyai/deepseek-r1-distill-qwen-coder-capabilities';

const capabilities = new DeepSeekR1DistillQwenCoderCapabilities();

try {
  const cost = capabilities.estimateCost('unknown-model', 1000, 500);
} catch (error) {
  const err = error as Error;
  console.error('Error: ' + err.message);
  // "Pricing not available for model unknown-model"
}
```

## License

MIT

## Links

- [DeepSeek R1 Documentation](https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Qwen-32B)
- [Hugging Face API Docs](https://huggingface.co/docs/api-inference)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/deepseek-r1-distill-qwen-coder` - Provider implementation
- `@anyai/core` - Core interfaces and types
