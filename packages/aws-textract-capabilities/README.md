# @anyai/aws-textract-capabilities

Capabilities metadata for AWS Textract Provider - Machine-readable information about AWS Textract's document processing features, models, pricing, and supported languages.

## Features

- **Machine-Readable Metadata**: JSON-based capabilities for AI and automated systems
- **Model Information**: Detailed model specifications and pricing
- **Feature Detection**: Query supported features and document types
- **Cost Estimation**: Calculate processing costs before execution
- **Model Recommendations**: Get optimal model suggestions based on use case
- **Multi-Language Support**: Metadata available in English, Finnish, and Swedish
- **TypeScript**: Full TypeScript support with strict typing

## Installation

```bash
pnpm add @anyai/aws-textract-capabilities @anyai/core
```

## Quick Start

```typescript
import { AWSTextractCapabilities } from '@anyai/aws-textract-capabilities';

const capabilities = new AWSTextractCapabilities();

// Get provider information
const manifest = capabilities.getManifest();
console.log(`Provider: ${manifest.provider.name}`);
console.log(`Version: ${manifest.provider.version}`);
console.log(`Supported languages: ${manifest.supportedLanguages.join(', ')}`);

// Get available models
const models = capabilities.getModels();
for (const model of models.models) {
  console.log(`${model.name}: ${model.description}`);
}

// Get AI-readable description
const description = capabilities.getAIReadableDescription('en');
console.log(description);
```

## API Reference

### getManifest(): ProviderManifest

Get provider metadata including version, supported languages, and authentication requirements.

```typescript
const manifest = capabilities.getManifest();
console.log(manifest.provider.name); // "AWS Textract"
console.log(manifest.modalities); // ["documents"]
console.log(manifest.supportedLanguages); // ["en", "es", "it", ...]
```

### getModels(): ModelsData

Get information about available models, their capabilities, and pricing.

```typescript
const models = capabilities.getModels();
const textDetection = models.models.find((m) => m.id === 'detect-document-text');
console.log(textDetection?.pricing); // { currency: "USD", perPage: 0.0015, unit: "page" }
```

### getPricing(): PricingData

Get detailed pricing information for all models and features.

```typescript
const pricing = capabilities.getPricing();
console.log(pricing.models['detect-document-text'].perPage); // 0.0015
console.log(pricing.features.freeTier); // Free tier information
```

### getFeatures(): FeaturesData

Get supported features and their capabilities.

```typescript
const features = capabilities.getFeatures();
console.log(features.textDetection.supported); // true
console.log(features.tableExtraction.maxTables); // 15
console.log(features.asyncProcessing.maxPages); // 3000
```

### estimateCost(modelId: string, pages: number, documents?: number): number

Estimate processing cost for a given workload.

```typescript
// Estimate cost for 100 pages of text detection
const cost = capabilities.estimateCost('detect-document-text', 100);
console.log(`Cost: $${cost}`); // Cost: $0.15

// Estimate cost for ID document analysis (priced per document)
const idCost = capabilities.estimateCost('analyze-id', 0, 10);
console.log(`ID Cost: $${idCost}`); // ID Cost: $10.00
```

### getRecommendedModel(options: AWSTextractRecommendation): string

Get recommended model based on use case requirements.

```typescript
// Recommend cheapest model
const cheapest = capabilities.getRecommendedModel({
  prioritizeCost: true,
});
console.log(cheapest); // "detect-document-text"

// Recommend model for form processing
const forms = capabilities.getRecommendedModel({
  requiresKeyValues: true,
});
console.log(forms); // "analyze-document-forms"

// Recommend model for table extraction
const tables = capabilities.getRecommendedModel({
  requiresTables: true,
});
console.log(tables); // "analyze-document-tables"
```

### getAIReadableDescription(language?: string): string

Get human and AI-readable description of capabilities.

```typescript
// English description
const enDesc = capabilities.getAIReadableDescription('en');
console.log(enDesc);

// Finnish description
const fiDesc = capabilities.getAIReadableDescription('fi');
console.log(fiDesc);
```

### compareTo(other: BaseProviderCapabilities): Comparison

Compare capabilities with another provider.

```typescript
import { AzureDocumentIntelligenceCapabilities } from '@anyai/azure-document-intelligence-capabilities';

const awsCapabilities = new AWSTextractCapabilities();
const azureCapabilities = new AzureDocumentIntelligenceCapabilities();

const comparison = awsCapabilities.compareTo(azureCapabilities);
console.log(`Better at: ${comparison.betterAt.join(', ')}`);
console.log(`Worse at: ${comparison.worseAt.join(', ')}`);
console.log(`Similar: ${comparison.similar.join(', ')}`);
```

### checkDeprecationStatus(): DeprecationStatus

Check if any models or features are deprecated.

```typescript
const status = capabilities.checkDeprecationStatus();
if (status.hasDeprecated) {
  console.log(`Deprecated models: ${status.deprecatedModels.join(', ')}`);
  console.log(`Warnings: ${status.warnings.join(', ')}`);
}
```

## Capabilities Data Structure

### Manifest

```json
{
  "provider": {
    "name": "AWS Textract",
    "version": "1.0.0",
    "apiVersion": "2018-06-27"
  },
  "modalities": ["documents"],
  "supportedLanguages": ["en", "es", "it", "pt", "fr", "de", "nl"],
  "metadata": {
    "homepage": "https://aws.amazon.com/textract/",
    "documentation": "https://docs.aws.amazon.com/textract/",
    "apiDocs": "https://docs.aws.amazon.com/textract/latest/dg/API_Reference.html"
  },
  "authentication": {
    "type": "aws_credentials",
    "required": true,
    "description": "AWS Access Key ID and Secret Access Key"
  }
}
```

### Models

See `capabilities/models.json` for complete model specifications including:

- Model IDs and names
- Supported formats
- Capabilities
- Pricing per page/document
- Use cases

### Features

See `capabilities/features.json` for detailed feature specifications including:

- Text detection
- Table extraction
- Form processing
- Handwriting recognition
- Expense analysis
- Identity document analysis
- Natural language queries
- Signature detection
- Async processing
- AWS ecosystem integration

## Use Cases

### Cost Optimization

```typescript
const capabilities = new AWSTextractCapabilities();

// Compare costs for different models
const models = ['detect-document-text', 'analyze-document-tables', 'analyze-document-forms'];

for (const modelId of models) {
  const cost = capabilities.estimateCost(modelId, 1000); // 1000 pages
  console.log(`${modelId}: $${cost}`);
}
```

### Model Selection for AI Agents

```typescript
// AI agent can query capabilities to choose optimal model
const capabilities = new AWSTextractCapabilities();
const description = capabilities.getAIReadableDescription('en');

// AI processes description and selects model
const selectedModel = capabilities.getRecommendedModel({
  requiresKeyValues: true,
  prioritizeCost: false,
});

console.log(`Selected model: ${selectedModel}`);
```

### Provider Comparison

```typescript
// Compare AWS Textract with other providers
const awsCapabilities = new AWSTextractCapabilities();
const otherCapabilities = new OtherProviderCapabilities();

const comparison = awsCapabilities.compareTo(otherCapabilities);

// Decision logic based on comparison
if (comparison.betterAt.includes('awsIntegration')) {
  console.log('AWS Textract is better for AWS ecosystem integration');
}
```

## Multi-Language Support

Capabilities metadata is available in multiple languages:

- **English** (en): Default language
- **Finnish** (fi): Finnish translations
- **Swedish** (sv): Swedish translations

```typescript
// Get description in different languages
const capabilities = new AWSTextractCapabilities();

console.log(capabilities.getAIReadableDescription('en'));
console.log(capabilities.getAIReadableDescription('fi'));
console.log(capabilities.getAIReadableDescription('sv'));
```

## Related Packages

- **@anyai/core** - Core types and capabilities infrastructure
- **@anyai/aws-textract** - AWS Textract provider implementation

## License

MIT
