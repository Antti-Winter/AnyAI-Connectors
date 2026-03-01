# @anyai/google-tts-capabilities

Capabilities metadata for Google Cloud Text-to-Speech provider. This package provides machine-readable information about Google TTS features, pricing, models, and supported languages.

## Features

- 📋 **Provider Metadata**: Complete information about Google Cloud TTS
- 💰 **Pricing Data**: Up-to-date pricing for all voice types
- 🎤 **Model Information**: Details about Neural2, WaveNet, Standard, and Studio voices
- 🌐 **I18n Support**: Translations in English, Finnish, and Swedish
- 🤖 **AI-Readable**: Structured data designed for AI agents

## Installation

```bash
pnpm add @anyai/google-tts-capabilities
```

## Usage

```typescript
import { GoogleTTSCapabilities } from '@anyai/google-tts-capabilities';

const capabilities = new GoogleTTSCapabilities();

// Get provider information
console.log(capabilities.providerName); // "Google Cloud Text-to-Speech"
console.log(capabilities.providerVersion); // "1.0.0"

// Get AI-readable description
const description = capabilities.getAIReadableDescription('en');
console.log(description);

// Get models
const models = capabilities.getModels();
models.models.forEach((model) => {
  console.log(`${model.name}: $${model.pricing?.outputTokenPrice}/${model.pricing?.unit}`);
});

// Estimate cost
const cost = capabilities.estimateCost('neural2', 100000); // 100K characters
console.log(`Cost for 100K characters: $${cost.toFixed(2)}`);

// Get recommended model
const model = capabilities.getRecommendedModel({
  prioritizeCost: true,
});
console.log(`Recommended model: ${model}`); // "standard"
```

## API Reference

### Metadata Methods

#### `getManifest(): Manifest`

Returns provider metadata including name, version, supported languages, and modalities.

#### `getModels(): ModelsData`

Returns information about all available models (Neural2, WaveNet, Standard, Studio).

#### `getPricing(): PricingData`

Returns pricing information for all models and tiers.

#### `getFeatures(): FeaturesData`

Returns feature flags and descriptions for all capabilities.

### Analysis Methods

#### `getAIReadableDescription(language?: string): string`

Generates a human and AI-readable description of the provider's capabilities.

#### `estimateCost(modelId: string, characters: number): number`

Calculates the estimated cost for synthesizing a given number of characters.

Parameters:

- `modelId`: 'neural2', 'wavenet', 'standard', or 'studio'
- `characters`: Number of characters to synthesize

Returns: Estimated cost in USD

#### `getRecommendedModel(useCase): string`

Returns the recommended model ID for a specific use case.

Use case options:

- `prioritizeQuality`: Best quality (returns 'neural2')
- `prioritizeCost`: Lowest cost (returns 'standard')
- `requiresLongForm`: Optimized for long content (returns 'studio')

#### `compareTo(other: BaseProviderCapabilities): Comparison`

Compares this provider's capabilities with another provider.

Returns:

- `betterAt`: Features this provider excels at
- `worseAt`: Features the other provider excels at
- `similar`: Features both providers support

#### `checkDeprecationStatus(): DeprecationStatus`

Checks for deprecated models or features.

Returns:

- `hasDeprecated`: Whether any models are deprecated
- `deprecatedModels`: Array of deprecated model IDs
- `warnings`: Array of deprecation warnings

## Capabilities Data

### Models

#### Neural2 ($16/1M characters)

Latest high-quality neural voices with the most natural and expressive speech.

#### WaveNet ($16/1M characters)

Premium voices powered by DeepMind's WaveNet technology.

#### Standard ($4/1M characters)

Standard-quality voices for cost-effective text-to-speech.

#### Studio ($160/1M characters)

Premium voices optimized for long-form content like audiobooks.

### Features

Supported:

- ✅ Advanced SSML
- ✅ 100+ languages
- ✅ Audio profiles
- ✅ Voice effects
- ✅ Custom pronunciation
- ✅ Multiple audio formats

Not Supported:

- ❌ Real-time streaming
- ❌ Voice cloning
- ❌ Direct emotion control

### Pricing Tiers

**Free Tier:**

- 4M characters/month (Standard voices)
- 1M characters/month (WaveNet/Neural2 voices)

**Pay-as-you-go:**

- Standard: $4 per 1M characters
- WaveNet/Neural2: $16 per 1M characters
- Studio: $160 per 1M characters

## Internationalization

The package includes translations for:

- 🇬🇧 English (en)
- 🇫🇮 Finnish (fi)
- 🇸🇪 Swedish (sv)

```typescript
// Get translated description
const descriptionFi = capabilities.getAIReadableDescription('fi');
console.log(descriptionFi); // Finnish description
```

## Auto-Registration

This package automatically registers its capabilities to the global registry when imported:

```typescript
import '@anyai/google-tts-capabilities'; // Auto-registers
import { registry } from '@anyai/core';

// Access via registry
const caps = registry.get('tts', 'Google Cloud Text-to-Speech');
```

## License

MIT

## Links

- [Google Cloud Text-to-Speech Documentation](https://cloud.google.com/text-to-speech/docs)
- [Pricing Information](https://cloud.google.com/text-to-speech/pricing)
- [Voice List](https://cloud.google.com/text-to-speech/docs/voices)
- [AnyAI Project](https://github.com/anyai/anyai)
