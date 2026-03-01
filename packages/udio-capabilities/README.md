# @anyai/udio-capabilities

Capabilities metadata package for Udio AI Music Generation Provider in the AnyAI ecosystem.

## Purpose

This package provides machine-readable metadata about Udio AI's music generation capabilities, including models, pricing, features, and multilingual descriptions. It enables AI-to-AI communication and dynamic provider selection in the AnyAI orchestrator.

## Features

- **JSON-based metadata**: All provider information stored in structured JSON files
- **Multilingual support**: Translations available in English, Finnish, and Swedish
- **Dynamic capabilities**: Auto-registers with the global CapabilitiesRegistry
- **Version tracking**: Last update timestamps for all metadata
- **Cost estimation**: Calculate generation costs based on model and volume
- **Model recommendations**: Get best model for specific use cases
- **Provider comparison**: Compare capabilities with other music generation providers

## Installation

```bash
pnpm add @anyai/udio-capabilities @anyai/core
```

## Quick Start

```typescript
import { registry } from '@anyai/core';
import '@anyai/udio-capabilities'; // Auto-registers capabilities

// Get Udio capabilities
const caps = registry.get('musicgen', 'Udio AI');

// Get AI-readable description
console.log(caps.getAIReadableDescription('en'));

// Get models
const models = caps.getModels();
console.log(models.models); // Array of available models

// Get pricing
const pricing = caps.getPricing();
console.log(pricing.models['udio-v1.5']);

// Estimate cost
const cost = caps.estimateCost('udio-v1.5', 10); // 10 generations
console.log(`Estimated cost: $${cost}`);
```

## API Reference

### `getManifest()`

Returns provider manifest with metadata.

```typescript
const manifest = caps.getManifest();
console.log(manifest.provider.name); // "Udio AI"
console.log(manifest.provider.apiVersion); // "v2"
console.log(manifest.modalities); // ["music", "audio"]
```

### `getModels()`

Returns all available models with their capabilities.

```typescript
const models = caps.getModels();
models.models.forEach((model) => {
  console.log(`${model.name} (${model.id})`);
  console.log(`Max duration: ${model.maxDuration}s`);
  console.log(`Price: $${model.pricing.perGeneration}`);
});
```

**Available Models:**

- `udio-v1.5`: Latest model with enhanced quality ($0.02/generation)
- `udio-v1.5-allegro`: Faster generation optimized ($0.025/generation)

### `getPricing()`

Returns pricing information for all models and features.

```typescript
const pricing = caps.getPricing();
console.log(pricing.currency); // "USD"
console.log(pricing.unit); // "per generation"
console.log(pricing.models['udio-v1.5'].perGeneration); // 0.02
```

### `getFeatures()`

Returns all supported features with descriptions.

```typescript
const features = caps.getFeatures();
console.log(features.asyncGeneration.supported); // true
console.log(features.genreControl.genres); // Array of 20+ genres
```

**Supported Features:**

- Asynchronous generation with task polling
- Vocal and instrumental generation
- Custom lyrics support
- 20+ genre control options
- Duration customization (30-240 seconds)
- Multiple formats (MP3, WAV, OGG)
- Commercial use support

### `hasFeature(featureName: string): boolean`

Check if a specific feature is supported.

```typescript
console.log(caps.hasFeature('asyncGeneration')); // true
console.log(caps.hasFeature('vocalGeneration')); // true
console.log(caps.hasFeature('nonExistentFeature')); // false
```

### `getModel(modelId: string)`

Get specific model by ID.

```typescript
const model = caps.getModel('udio-v1.5');
console.log(model?.name); // "Udio V1.5"
console.log(model?.maxDuration); // 240
```

### `getSupportedLanguages()`

Get list of supported languages for prompts and descriptions.

```typescript
const languages = caps.getSupportedLanguages();
// ['en', 'fi', 'sv', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'pl', 'ru', 'ja', 'ko', 'zh', 'ar']
```

### `getAIReadableDescription(language?: string): string`

Get human/AI-readable description of capabilities.

```typescript
const descEn = caps.getAIReadableDescription('en');
const descFi = caps.getAIReadableDescription('fi');
const descSv = caps.getAIReadableDescription('sv');

console.log(descEn);
// Provider: Udio AI
// Version: 1.0.0 (API: v2)
//
// Key Features:
//   - Asynchronous music generation
//   - Natural vocal generation
//   - ...
//
// Available Models:
//   - Udio V1.5 (udio-v1.5): Latest model... | $0.02 per generation
//   - ...
```

### `estimateCost(modelId: string, generations: number): number`

Calculate cost for music generation.

```typescript
const cost1 = caps.estimateCost('udio-v1.5', 10);
console.log(cost1); // 0.2 (10 * $0.02)

const cost2 = caps.estimateCost('udio-v1.5-allegro', 5);
console.log(cost2); // 0.125 (5 * $0.025)
```

### `getRecommendedModel(useCase)`

Get recommended model based on priorities.

```typescript
// For highest quality
const qualityModel = caps.getRecommendedModel({
  prioritizeQuality: true,
});
console.log(qualityModel); // "udio-v1.5"

// For lowest cost
const costModel = caps.getRecommendedModel({
  prioritizeCost: true,
});
console.log(costModel); // "udio-v1.5"

// For fastest generation
const speedModel = caps.getRecommendedModel({
  prioritizeSpeed: true,
});
console.log(speedModel); // "udio-v1.5-allegro"
```

### `compareTo(otherCapabilities)`

Compare features with another provider.

```typescript
import { registry } from '@anyai/core';
import '@anyai/udio-capabilities';
import '@anyai/suno-capabilities';

const udioCaps = registry.get('musicgen', 'Udio AI');
const sunoCaps = registry.get('musicgen', 'Suno AI');

const comparison = udioCaps.compareTo(sunoCaps);
console.log(comparison.betterAt); // Features Udio has but Suno doesn't
console.log(comparison.worseAt); // Features Suno has but Udio doesn't
console.log(comparison.similar); // Features both have
```

### `checkDeprecationStatus()`

Check for deprecated models or features.

```typescript
const status = caps.checkDeprecationStatus();
console.log(status.hasDeprecated); // boolean
console.log(status.deprecatedModels); // string[]
console.log(status.warnings); // string[]
```

## Metadata Structure

### capabilities/manifest.json

- Provider name, version, API version
- Supported modalities and languages
- Authentication requirements
- Rate limits

### capabilities/models.json

- Model IDs and names
- Max duration, supported modalities
- Capabilities (vocals, lyrics, genres)
- Pricing per generation

### capabilities/pricing.json

- Currency and pricing unit
- Per-model pricing
- Feature costs
- Pricing notes

### capabilities/features.json

- Feature support flags
- Feature descriptions
- Parameters and limits
- Genre lists

### capabilities/i18n/

- Translations in multiple languages
- Provider descriptions
- Model descriptions
- Feature names

## Usage in AI Orchestrator

```typescript
import { AIOrchestrator } from '@anyai/orchestrator';
import { registry } from '@anyai/core';
import '@anyai/udio-capabilities';

const orchestrator = new AIOrchestrator({
  musicProviders: [{ name: 'Udio AI', priority: 1 }],
});

// Orchestrator uses capabilities for:
// - Cost estimation
// - Provider selection
// - Feature availability checking
// - Model recommendations
```

## TypeScript Support

Full TypeScript support with type definitions included.

```typescript
import type { UdioCapabilities } from '@anyai/udio-capabilities';

const caps: UdioCapabilities = new UdioCapabilities();
```

## Testing

Run tests with coverage:

```bash
pnpm test              # Run tests
pnpm test:coverage     # Run tests with coverage report
```

**Test Coverage:** 88.83% (exceeds 80% requirement)

- Statements: 88.83%
- Branches: 65.51%
- Functions: 85.71%
- Lines: 88.83%

## License

MIT

## Related Packages

- `@anyai/core` - Core interfaces and CapabilitiesRegistry
- `@anyai/udio` - Udio AI provider implementation
- `@anyai/suno-capabilities` - Suno AI capabilities metadata
- `@anyai/orchestrator` - AI provider orchestration

## Support

- Documentation: https://udioapi.pro/docs
- AnyAI GitHub: https://github.com/anyai/anyai
