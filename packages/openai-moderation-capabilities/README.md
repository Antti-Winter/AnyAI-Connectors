# @anyai/openai-moderation-capabilities

Capabilities metadata package for OpenAI Moderation Provider in the AnyAI ecosystem.

## Purpose

This package provides machine-readable metadata about OpenAI Moderation's capabilities, including models, pricing, features, and multilingual descriptions. It enables AI-to-AI communication and dynamic provider selection in the AnyAI orchestrator.

## Features

- **JSON-based metadata**: All provider information stored in structured JSON files
- **Multilingual support**: Translations available in English, Finnish, and Swedish
- **Dynamic capabilities**: Auto-registers with the global CapabilitiesRegistry
- **Version tracking**: Last update timestamps for all metadata
- **Cost estimation**: Calculate moderation costs (always $0 - free!)
- **Model recommendations**: Get best model for specific use cases
- **Provider comparison**: Compare capabilities with other moderation providers

## Installation

```bash
pnpm add @anyai/openai-moderation-capabilities @anyai/core
```

## Quick Start

```typescript
import { registry } from '@anyai/core';
import '@anyai/openai-moderation-capabilities'; // Auto-registers capabilities

// Get OpenAI Moderation capabilities
const caps = registry.get('moderation', 'OpenAI Moderation');

// Get AI-readable description
console.log(caps.getAIReadableDescription('en'));

// Get models
const models = caps.getModels();
console.log(models.models); // Array of available models

// Get pricing (always free!)
const pricing = caps.getPricing();
console.log(pricing.models['omni-moderation-latest']); // { perRequest: 0.0 }

// Estimate cost
const cost = caps.estimateCost('omni-moderation-latest', 1000); // 0
console.log(`Cost for 1000 requests: $${cost}`);
```

## API Reference

### `getManifest()`

Returns provider manifest with metadata.

```typescript
const manifest = caps.getManifest();
console.log(manifest.provider.name); // "OpenAI Moderation"
console.log(manifest.provider.apiVersion); // "v1"
console.log(manifest.modalities); // ["text", "image"]
```

### `getModels()`

Returns all available models with their capabilities.

```typescript
const models = caps.getModels();
models.models.forEach((model) => {
  console.log(`${model.name} (${model.id})`);
  console.log(`Modalities: ${model.supportedModalities.join(', ')}`);
  console.log(`Price: $${model.pricing.perRequest} per request`);
});
```

**Available Models:**

- `omni-moderation-latest`: Multimodal GPT-4o based model (Free)
- `text-moderation-latest`: Latest text-only model (Free)
- `text-moderation-stable`: Stable text-only model (Free)

### `getPricing()`

Returns pricing information for all models and features.

```typescript
const pricing = caps.getPricing();
console.log(pricing.currency); // "USD"
console.log(pricing.unit); // "per request"
console.log(pricing.models['omni-moderation-latest'].perRequest); // 0.0
```

### `getFeatures()`

Returns all supported features with descriptions.

```typescript
const features = caps.getFeatures();
console.log(features.multimodal.supported); // true
console.log(features.multimodal.modalities); // ["text", "image"]
console.log(features.multilingual.supported); // true
```

**Supported Features:**

- Multimodal text and image moderation
- Comprehensive text content moderation
- AI-powered image content moderation
- 42% improved accuracy across 40+ languages
- 11 comprehensive moderation categories
- Detailed confidence scores for each category
- Configurable threshold values
- Fast real-time moderation
- Free to use with generous rate limits

### `hasFeature(featureName: string): boolean`

Check if a specific feature is supported.

```typescript
console.log(caps.hasFeature('multimodal')); // true
console.log(caps.hasFeature('textModeration')); // true
console.log(caps.hasFeature('videoModeration')); // false
```

### `getModel(modelId: string)`

Get specific model by ID.

```typescript
const model = caps.getModel('omni-moderation-latest');
console.log(model?.name); // "Omni Moderation Latest"
console.log(model?.supportedModalities); // ["text", "image"]
```

### `getSupportedLanguages()`

Get list of supported languages for descriptions.

```typescript
const languages = caps.getSupportedLanguages();
// ['en', 'fi', 'sv']
```

### `getAIReadableDescription(language?: string): string`

Get human/AI-readable description of capabilities.

```typescript
const descEn = caps.getAIReadableDescription('en');
const descFi = caps.getAIReadableDescription('fi');
const descSv = caps.getAIReadableDescription('sv');

console.log(descEn);
// Provider: OpenAI Moderation
// Version: 1.0.0 (API: v1)
//
// Key Features:
//   - Multimodal text and image moderation
//   - Comprehensive text content moderation
//   - ...
//
// Available Models:
//   - Omni Moderation Latest (omni-moderation-latest): ... | Free
//   - ...
```

### `estimateCost(modelId: string, requests: number): number`

Calculate cost for moderation requests.

```typescript
const cost1 = caps.estimateCost('omni-moderation-latest', 100);
console.log(cost1); // 0 (free!)

const cost2 = caps.estimateCost('text-moderation-latest', 10000);
console.log(cost2); // 0 (free!)
```

### `getRecommendedModel(useCase)`

Get recommended model based on priorities.

```typescript
// For highest quality (multimodal)
const qualityModel = caps.getRecommendedModel({
  prioritizeQuality: true,
});
console.log(qualityModel); // "omni-moderation-latest"

// For text-only
const textModel = caps.getRecommendedModel({
  multimodal: false,
});
console.log(textModel); // "text-moderation-latest"

// Default recommendation
const defaultModel = caps.getRecommendedModel({});
console.log(defaultModel); // "omni-moderation-latest"
```

### `compareTo(otherCapabilities)`

Compare features with another provider.

```typescript
import { registry } from '@anyai/core';
import '@anyai/openai-moderation-capabilities';
import '@anyai/other-moderation-capabilities';

const openaiCaps = registry.get('moderation', 'OpenAI Moderation');
const otherCaps = registry.get('moderation', 'Other Provider');

const comparison = openaiCaps.compareTo(otherCaps);
console.log(comparison.betterAt); // Features OpenAI has but other doesn't
console.log(comparison.worseAt); // Features other has but OpenAI doesn't
console.log(comparison.similar); // Features both have
```

### `checkDeprecationStatus()`

Check for deprecated models or features.

```typescript
const status = caps.checkDeprecationStatus();
console.log(status.hasDeprecated); // false
console.log(status.deprecatedModels); // []
console.log(status.warnings); // []
```

## Metadata Structure

### capabilities/manifest.json

- Provider name, version, API version
- Supported modalities (text, image)
- Supported languages (40+)
- Authentication requirements
- Rate limits (60/min, 10000/day)

### capabilities/models.json

- Model IDs and names
- Supported modalities
- Capabilities (multimodal, enhanced accuracy, etc.)
- Categories per model
- Pricing (all free)

### capabilities/pricing.json

- Currency (USD)
- Pricing unit (per request)
- Per-model pricing (all $0.00)
- Pricing notes (free tier information)

### capabilities/features.json

- Feature support flags
- Feature descriptions
- Modalities per feature
- Category descriptions
- Language lists

### capabilities/i18n/

- Translations in multiple languages
- Provider descriptions
- Model descriptions
- Feature names

## Usage in AI Orchestrator

```typescript
import { AIOrchestrator } from '@anyai/orchestrator';
import { registry } from '@anyai/core';
import '@anyai/openai-moderation-capabilities';

const orchestrator = new AIOrchestrator({
  moderationProviders: [{ name: 'OpenAI Moderation', priority: 1 }],
});

// Orchestrator uses capabilities for:
// - Cost estimation (always $0)
// - Provider selection
// - Feature availability checking
// - Model recommendations
```

## Moderation Categories

The capabilities package includes detailed information about all 13 moderation categories:

### Standard Categories (All Models)

- hate
- hate/threatening
- harassment
- harassment/threatening
- self-harm
- self-harm/intent
- self-harm/instructions
- sexual
- sexual/minors
- violence
- violence/graphic

### Additional Categories (omni-moderation-latest only)

- illicit
- illicit/violent

## TypeScript Support

Full TypeScript support with type definitions included.

```typescript
import type { OpenAIModerationCapabilities } from '@anyai/openai-moderation-capabilities';

const caps: OpenAIModerationCapabilities = new OpenAIModerationCapabilities();
```

## Testing

Run tests with coverage:

```bash
pnpm test              # Run tests
pnpm test:coverage     # Run tests with coverage report
```

**Test Coverage:** 92.26% (exceeds 80% requirement)

- Statements: 92.26%
- Branches: 66.66%
- Functions: 100%
- Lines: 92.26%

## Dynamic Capabilities

This package demonstrates the power of the capabilities pattern:

```typescript
// AI can discover what OpenAI Moderation can do
import { registry } from '@anyai/core';
import '@anyai/openai-moderation-capabilities';

const caps = registry.get('moderation', 'OpenAI Moderation');

// Check if multimodal
if (caps.hasFeature('multimodal')) {
  console.log('✅ Supports both text and images');
}

// Check if free
const cost = caps.estimateCost('omni-moderation-latest', 1000);
if (cost === 0) {
  console.log('✅ Completely free to use');
}

// Get description for AI
const description = caps.getAIReadableDescription('en');
// AI can now understand what this provider does
```

## Comparison with Other Moderation Providers

OpenAI Moderation capabilities highlights:

- ✅ Completely free (cost: $0.00)
- ✅ Multimodal (text + images)
- ✅ GPT-4o powered (latest AI)
- ✅ Multilingual (40+ languages)
- ✅ Real-time (fast responses)
- ✅ Generous limits (60/min, 10k/day)
- ✅ 13 categories (comprehensive)
- ✅ Enhanced accuracy (42% improvement)

## License

MIT

## Related Packages

- `@anyai/core` - Core interfaces and CapabilitiesRegistry
- `@anyai/openai-moderation` - OpenAI Moderation provider implementation
- `@anyai/orchestrator` - AI provider orchestration

## Support

- [OpenAI Moderation API](https://platform.openai.com/docs/guides/moderation)
- [AnyAI GitHub](https://github.com/anyai/anyai)
