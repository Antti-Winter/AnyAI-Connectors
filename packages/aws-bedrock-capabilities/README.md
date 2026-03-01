# @anyai/aws-bedrock-capabilities

Capabilities metadata for the AWS Bedrock provider in the AnyAI platform. Provides structured information about AWS Bedrock models, features, pricing, and supported languages.

## Features

- ✅ **Provider Metadata**: Comprehensive information about AWS Bedrock capabilities
- ✅ **Multi-Model Support**: Claude, Nova, and Titan model families
- ✅ **Feature Definitions**: Streaming, function calling, vision, video, guardrails, batch inference
- ✅ **Pricing Data**: Up-to-date pricing for all models (includes 50% batch discount)
- ✅ **Internationalization**: Support for multiple languages (en, fi, sv)
- ✅ **Auto-Registration**: Automatically registers with AnyAI capabilities registry
- ✅ **Enterprise Features**: VPC, IAM, CloudWatch, model customization

## Installation

```bash
pnpm add @anyai/aws-bedrock-capabilities @anyai/core
```

## Basic Usage

```typescript
import { BedrockCapabilities } from '@anyai/aws-bedrock-capabilities';

// Create capabilities instance
const capabilities = new BedrockCapabilities();

// Get provider information
console.log(capabilities.providerName); // "AWS Bedrock"
console.log(capabilities.providerVersion); // "1.0.0"

// Get manifest
const manifest = capabilities.getManifest();
console.log(manifest.modalities); // ["text", "image", "video", "audio"]
console.log(manifest.supportedLanguages); // ["en", "fi", "sv"]
```

## Features

### Model Information

```typescript
// List all models
const models = capabilities.getModels();
console.log(models.models.length); // 11 models

// Get specific model
const claude35 = capabilities.getModel('anthropic.claude-3-5-sonnet-20240620-v1:0');
console.log(claude35?.name); // "Claude 3.5 Sonnet"
console.log(claude35?.contextWindow); // 200000
console.log(claude35?.maxOutputTokens); // 8192

// Check model capabilities
const novaPro = capabilities.getModel('amazon.nova-pro-v1:0');
console.log(novaPro?.supportedModalities); // ["text", "image", "video"]
```

### Feature Detection

```typescript
// Check feature support
console.log(capabilities.hasFeature('streaming')); // true
console.log(capabilities.hasFeature('toolUse')); // true
console.log(capabilities.hasFeature('vision')); // true
console.log(capabilities.hasFeature('video')); // true
console.log(capabilities.hasFeature('guardrails')); // true
console.log(capabilities.hasFeature('batchInference')); // true
console.log(capabilities.hasFeature('enterpriseFeatures')); // true

// Get feature details
const features = capabilities.getFeatures();
console.log(features.toolUse.supportedModels); // Claude models
console.log(features.contextWindow.maxTokens); // 300000 (Nova models)
console.log(features.batchInference.discount); // 0.5 (50% off)
```

### Pricing Information

```typescript
const pricing = capabilities.getPricing();

// Get model pricing
const claudePricing = pricing.models['anthropic.claude-3-5-sonnet-20240620-v1:0'];
console.log(claudePricing.input); // 3.0 (per 1M tokens)
console.log(claudePricing.output); // 15.0 (per 1M tokens)

// Estimate costs
const cost = capabilities.estimateCost('anthropic.claude-3-5-sonnet-20240620-v1:0', 1000, 500);
console.log(`Estimated cost: $${cost.toFixed(4)}`); // $0.0105

// Check batch inference discount
console.log(pricing.features.batchInference.discount); // 0.5 (50% off)
console.log(pricing.features.batchInference.turnaroundTime); // "24 hours"
```

### Model Recommendations

```typescript
// Get cheapest model
const cheapest = capabilities.getRecommendedModel({
  prioritizeCost: true,
});
console.log(cheapest); // "amazon.nova-micro-v1:0"

// Get fastest model
const fastest = capabilities.getRecommendedModel({
  prioritizeSpeed: true,
});
console.log(fastest); // "anthropic.claude-3-haiku-20240307-v1:0"

// Get latest model
const latest = capabilities.getRecommendedModel({
  prioritizeLatestModel: true,
});
console.log(latest); // "anthropic.claude-3-5-sonnet-20240620-v1:0"

// Get model with specific requirements
const visionModel = capabilities.getRecommendedModel({
  requiresVision: true,
  requiresTools: true,
  prioritizeCost: true,
});
console.log(visionModel); // Claude 3 Haiku

// Get embedding model
const embeddingModel = capabilities.getRecommendedEmbeddingModel({
  prioritizeCost: true,
});
console.log(embeddingModel); // "amazon.titan-embed-text-v2:0"
```

### AI-Readable Descriptions

```typescript
// Get description for AI consumption
const description = capabilities.getAIReadableDescription('en');
console.log(description);
/*
Provider: AWS Bedrock
Version: 1.0.0 (API: 2023-11-01)

Key Features:
  - Real-time streaming
  - Function calling and tool use (Claude models)
  - Image understanding (Claude 3, Nova models)
  - Video understanding (Nova models)
  - Large context window up to 300K tokens
  - Batch inference with 50% discount
  - AWS Bedrock Guardrails for content safety
  - Enterprise security (VPC, IAM, CloudWatch, model customization)
  - Fine-tuning and continued pre-training
  - Cross-region inference for high availability

Available Models:
  - Claude 3.5 Sonnet: Most intelligent Claude model | $3.0/$15.0 per 1M tokens
  - Amazon Nova Pro: Highest capability multimodal model | $0.8/$3.2 per 1M tokens
  ...
*/
```

### Internationalization

```typescript
// Get translations in different languages
const enValue = capabilities.resolveI18nKey('provider.name', 'en');
console.log(enValue); // "AWS Bedrock"

const fiValue = capabilities.resolveI18nKey('provider.description', 'fi');
console.log(fiValue); // "Pääsy useisiin perusmalleihin yritystason AWS-turvallisuudella"

const svValue = capabilities.resolveI18nKey('features.streaming', 'sv');
console.log(svValue); // "Realtidsströmning av svar"

// Get supported languages
const languages = capabilities.getSupportedLanguages();
console.log(languages); // ["en", "fi", "sv"]
```

### Provider Comparison

```typescript
import { OpenAICapabilities } from '@anyai/openai-capabilities';

const bedrock = new BedrockCapabilities();
const openai = new OpenAICapabilities();

const comparison = bedrock.compareTo(openai);
console.log('Better at:', comparison.betterAt); // ["video", "guardrails", "batchInference", ...]
console.log('Worse at:', comparison.worseAt); // []
console.log('Similar:', comparison.similar); // ["streaming", "toolUse", "vision", ...]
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
import '@anyai/aws-bedrock-capabilities';
import { registry } from '@anyai/core';

// Capabilities are now available in the registry
const capabilities = registry.get('llm', 'AWS Bedrock');
console.log(capabilities?.providerName); // "AWS Bedrock"
```

## Capabilities Structure

### Manifest (`capabilities/manifest.json`)

- Provider name, version, and API version
- Supported modalities (text, image, video, audio)
- Supported languages (en, fi, sv)
- Metadata (homepage, documentation)

### Models (`capabilities/models.json`)

- 11 models across 3 families:
  - Anthropic Claude (3.5 Sonnet, 3 Opus, 3 Sonnet, 3 Haiku)
  - Amazon Nova (Pro, Lite, Micro)
  - Amazon Titan (Text Express, Text Lite, Embed v1, Embed v2)
- Model IDs, names, and descriptions
- Context window and max output tokens
- Supported modalities per model
- Model-specific capabilities (tool use, vision, embeddings)
- Pricing information
- Training data cutoff dates

### Features (`capabilities/features.json`)

- **streaming**: Real-time response streaming
- **toolUse**: Function calling (Claude models only)
- **vision**: Image understanding (Claude 3, Nova)
- **video**: Video understanding (Nova models, up to 6 hours)
- **contextWindow**: Up to 300K tokens (Nova)
- **batchInference**: 50% cost discount, 24-hour turnaround
- **guardrails**: AWS Bedrock Guardrails with PII redaction
- **enterpriseFeatures**: VPC, IAM, CloudWatch, model customization
- **modelCustomization**: Fine-tuning and continued pre-training
- **crossRegion**: Multi-region inference routing

### Pricing (`capabilities/pricing.json`)

- Input/output token prices per 1M tokens
- Currency (USD) and unit information
- Model-specific pricing
- Batch inference discount (50%)
- Cross-region routing availability
- Model customization pricing notes

### i18n (`capabilities/i18n/`)

- Translations for provider, models, and features
- Support for English (en), Finnish (fi), Swedish (sv)

## API Reference

### Properties

- `providerName: string` - Provider name ("AWS Bedrock")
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

```typescript
interface UseCaseOptions {
  requiresVision?: boolean;
  requiresTools?: boolean;
  requiresEmbeddings?: boolean;
  prioritizeCost?: boolean;
  prioritizeSpeed?: boolean;
  prioritizeLatestModel?: boolean;
}
```

#### `getRecommendedEmbeddingModel(useCase: EmbeddingUseCaseOptions): string`

Get recommended embedding model.

```typescript
interface EmbeddingUseCaseOptions {
  prioritizeCost?: boolean;
  requiresHighDimension?: boolean;
}
```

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
- [@anyai/aws-bedrock](../aws-bedrock) - AWS Bedrock provider implementation
