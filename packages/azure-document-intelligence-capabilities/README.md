# @anyai/azure-document-intelligence-capabilities

Capabilities metadata package for Azure Document Intelligence Provider in the AnyAI ecosystem. Provides model information, pricing data, feature sets, and i18n translations.

## Overview

This package contains JSON-based metadata about Azure Document Intelligence's capabilities, including:

- **Models**: Available prebuilt models with specifications
- **Pricing**: Cost information per model
- **Features**: Supported features and limitations
- **i18n**: Translations in multiple languages (en, fi, sv)

This metadata is designed to be consumed by AI agents and applications to make intelligent decisions about provider selection and usage.

## Features

- 📋 **7 Prebuilt Models**: Read, Layout, Invoice, Receipt, ID Document, Business Card, Contract
- 💰 **Transparent Pricing**: Per-page pricing starting at $0.001
- 🌍 **Multi-Language**: Translations in English, Finnish, and Swedish
- 🔄 **Auto-Registration**: Automatically registers with the global capabilities registry
- 🤖 **AI-Readable**: Structured descriptions optimized for AI consumption
- 📊 **Cost Estimation**: Calculate costs before processing documents

## Installation

```bash
pnpm add @anyai/azure-document-intelligence-capabilities @anyai/core
```

## Quick Start

### Get Capabilities

```typescript
import { AzureDocumentIntelligenceCapabilities } from '@anyai/azure-document-intelligence-capabilities';

const capabilities = new AzureDocumentIntelligenceCapabilities();

// Get provider manifest
const manifest = capabilities.getManifest();
console.log(manifest.provider.name); // "Azure Document Intelligence"
console.log(manifest.provider.apiVersion); // "2024-11-30"

// Get all available models
const models = capabilities.getModels();
console.log(models.models.length); // 7 models

// Get pricing information
const pricing = capabilities.getPricing();
console.log(pricing.currency); // "USD"
console.log(pricing.unit); // "page"

// Get supported features
const features = capabilities.getFeatures();
console.log(features.ocrExtraction.supported); // true
console.log(features.customModels.minimumDocuments); // 5
```

### Estimate Costs

```typescript
// Estimate cost for processing documents
const readCost = capabilities.estimateCost('prebuilt-read', 1000);
console.log(`Read 1000 pages: $${readCost}`); // $1.00

const layoutCost = capabilities.estimateCost('prebuilt-layout', 1000);
console.log(`Layout 1000 pages: $${layoutCost}`); // $10.00

const invoiceCost = capabilities.estimateCost('prebuilt-invoice', 500);
console.log(`Process 500 invoices: $${invoiceCost}`); // $5.00
```

### Get Model Recommendations

```typescript
// Recommend model based on task type
const textModel = capabilities.getRecommendedModel({
  taskType: 'textExtraction',
});
console.log(textModel); // "prebuilt-read"

const tableModel = capabilities.getRecommendedModel({
  taskType: 'tableExtraction',
});
console.log(tableModel); // "prebuilt-layout"

const invoiceModel = capabilities.getRecommendedModel({
  taskType: 'invoiceProcessing',
});
console.log(invoiceModel); // "prebuilt-invoice"

// Get cheapest model
const cheapest = capabilities.getRecommendedModel({
  prioritizeCost: true,
});
console.log(cheapest); // "prebuilt-read" ($0.001/page)
```

### AI-Readable Descriptions

```typescript
// Get description optimized for AI consumption
const description = capabilities.getAIReadableDescription('en');
console.log(description);
/*
Provider: Azure Document Intelligence
Version: 1.0.0 (API: 2024-11-30)

Key Features:
  - OCR Extraction (GPT-4o, Mistral - 2000+ pages/min)
  - Layout Analysis (tables, structure, paragraphs)
  - Prebuilt Models (invoice, receipt, ID, contract, etc.)
  - Custom Models (train with 5+ documents)
  - Multi-page Processing (up to 2000 pages)
  - Multi-language Support (100+ languages)
  - Container Deployment (on-premises, AKS, ACI)

Available Models:
  - Read Model (prebuilt-read): OCR text extraction | $0.001/page
  - Layout Model (prebuilt-layout): Structure and tables | $0.01/page
  ...
*/

// Get description in Finnish
const fiFescription = capabilities.getAIReadableDescription('fi');
```

### Compare with Other Providers

```typescript
import { registry } from '@anyai/core';

// Get capabilities from registry
const azureCaps = registry.get('documentintelligence', 'Azure Document Intelligence');
const awsCaps = registry.get('documentintelligence', 'AWS Textract');

if (azureCaps && awsCaps) {
  const comparison = azureCaps.compareTo(awsCaps);

  console.log('Better at:', comparison.betterAt);
  console.log('Worse at:', comparison.worseAt);
  console.log('Similar:', comparison.similar);
}
```

### Check Feature Support

```typescript
// Check if specific features are supported
console.log(capabilities.hasFeature('ocrExtraction')); // true
console.log(capabilities.hasFeature('layoutAnalysis')); // true
console.log(capabilities.hasFeature('customModels')); // true
console.log(capabilities.hasFeature('containerDeployment')); // true
console.log(capabilities.hasFeature('nonExistentFeature')); // false
```

### Get Model Details

```typescript
// Get specific model information
const readModel = capabilities.getModel('prebuilt-read');
console.log(readModel?.name); // "Read Model"
console.log(readModel?.description); // "Optical character recognition..."
console.log(readModel?.supportedFormats); // ["PDF", "JPEG", "PNG", "BMP", "TIFF"]

const invoiceModel = capabilities.getModel('prebuilt-invoice');
console.log(invoiceModel?.capabilities);
// {
//   vendorDetails: true,
//   customerDetails: true,
//   lineItems: true,
//   totals: true,
//   dates: true,
//   paymentTerms: true
// }
```

### Resolve i18n Keys

```typescript
// Get translations
const enName = capabilities.resolveI18nKey('provider.name', 'en');
console.log(enName); // "Azure Document Intelligence"

const fiName = capabilities.resolveI18nKey('provider.name', 'fi');
console.log(fiName); // "Azure Document Intelligence"

const svName = capabilities.resolveI18nKey('provider.name', 'sv');
console.log(svName); // "Azure Document Intelligence"

// Get model descriptions
const readDesc = capabilities.resolveI18nKey('models.prebuilt-read.description', 'en');
console.log(readDesc); // "Optical character recognition for text extraction..."
```

## API Reference

### Methods

#### getManifest(): CapabilitiesManifest

Returns the provider manifest with metadata, supported modalities, and authentication requirements.

#### getModels(): ModelsData

Returns all available models with their specifications, capabilities, and pricing.

#### getPricing(): PricingData

Returns pricing information for all models, including free tier details.

#### getFeatures(): FeaturesData

Returns all supported features with their specifications and limitations.

#### getSupportedLanguages(): string[]

Returns list of supported i18n languages.

#### hasFeature(featureName: string): boolean

Checks if a specific feature is supported.

#### getModel(modelId: string): CapabilitiesModelInfo | undefined

Returns detailed information about a specific model.

#### getAIReadableDescription(language?: string): string

Returns an AI-optimized description of the provider's capabilities.

#### estimateCost(modelId: string, pages: number): number

Estimates the cost for processing a given number of pages with a specific model.

#### getRecommendedModel(recommendation: ModelRecommendation): string

Returns the recommended model ID based on task type or cost priority.

#### compareTo(other: BaseProviderCapabilities): ComparisonResult

Compares this provider's capabilities with another provider.

#### checkDeprecationStatus(): DeprecationStatus

Checks for deprecated models or features.

#### resolveI18nKey(key: string, language?: string): string

Resolves an i18n translation key.

## Available Models

| Model ID                | Name                | Use Case              | Price/Page |
| ----------------------- | ------------------- | --------------------- | ---------- |
| `prebuilt-read`         | Read Model          | Text extraction       | $0.001     |
| `prebuilt-layout`       | Layout Model        | Structure + tables    | $0.01      |
| `prebuilt-invoice`      | Invoice Model       | Invoice processing    | $0.01      |
| `prebuilt-receipt`      | Receipt Model       | Receipt processing    | $0.01      |
| `prebuilt-idDocument`   | ID Document Model   | Identity verification | $0.01      |
| `prebuilt-businessCard` | Business Card Model | Contact extraction    | $0.01      |
| `prebuilt-contract`     | Contract Model      | Contract analysis     | $0.01      |

## Supported Features

- **OCR Extraction**: GPT-4o OCR, Mistral OCR (2000+ pages/min)
- **Layout Analysis**: Tables, paragraphs, selection marks
- **Prebuilt Models**: 7 ready-to-use models
- **Custom Models**: Train with 5+ documents
- **Multi-Page Processing**: Up to 2000 pages
- **Multi-Language**: 100+ languages
- **Container Deployment**: AKS, ACI, Docker
- **Batch Processing**: Up to 1000 documents
- **Real-Time Processing**: <3 seconds for single pages
- **High Resolution**: Up to 50MB, 10000x10000 pixels

## Pricing

### Per-Page Pricing

- **Read**: $0.001 per page (text extraction)
- **Layout**: $0.01 per page (structure + tables)
- **Prebuilt Models**: $0.01 per page (specialized extraction)

### Free Tier

- **500 pages/month** included
- **1 request/second** rate limit
- Ideal for development and testing

### Cost Examples

```typescript
// Text extraction (1000 pages)
const cost1 = capabilities.estimateCost('prebuilt-read', 1000);
console.log(`$${cost1}`); // $1.00

// Invoice processing (100 invoices)
const cost2 = capabilities.estimateCost('prebuilt-invoice', 100);
console.log(`$${cost2}`); // $1.00

// Table extraction from reports (50 pages)
const cost3 = capabilities.estimateCost('prebuilt-layout', 50);
console.log(`$${cost3}`); // $0.50
```

## Auto-Registration

This package automatically registers with the global capabilities registry on import:

```typescript
import '@anyai/azure-document-intelligence-capabilities';
import { registry } from '@anyai/core';

// Capabilities are now available in the registry
const caps = registry.get('documentintelligence', 'Azure Document Intelligence');
console.log(caps?.providerName); // "Azure Document Intelligence"
```

## Supported Languages

- **English** (en)
- **Finnish** (fi)
- **Swedish** (sv)

## JSON Metadata Structure

### capabilities/manifest.json

Provider metadata, authentication, API version.

### capabilities/models.json

Model specifications, capabilities, pricing.

### capabilities/pricing.json

Detailed pricing information, free tier, features.

### capabilities/features.json

Feature support matrix with specifications.

### capabilities/i18n/

- `en.json` - English translations
- `fi.json` - Finnish translations
- `sv.json` - Swedish translations

## Use Cases

### Cost Optimization

```typescript
// Find the cheapest model for your use case
const model = capabilities.getRecommendedModel({
  prioritizeCost: true,
});

// Estimate costs before processing
const estimatedCost = capabilities.estimateCost(model, 10000);
if (estimatedCost > budgetLimit) {
  // Switch to cheaper option or batch processing
}
```

### Model Selection

```typescript
// Select appropriate model based on task
const taskModelMap = {
  'text-only': capabilities.getRecommendedModel({ taskType: 'textExtraction' }),
  'with-tables': capabilities.getRecommendedModel({ taskType: 'tableExtraction' }),
  invoices: capabilities.getRecommendedModel({ taskType: 'invoiceProcessing' }),
  receipts: capabilities.getRecommendedModel({ taskType: 'receiptProcessing' }),
  ids: capabilities.getRecommendedModel({ taskType: 'idProcessing' }),
  contracts: capabilities.getRecommendedModel({ taskType: 'contractProcessing' }),
};
```

### Multi-Language Applications

```typescript
// Get descriptions in user's language
const userLanguage = getUserPreferredLanguage(); // 'en', 'fi', or 'sv'
const description = capabilities.getAIReadableDescription(userLanguage);
displayToUser(description);
```

## Related Packages

- **@anyai/core** - Core types and registry
- **@anyai/azure-document-intelligence** - Provider implementation

## Resources

- [Azure Document Intelligence Documentation](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/)
- [REST API Reference](https://learn.microsoft.com/en-us/rest/api/aiservices/operation-groups)
- [Pricing Calculator](https://azure.microsoft.com/en-us/pricing/details/ai-services/)
- [Model Overview](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/concept/model-overview)

## License

MIT
