# @anyai/replicate-image-capabilities

Capabilities metadata package for the Replicate Image Generation provider, enabling AI-to-AI discovery and provider comparison.

## Overview

`@anyai/replicate-image-capabilities` provides machine-readable metadata about the Replicate Image provider's capabilities, models, pricing, and features. This package is designed for AI-to-AI communication, allowing AI systems to programmatically discover and compare image generation providers.

## Installation

```bash
npm install @anyai/replicate-image-capabilities @anyai/core
# or
pnpm add @anyai/replicate-image-capabilities @anyai/core
# or
yarn add @anyai/replicate-image-capabilities @anyai/core
```

## Features

- **AI-Readable Metadata**: Machine-readable descriptions in multiple languages (English, Finnish, Swedish)
- **Dynamic Model Information**: Up-to-date model specifications, pricing, and capabilities
- **Provider Comparison**: Compare Replicate Image capabilities with other providers
- **Deprecation Tracking**: Automatic detection of deprecated models and features
- **Cost Estimation**: Calculate costs for image generation tasks
- **Model Recommendations**: Get AI-assisted model selection based on use case
- **Auto-Registration**: Automatically registers with global capabilities registry on import

## Quick Start

```typescript
import { ReplicateImageCapabilities } from '@anyai/replicate-image-capabilities';
import { registry } from '@anyai/core';

// Capabilities are auto-registered on import
const caps = registry.get<ReplicateImageCapabilities>('imagegen', 'Replicate Image');

// Get AI-readable description
const description = caps?.getAIReadableDescription('en');
console.log(description);

// Get supported models
const models = caps?.getModels();
console.log(`${models.models.length} models available`);

// Estimate cost
const cost = caps?.estimateCost('flux-1.1-pro', 10); // 10 images
console.log(`Estimated cost: $${cost.toFixed(2)}`);

// Get recommended model
const modelId = caps?.getRecommendedModel({
  requiresTextRendering: true,
  prioritizeCost: true,
});
console.log(`Recommended: ${modelId}`);
```

## AI-Readable Description

Get a formatted description suitable for AI consumption:

```typescript
const caps = new ReplicateImageCapabilities();

// English description
const enDescription = caps.getAIReadableDescription('en');
console.log(enDescription);

// Finnish description
const fiDescription = caps.getAIReadableDescription('fi');
console.log(fiDescription);

// Swedish description
const svDescription = caps.getAIReadableDescription('sv');
console.log(svDescription);
```

Output example:

```
Provider: Replicate Image
Version: 1.0.0 (API: v1)
Modalities: image

Key Features:
  - Text-to-image generation
  - Asynchronous job-based generation (all models)
  - Custom width/height (FLUX, Recraft)
  - Accurate text rendering (Ideogram V3)
  - SVG/vector graphics (Recraft V3)

Available Models:
  - FLUX 1.1 Pro (flux-1.1-pro): High-quality image generation with FLUX Redux reference image support and custom dimensions
    Capabilities: text-to-image, async, custom-dimensions, image-to-image
    Aspect Ratios: custom, 1:1, 16:9, 3:2, 2:3, 4:5, 5:4, 9:16, 3:4, 4:3 | $0.04/image
  - Ideogram V3 Balanced (ideogram-v3): Text rendering specialist with 60+ style presets and magic prompt enhancement
    Capabilities: text-to-image, async, text-rendering
    Aspect Ratios: 1:1, 1:2, 2:1, 9:16, 16:9, 2:3, 3:2, 3:4, 4:3, 4:5, 5:4 | $0.08/image
  - Recraft V3 (recraft-v3): Vector and SVG generation with multiple artistic style variants
    Capabilities: text-to-image, async, vector/SVG, custom-dimensions
    Aspect Ratios: custom | $0.05/image
  - Bytedance Seedream-3 (bytedance-seedream-3): Advanced image generation model by Bytedance
    Capabilities: text-to-image, async
    Aspect Ratios: custom | $0.06/image
```

## Model Information

### Get All Models

```typescript
const caps = new ReplicateImageCapabilities();
const modelsData = caps.getModels();

console.log(`Last updated: ${modelsData.lastUpdated}`);
console.log(`Source: ${modelsData.source}`);

modelsData.models.forEach((model) => {
  console.log(`
    ID: ${model.id}
    Name: ${model.name}
    Description: ${model.description}
    Capabilities: ${JSON.stringify(model.capabilities)}
    Pricing: $${model.pricing?.perImage}/image
  `);
});
```

### Get Specific Model

```typescript
const caps = new ReplicateImageCapabilities();
const fluxModel = caps.getModel('flux-1.1-pro');

if (fluxModel) {
  console.log(`Name: ${fluxModel.name}`);
  console.log(`Text-to-image: ${fluxModel.capabilities?.textToImage}`);
  console.log(`Image-to-image: ${fluxModel.capabilities?.imageToImage}`);
  console.log(`Custom dimensions: ${fluxModel.capabilities?.customDimensions}`);
  console.log(`Price: $${fluxModel.pricing?.perImage} per image`);
}
```

## Pricing Information

### Get Pricing Data

```typescript
const caps = new ReplicateImageCapabilities();
const pricing = caps.getPricing();

console.log(`Currency: ${pricing.currency}`);
console.log(`Unit: ${pricing.unit}`);

Object.entries(pricing.models).forEach(([modelId, modelPricing]) => {
  if (typeof modelPricing === 'object' && 'perImage' in modelPricing) {
    console.log(`${modelId}: $${modelPricing.perImage} per image`);
  }
});
```

### Estimate Costs

```typescript
const caps = new ReplicateImageCapabilities();

// FLUX 1.1 Pro: $0.04 per image
const fluxCost = caps.estimateCost('flux-1.1-pro', 100); // 100 images
console.log(`100 FLUX images: $${fluxCost.toFixed(2)}`);

// Ideogram V3: $0.08 per image
const ideogramCost = caps.estimateCost('ideogram-v3', 50); // 50 images
console.log(`50 Ideogram images: $${ideogramCost.toFixed(2)}`);

// Recraft V3: $0.05 per image
const recraftCost = caps.estimateCost('recraft-v3', 200); // 200 images
console.log(`200 Recraft images: $${recraftCost.toFixed(2)}`);
```

## Features

### Check Feature Support

```typescript
const caps = new ReplicateImageCapabilities();

console.log(`Text-to-image: ${caps.hasFeature('textToImage')}`);
console.log(`Async generation: ${caps.hasFeature('asyncGeneration')}`);
console.log(`Custom dimensions: ${caps.hasFeature('customDimensions')}`);
console.log(`Text rendering: ${caps.hasFeature('textRendering')}`);
console.log(`Vector generation: ${caps.hasFeature('vectorGeneration')}`);
```

### Get All Features

```typescript
const caps = new ReplicateImageCapabilities();
const features = caps.getFeatures();

Object.entries(features).forEach(([featureName, featureData]) => {
  if (featureData.supported) {
    console.log(`✓ ${featureName}: ${featureData.description || 'Supported'}`);
  }
});
```

## Model Recommendations

Get AI-assisted model selection based on requirements:

```typescript
const caps = new ReplicateImageCapabilities();

// Text rendering use case
const textModel = caps.getRecommendedModel({
  requiresTextRendering: true,
});
console.log(`For text rendering: ${textModel}`); // ideogram-v3

// Vector/SVG generation
const vectorModel = caps.getRecommendedModel({
  requiresVectorGeneration: true,
});
console.log(`For vectors: ${vectorModel}`); // recraft-v3

// Image-to-image (FLUX Redux)
const imageToImageModel = caps.getRecommendedModel({
  requiresImageToImage: true,
});
console.log(`For image-to-image: ${imageToImageModel}`); // flux-1.1-pro

// Cost-optimized
const cheapModel = caps.getRecommendedModel({
  prioritizeCost: true,
});
console.log(`Most cost-effective: ${cheapModel}`); // flux-1.1-pro ($0.04)

// Custom dimensions
const customDimsModel = caps.getRecommendedModel({
  requiresCustomDimensions: true,
});
console.log(`For custom dimensions: ${customDimsModel}`); // flux-1.1-pro or recraft-v3

// Style presets
const styleModel = caps.getRecommendedModel({
  requiresStylePresets: true,
});
console.log(`For style presets: ${styleModel}`); // ideogram-v3
```

## Provider Comparison

Compare Replicate Image capabilities with other providers:

```typescript
import { ReplicateImageCapabilities } from '@anyai/replicate-image-capabilities';
import { DallECapabilities } from '@anyai/dall-e-capabilities';

const replicateCaps = new ReplicateImageCapabilities();
const dalleCaps = new DallECapabilities();

const comparison = replicateCaps.compareTo(dalleCaps);

console.log('Replicate is better at:', comparison.betterAt);
console.log('DALL-E is better at:', comparison.worseAt);
console.log('Both support:', comparison.similar);
```

## Deprecation Checking

Check for deprecated models or features:

```typescript
const caps = new ReplicateImageCapabilities();
const deprecation = caps.checkDeprecationStatus();

if (deprecation.hasDeprecated) {
  console.warn('⚠️ Deprecated models found:');
  deprecation.deprecatedModels.forEach((modelId) => {
    console.warn(`  - ${modelId}`);
  });

  deprecation.warnings.forEach((warning) => {
    console.warn(`  ${warning}`);
  });
} else {
  console.log('✓ All models are current');
}
```

## Internationalization (i18n)

Access translated descriptions in multiple languages:

```typescript
const caps = new ReplicateImageCapabilities();

// English
const providerNameEn = caps.resolveI18nKey('provider.name', 'en');
console.log(providerNameEn); // "Replicate Image"

// Finnish
const providerNameFi = caps.resolveI18nKey('provider.name', 'fi');
console.log(providerNameFi); // "Replicate Image"

// Swedish
const providerNameSv = caps.resolveI18nKey('provider.name', 'sv');
console.log(providerNameSv); // "Replicate Image"

// Model descriptions
const fluxDescEn = caps.resolveI18nKey('models.flux-1.1-pro.description', 'en');
console.log(fluxDescEn);

const fluxDescFi = caps.resolveI18nKey('models.flux-1.1-pro.description', 'fi');
console.log(fluxDescFi);
```

## Supported Languages

```typescript
const caps = new ReplicateImageCapabilities();
const languages = caps.getSupportedLanguages();

console.log(`Supported languages: ${languages.join(', ')}`); // en, fi, sv
```

## Manifest Data

Access provider metadata:

```typescript
const caps = new ReplicateImageCapabilities();
const manifest = caps.getManifest();

console.log(`Provider: ${manifest.provider.name}`);
console.log(`Version: ${manifest.provider.version}`);
console.log(`API Version: ${manifest.provider.apiVersion}`);
console.log(`Modalities: ${manifest.modalities.join(', ')}`);
console.log(`Supported Languages: ${manifest.supportedLanguages.join(', ')}`);
console.log(`Last Updated: ${manifest.metadata?.lastManualUpdate}`);
```

## Global Registry Integration

The capabilities automatically register with the global registry on import:

```typescript
import '@anyai/replicate-image-capabilities'; // Auto-registers
import { registry } from '@anyai/core';

// Check registration
if (registry.has('imagegen', 'Replicate Image')) {
  console.log('✓ Replicate Image capabilities registered');
}

// Get from registry
const caps = registry.get('imagegen', 'Replicate Image');

// List all image generation providers
const imageProviders = registry.list('imagegen');
console.log(`${imageProviders.length} image generation providers registered`);
```

## TypeScript Support

Full TypeScript support with strict type checking:

```typescript
import type { ReplicateImageCapabilities } from '@anyai/replicate-image-capabilities';
import type {
  BaseProviderCapabilities,
  CapabilitiesManifest,
  CapabilitiesModelInfo,
  ModelsData,
  PricingData,
  FeaturesData,
} from '@anyai/core';
```

## JSON Data Structure

The package includes structured JSON files:

- **`capabilities/manifest.json`**: Provider metadata
- **`capabilities/models.json`**: Model specifications
- **`capabilities/pricing.json`**: Pricing information
- **`capabilities/features.json`**: Feature capabilities
- **`capabilities/i18n/en.json`**: English translations
- **`capabilities/i18n/fi.json`**: Finnish translations
- **`capabilities/i18n/sv.json`**: Swedish translations

## Testing

The package includes comprehensive tests:

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Watch mode
pnpm test:watch
```

Test coverage: **85.11%** (exceeds 80% requirement)

## Use Cases

### AI Provider Selection

AI systems can use capabilities metadata to automatically select the best provider:

```typescript
import { registry } from '@anyai/core';

// AI queries all image generation providers
const imageProviders = registry.list('imagegen');

// AI evaluates each provider's capabilities
for (const provider of imageProviders) {
  const description = provider.getAIReadableDescription('en');
  console.log(description);

  // AI can reason: "For text rendering, Ideogram V3 is best"
  // AI can reason: "For cost optimization, FLUX 1.1 Pro is cheapest"
  // AI can reason: "For vectors, Recraft V3 is ideal"
}
```

### Cost Optimization

```typescript
import { ReplicateImageCapabilities } from '@anyai/replicate-image-capabilities';

const caps = new ReplicateImageCapabilities();

// Find cheapest model
const models = caps.getModels().models;
const cheapest = models.reduce((min, model) => {
  const price = model.pricing?.perImage || Infinity;
  const minPrice = min.pricing?.perImage || Infinity;
  return price < minPrice ? model : min;
});

console.log(`Cheapest: ${cheapest.name} at $${cheapest.pricing?.perImage}/image`);
```

### Feature Discovery

```typescript
import { ReplicateImageCapabilities } from '@anyai/replicate-image-capabilities';

const caps = new ReplicateImageCapabilities();
const features = caps.getFeatures();

// AI can discover: "This provider supports async generation"
if (features.asyncGeneration?.supported) {
  console.log('✓ Supports job-based async generation');
}

// AI can discover: "Ideogram V3 specializes in text rendering"
const ideogram = caps.getModel('ideogram-v3');
if (ideogram?.capabilities?.textRendering) {
  console.log('✓ Ideogram V3 renders text accurately');
}
```

## Related Packages

- `@anyai/core` - Core types and base classes
- `@anyai/replicate-image` - Replicate Image provider implementation
- `@anyai/dall-e-capabilities` - DALL-E capabilities metadata
- `@anyai/stability-ai-capabilities` - Stability AI capabilities metadata

## Contributing

This package is part of the AnyAI monorepo. See the main repository for contribution guidelines.

## License

MIT

## Links

- **Documentation**: https://github.com/anyai/anyai
- **Issues**: https://github.com/anyai/anyai/issues
- **Replicate**: https://replicate.com
