# @anyai/deepl-capabilities

DeepL provider capabilities metadata for the AnyAI platform. This package contains machine-readable information about DeepL's features, models, pricing, and supported languages.

## Purpose

This capabilities package provides:

- Model information and specifications
- Pricing data
- Feature support matrix
- Supported languages
- Internationalization (i18n) data

## Installation

```bash
pnpm add @anyai/deepl-capabilities @anyai/core
```

## Usage

```typescript
import { DeepLCapabilities } from '@anyai/deepl-capabilities';

const capabilities = new DeepLCapabilities();

// Get provider manifest
const manifest = capabilities.getManifest();
console.log('Provider:', manifest.provider.name);
console.log('Version:', manifest.provider.version);

// Get available models/languages
const languages = capabilities.getSupportedLanguages();
console.log('Supported languages:', languages);

// Get pricing information
const pricing = capabilities.getPricing();
console.log('Pricing:', pricing);

// Check feature support
const hasGlossary = capabilities.hasFeature('glossary');
console.log('Glossary support:', hasGlossary);

// Get translated descriptions
const description = capabilities.resolveI18nKey('provider.description', 'fi');
console.log('Finnish description:', description);
```

## Capabilities Data

This package includes:

### manifest.json

- Provider name, version, API version
- Supported modalities
- Supported languages list
- Metadata (homepage, documentation, etc.)

### pricing.json

- Pricing per character/operation
- Free tier information
- Enterprise pricing
- Feature costs

### features.json

- Formality control
- Glossary support
- Context-aware translation
- Batch processing
- API rate limits

### i18n/\*.json

- Translations in multiple languages
- Provider descriptions
- Feature descriptions
- Use case examples

## API Reference

See [@anyai/core](../core/README.md) for base `BaseProviderCapabilities` API documentation.

## License

MIT
