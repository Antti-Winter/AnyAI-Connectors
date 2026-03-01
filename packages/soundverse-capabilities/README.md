# @anyai/soundverse-capabilities

Capabilities metadata for Soundverse AI Music Generation Provider.

## Installation

```bash
npm install @anyai/soundverse-capabilities @anyai/core
# or
pnpm add @anyai/soundverse-capabilities @anyai/core
# or
yarn add @anyai/soundverse-capabilities @anyai/core
```

## Usage

```typescript
import { SoundverseCapabilities } from '@anyai/soundverse-capabilities';

// Initialize capabilities
const capabilities = new SoundverseCapabilities();

// Get provider information
const manifest = capabilities.getManifest();
console.log('Provider:', manifest.provider.name);
console.log('Version:', manifest.provider.version);

// Get available models
const models = capabilities.getModels();
models.models.forEach((model) => {
  console.log(`${model.name}: ${model.description}`);
});

// Get supported features
const features = capabilities.getFeatures();
console.log('Text-to-Music:', features.textToMusic?.supported);
console.log('Tempo Control:', features.tempoControl?.supported);

// Get pricing information
const pricing = capabilities.getPricing();
console.log('Starter tier:', pricing.tiers?.starter.monthly, 'USD/month');

// Get AI-readable description
const description = capabilities.getAIReadableDescription('en');
console.log(description);

// Estimate cost
const monthlyCost = capabilities.estimateCost('starter', 1);
console.log('Monthly cost:', monthlyCost);

// Get recommended tier
const tier = capabilities.getRecommendedTier({
  userType: 'individual',
});
console.log('Recommended tier:', tier);

// Get supported genres
const genres = capabilities.getSupportedGenres();
console.log('Genres:', genres);

// Get supported license types
const licenses = capabilities.getSupportedLicenseTypes();
console.log('Licenses:', licenses);
```

## Features

This package provides structured metadata about Soundverse AI capabilities:

- **Provider Manifest**: Name, version, API version, modalities
- **Models Information**: Available models with capabilities and pricing
- **Features Data**: Supported features with descriptions and parameters
- **Pricing Information**: Subscription tiers and license types
- **Internationalization**: Multi-language support (en, fi, sv)

## Methods

### `getManifest()`

Returns provider manifest with authentication, rate limits, and supported languages.

### `getModels()`

Returns all available models with capabilities, pricing, and supported formats.

### `getPricing()`

Returns pricing information including subscription tiers and license types.

### `getFeatures()`

Returns supported features with descriptions and parameters.

### `getSupportedLanguages()`

Returns array of supported language codes.

### `hasFeature(featureName: string): boolean`

Check if a specific feature is supported.

### `getModel(modelId: string)`

Get information about a specific model.

### `getAIReadableDescription(language?: string): string`

Get a formatted description suitable for AI consumption.

### `estimateCost(tier: string, months: number): number`

Estimate subscription cost for specified tier and duration.

### `getRecommendedTier(useCase): string`

Get recommended subscription tier based on use case.

### `getSupportedGenres(): string[]`

Get array of supported music genres.

### `getSupportedLicenseTypes(): string[]`

Get array of supported license types.

### `compareTo(other): object`

Compare capabilities with another provider.

### `checkDeprecationStatus(): object`

Check for deprecated models or features.

## Pricing Tiers

- **Starter** ($99/month): Perfect for individual creators
- **Growth** ($599/month): For growing teams and businesses
- **Scale** ($5,999/month): Enterprise-grade solution

## Supported Features

- Text-to-Music Generation
- Tempo/BPM Control (60-180 BPM)
- Duration Control (5-300 seconds)
- Genre Selection (20+ genres)
- Mood Control
- Flexible Licensing Options
- Multiple Audio Formats (MP3, WAV, OGG)
- Direct Audio Return
- Commercial Use Rights
- Multi-language Prompt Support

## License Types

- Royalty-Free
- Sample License
- Distribution License
- Sync License
- Full Ownership

## Internationalization

The package includes translations for:

- English (en)
- Finnish (fi)
- Swedish (sv)

Additional languages can be added by creating new JSON files in `capabilities/i18n/`.

## License

MIT
