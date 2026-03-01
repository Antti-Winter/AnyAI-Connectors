# @anyai/aws-polly-capabilities

Capabilities metadata for AWS Polly Text-to-Speech provider - Models, pricing, features, and internationalization.

## Overview

This package provides machine-readable metadata about AWS Polly's capabilities, including:

- **Models**: Neural, Standard, Long-Form, and Generative voice engines
- **Pricing**: Per-character costs for each engine
- **Features**: SSML, speech marks, lexicons, prosody control
- **Internationalization**: Descriptions in multiple languages (EN, FI)

## Installation

```bash
pnpm add @anyai/aws-polly-capabilities
```

## Usage

```typescript
import { AWSPollyCapabilities } from '@anyai/aws-polly-capabilities';

const capabilities = new AWSPollyCapabilities();

// Get provider manifest
const manifest = capabilities.getManifest();
console.log(manifest.provider.name); // "AWS Polly"

// Get available models
const models = capabilities.getModels();
console.log(models.models); // [neural, standard, long-form, generative]

// Get features
const features = capabilities.getFeatures();
console.log(features.ssml.supported); // true
console.log(features.streaming.supported); // false

// Check if feature is supported
const hasSSML = capabilities.hasFeature('ssml'); // true
const hasStreaming = capabilities.hasFeature('streaming'); // false

// Get AI-readable description
const description = capabilities.getAIReadableDescription('en');
console.log(description);
// Provider: AWS Polly
// Version: 1.0.0 (API: 2016-06-10)
// ...

// Estimate costs
const cost = capabilities.estimateCost('neural', 1000000); // $16.00
const costStandard = capabilities.estimateCost('standard', 1000000); // $4.00

// Get recommended model
const model = capabilities.getRecommendedModel({
  prioritizeCost: true,
}); // "standard"

const qualityModel = capabilities.getRecommendedModel({
  prioritizeQuality: true,
}); // "generative"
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
}
```

#### `getModels()`

Returns information about available voice engines (models).

```typescript
interface Models {
  lastUpdated: string;
  source: string;
  models: Model[];
}

interface Model {
  id: string; // "neural", "standard", "long-form", "generative"
  name: string;
  description: string;
  contextWindow: number;
  maxOutputTokens: number;
  supportedModalities: string[];
  capabilities: {
    streaming: boolean;
    voiceCloning: boolean;
    ssml: boolean;
    multilingualSupport: boolean;
    speechMarks: boolean;
    lexicons: boolean;
    prosodyControl: boolean;
  };
  pricing: {
    currency: string;
    inputTokenPrice: number;
    outputTokenPrice: number;
    unit: string;
  };
}
```

#### `getFeatures()`

Returns detailed feature information.

```typescript
interface Features {
  streaming: { supported: boolean; description: string };
  voiceCloning: { supported: boolean; description: string };
  ssml: { supported: boolean; description: string; tags: string[] };
  speechMarks: { supported: boolean; types: string[] };
  prosodyControl: { supported: boolean; parameters: string[] };
  // ... and more
}
```

#### `hasFeature(featureName: string): boolean`

Checks if a specific feature is supported.

#### `getModel(modelId: string): Model | undefined`

Returns information about a specific model.

#### `estimateCost(modelId: string, characters: number): number`

Estimates cost in USD for synthesizing a given number of characters.

#### `getRecommendedModel(useCase): string`

Returns recommended model ID based on use case requirements.

```typescript
interface UseCase {
  prioritizeQuality?: boolean;
  prioritizeCost?: boolean;
  requiresLongForm?: boolean;
  requiresGenerative?: boolean;
}
```

#### `getAIReadableDescription(language: string): string`

Returns a human/AI-readable description of capabilities.

#### `compareTo(other: BaseProviderCapabilities)`

Compares capabilities with another provider.

#### `checkDeprecationStatus()`

Checks for deprecated models or features.

## Capabilities Files

### manifest.json

Provider metadata including name, version, and supported languages.

### models.json

Detailed information about voice engines:

- **Neural**: 60 voices, $16/1M characters
- **Standard**: 60 voices, $4/1M characters
- **Long-Form**: 6 voices, $100/1M characters
- **Generative**: 26 voices, $30/1M characters

### features.json

Feature flags and descriptions:

- SSML support
- Speech marks (word-level timing)
- Custom lexicons
- Prosody control
- Audio formats
- Neural/generative voices

### pricing.json

Detailed pricing information including:

- Per-model pricing
- Free tier information
- Data transfer costs
- Lexicon storage costs

### i18n/

Internationalized descriptions in multiple languages:

- `en.json` - English
- `fi.json` - Finnish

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
- [@anyai/aws-polly](../aws-polly) - AWS Polly provider implementation
