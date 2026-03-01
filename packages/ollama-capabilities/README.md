# @anyai/ollama-capabilities

Provider capabilities metadata for Ollama - Contains models, pricing, features, and translations.

## Overview

This package provides static metadata about the Ollama provider, including:

- **Models**: Available Ollama models with specifications
- **Pricing**: Cost information (all FREE for local execution)
- **Features**: Supported capabilities (streaming, tool use, vision, embeddings, etc.)
- **i18n**: Translations in English, Finnish, and Swedish

This package is **separate** from `@anyai/ollama` to maintain zero coupling between provider implementation and metadata.

## Installation

```bash
npm install @anyai/ollama-capabilities @anyai/core
```

or

```bash
pnpm add @anyai/ollama-capabilities @anyai/core
```

## Usage

### Auto-Registration

The capabilities are automatically registered to the global registry when imported:

```typescript
import '@anyai/ollama-capabilities';
import { registry } from '@anyai/core';

// Capabilities are now available in the global registry
const capabilities = registry.get('llm', 'Ollama');
```

### Manual Usage

```typescript
import { OllamaCapabilities } from '@anyai/ollama-capabilities';

const capabilities = new OllamaCapabilities();

// Get AI-readable description
const description = capabilities.getAIReadableDescription('en');
console.log(description);

// Get manifest data
const manifest = capabilities.getManifest();
console.log('Provider:', manifest.provider.name);
console.log('Version:', manifest.provider.version);

// Get available models
const models = capabilities.getModels();
console.log('Available models:', models.models.length);

// Get pricing information
const pricing = capabilities.getPricing();
console.log('Cost model:', pricing.notes);

// Get features
const features = capabilities.getFeatures();
console.log('Supports streaming:', features.streaming?.supported);
console.log('Supports vision:', features.vision?.supported);
```

### Cost Estimation

```typescript
const capabilities = new OllamaCapabilities();

// Estimate cost (always returns 0.0 for Ollama)
const cost = capabilities.estimateCost('llama3.1:8b', 1000, 500);
console.log('Cost:', cost); // 0.0 USD (FREE)
```

### Model Recommendations

```typescript
const capabilities = new OllamaCapabilities();

// Get recommended model for a use case
const modelId = capabilities.getRecommendedModel({
  requiresVision: true,
  prioritizeCost: true, // All Ollama models are free
});
console.log('Recommended model:', modelId);

// Prioritize speed
const fastModel = capabilities.getRecommendedModel({
  prioritizeSpeed: true,
});
console.log('Fastest model:', fastModel);
```

### Hardware Requirements

```typescript
const capabilities = new OllamaCapabilities();

// Get hardware requirements for a model
const requirements = capabilities.getHardwareRequirements('llama3.1:70b');
console.log('Minimum RAM:', requirements.minRAM);
console.log('Recommended RAM:', requirements.recommendedRAM);
console.log('GPU recommended:', requirements.gpuRecommended);
```

### Model Capabilities

```typescript
const capabilities = new OllamaCapabilities();

// Check if model supports embeddings
const isEmbedding = capabilities.isEmbeddingModel('nomic-embed-text');
console.log('Is embedding model:', isEmbedding);

// Check if model supports vision
const hasVision = capabilities.isVisionModel('llama3.2-vision');
console.log('Supports vision:', hasVision);

// Check if model supports tools
const supportsTools = capabilities.supportsTools('llama3.1:8b');
console.log('Supports tool use:', supportsTools);
```

### Translations

```typescript
const capabilities = new OllamaCapabilities();

// Resolve i18n key in different languages
const nameEn = capabilities.resolveI18nKey('provider.name', 'en');
const nameFi = capabilities.resolveI18nKey('provider.name', 'fi');
const nameSv = capabilities.resolveI18nKey('provider.name', 'sv');

console.log('English:', nameEn); // "Ollama"
console.log('Finnish:', nameFi); // "Ollama"
console.log('Swedish:', nameSv); // "Ollama"
```

### Feature Checks

```typescript
const capabilities = new OllamaCapabilities();

// Check if feature is supported
console.log('Has streaming:', capabilities.hasFeature('streaming'));
console.log('Has tool use:', capabilities.hasFeature('toolUse'));
console.log('Has vision:', capabilities.hasFeature('vision'));
console.log('Has embeddings:', capabilities.hasFeature('embeddings'));
console.log('Has local execution:', capabilities.hasFeature('localExecution'));
console.log('Has offline mode:', capabilities.hasFeature('offline'));
```

### Model Details

```typescript
const capabilities = new OllamaCapabilities();

// Get specific model information
const model = capabilities.getModel('llama3.1:8b');

if (model) {
  console.log('Model ID:', model.id);
  console.log('Model name:', model.name);
  console.log('Description:', model.description);
  console.log('Context window:', model.contextWindow);
  console.log('Max output tokens:', model.maxOutputTokens);
  console.log('Modalities:', model.supportedModalities);
  console.log('Price:', model.pricing); // null (FREE)
}
```

## Data Structure

### Manifest (`capabilities/manifest.json`)

```json
{
  "provider": {
    "name": "Ollama",
    "version": "1.0.0",
    "apiVersion": "0.5.14"
  },
  "modalities": ["text", "image", "embeddings"],
  "supportedLanguages": ["en", "fi", "sv"],
  "metadata": {
    "lastManualUpdate": "2025-01-20T00:00:00Z",
    "autoUpdateEnabled": false,
    "homepage": "https://ollama.com",
    "documentation": "https://github.com/ollama/ollama",
    "apiDocs": "https://github.com/ollama/ollama/blob/main/docs/api.md"
  },
  "authentication": {
    "type": "none",
    "description": "No API key required. Ollama runs locally."
  }
}
```

### Models (`capabilities/models.json`)

Contains detailed information about 10+ Ollama models including:

- Llama 3.1 (8B, 70B, 405B)
- DeepSeek R1
- Qwen 3
- Mistral
- Phi-4
- Llama 3.2 Vision
- Nomic Embed Text

### Pricing (`capabilities/pricing.json`)

All models are **FREE** - local execution with zero API costs.

### Features (`capabilities/features.json`)

Supported features:

- ✅ Streaming
- ✅ Tool Use
- ✅ Vision (select models)
- ✅ Embeddings
- ✅ Local Execution
- ✅ Offline Mode
- ✅ Model Management
- ✅ Custom Models
- ✅ Quantization

### Translations (`capabilities/i18n/`)

Available in:

- 🇬🇧 English (`en.json`)
- 🇫🇮 Finnish (`fi.json`)
- 🇸🇪 Swedish (`sv.json`)

## API Reference

### OllamaCapabilities Class

Extends `BaseProviderCapabilities` from `@anyai/core`.

#### Methods

- `getAIReadableDescription(language?: string): string` - Get human/AI-readable description
- `estimateCost(modelId: string, inputTokens: number, outputTokens: number): number` - Always returns 0.0
- `getRecommendedModel(useCase): string` - Get recommended model based on requirements
- `getHardwareRequirements(modelId: string)` - Get RAM/GPU requirements
- `isEmbeddingModel(modelId: string): boolean` - Check if model is for embeddings
- `isVisionModel(modelId: string): boolean` - Check if model supports vision
- `supportsTools(modelId: string): boolean` - Check if model supports function calling
- `getManifest(): CapabilitiesManifest` - Get manifest data
- `getModels(): ModelsData` - Get models data
- `getPricing(): PricingData` - Get pricing data
- `getFeatures(): FeaturesData` - Get features data
- `hasFeature(featureName: string): boolean` - Check if feature is supported
- `getModel(modelId: string): CapabilitiesModelInfo | undefined` - Get specific model
- `resolveI18nKey(key: string, language?: string): string` - Resolve translation key

## Testing

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Run linter
pnpm lint

# Build
pnpm build
```

## Zero Coupling Architecture

This package is intentionally **separate** from `@anyai/ollama`:

- ✅ **No code dependencies** between provider and capabilities
- ✅ **Independent versioning** - metadata can be updated without code changes
- ✅ **Clean separation** - implementation vs. metadata
- ✅ **Auto-registration** - capabilities register themselves to global registry

## Contributing

When adding new Ollama models:

1. Update `capabilities/models.json` with model specifications
2. Add translations to `capabilities/i18n/*.json`
3. Update `capabilities/features.json` if new features are added
4. Run tests to ensure data integrity

## License

MIT

## Related Packages

- [@anyai/core](../core) - Core types and base classes
- [@anyai/ollama](../ollama) - Ollama provider implementation

## Resources

- [Ollama Official Website](https://ollama.com)
- [Ollama Model Library](https://ollama.com/library)
- [AnyAI Documentation](../../README.md)
