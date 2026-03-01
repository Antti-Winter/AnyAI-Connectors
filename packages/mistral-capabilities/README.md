# @anyai/mistral-capabilities

Capabilities metadata for the Mistral AI provider in the AnyAI platform. Provides structured information about Mistral AI models, features, pricing, and supported languages.

## Features

- ✅ **Provider Metadata**: Comprehensive information about Mistral AI capabilities
- ✅ **Model Information**: Details for Mistral Large, Pixtral, Codestral, Mistral OCR, Voxtral, and more
- ✅ **Feature Definitions**: Streaming, function calling, vision, Agents API, OCR, audio transcription, code completion
- ✅ **Pricing Data**: Up-to-date pricing for all models and features
- ✅ **Internationalization**: Support for multiple languages (en, fi, sv)
- ✅ **Auto-Registration**: Automatically registers with AnyAI capabilities registry
- ✅ **Mistral-Specific Features**: Agents API (Web Search, Image Generation, Code Execution), OCR, Voxtral, Codestral

## Installation

```bash
pnpm add @anyai/mistral-capabilities @anyai/core
```

## Basic Usage

```typescript
import { MistralCapabilities } from '@anyai/mistral-capabilities';

// Create capabilities instance
const capabilities = new MistralCapabilities();

// Get provider information
console.log(capabilities.providerName); // "Mistral AI"
console.log(capabilities.providerVersion); // "1.0.0"

// Get manifest
const manifest = capabilities.getManifest();
console.log(manifest.modalities); // ["text", "audio"]
console.log(manifest.supportedLanguages); // ["en", "fi", "sv", "de", "fr", ...]
```

## Features

### Model Information

```typescript
// List all models
const models = capabilities.getModels();
console.log(models.models.length); // 9 models

// Get specific model
const mistralLarge = capabilities.getModel('mistral-large-latest');
console.log(mistralLarge?.name); // "Mistral Large"
console.log(mistralLarge?.contextWindow); // 128000
console.log(mistralLarge?.maxOutputTokens); // 8192

// Check model capabilities
const pixtral = capabilities.getModel('pixtral-large-latest');
console.log(pixtral?.supportedModalities); // ["text", "image"]
console.log(pixtral?.capabilities.vision); // true
```

### Feature Detection

```typescript
// Check feature support
console.log(capabilities.hasFeature('streaming')); // true
console.log(capabilities.hasFeature('toolUse')); // true
console.log(capabilities.hasFeature('vision')); // true
console.log(capabilities.hasFeature('agentsAPI')); // true
console.log(capabilities.hasFeature('mistralOCR')); // true
console.log(capabilities.hasFeature('voxtral')); // true
console.log(capabilities.hasFeature('codestral')); // true

// Get feature details
const features = capabilities.getFeatures();
console.log(features.toolUse.maxToolsPerRequest); // 64
console.log(features.vision.maxImagesPerRequest); // 20
console.log(features.agentsAPI.connectors); // { web_search, web_search_premium, image_generation, code_interpreter }
console.log(features.mistralOCR.maxPages); // 100
console.log(features.voxtral.maxDuration); // 3600 (seconds)
console.log(features.codestral.fillInMiddle); // true
```

### Pricing Information

```typescript
const pricing = capabilities.getPricing();

// Get model pricing
const mistralLargePricing = pricing.models['mistral-large-latest'];
console.log(mistralLargePricing.input); // 2.0 (per 1M tokens)
console.log(mistralLargePricing.output); // 6.0 (per 1M tokens)

// Estimate costs
const cost = capabilities.estimateCost('mistral-large-latest', 1000, 500);
console.log(`Estimated cost: $${cost.toFixed(4)}`); // $0.0050

// Compare pricing
const smallPricing = pricing.models['mistral-small-latest'];
console.log(smallPricing.input); // 0.2 (per 1M tokens)
console.log(smallPricing.output); // 0.6 (per 1M tokens)
```

### Model Recommendations

```typescript
// Get cheapest model
const cheapest = capabilities.getRecommendedModel({
  prioritizeCost: true,
});
console.log(cheapest); // "ministral-3b-latest"

// Get model with specific requirements
const visionModel = capabilities.getRecommendedModel({
  requiresVision: true,
  requiresTools: true,
  prioritizeCost: true,
});
console.log(visionModel); // "pixtral-12b-2409"

// Get OCR model
const ocrModel = capabilities.getRecommendedModel({
  requiresOCR: true,
});
console.log(ocrModel); // "mistral-ocr-latest"

// Get audio transcription model
const audioModel = capabilities.getRecommendedModel({
  requiresAudio: true,
});
console.log(audioModel); // "voxtral-mini-latest"

// Get code completion model
const codeModel = capabilities.getRecommendedModel({
  requiresCodeCompletion: true,
});
console.log(codeModel); // "codestral-latest"
```

### AI-Readable Descriptions

```typescript
// Get description for AI consumption
const description = capabilities.getAIReadableDescription('en');
console.log(description);
/*
Provider: Mistral AI
Version: 1.0.0 (API: v1)

Key Features:
  - Real-time streaming
  - Function calling and tool use (up to 64 tools)
  - Image understanding and analysis (up to 20 images)
  - Agents API with Web Search, Image Generation, Code Execution
  - OCR for text extraction from documents (up to 100 pages)
  - Audio transcription with Voxtral (multilingual, up to 1 hour)
  - Fill-in-the-Middle code completion with Codestral
  - Large context window (up to 128K tokens)

Available Models:
  - Mistral Large (mistral-large-latest): Top-tier reasoning | $2.0/$6.0 per 1M tokens
  - Mistral Small (mistral-small-latest): Cost-efficient reasoning | $0.2/$0.6 per 1M tokens
  - Pixtral Large (pixtral-large-latest): Frontier multimodal | $2.0/$6.0 per 1M tokens
  - Pixtral 12B (pixtral-12b-2409): Multimodal vision | $0.15/$0.15 per 1M tokens
  - Codestral (codestral-latest): Code generation | $0.3/$0.9 per 1M tokens
  - Ministral 3B (ministral-3b-latest): Edge inference | $0.04/$0.04 per 1M tokens
  - Ministral 8B (ministral-8b-latest): Low-latency | $0.1/$0.1 per 1M tokens
  - Mistral OCR (mistral-ocr-latest): Text extraction | $2.0/$6.0 per 1M tokens
  - Voxtral Mini (voxtral-mini-latest): Audio transcription | pricing per minute
*/
```

### Internationalization

```typescript
// Get translations in different languages
const enValue = capabilities.resolveI18nKey('provider.name', 'en');
console.log(enValue); // "Mistral AI"

const fiValue = capabilities.resolveI18nKey('provider.description', 'fi');
console.log(fiValue); // "Huippuluokan avoimen lähdekoodin tekoälymalleja"

const svValue = capabilities.resolveI18nKey('features.streaming', 'sv');
console.log(svValue); // "Realtidsströmning av svar"

// Get supported languages
const languages = capabilities.getSupportedLanguages();
console.log(languages); // ["en", "fi", "sv"]
```

### Provider Comparison

```typescript
import { OpenAICapabilities } from '@anyai/openai-capabilities';

const mistral = new MistralCapabilities();
const openai = new OpenAICapabilities();

const comparison = mistral.compareTo(openai);
console.log('Better at:', comparison.betterAt); // ["agentsAPI", "mistralOCR", "voxtral", "codestral"]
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
import '@anyai/mistral-capabilities';
import { registry } from '@anyai/core';

// Capabilities are now available in the registry
const capabilities = registry.get('llm', 'Mistral AI');
console.log(capabilities?.providerName); // "Mistral AI"
```

## Capabilities Structure

### Manifest (`capabilities/manifest.json`)

- Provider name, version, and API version
- Supported modalities (text, audio)
- Supported languages (14 languages)
- Metadata (homepage, documentation)

### Models (`capabilities/models.json`)

- 9 models across multiple categories:
  - **Reasoning**: Mistral Large, Mistral Small
  - **Multimodal**: Pixtral Large, Pixtral 12B
  - **Code**: Codestral
  - **Edge**: Ministral 3B, Ministral 8B
  - **OCR**: Mistral OCR
  - **Audio**: Voxtral Mini
- Model IDs, names, and descriptions
- Context window and max output tokens
- Supported modalities per model
- Model-specific capabilities
- Pricing information
- Training data cutoff dates

### Features (`capabilities/features.json`)

- **streaming**: Real-time response streaming (7 models)
- **toolUse**: Function calling (4 models, up to 64 tools)
- **vision**: Image understanding (3 models, up to 20 images)
- **agentsAPI**: Built-in connectors
  - `web_search`: Basic web search
  - `web_search_premium`: Premium web search
  - `image_generation`: FLUX image generation
  - `code_interpreter`: Code execution via MCP
- **mistralOCR**: Text extraction from documents (PDF, images, up to 100 pages)
- **voxtral**: Audio transcription (multilingual, up to 1 hour)
- **codestral**: Fill-in-the-Middle code completion (32K context)
- **contextWindow**: Up to 128K tokens
- **systemPrompts**: System-level instructions (up to 10K chars)
- **stopSequences**: Custom stop sequences (up to 4, 256 chars each)
- **temperature**: Sampling control (0.0-1.0)
- **topP**: Nucleus sampling (0.0-1.0)

### Pricing (`capabilities/pricing.json`)

- Input/output token prices per 1M tokens
- Currency (USD) and unit information
- Model-specific pricing
- Cost-efficient options (Ministral 3B, Ministral Small)

### i18n (`capabilities/i18n/`)

- Translations for provider, models, and features
- Support for English (en), Finnish (fi), Swedish (sv)

## API Reference

### Properties

- `providerName: string` - Provider name ("Mistral AI")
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
  requiresOCR?: boolean;
  requiresAudio?: boolean;
  requiresCodeCompletion?: boolean;
  prioritizeCost?: boolean;
  prioritizeSpeed?: boolean;
  prioritizeLatestModel?: boolean;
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
- [@anyai/mistral](../mistral) - Mistral AI provider implementation
