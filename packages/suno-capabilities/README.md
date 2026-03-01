# @anyai/suno-capabilities

Capabilities metadata for Suno AI Music Generation provider - Models, pricing, features, and internationalization.

## Overview

This package provides machine-readable metadata about Suno AI's capabilities, including:

- **Models**: Chirp v3.5, v4, v4.5, v4.5+, v5 with detailed specs
- **Pricing**: Per-generation costs for each model
- **Features**: Vocals, lyrics, video, stem export, custom mode
- **Internationalization**: Descriptions in multiple languages (EN, FI, SV)

## Installation

```bash
pnpm add @anyai/suno-capabilities
```

## Usage

```typescript
import { SunoCapabilities } from '@anyai/suno-capabilities';

const capabilities = new SunoCapabilities();

// Get provider manifest
const manifest = capabilities.getManifest();
console.log(manifest.provider.name); // "Suno AI"

// Get available models
const models = capabilities.getModels();
console.log(models.models); // [chirp-v3-5, chirp-v4, chirp-v4-5, chirp-v4-5-plus, chirp-v5]

// Get features
const features = capabilities.getFeatures();
console.log(features.vocals.supported); // true
console.log(features.stemExport.supported); // true

// Check if feature is supported
const hasVocals = capabilities.hasFeature('vocals'); // true
const hasStemExport = capabilities.hasFeature('stemExport'); // true

// Get AI-readable description
const description = capabilities.getAIReadableDescription('en');
console.log(description);
// Provider: Suno AI
// Version: 1.0.0 (API: v1)
// ...

// Estimate costs
const cost = capabilities.estimateCost('chirp-v5', 10); // $0.20 (10 generations)
const costV3 = capabilities.estimateCost('chirp-v3-5', 10); // $0.10

// Get recommended model
const model = capabilities.getRecommendedModel({
  prioritizeCost: true,
}); // "chirp-v3-5"

const qualityModel = capabilities.getRecommendedModel({
  prioritizeQuality: true,
}); // "chirp-v5"

const speedModel = capabilities.getRecommendedModel({
  prioritizeSpeed: true,
}); // "chirp-v4-5"

const stemModel = capabilities.getRecommendedModel({
  requiresStemExport: true,
}); // "chirp-v5"
```

## API Reference

### Methods

#### `getManifest()`

Returns provider metadata including name, version, supported languages, and modalities.

```typescript
interface Manifest {
  provider: {
    name: string;
    version: string;
    apiVersion: string;
  };
  modalities: string[];
  supportedLanguages: string[];
  metadata: {
    lastManualUpdate: string;
    autoUpdateEnabled: boolean;
    homepage: string;
    documentation: string;
  };
  authentication: {
    type: string;
    required: boolean;
    description: string;
  };
  rateLimits: {
    requestsPerSecond: number;
    requestsPerMinute: number;
    pollingInterval: string;
  };
}
```

#### `getModels()`

Returns information about available Chirp models.

```typescript
interface Models {
  lastUpdated: string;
  source: string;
  models: Model[];
}

interface Model {
  id: string; // "chirp-v3-5", "chirp-v4", "chirp-v4-5", "chirp-v4-5-plus", "chirp-v5"
  name: string;
  description: string;
  maxDuration: number; // in seconds
  supportedModalities: string[];
  capabilities: {
    vocals: boolean;
    instrumental: boolean;
    vocalGender: boolean;
    customMode: boolean;
    lyrics: boolean;
    video: boolean;
    stemExport: boolean;
  };
  pricing: {
    currency: string;
    perGeneration: number;
    unit: string;
  };
  eloScore: number; // Quality metric
  releaseDate: string;
}
```

#### `getFeatures()`

Returns detailed feature information.

```typescript
interface Features {
  vocals: { supported: boolean; description: string };
  instrumental: { supported: boolean; description: string };
  lyrics: { supported: boolean; description: string };
  vocalGender: { supported: boolean; options: string[] };
  customMode: { supported: boolean; description: string };
  video: { supported: boolean; description: string };
  stemExport: { supported: boolean; description: string; models: string[] };
  asyncGeneration: { supported: boolean; description: string };
  // ... and more
}
```

#### `hasFeature(featureName: string): boolean`

Checks if a specific feature is supported.

#### `getModel(modelId: string): Model | undefined`

Returns information about a specific model.

#### `estimateCost(modelId: string, generations: number): number`

Estimates cost in USD for a given number of music generations.

**Example:**

```typescript
const cost = capabilities.estimateCost('chirp-v5', 50);
// Returns 1.00 ($0.02 × 50)
```

#### `getRecommendedModel(useCase): string`

Returns recommended model ID based on use case requirements.

```typescript
interface UseCase {
  prioritizeQuality?: boolean; // Returns "chirp-v5"
  prioritizeCost?: boolean; // Returns "chirp-v3-5"
  prioritizeSpeed?: boolean; // Returns "chirp-v4-5"
  requiresStemExport?: boolean; // Returns "chirp-v5" (only model with stem export)
}
```

**Examples:**

```typescript
// Get highest quality model
const qualityModel = capabilities.getRecommendedModel({
  prioritizeQuality: true,
}); // "chirp-v5" (ELO 1293)

// Get most cost-effective model
const budgetModel = capabilities.getRecommendedModel({
  prioritizeCost: true,
}); // "chirp-v3-5" ($0.01/generation)

// Get fastest generation
const fastModel = capabilities.getRecommendedModel({
  prioritizeSpeed: true,
}); // "chirp-v4-5"

// Get model with stem export
const multitrackModel = capabilities.getRecommendedModel({
  requiresStemExport: true,
}); // "chirp-v5" (only one with stem export)
```

#### `getAIReadableDescription(language: string): string`

Returns a human/AI-readable description of capabilities in the specified language.

**Supported languages**: `en`, `fi`, `sv`

```typescript
const descriptionEN = capabilities.getAIReadableDescription('en');
const descriptionFI = capabilities.getAIReadableDescription('fi');
const descriptionSV = capabilities.getAIReadableDescription('sv');
```

#### `compareTo(other: BaseProviderCapabilities)`

Compares capabilities with another provider.

```typescript
const comparison = capabilities.compareTo(otherProvider);
console.log(comparison.betterAt); // Features where Suno is better
console.log(comparison.worseAt); // Features where Suno is worse
console.log(comparison.similar); // Features both providers support
```

#### `checkDeprecationStatus()`

Checks for deprecated models or features.

```typescript
const status = capabilities.checkDeprecationStatus();
console.log(status.hasDeprecated); // false
console.log(status.deprecatedModels); // []
console.log(status.warnings); // []
```

## Capabilities Files

### manifest.json

Provider metadata including:

- Provider name, version, API version
- Supported modalities: music, audio
- Supported languages: 14 languages (EN, FI, SV, DE, FR, ES, IT, PT, NL, PL, RU, JA, KO, ZH, AR)
- Authentication requirements
- Rate limits

### models.json

Detailed information about Chirp models:

- **Chirp v5**: Latest model, $0.02/generation, ELO 1293, 8min max, stem export
- **Chirp v4.5+**: Excellent quality, $0.015/generation, ELO 1267, 8min max
- **Chirp v4.5**: Fast generation, $0.015/generation, ELO 1242, 8min max
- **Chirp v4**: Balanced, $0.01/generation, ELO 1186, 4min max
- **Chirp v3.5**: Cost-effective, $0.01/generation, ELO 1142, 4min max

### features.json

Feature flags and descriptions:

- Vocals (with gender control)
- Instrumental mode
- Custom lyrics
- Video generation
- Stem export (multi-track audio)
- Custom mode (advanced control)
- Async generation
- Genre/mood/tempo control

### pricing.json

Detailed pricing information:

- Per-model generation costs
- No free tier
- Credit-based system
- Volume discounts available

### i18n/

Internationalized descriptions in multiple languages:

- `en.json` - English
- `fi.json` - Finnish
- `sv.json` - Swedish

## Auto-Registration

This package automatically registers capabilities with the global registry when imported:

```typescript
import '@anyai/suno-capabilities';
import { registry } from '@anyai/core';

const capabilities = registry.get('musicgen', 'Suno AI');
```

## Testing

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Run linter
pnpm lint
```

## License

MIT

## Related Packages

- [@anyai/core](../core) - Core types and base capabilities class
- [@anyai/suno](../suno) - Suno AI provider implementation
