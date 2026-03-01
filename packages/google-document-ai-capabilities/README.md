# @anyai/google-document-ai-capabilities

Capabilities metadata for Google Document AI provider - JSON-based processor information, pricing, and features for AI consumption.

## Installation

```bash
npm install @anyai/google-document-ai-capabilities
# or
pnpm add @anyai/google-document-ai-capabilities
# or
yarn add @anyai/google-document-ai-capabilities
```

## Features

- **JSON-based Metadata**: Processor information, pricing, and features in structured JSON files
- **Auto-registration**: Automatically registers capabilities with the global registry
- **Multi-language Support**: i18n translations for English, Finnish, and Swedish
- **AI-readable Descriptions**: Generate descriptions for AI consumption
- **Cost Estimation**: Calculate processing costs based on pages and processor type
- **Processor Recommendations**: Get recommended processor based on use case
- **Deprecation Checking**: Check for deprecated processors
- **Capability Comparison**: Compare with other document intelligence providers

## Supported Processors

1. **Enterprise Document OCR** - Basic text extraction (200+ languages)
2. **Form Parser** - Fields, values, and tables extraction
3. **Invoice Parser** - Specialized invoice data extraction
4. **Receipt Parser** - Receipt data extraction
5. **Identity Document Parser** - ID/Passport extraction
6. **Custom Extractor (Gemini 2.5 Flash)** - AI-powered custom extraction (15 pages/min)
7. **Custom Extractor (Gemini 2.5 Pro)** - Advanced AI extraction (30 pages/min)
8. **Contract Parser** - Contract clauses and terms extraction

## Quick Start

```typescript
import { GoogleDocumentAICapabilities } from '@anyai/google-document-ai-capabilities';
import { registry } from '@anyai/core';

// Auto-registration happens on import
// Access via registry
const capabilities = registry.get('documentintelligence', 'Google Document AI');

// Or create instance manually
const caps = new GoogleDocumentAICapabilities();

// Get AI-readable description
const description = caps.getAIReadableDescription('en');
console.log(description);

// Get processor information
const processors = caps.getModels();
console.log(`Available processors: ${processors.models.length}`);

// Get specific processor
const invoiceParser = caps.getModel('invoice-parser');
console.log(`Invoice Parser: ${invoiceParser?.name}`);
```

## Cost Estimation

```typescript
const caps = new GoogleDocumentAICapabilities();

// Estimate cost for OCR processing (100 pages)
const ocrCost = caps.estimateCost('ocr-processor', 100);
console.log(`OCR cost for 100 pages: $${ocrCost}`); // $0.15

// Estimate cost for invoice processing (50 pages)
const invoiceCost = caps.estimateCost('invoice-parser', 50);
console.log(`Invoice cost for 50 pages: $${invoiceCost}`); // $3.25

// Estimate cost for identity document processing (10 pages)
const idCost = caps.estimateCost('identity-document-parser', 10);
console.log(`ID cost for 10 pages: $${idCost}`); // $15.00
```

## Processor Recommendations

```typescript
const caps = new GoogleDocumentAICapabilities();

// Get recommended processor for invoice documents
const invoiceProcessor = caps.getRecommendedModel({
  documentType: 'invoice',
});
console.log(invoiceProcessor); // 'invoice-parser'

// Get recommended processor for receipts
const receiptProcessor = caps.getRecommendedModel({
  documentType: 'receipt',
});
console.log(receiptProcessor); // 'receipt-parser'

// Get recommended processor for custom extraction
const customProcessor = caps.getRecommendedModel({
  requiresLLMPowered: true,
  prioritizeCost: true,
});
console.log(customProcessor); // 'custom-extractor-flash'

// Get recommended processor for high-volume custom extraction
const proProcessor = caps.getRecommendedModel({
  requiresCustomExtraction: true,
  prioritizeSpeed: false, // Prioritize quality over speed
});
console.log(proProcessor); // 'custom-extractor-pro'
```

## Feature Checking

```typescript
const caps = new GoogleDocumentAICapabilities();

// Check specific features
console.log(caps.hasFeature('enterpriseOCR')); // true
console.log(caps.hasFeature('formParsing')); // true
console.log(caps.hasFeature('tableExtraction')); // true
console.log(caps.hasFeature('customExtractors')); // true

// Get all features
const features = caps.getFeatures();
console.log(`Total features: ${Object.keys(features).length}`);
```

## Internationalization

```typescript
const caps = new GoogleDocumentAICapabilities();

// Get description in different languages
const enDesc = caps.getAIReadableDescription('en');
const fiDesc = caps.getAIReadableDescription('fi');
const svDesc = caps.getAIReadableDescription('sv');

// Resolve i18n keys
const providerName = caps.resolveI18nKey('provider.name', 'fi');
console.log(providerName); // 'Google Document AI'

// Get supported languages
const languages = caps.getSupportedLanguages();
console.log(languages); // ['en', 'fi', 'sv']
```

## Deprecation Checking

```typescript
const caps = new GoogleDocumentAICapabilities();

// Check for deprecated processors
const deprecationStatus = caps.checkDeprecationStatus();
console.log(`Has deprecated: ${deprecationStatus.hasDeprecated}`);
console.log(`Deprecated processors: ${deprecationStatus.deprecatedModels}`);
console.log(`Warnings: ${deprecationStatus.warnings}`);
```

## Capability Comparison

```typescript
import { GoogleDocumentAICapabilities } from '@anyai/google-document-ai-capabilities';
import { AzureDocumentIntelligenceCapabilities } from '@anyai/azure-document-intelligence-capabilities';

const googleCaps = new GoogleDocumentAICapabilities();
const azureCaps = new AzureDocumentIntelligenceCapabilities();

const comparison = googleCaps.compareTo(azureCaps);
console.log(`Better at: ${comparison.betterAt}`);
console.log(`Worse at: ${comparison.worseAt}`);
console.log(`Similar: ${comparison.similar}`);
```

## JSON Metadata Structure

### manifest.json

- Provider information (name, version, API version)
- Supported modalities (documents)
- Supported languages (200+)
- Authentication requirements
- Rate limits

### models.json

- Processor list with IDs, names, descriptions
- Capabilities for each processor
- Pricing information
- Training data cutoff dates

### pricing.json

- Pricing per processor (per page)
- Currency and unit information
- Free tier details
- Pricing notes

### features.json

- Enterprise OCR
- Form parsing
- Table extraction
- Entity extraction
- Batch processing
- Custom extractors
- Multi-language support
- And more...

### i18n/

- `en.json` - English translations
- `fi.json` - Finnish translations
- `sv.json` - Swedish translations

## API Reference

### GoogleDocumentAICapabilities

#### Methods

- `getManifest()` - Get manifest data
- `getModels()` - Get processors data
- `getPricing()` - Get pricing data
- `getFeatures()` - Get features data
- `getModel(modelId)` - Get specific processor
- `hasFeature(featureName)` - Check if feature is supported
- `estimateCost(modelId, pages, documents)` - Estimate processing cost
- `getRecommendedModel(recommendation)` - Get recommended processor
- `getAIReadableDescription(language)` - Get AI-readable description
- `compareTo(other)` - Compare with another provider
- `checkDeprecationStatus()` - Check for deprecated processors
- `getSupportedLanguages()` - Get supported i18n languages
- `resolveI18nKey(key, language)` - Resolve i18n translation

## Tests

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Lint code
pnpm lint
```

**Test Results**: 42/42 tests pass (100%)
**Code Coverage**: 88.92% (exceeds 80% requirement)

## Related Packages

- `@anyai/google-document-ai` - Google Document AI provider implementation
- `@anyai/core` - Core types and interfaces

## License

MIT

## Links

- [Google Document AI Documentation](https://cloud.google.com/document-ai/docs)
- [Google Document AI Pricing](https://cloud.google.com/document-ai/pricing)
- [Processor List](https://cloud.google.com/document-ai/docs/processors-list)
