# @anyai/sightengine-capabilities

Capabilities metadata for Sightengine Provider - Machine-readable provider information for the AnyAI ecosystem.

## Overview

This package contains JSON-based metadata describing Sightengine's capabilities, models, pricing, and features. It enables:

- **AI-to-AI Discovery**: LLMs can discover and understand provider capabilities
- **Dynamic Pricing**: Calculate costs before making API calls
- **Model Recommendation**: Get optimal model suggestions based on use case
- **Feature Comparison**: Compare providers programmatically
- **Multilingual Support**: Metadata in 15+ languages (en, fi, sv, ...)
- **Multi-Modal**: Text, image, AND video moderation capabilities

## Installation

```bash
pnpm add @anyai/sightengine-capabilities @anyai/core
```

## Usage

```typescript
import { SightengineCapabilities } from '@anyai/sightengine-capabilities';

const capabilities = new SightengineCapabilities();

// Get AI-readable description
const description = capabilities.getAIReadableDescription('en');
console.log(description);
// Output:
// Provider: Sightengine
// Version: 1.0.0 (API: 1.0)
//
// Key Features:
//   - Create custom moderation rules and workflows
//   - Select and combine multiple models in a single request
//   - Real-time content moderation with low latency
//   - 110+ detailed moderation categories
//
// Available Models:
//   - Nudity Detection 2.1 (nudity-2.1): ... | $0.0035 per request
//   - Text Moderation ML (text-content): ... | $0.001 per request
//   - Weapon Detection (weapon): ... | $0.0035 per request
//   - Gore Detection 2.0 (gore-2.0): ... | $0.0035 per request

// Get provider manifest
const manifest = capabilities.getManifest();
console.log(manifest.provider.name); // "Sightengine"
console.log(manifest.modalities); // ["text", "image", "video"]

// Get available models
const models = capabilities.getModels();
console.log(models.models.length); // 6 models

// Get features
const features = capabilities.getFeatures();
console.log(features.multiModelSelection.supported); // true
console.log(features.customRules.supported); // true

// Estimate costs
const textCost = capabilities.estimateCost('text-content', 10000);
console.log(textCost); // $10.00 (10000 * $0.001)

const imageCost = capabilities.estimateCost('nudity-2.1', 1000);
console.log(imageCost); // $3.50 (1000 * $0.0035)

// Get recommended model
const textModel = capabilities.getRecommendedModel({
  modality: 'text',
});
console.log(textModel); // "text-content"

const imageModel = capabilities.getRecommendedModel({
  modality: 'image',
  prioritizeQuality: true,
});
console.log(imageModel); // "nudity-2.1"
```

## API Reference

### `getManifest()`

Returns provider manifest with metadata:

```typescript
{
  provider: {
    name: "Sightengine",
    version: "1.0.0",
    apiVersion: "1.0"
  },
  modalities: ["text", "image", "video"],
  supportedLanguages: ["en", "fi", "sv", ...],
  authentication: {
    type: "api_user_secret",
    required: true,
    description: "API user ID and secret required"
  },
  rateLimits: { requestsPerSecond: 10 }
}
```

### `getModels()`

Returns available models:

```typescript
{
  models: [
    {
      id: 'nudity-2.1',
      name: 'Nudity Detection 2.1',
      supportedModalities: ['image', 'video'],
      capabilities: {
        sexual: true,
        'sexual/minors': false,
      },
      responseTime: '< 500ms',
      pricing: { perRequest: 0.0035 },
    },
    {
      id: 'text-content',
      name: 'Text Moderation ML',
      supportedModalities: ['text'],
      capabilities: {
        hate: true,
        harassment: true,
        'self-harm': true,
        violence: true,
      },
      responseTime: '< 300ms',
      pricing: { perRequest: 0.001 },
    },
    // ... 4 more models
  ];
}
```

### `getFeatures()`

Returns supported features:

```typescript
{
  customRules: {
    supported: true,
    description: "Create custom moderation rules and workflows",
    requiresPlan: "enterprise"
  },
  multiModelSelection: {
    supported: true,
    description: "Select and combine multiple models in a single request",
    requiresPlan: "standard"
  },
  realTimeModeration: {
    supported: true,
    description: "Real-time content moderation with low latency",
    requiresPlan: "standard"
  },
  asyncVideoModeration: {
    supported: true,
    description: "Asynchronous video moderation with callbacks",
    requiresPlan: "standard"
  },
  // ... more features
}
```

### `getPricing()`

Returns pricing information:

```typescript
{
  currency: "USD",
  unit: "per request",
  models: {
    "nudity-2.1": {
      perRequest: 0.0035,
      description: "Image/video nudity detection"
    },
    "text-content": {
      perRequest: 0.001,
      description: "Text content moderation (ML mode)"
    },
    "weapon": {
      perRequest: 0.0035,
      description: "Image/video weapon detection"
    },
    // ... more models
  },
  notes: [
    "Pricing shown is for standard plan",
    "Volume discounts available for > 1M requests/month",
    "Response time < 500ms for visual content",
    "Response time < 300ms for text content",
    "Custom models and rules available with enterprise plan"
  ]
}
```

### `estimateCost(modelId, requests)`

Estimate cost for N requests:

```typescript
// Text moderation
const textCost = capabilities.estimateCost('text-content', 10000);
console.log(textCost); // 10.0 (10000 * $0.001)

// Image moderation
const imageCost = capabilities.estimateCost('nudity-2.1', 1000);
console.log(imageCost); // 3.5 (1000 * $0.0035)

// Throws error for unknown model
try {
  capabilities.estimateCost('unknown-model', 100);
} catch (error) {
  console.error(error.message); // "Model unknown-model not found"
}
```

### `getRecommendedModel(useCase)`

Get recommended model for use case:

```typescript
// Recommend for text modality
const textModel = capabilities.getRecommendedModel({
  modality: 'text',
});
console.log(textModel); // "text-content"

// Recommend for image modality (quality priority)
const qualityModel = capabilities.getRecommendedModel({
  modality: 'image',
  prioritizeQuality: true,
});
console.log(qualityModel); // "nudity-2.1"

// Recommend for cost priority
const cheapModel = capabilities.getRecommendedModel({
  prioritizeCost: true,
});
console.log(cheapModel); // "text-content"

// Recommend for speed priority
const fastModel = capabilities.getRecommendedModel({
  prioritizeSpeed: true,
});
console.log(fastModel); // "text-content"
```

### `getAIReadableDescription(language?)`

Get human/AI-readable description:

```typescript
// English (default)
const enDescription = capabilities.getAIReadableDescription('en');

// Finnish
const fiDescription = capabilities.getAIReadableDescription('fi');

// Swedish
const svDescription = capabilities.getAIReadableDescription('sv');
```

### `compareTo(otherCapabilities)`

Compare with another provider:

```typescript
import { HiveModerationCapabilities } from '@anyai/hive-moderation-capabilities';

const sightengine = new SightengineCapabilities();
const hive = new HiveModerationCapabilities();

const comparison = sightengine.compareTo(hive);
console.log(comparison.betterAt); // ['customRules', 'multiModelSelection', ...]
console.log(comparison.worseAt); // []
console.log(comparison.similar); // ['realTimeModeration', ...]
```

### `checkDeprecationStatus()`

Check for deprecated models or features:

```typescript
const status = capabilities.checkDeprecationStatus();
console.log(status.hasDeprecated); // false
console.log(status.deprecatedModels); // []
console.log(status.warnings); // []
```

## Available Models

### Nudity Detection 2.1 (`nudity-2.1`)

- **Modalities**: Image, Video
- **Price**: $0.0035 per request
- **Response Time**: < 500ms
- **Detects**: Raw nudity, partial nudity, sexual content

### Text Moderation ML (`text-content`)

- **Modalities**: Text
- **Price**: $0.001 per request
- **Response Time**: < 300ms
- **Detects**: Hate speech, harassment, self-harm, violence

### Weapon Detection (`weapon`)

- **Modalities**: Image, Video
- **Price**: $0.0035 per request
- **Response Time**: < 500ms
- **Detects**: Weapons in images and videos

### Gore Detection 2.0 (`gore-2.0`)

- **Modalities**: Image, Video
- **Price**: $0.0035 per request
- **Response Time**: < 500ms
- **Detects**: Graphic violence and gore content

### Offensive Content Detection (`offensive`)

- **Modalities**: Image, Video
- **Price**: $0.0035 per request
- **Response Time**: < 500ms
- **Detects**: Offensive gestures and content

### Self-Harm Detection (`self-harm`)

- **Modalities**: Text
- **Price**: $0.001 per request
- **Response Time**: < 300ms
- **Detects**: Self-harm related content

## Supported Languages

Metadata translations available for:

- English (`en`)
- Finnish (`fi`)
- Swedish (`sv`)
- German (`de`)
- French (`fr`)
- Spanish (`es`)
- Italian (`it`)
- Portuguese (`pt`)
- Dutch (`nl`)
- Polish (`pl`)
- Russian (`ru`)
- Japanese (`ja`)
- Korean (`ko`)
- Chinese (`zh`)
- Arabic (`ar`)

## JSON Metadata Files

This package includes:

- `capabilities/manifest.json` - Provider metadata
- `capabilities/models.json` - Available models
- `capabilities/pricing.json` - Pricing information
- `capabilities/features.json` - Feature flags
- `capabilities/i18n/*.json` - Translations

## Use Cases

This package is useful for:

- **AI Agents**: LLMs selecting optimal moderation provider
- **Cost Estimation**: Calculate costs before committing
- **Feature Discovery**: Find providers with specific capabilities
- **Multi-Provider**: Compare and switch between providers
- **Documentation**: Auto-generate provider documentation
- **Pricing Tools**: Build cost calculators

## Related Packages

- `@anyai/core` - Core types and interfaces
- `@anyai/sightengine` - Sightengine provider implementation
- `@anyai/hive-moderation-capabilities` - Hive capabilities
- `@anyai/openai-moderation-capabilities` - OpenAI capabilities

## License

MIT

## Links

- [Sightengine Documentation](https://sightengine.com/docs/)
- [API Reference](https://sightengine.com/docs/reference)
- [Pricing](https://sightengine.com/pricing)
- [AnyAI Project](https://github.com/yourusername/anyai)
