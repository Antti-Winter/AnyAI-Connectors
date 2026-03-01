# @anyai/azure-document-intelligence

Azure Document Intelligence Provider for the AnyAI ecosystem - Microsoft's AI-powered document processing service with GPT-4o OCR, Mistral OCR (2000+ pages/min), and prebuilt models for invoices, receipts, IDs, and contracts.

## Features

- **GPT-4o OCR**: Industry-leading optical character recognition
- **Mistral OCR**: Ultra-fast processing (2000+ pages per minute)
- **Prebuilt Models**: Ready-to-use models for common document types
- **Custom Models**: Train with just 5 documents
- **Multi-Page Processing**: Handle documents up to 2000 pages
- **Multi-Language**: Support for 100+ languages with auto-detection
- **Table Extraction**: Extract table structure with cell-level confidence
- **Key-Value Pairs**: Form field extraction with confidence scores
- **Container Deployment**: On-premises deployment via AKS, ACI, or Docker
- **Real-Time Processing**: <3 seconds for single-page documents
- **Batch Processing**: Process up to 1000 documents in a single batch
- **TypeScript**: Full TypeScript support with strict typing

### Supported Document Types

- **Generic**: Text extraction from any document type
- **Invoice**: Vendor, customer, line items, totals
- **Receipt**: Merchant info, items, total, tax
- **ID Document**: Passports, driver licenses, ID cards
- **Contract**: Parties, dates, terms, clauses
- **Business Card**: Contact information
- **Forms**: Custom form field extraction

### Supported Formats

- **PDF**: Multi-page PDFs up to 2000 pages
- **Images**: JPEG, PNG, BMP, TIFF
- **Office Documents**: DOCX, XLSX, PPTX
- **Web**: HTML

## Installation

```bash
pnpm add @anyai/azure-document-intelligence @anyai/core
```

## Quick Start

### Basic Text Extraction

```typescript
import { AzureDocumentIntelligenceProvider } from '@anyai/azure-document-intelligence';
import { readFileSync } from 'fs';

const provider = new AzureDocumentIntelligenceProvider();

// Configure with Azure credentials
provider.configure({
  apiKey: process.env.AZURE_DI_KEY!,
  baseURL: process.env.AZURE_DI_ENDPOINT!, // e.g., https://your-resource.cognitiveservices.azure.com
});

// Extract text from document
const document = readFileSync('./document.pdf');
const result = await provider.extractText({
  name: 'document.pdf',
  content: document,
  mimeType: 'application/pdf',
});

console.log(result.text);
console.log(`Pages: ${result.pages}`);
console.log(`Confidence: ${result.confidence}`);
```

### Invoice Processing

```typescript
import { AzureDocumentIntelligenceProvider } from '@anyai/azure-document-intelligence';

const provider = new AzureDocumentIntelligenceProvider();

provider.configure({
  apiKey: process.env.AZURE_DI_KEY!,
  baseURL: process.env.AZURE_DI_ENDPOINT!,
  model: 'prebuilt-invoice', // Use invoice-specific model
  extractTables: true,
  extractKeyValues: true,
});

const invoice = readFileSync('./invoice.pdf');
const result = await provider.analyzeDocument({
  name: 'invoice.pdf',
  content: invoice,
  mimeType: 'application/pdf',
});

console.log(`Document Type: ${result.documentType}`);
console.log(`Pages: ${result.pages}`);
console.log(`Confidence: ${result.confidence}`);

// Access extracted key-value pairs
if (result.keyValuePairs) {
  for (const pair of result.keyValuePairs) {
    console.log(`${pair.key}: ${pair.value} (${pair.confidence})`);
  }
}

// Access extracted tables
if (result.tables) {
  for (const table of result.tables) {
    console.log(`Table: ${table.rows} rows x ${table.columns} columns`);
    for (const cell of table.cells) {
      console.log(`  [${cell.row},${cell.column}]: ${cell.text}`);
    }
  }
}
```

### Receipt Processing

```typescript
const provider = new AzureDocumentIntelligenceProvider();

provider.configure({
  apiKey: process.env.AZURE_DI_KEY!,
  baseURL: process.env.AZURE_DI_ENDPOINT!,
  model: 'prebuilt-receipt',
});

const receipt = readFileSync('./receipt.jpg');
const result = await provider.analyzeDocument({
  name: 'receipt.jpg',
  content: receipt,
  mimeType: 'image/jpeg',
});

console.log(`Merchant: ${result.keyValuePairs?.find((p) => p.key === 'MerchantName')?.value}`);
console.log(`Total: ${result.keyValuePairs?.find((p) => p.key === 'Total')?.value}`);
```

### ID Document Verification

```typescript
const provider = new AzureDocumentIntelligenceProvider();

provider.configure({
  apiKey: process.env.AZURE_DI_KEY!,
  baseURL: process.env.AZURE_DI_ENDPOINT!,
  model: 'prebuilt-idDocument',
});

const idCard = readFileSync('./id-card.jpg');
const result = await provider.analyzeDocument({
  name: 'id-card.jpg',
  content: idCard,
  mimeType: 'image/jpeg',
});

console.log(`Document Type: ID Card`);
console.log(`First Name: ${result.keyValuePairs?.find((p) => p.key === 'FirstName')?.value}`);
console.log(`Last Name: ${result.keyValuePairs?.find((p) => p.key === 'LastName')?.value}`);
```

### Table Extraction from PDFs

```typescript
const provider = new AzureDocumentIntelligenceProvider();

provider.configure({
  apiKey: process.env.AZURE_DI_KEY!,
  baseURL: process.env.AZURE_DI_ENDPOINT!,
  model: 'prebuilt-layout', // Best for table extraction
  extractTables: true,
});

const document = readFileSync('./report.pdf');
const result = await provider.analyzeDocument({
  name: 'report.pdf',
  content: document,
  mimeType: 'application/pdf',
});

if (result.tables) {
  for (const table of result.tables) {
    console.log(`Table found: ${table.rows} rows, ${table.columns} columns`);

    // Create a 2D array representation
    const tableData: string[][] = Array(table.rows)
      .fill(null)
      .map(() => Array(table.columns).fill(''));

    for (const cell of table.cells) {
      tableData[cell.row][cell.column] = cell.text;
    }

    // Display table
    for (const row of tableData) {
      console.log(row.join(' | '));
    }
  }
}
```

## API Reference

### Provider Configuration

```typescript
interface DocumentIntelligenceProviderConfig {
  apiKey: string; // Required: Azure subscription key
  baseURL: string; // Required: Azure endpoint URL
  model?: string; // Optional: Model ID (default: 'prebuilt-layout')
  extractTables?: boolean; // Optional: Extract tables (default: false)
  extractKeyValues?: boolean; // Optional: Extract key-value pairs (default: false)
  timeout?: number; // Optional: Request timeout in ms
}
```

### Available Models

| Model ID                | Name                | Use Case                      | Price (per page) |
| ----------------------- | ------------------- | ----------------------------- | ---------------- |
| `prebuilt-read`         | Read Model          | Text extraction, OCR          | $0.001           |
| `prebuilt-layout`       | Layout Model        | Structure, tables, paragraphs | $0.01            |
| `prebuilt-invoice`      | Invoice Model       | Invoice processing            | $0.01            |
| `prebuilt-receipt`      | Receipt Model       | Receipt processing            | $0.01            |
| `prebuilt-idDocument`   | ID Document Model   | Identity verification         | $0.01            |
| `prebuilt-businessCard` | Business Card Model | Contact extraction            | $0.01            |
| `prebuilt-contract`     | Contract Model      | Contract analysis             | $0.01            |

### Methods

#### configure(config: DocumentIntelligenceProviderConfig): void

Configure the provider with Azure credentials and options.

```typescript
provider.configure({
  apiKey: process.env.AZURE_DI_KEY!,
  baseURL: 'https://your-resource.cognitiveservices.azure.com',
  model: 'prebuilt-invoice',
  extractTables: true,
  extractKeyValues: true,
});
```

#### extractText(file: AIFile): Promise<TextExtractionResult>

Extract text from a document (uses `prebuilt-read` model).

```typescript
const result = await provider.extractText({
  name: 'document.pdf',
  content: Buffer.from(pdfData),
  mimeType: 'application/pdf',
});

// Result:
// {
//   text: string;           // Extracted text content
//   pages: number;          // Number of pages
//   confidence: number;     // Overall confidence (0-1)
//   language?: string;      // Detected language
// }
```

#### analyzeDocument(file: AIFile): Promise<DocumentAnalysisResult>

Analyze a document with the configured model, extracting structured data.

```typescript
const result = await provider.analyzeDocument({
  name: 'invoice.pdf',
  content: Buffer.from(invoiceData),
  mimeType: 'application/pdf',
});

// Result:
// {
//   documentType: DocumentType;       // 'invoice' | 'receipt' | 'contract' | 'form' | 'id' | 'generic'
//   pages: number;                    // Number of pages
//   text: string;                     // Extracted text
//   tables?: Table[];                 // Extracted tables
//   keyValuePairs?: KeyValuePair[];   // Extracted fields
//   entities?: Entity[];              // Extracted entities
//   confidence: number;               // Overall confidence
// }
```

#### validateConfig(config: DocumentIntelligenceProviderConfig): boolean

Validate configuration before using the provider.

```typescript
const isValid = provider.validateConfig({
  apiKey: process.env.AZURE_DI_KEY!,
  baseURL: process.env.AZURE_DI_ENDPOINT!,
});
```

#### healthCheck(): Promise<boolean>

Check if the provider is configured and ready.

```typescript
const isHealthy = await provider.healthCheck();
console.log(`Provider healthy: ${isHealthy}`);
```

## Error Handling

```typescript
import { AzureDocumentIntelligenceProvider } from '@anyai/azure-document-intelligence';

const provider = new AzureDocumentIntelligenceProvider();

try {
  provider.configure({
    apiKey: process.env.AZURE_DI_KEY!,
    baseURL: process.env.AZURE_DI_ENDPOINT!,
  });

  const result = await provider.extractText({
    name: 'document.pdf',
    content: documentBuffer,
    mimeType: 'application/pdf',
  });

  console.log(result.text);
} catch (error) {
  if (error instanceof Error) {
    if (error.message.includes('401')) {
      console.error('Authentication failed - check your API key');
    } else if (error.message.includes('403')) {
      console.error('Permission denied - check your subscription');
    } else if (error.message.includes('timed out')) {
      console.error('Document analysis timed out - try a smaller document');
    } else {
      console.error(`Error: ${error.message}`);
    }
  }
}
```

## Best Practices

### 1. Choose the Right Model

- **Text extraction only**: Use `prebuilt-read` (cheapest at $0.001/page)
- **Tables and structure**: Use `prebuilt-layout`
- **Specific document types**: Use prebuilt models (`prebuilt-invoice`, `prebuilt-receipt`, etc.)
- **Custom documents**: Train a custom model with 5+ samples

### 2. Optimize Costs

```typescript
// Use read model for simple text extraction
provider.configure({
  model: 'prebuilt-read', // $0.001/page instead of $0.01/page
});

// Only extract what you need
provider.configure({
  model: 'prebuilt-layout',
  extractTables: true, // Enable only if needed
  extractKeyValues: false, // Disable if not needed
});
```

### 3. Handle Large Documents

```typescript
// For documents over 100 pages, consider processing in batches
const chunkSize = 100;
const totalPages = 500;

for (let i = 0; i < totalPages; i += chunkSize) {
  const chunk = extractPages(document, i, i + chunkSize);
  const result = await provider.extractText(chunk);
  // Process result...
}
```

### 4. Leverage Caching

```typescript
// Azure Document Intelligence caches results for 24 hours
// Reprocessing the same document within 24 hours is free
const cacheKey = `document_${documentHash}`;
let result = cache.get(cacheKey);

if (!result) {
  result = await provider.analyzeDocument(document);
  cache.set(cacheKey, result, { ttl: 86400 }); // 24 hours
}
```

### 5. Container Deployment for Sensitive Data

```typescript
// For on-premises or air-gapped environments
provider.configure({
  apiKey: 'your-key',
  baseURL: 'http://localhost:5000', // Local container endpoint
});
```

## Advanced Features

### Custom Model Training

For document types not covered by prebuilt models, you can train a custom model:

1. Prepare at least 5 training documents
2. Use Azure Document Intelligence Studio to label and train
3. Deploy your custom model
4. Use it in your code:

```typescript
provider.configure({
  model: 'custom-my-document-type', // Your custom model ID
});
```

### Multi-Language Documents

Azure Document Intelligence automatically detects and processes 100+ languages:

```typescript
const result = await provider.extractText(document);
console.log(`Detected language: ${result.language}`);
```

### Confidence Filtering

```typescript
const result = await provider.analyzeDocument(document);

// Filter low-confidence results
if (result.keyValuePairs) {
  const highConfidence = result.keyValuePairs.filter((pair) => pair.confidence > 0.8);
  console.log(`High confidence fields: ${highConfidence.length}`);
}

if (result.tables) {
  for (const table of result.tables) {
    const lowConfidenceCells = table.cells.filter((cell) => cell.confidence < 0.7);
    console.log(`Low confidence cells: ${lowConfidenceCells.length}`);
  }
}
```

## Free Tier

Azure Document Intelligence offers a free tier:

- **500 pages per month** for free
- **1 request per second** rate limit
- Ideal for development and testing

## Performance

- **Read model**: <1 second for single-page documents
- **Layout model**: <3 seconds for single-page documents
- **Prebuilt models**: <5 seconds for single-page documents
- **Mistral OCR**: 2000+ pages per minute for bulk processing

## Pricing

| Model         | Price per Page | Use Case              |
| ------------- | -------------- | --------------------- |
| Read          | $0.001         | Text extraction       |
| Layout        | $0.01          | Tables + structure    |
| Invoice       | $0.01          | Invoice processing    |
| Receipt       | $0.01          | Receipt processing    |
| ID Document   | $0.01          | Identity verification |
| Business Card | $0.01          | Contact extraction    |
| Contract      | $0.01          | Contract analysis     |

**Free tier**: 500 pages/month included

## Related Packages

- **@anyai/core** - Core types and interfaces
- **@anyai/azure-document-intelligence-capabilities** - Capabilities metadata and model information

## Support

- **Documentation**: [Azure Document Intelligence Docs](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/)
- **API Reference**: [REST API Reference](https://learn.microsoft.com/en-us/rest/api/aiservices/operation-groups)
- **Pricing**: [Azure Pricing Calculator](https://azure.microsoft.com/en-us/pricing/details/ai-services/)

## License

MIT
