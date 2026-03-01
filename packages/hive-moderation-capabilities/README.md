# @anyai/hive-moderation-capabilities

Capabilities metadata for Hive Moderation Provider - Machine-readable provider information for the AnyAI ecosystem.

## Overview

This package contains JSON-based metadata describing Hive Moderation's capabilities, models, pricing, and features. It enables:

- **AI-to-AI Discovery**: LLMs can discover and understand provider capabilities
- **Dynamic Pricing**: Calculate costs before making API calls
- **Model Recommendation**: Get optimal model suggestions based on use case
- **Feature Comparison**: Compare providers programmatically
- **Multilingual Support**: Metadata in 15+ languages

## Installation

```bash
pnpm add @anyai/hive-moderation-capabilities @anyai/core
```

## Usage

```typescript
import { HiveModerationCapabilities } from '@anyai/hive-moderation-capabilities';

const capabilities = new HiveModerationCapabilities();

// Get AI-readable description
const description = capabilities.getAIReadableDescription('en');
console.log(description);
// Output:
// Provider: Hive Moderation
// Version: 1.0.0 (API: v3)
//
// Key Features:
//   - Visual content moderation for images and videos
//   - Response time under 200ms for images
//   - 25+ subclasses across 5 major categories
//   - V3 Playground with 100 requests/day limit
//
// Available Models:
//   - V3 Visual Moderation API (v3-visual-moderation): ... | Free

// Get provider manifest
const manifest = capabilities.getManifest();
console.log(manifest.provider.name); // "Hive Moderation"
console.log(manifest.modalities); // ["image", "video"]

// Get available models
const models = capabilities.getModels();
console.log(models.models[0].id); // "v3-visual-moderation"

// Get features
const features = capabilities.getFeatures();
console.log(features.imageModeration.supported); // true
console.log(features.textModeration.supported); // false

// Estimate costs
const cost = capabilities.estimateCost('v3-visual-moderation', 1000);
console.log(cost); // 0 (free tier)

// Get recommended model
const model = capabilities.getRecommendedModel({
  prioritizeSpeed: true,
});
console.log(model); // "v3-visual-moderation"
```

## API Reference

### `getManifest()`

Returns provider manifest with metadata:

```typescript
{
  provider: {
    name: "Hive Moderation",
    version: "1.0.0",
    apiVersion: "v3"
  },
  modalities: ["image", "video"],
  supportedLanguages: ["en", "fi", "sv", ...],
  authentication: { type: "token", required: true },
  rateLimits: { requestsPerDay: 100 }
}
```

### `getModels()`

Returns available models:

```typescript
{
  models: [
    {
      id: 'v3-visual-moderation',
      name: 'V3 Visual Moderation API',
      supportedModalities: ['image', 'video'],
      responseTime: '< 200ms',
      pricing: { perRequest: 0.0 },
    },
  ];
}
```

### `getFeatures()`

Returns supported features:

```typescript
{
  imageModeration: { supported: true, ... },
  videoModeration: { supported: true, ... },
  textModeration: { supported: false },
  customThresholds: { supported: true },
  realtime: { supported: true }
}
```

### `getPricing()`

Returns pricing information:

```typescript
{
  currency: "USD",
  models: {
    "v3-visual-moderation": { perRequest: 0.0 }
  }
}
```

### `estimateCost(modelId, requests)`

Estimate cost for N requests:

```typescript
const cost = capabilities.estimateCost('v3-visual-moderation', 1000);
// Returns: 0 (free tier)
```

### `getRecommendedModel(useCase)`

Get recommended model for use case:

```typescript
const model = capabilities.getRecommendedModel({
  prioritizeSpeed: true,
  visualOnly: true,
});
// Returns: "v3-visual-moderation"
```

### `getAIReadableDescription(language)`

Get AI-optimized description in specified language:

```typescript
const description = capabilities.getAIReadableDescription('en');
const finnishDescription = capabilities.getAIReadableDescription('fi');
```

Supported languages: en, fi, sv, de, fr, es, it, pt, nl, pl, ru, ja, ko, zh, ar

## JSON Metadata Structure

The package includes JSON files in `capabilities/`:

- `manifest.json` - Provider metadata
- `models.json` - Available models
- `pricing.json` - Pricing information
- `features.json` - Supported features
- `i18n/` - Translations (en, fi, sv)

## TypeScript Support

Full TypeScript support:

```typescript
import type { BaseProviderCapabilities } from '@anyai/core';
import { HiveModerationCapabilities } from '@anyai/hive-moderation-capabilities';

const capabilities: BaseProviderCapabilities = new HiveModerationCapabilities();
```

## Testing

```bash
pnpm test              # Run tests
pnpm test:coverage     # With coverage report
```

**Test Coverage:** 96.59%

## Use Cases

### 1. Provider Selection

```typescript
const hive = new HiveModerationCapabilities();
const openai = new OpenAIModerationCapabilities();

// Compare providers
if (hive.getFeatures().realtime.supported) {
  console.log('Hive supports real-time moderation');
}
```

### 2. Cost Estimation

```typescript
const monthlyRequests = 50000;
const cost = capabilities.estimateCost('v3-visual-moderation', monthlyRequests);

if (cost === 0) {
  console.log('Within free tier!');
} else {
  console.log(`Estimated cost: $${cost}/month`);
}
```

### 3. Feature Discovery

```typescript
const features = capabilities.getFeatures();

if (features.videoModeration.supported) {
  console.log('Video moderation available');
  console.log('Response time:', features.videoModeration.responseTime);
}
```

## License

MIT

## Related Packages

- `@anyai/hive-moderation` - Hive Moderation Provider
- `@anyai/core` - Core interfaces and types

## Support

- [Hive API Docs](https://docs.thehive.ai)
- [AnyAI GitHub](https://github.com/anyai/anyai)
