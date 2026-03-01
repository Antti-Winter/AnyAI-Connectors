# @anyai/google-translate-capabilities

Google Translate provider capabilities metadata for the AnyAI platform. Contains machine-readable information about Google Translate's features, models, pricing, and 130+ supported languages.

## Purpose

This capabilities package provides:

- Language support information (130+ languages)
- Pricing data
- Feature support matrix
- Model information (NMT, base)
- Internationalization data

## Installation

```bash
pnpm add @anyai/google-translate-capabilities @anyai/core
```

## Usage

```typescript
import { GoogleTranslateCapabilities } from '@anyai/google-translate-capabilities';

const capabilities = new GoogleTranslateCapabilities();

// Get supported languages
const languages = capabilities.getSupportedLanguages();
console.log(`Supports ${languages.length} languages`);

// Get pricing
const pricing = capabilities.getPricing();
console.log('Price per million chars:', pricing.standard);

// Check feature support
const hasHtmlSupport = capabilities.hasFeature('html_support');
console.log('HTML support:', hasHtmlSupport);
```

## License

MIT
