# @anyai/amazon-nova-canvas-capabilities

Capabilities metadata for Amazon Nova Canvas provider - Machine-readable provider information for AI-driven selection and comparison.

## Overview

This package provides structured, machine-readable metadata about the Amazon Nova Canvas image generation service. It enables AI agents and orchestrators to:

- Discover provider capabilities programmatically
- Compare features across different image generation providers
- Make intelligent provider selection decisions
- Access pricing and model information dynamically
- Support multiple languages for international use

## Installation

```bash
npm install @anyai/amazon-nova-canvas-capabilities
# or
pnpm add @anyai/amazon-nova-canvas-capabilities
# or
yarn add @anyai/amazon-nova-canvas-capabilities
```

## Features

- 📋 **Comprehensive Metadata**: Models, pricing, features, and constraints
- 🌍 **Multilingual**: English, Finnish, and Swedish translations
- 🤖 **AI-Readable**: Structured descriptions for LLM consumption
- 🔄 **Auto-Registration**: Automatically registers with AnyAI registry
- 🆚 **Provider Comparison**: Built-in comparison utilities
- 📊 **JSON-Based**: Easy to update and extend

## Quick Start

### Basic Usage

```typescript
import { AmazonNovaCanvasCapabilities } from '@anyai/amazon-nova-canvas-capabilities';

// Create instance
const capabilities = new AmazonNovaCanvasCapabilities();

// Get AI-readable description
const description = capabilities.getAIReadableDescription('en');
console.log(description);

// Output:
// Provider: Amazon Nova Canvas
// Version: 1.0.0 (API: v1:0)
// Modalities: image
// Regions: us-east-1, eu-west-1, ap-northeast-1
// ...
```

### Access Metadata

```typescript
// Get manifest
const manifest = capabilities.getManifest();
console.log(manifest.provider.name); // "Amazon Nova Canvas"
console.log(manifest.modalities); // ["image"]

// Get models
const models = capabilities.getModels();
const model = models.models[0];
console.log(model.id); // "amazon.nova-canvas-v1:0"
console.log(model.maxResolution); // "2048x2048"
console.log(model.regions); // ["us-east-1", "eu-west-1", ...]

// Get pricing
const pricing = capabilities.getPricing();
console.log(pricing.details.standard.pricePerImage); // 0.025

// Get features
const features = capabilities.getFeatures();
console.log(features.textToImage.supported); // true
console.log(features.virtualTryOn.supported); // true
console.log(features.backgroundRemoval.supported); // true
```

### Multilingual Support

```typescript
// English (default)
const enDescription = capabilities.getAIReadableDescription('en');
console.log(enDescription);

// Finnish
const fiDescription = capabilities.getAIReadableDescription('fi');
console.log(fiDescription);

// Swedish
const svDescription = capabilities.getAIReadableDescription('sv');
console.log(svDescription);

// Resolve specific translation keys
const text = capabilities.resolveI18nKey('features.virtualTryOn', 'fi');
console.log(text); // "Kokeile vaatteita ja tuotteita virtuaalisesti"
```

### Provider Comparison

```typescript
import { StabilityAICapabilities } from '@anyai/stability-ai-capabilities';

const novaCanvas = new AmazonNovaCanvasCapabilities();
const stabilityAI = new StabilityAICapabilities();

const comparison = novaCanvas.compareTo(stabilityAI);

console.log('Better at:', comparison.betterAt);
// e.g., ["virtualTryOn", "invisibleWatermarks", "brandCustomization"]

console.log('Worse at:', comparison.worseAt);
// e.g., ["stylePresets"] (if Stability has more)

console.log('Similar:', comparison.similar);
// e.g., ["textToImage", "inpainting", "outpainting"]
```

## Auto-Registration

This package automatically registers with the AnyAI capabilities registry:

```typescript
import { registry } from '@anyai/core';
import '@anyai/amazon-nova-canvas-capabilities'; // Auto-registers

// Check registration
const hasNovaCanvas = registry.has('imagegen', 'Amazon Nova Canvas');
console.log(hasNovaCanvas); // true

// Get capabilities from registry
const capabilities = registry.get('imagegen', 'Amazon Nova Canvas');
```

## API Reference

### `AmazonNovaCanvasCapabilities`

Extends `BaseProviderCapabilities` from `@anyai/core`.

#### Methods

**`getManifest(): ManifestData`**
Get provider manifest (name, version, modalities, languages).

**`getModels(): ModelsData`**
Get model information (IDs, capabilities, constraints, regions).

**`getPricing(): PricingData`**
Get pricing details (per-image cost, currency, notes).

**`getFeatures(): FeaturesData`**
Get feature capabilities (text-to-image, inpainting, virtual try-on, etc.).

**`getAIReadableDescription(language?: string): string`**
Generate AI-readable description in specified language (default: 'en').

**`resolveI18nKey(key: string, language: string): string`**
Resolve translation key to localized text.

**`compareTo(other: BaseProviderCapabilities): ComparisonResult`**
Compare capabilities with another provider.

## Metadata Structure

### Manifest (`capabilities/manifest.json`)

```json
{
  "provider": {
    "name": "Amazon Nova Canvas",
    "version": "1.0.0",
    "apiVersion": "v1:0"
  },
  "modalities": ["image"],
  "supportedLanguages": ["en", "fi", "sv"],
  "metadata": {
    "lastManualUpdate": "2025-01-23T00:00:00Z",
    "autoUpdateEnabled": false,
    "homepage": "https://aws.amazon.com/bedrock/nova/",
    "documentation": "https://docs.aws.amazon.com/nova/latest/userguide/image-gen-access.html"
  }
}
```

### Models (`capabilities/models.json`)

```json
{
  "models": [
    {
      "id": "amazon.nova-canvas-v1:0",
      "name": "Amazon Nova Canvas v1.0",
      "maxResolution": "2048x2048",
      "pricing": { "standard": 0.025 },
      "capabilities": {
        "textToImage": true,
        "inpainting": true,
        "outpainting": true,
        "backgroundRemoval": true,
        "virtualTryOn": true,
        ...
      },
      "constraints": {
        "minDimension": 320,
        "maxDimension": 4096,
        "maxTotalPixels": 4194304,
        ...
      },
      "regions": ["us-east-1", "eu-west-1", "ap-northeast-1"]
    }
  ]
}
```

### Pricing (`capabilities/pricing.json`)

```json
{
  "currency": "USD",
  "pricingModel": "per-image",
  "details": {
    "standard": {
      "pricePerImage": 0.025,
      "unit": "image",
      "description": "Standard quality image generation"
    }
  },
  "notes": [
    "Pricing is per generated image",
    "Same pricing for all task types",
    ...
  ]
}
```

### Features (`capabilities/features.json`)

```json
{
  "textToImage": {
    "supported": true,
    "description": "Generate high-quality images from text prompts"
  },
  "virtualTryOn": {
    "supported": true,
    "description": "Superimpose objects onto source images"
  },
  ...
}
```

### Translations (`capabilities/i18n/*.json`)

```json
{
  "provider": {
    "name": "Amazon Nova Canvas",
    "description": "AWS Bedrock's image generation service..."
  },
  "features": {
    "textToImage": "Generate images from text descriptions",
    "virtualTryOn": "Try on clothing and products virtually",
    ...
  },
  "useCases": {
    "ecommerce": "Product visualization and virtual try-on",
    ...
  }
}
```

## Use Cases

### AI Agent Provider Selection

```typescript
import { AIProviderSelector } from '@anyai/core';
import { AmazonNovaCanvasCapabilities } from '@anyai/amazon-nova-canvas-capabilities';

const capabilities = new AmazonNovaCanvasCapabilities();
const description = capabilities.getAIReadableDescription('en');

// LLM uses description to select appropriate provider
const decision = await llm.complete({
  prompt: `Based on these capabilities, is Amazon Nova Canvas suitable for: ${userRequest}?\n\n${description}`,
});
```

### Feature Discovery

```typescript
const capabilities = new AmazonNovaCanvasCapabilities();
const features = capabilities.getFeatures();

// Check if specific feature is supported
if (features.virtualTryOn?.supported) {
  console.log('Virtual try-on is available!');
  console.log(features.virtualTryOn.description);
}
```

### Cost Estimation

```typescript
const capabilities = new AmazonNovaCanvasCapabilities();
const pricing = capabilities.getPricing();

const imageCount = 100;
const totalCost = imageCount * pricing.details.standard.pricePerImage;
console.log(`Estimated cost for ${imageCount} images: $${totalCost.toFixed(2)}`);
```

### Multi-Provider Comparison

```typescript
import { registry } from '@anyai/core';

// Get all image generation providers
const providers = registry.getByModality('imagegen');

// Compare capabilities
providers.forEach((provider) => {
  const desc = provider.getAIReadableDescription('en');
  console.log(desc);
  console.log('---');
});
```

## TypeScript Support

Full TypeScript definitions included:

```typescript
import type { AmazonNovaCanvasCapabilities } from '@anyai/amazon-nova-canvas-capabilities';

import type {
  ManifestData,
  ModelsData,
  PricingData,
  FeaturesData,
  BaseProviderCapabilities,
} from '@anyai/core';
```

## Updating Metadata

To update capabilities metadata:

1. Edit JSON files in `capabilities/` directory
2. Update `lastManualUpdate` timestamp in `manifest.json`
3. Run tests: `pnpm test`
4. Build: `pnpm build`

## Testing

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Run in watch mode
pnpm test:watch
```

## Contributing

This package is part of the AnyAI monorepo. See the [main repository](https://github.com/anyai/anyai) for contribution guidelines.

## License

MIT

## Related Packages

- `@anyai/core` - Core capabilities framework
- `@anyai/amazon-nova-canvas` - Amazon Nova Canvas provider implementation
- `@anyai/orchestrator` - Intelligent provider selection and orchestration

## Support

- [Amazon Nova Canvas Documentation](https://docs.aws.amazon.com/nova/latest/userguide/image-gen-access.html)
- [AWS Bedrock Documentation](https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html)
- [GitHub Issues](https://github.com/anyai/anyai/issues)

## Changelog

### 1.0.0 (2025-01-23)

- Initial release
- Complete metadata for Amazon Nova Canvas v1.0
- Support for English, Finnish, and Swedish
- Provider comparison utilities
- Auto-registration with AnyAI registry
- 87%+ test coverage
