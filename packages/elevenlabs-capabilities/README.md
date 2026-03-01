# @anyai/elevenlabs-capabilities

Capabilities metadata for ElevenLabs TTS provider in the AnyAI ecosystem.

## Overview

This package provides machine-readable capabilities information for the ElevenLabs text-to-speech provider, including:

- Available models (Turbo v2.5, Flash v2.5, Multilingual v2)
- Model capabilities and features
- Pricing information (tiers and character-based pricing)
- Supported languages (70+)
- Feature support (streaming, voice cloning, emotion control, SSML, etc.)

## Installation

```bash
pnpm add @anyai/elevenlabs-capabilities @anyai/core
```

## Usage

```typescript
import { ElevenLabsCapabilities } from '@anyai/elevenlabs-capabilities';
import { registry } from '@anyai/core';

// Create capabilities instance
const capabilities = new ElevenLabsCapabilities();

// Get provider information
console.log(capabilities.providerName); // "ElevenLabs"
console.log(capabilities.providerVersion); // "1.0.0"

// Get AI-readable description
const description = capabilities.getAIReadableDescription('en');
console.log(description);

// Get available models
const models = capabilities.getModels();
console.log(models.models); // [Turbo v2.5, Flash v2.5, Multilingual v2]

// Get features
const features = capabilities.getFeatures();
console.log(features.streaming.supported); // true
console.log(features.voiceCloning.supported); // true

// Get recommended model
const modelId = capabilities.getRecommendedModel({
  requiresLowLatency: true,
});
console.log(modelId); // "eleven_turbo_v2_5"

// Estimate cost
const cost = capabilities.estimateCost('eleven_multilingual_v2', 10000); // 10,000 characters
console.log(cost); // 1.0 USD

// Access via global registry
const capsFromRegistry = registry.get('tts', 'ElevenLabs');
```

## Auto-Registration

This package automatically registers itself with the global capabilities registry on import. You can access the capabilities through the registry:

```typescript
import { registry } from '@anyai/core';
import '@anyai/elevenlabs-capabilities'; // Auto-registers

const capabilities = registry.get('tts', 'ElevenLabs');
```

## Features

### Models

- **Turbo v2.5**: Ultra-low latency (<75ms) for real-time applications
- **Flash v2.5**: Balanced speed and quality
- **Multilingual v2**: Highest quality, 70+ languages, voice cloning support

### Capabilities

- ✅ **Streaming**: Real-time audio streaming
- ✅ **Voice Cloning**: Instant (30s audio) and professional (2-3h audio) modes
- ✅ **Emotion Control**: Fine-tune voice emotion with stability, similarity_boost, style parameters
- ✅ **SSML Support**: Advanced speech control with SSML markup
- ✅ **Multilingual**: 70+ languages including auto-detection
- ✅ **Low Latency**: <75ms with Turbo v2.5 model
- ✅ **Multiple Formats**: MP3, WAV, OGG
- ✅ **Custom Sample Rate**: Configurable audio quality
- ✅ **Speaker Boost**: Enhanced clarity and similarity
- ✅ **Language Filtering**: Filter voices by language

### Pricing Tiers

- **Free**: 10,000 characters/month ($0)
- **Starter**: 30,000 characters/month ($5)
- **Creator**: 100,000 characters/month ($22)
- **Pro**: 500,000 characters/month ($99)
- **Scale**: 2,000,000 characters/month ($330)
- **Business**: Custom pricing

Character-based pricing: $0.0001 per character for paid tiers.

## API Reference

### `getManifest(): CapabilitiesManifest`

Get the complete provider manifest including metadata, modalities, and supported languages.

### `getModels(): ModelsData`

Get information about all available models including capabilities, pricing, and context windows.

### `getPricing(): PricingData`

Get pricing information including tiers, character pricing, and voice cloning costs.

### `getFeatures(): FeaturesData`

Get detailed feature support information.

### `getSupportedLanguages(): string[]`

Get list of supported i18n languages (en, fi, sv).

### `hasFeature(featureName: string): boolean`

Check if a specific feature is supported.

### `getModel(modelId: string): CapabilitiesModelInfo | undefined`

Get information about a specific model by ID.

### `getAIReadableDescription(language?: string): string`

Get a formatted, AI-readable description of the provider's capabilities.

### `estimateCost(modelId: string, characters: number): number`

Estimate the cost for generating speech with a specific model and character count.

**Parameters**:

- `modelId`: Model identifier (e.g., 'eleven_turbo_v2_5')
- `characters`: Number of characters to synthesize

**Returns**: Estimated cost in USD

### `getRecommendedModel(useCase): string`

Get the recommended model for a specific use case.

**Parameters**:

- `useCase.requiresLowLatency?`: Need ultra-low latency (<75ms)
- `useCase.requiresVoiceCloning?`: Need voice cloning capability
- `useCase.requiresMultilingual?`: Need multilingual support
- `useCase.prioritizeSpeed?`: Prioritize speed over quality
- `useCase.prioritizeCost?`: Prioritize cost savings

**Returns**: Recommended model ID

### `compareTo(other: BaseProviderCapabilities): ComparisonResult`

Compare this provider's capabilities with another provider.

### `checkDeprecationStatus(): DeprecationStatus`

Check if any models or features are deprecated.

## Internationalization

Supports translations in:

- English (en)
- Finnish (fi)
- Swedish (sv)

```typescript
const descriptionEN = capabilities.getAIReadableDescription('en');
const descriptionFI = capabilities.getAIReadableDescription('fi');
const descriptionSV = capabilities.getAIReadableDescription('sv');
```

## Testing

```bash
# Run tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Generate coverage report
pnpm test:coverage
```

Test coverage: **82.83%** (exceeds 80% requirement)

## Building

```bash
# Build TypeScript
pnpm build

# Clean build artifacts
pnpm clean
```

## License

MIT

## Related Packages

- `@anyai/core` - Core types and interfaces
- `@anyai/elevenlabs` - ElevenLabs TTS provider implementation
- `@anyai/orchestrator` - Intelligent provider selection and fallback

---

Part of the [AnyAI](https://github.com/anyai/anyai) project - A unified AI interface library for TypeScript.
