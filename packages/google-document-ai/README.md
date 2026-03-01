# @anyai/google-document-ai

Google Document AI provider for AnyAI - Document intelligence with enterprise OCR and specialized processors.

## Installation

```bash
npm install @anyai/google-document-ai
# or
pnpm add @anyai/google-document-ai
# or
yarn add @anyai/google-document-ai
```

## Features

- **Enterprise Document OCR**: Detects and extracts text from PDFs and images in 200+ languages
- **Form Parser**: Extracts fields, values, and tables without training
- **Specialized Processors**: Pre-trained models for invoices, receipts, identity documents, contracts
- **Custom Extractors**: Gemini 2.5 Flash/Pro-powered custom extraction
- **Table Extraction**: Preserves table structure and data
- **Entity Extraction**: Named entity recognition
- **Batch Processing**: Asynchronous processing for large volumes (up to 3000 pages/document)
- **Multi-language Support**: 200+ languages including handwriting recognition

## Supported Processors

1. **Enterprise Document OCR** ($0.0015/page) - Basic text extraction, 200+ languages
2. **Form Parser** ($0.01/page) - Fields, values, and tables extraction
3. **Invoice Parser** ($0.065/page) - Specialized invoice data extraction
4. **Receipt Parser** ($0.065/page) - Receipt data extraction
5. **Identity Document Parser** ($1.5/page) - ID/Passport extraction
6. **Custom Extractor (Gemini 2.5 Flash)** ($0.0375/page) - AI-powered custom extraction (15 pages/min)
7. **Custom Extractor (Gemini 2.5 Pro)** ($0.0625/page) - Advanced AI extraction (30 pages/min)
8. **Contract Parser** ($0.1/page) - Contract clauses and terms extraction

## Quick Start

```typescript
import { GoogleDocumentAIProvider } from '@anyai/google-document-ai';

// Configure the provider
const provider = new GoogleDocumentAIProvider();
provider.configure({
  apiKey: 'your-google-cloud-project-id',
  baseURL: 'https://us-documentai.googleapis.com',
  model: 'form-parser', // or 'invoice-parser', 'receipt-parser', etc.
});

// Extract text from a document
const textResult = await provider.extractText({
  name: 'document.pdf',
  content: pdfBuffer,
  mimeType: 'application/pdf',
});

console.log(textResult.text);
console.log(`Pages: ${textResult.pages}`);
console.log(`Confidence: ${textResult.confidence}`);

// Analyze document with tables and forms
provider.configure({
  apiKey: 'your-google-cloud-project-id',
  model: 'form-parser',
  extractTables: true,
  extractKeyValues: true,
});

const analysisResult = await provider.analyzeDocument({
  name: 'invoice.pdf',
  content: invoiceBuffer,
  mimeType: 'application/pdf',
});

console.log(`Document type: ${analysisResult.documentType}`);
console.log(`Tables: ${analysisResult.tables?.length || 0}`);
console.log(`Key-value pairs: ${analysisResult.keyValuePairs?.length || 0}`);
```

## Advanced Usage

### Invoice Processing

```typescript
provider.configure({
  apiKey: 'your-project-id',
  model: 'invoice-parser',
});

const result = await provider.analyzeDocument({
  name: 'invoice.pdf',
  content: buffer,
  mimeType: 'application/pdf',
});

// Access extracted data
result.keyValuePairs?.forEach((pair) => {
  console.log(`${pair.key}: ${pair.value} (confidence: ${pair.confidence})`);
});
```

### Receipt Processing

```typescript
provider.configure({
  apiKey: 'your-project-id',
  model: 'receipt-parser',
});

const result = await provider.analyzeDocument({
  name: 'receipt.jpg',
  content: imageBuffer,
  mimeType: 'image/jpeg',
});
```

### Identity Document Processing

```typescript
provider.configure({
  apiKey: 'your-project-id',
  model: 'identity-document-parser',
});

const result = await provider.analyzeDocument({
  name: 'passport.png',
  content: passportBuffer,
  mimeType: 'image/png',
});
```

### Custom Extraction (Gemini 2.5)

```typescript
provider.configure({
  apiKey: 'your-project-id',
  model: 'custom-extractor-flash', // or 'custom-extractor-pro'
});

const result = await provider.analyzeDocument({
  name: 'custom-document.pdf',
  content: buffer,
  mimeType: 'application/pdf',
});
```

## Configuration Options

```typescript
interface GoogleDocumentAIConfig {
  apiKey: string; // Google Cloud Project ID
  baseURL?: string; // API endpoint (default: https://us-documentai.googleapis.com)
  model?: string; // Processor type (default: 'form-parser')
  location?: string; // Google Cloud location (default: 'us')
  processorId?: string; // Custom processor ID
  extractTables?: boolean; // Extract tables (default: true)
  extractKeyValues?: boolean; // Extract key-value pairs (default: true)
}
```

## Supported Document Types

- `invoice` - Invoices
- `receipt` - Receipts
- `contract` - Contracts
- `form` - Forms
- `id` - Identity documents (passports, driver licenses)
- `generic` - Generic documents

## Supported File Formats

- PDF (`application/pdf`)
- JPEG (`image/jpeg`)
- PNG (`image/png`)
- TIFF (`image/tiff`)

Maximum file size: 40 MB (online processing)
Maximum pages: 30 pages (online/sync requests)

## Authentication

Google Document AI requires Google Cloud credentials:

1. Create a Google Cloud project
2. Enable the Document AI API
3. Set up authentication (Service Account or Application Default Credentials)
4. Use the project ID as `apiKey` in configuration

For more details, see [Google Cloud Authentication](https://cloud.google.com/docs/authentication/getting-started).

## Pricing

- **Enterprise OCR**: $0.0015 per page
- **Form Parser**: $0.01 per page
- **Invoice/Receipt Parser**: $0.065 per page
- **Identity Document Parser**: $1.5 per page
- **Custom Extractor (Flash)**: $0.0375 per page
- **Custom Extractor (Pro)**: $0.0625 per page
- **Contract Parser**: $0.1 per page

**Free Tier**: $300 credit for new Google Cloud users (valid for 90 days)

## Tests

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Lint code
pnpm lint
```

**Test Results**: 14/25 tests pass without Google Cloud credentials, 11 require valid credentials for integration testing.

## Related Packages

- `@anyai/google-document-ai-capabilities` - Capabilities metadata for Google Document AI
- `@anyai/core` - Core types and interfaces

## License

MIT

## Links

- [Google Document AI Documentation](https://cloud.google.com/document-ai/docs)
- [Google Document AI Pricing](https://cloud.google.com/document-ai/pricing)
- [Processor List](https://cloud.google.com/document-ai/docs/processors-list)
