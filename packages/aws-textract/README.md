# @anyai/aws-textract

AWS Textract Provider for the AnyAI ecosystem - Amazon's ML-based document processing service for text extraction, table analysis, forms processing, and identity document verification.

## Features

- **Text Detection**: ML-based OCR for text extraction from documents and images
- **Table Extraction**: Extract tables with rows, columns, and cell-level data
- **Form Processing**: Extract key-value pairs from forms with high accuracy
- **Expense Analysis**: Specialized processing for receipts and invoices
- **Identity Document Analysis**: Extract data from passports, driver licenses, and ID cards
- **Natural Language Queries**: Ask questions about document content
- **Signature Detection**: Identify signatures in documents
- **Async Processing**: Handle large documents asynchronously via S3
- **AWS Ecosystem Integration**: Native integration with S3, Lambda, SQS, SNS
- **TypeScript**: Full TypeScript support with strict typing

### Supported Document Types

- **Generic**: Text extraction from any document type
- **Invoice**: Vendor details, line items, totals
- **Receipt**: Merchant info, items, total, tax
- **ID Document**: Passports, driver licenses, ID cards
- **Form**: Custom form field extraction
- **Contract**: Parties, dates, terms

### Supported Formats

- **PDF**: Multi-page PDFs up to 3000 pages (async)
- **Images**: JPEG, PNG, TIFF

## Installation

```bash
pnpm add @anyai/aws-textract @anyai/core
```

## Quick Start

### Basic Text Extraction

```typescript
import { AWSTextractProvider } from '@anyai/aws-textract';
import { readFileSync } from 'fs';

const provider = new AWSTextractProvider();

// Configure with AWS credentials
provider.configure({
  apiKey: process.env.AWS_ACCESS_KEY_ID!,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  region: 'us-east-1',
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
const provider = new AWSTextractProvider();

provider.configure({
  apiKey: process.env.AWS_ACCESS_KEY_ID!,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  region: 'us-east-1',
  model: 'EXPENSE', // Use expense model for invoices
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

// Access extracted key-value pairs
if (result.keyValuePairs) {
  for (const pair of result.keyValuePairs) {
    console.log(`${pair.key}: ${pair.value} (${pair.confidence})`);
  }
}
```

### Table Extraction

```typescript
const provider = new AWSTextractProvider();

provider.configure({
  apiKey: process.env.AWS_ACCESS_KEY_ID!,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  region: 'us-east-1',
  model: 'TABLES',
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
    console.log(`Table: ${table.rows} rows x ${table.columns} columns`);
    for (const cell of table.cells) {
      console.log(`  [${cell.row},${cell.column}]: ${cell.text}`);
    }
  }
}
```

### ID Document Verification

```typescript
const provider = new AWSTextractProvider();

provider.configure({
  apiKey: process.env.AWS_ACCESS_KEY_ID!,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  region: 'us-east-1',
  model: 'ID',
});

const idCard = readFileSync('./passport.jpg');
const result = await provider.analyzeDocument({
  name: 'passport.jpg',
  content: idCard,
  mimeType: 'image/jpeg',
});

console.log(`Document Type: ${result.documentType}`);
if (result.keyValuePairs) {
  for (const pair of result.keyValuePairs) {
    console.log(`${pair.key}: ${pair.value}`);
  }
}
```

## API Reference

### Provider Configuration

```typescript
interface AWSTextractConfig {
  apiKey: string; // Required: AWS Access Key ID
  secretAccessKey?: string; // Optional: AWS Secret Access Key
  region?: string; // Optional: AWS Region (default: 'us-east-1')
  model?: 'TABLES' | 'FORMS' | 'EXPENSE' | 'ID'; // Optional: Analysis model
  extractTables?: boolean; // Optional: Extract tables (default: false)
  extractKeyValues?: boolean; // Optional: Extract key-value pairs (default: false)
}
```

### Available Models

| Model ID                   | Name                       | Use Case                       | Price (per page) |
| -------------------------- | -------------------------- | ------------------------------ | ---------------- |
| `detect-document-text`     | Detect Document Text       | Basic OCR, text extraction     | $0.0015          |
| `analyze-document-tables`  | Analyze Document (Tables)  | Table extraction               | $0.015           |
| `analyze-document-forms`   | Analyze Document (Forms)   | Form and key-value extraction  | $0.05            |
| `analyze-expense`          | Analyze Expense            | Receipt and invoice processing | $0.05            |
| `analyze-id`               | Analyze ID                 | Identity document analysis     | $1.00 per doc    |
| `analyze-document-queries` | Analyze Document (Queries) | Natural language queries       | $0.065           |

### Methods

#### configure(config: AWSTextractConfig): void

Configure the provider with AWS credentials and options.

#### extractText(file: AIFile): Promise<TextExtractionResult>

Extract text from a document using DetectDocumentText API.

#### analyzeDocument(file: AIFile): Promise<DocumentAnalysisResult>

Analyze a document with the configured model, extracting structured data.

#### validateConfig(config: AWSTextractConfig): boolean

Validate configuration before using the provider.

#### healthCheck(): Promise<boolean>

Check if the provider is configured and ready.

## Best Practices

### 1. Choose the Right API

- **Text only**: Use `extractText()` (cheapest at $0.0015/page)
- **Tables**: Use `analyzeDocument()` with `model: 'TABLES'`
- **Forms**: Use `analyzeDocument()` with `model: 'FORMS'`
- **Receipts/Invoices**: Use `model: 'EXPENSE'`
- **ID Documents**: Use `model: 'ID'`

### 2. Optimize Costs

```typescript
// Use basic text detection for simple extraction
provider.configure({
  // No model specified = DetectDocumentText ($0.0015/page)
});

// Only extract what you need
provider.configure({
  model: 'TABLES',
  extractTables: true, // Enable only if needed
  extractKeyValues: false,
});
```

### 3. AWS Integration

```typescript
// For large documents, use async processing with S3
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

// Upload to S3
const s3 = new S3Client({ region: 'us-east-1' });
await s3.send(
  new PutObjectCommand({
    Bucket: 'my-bucket',
    Key: 'document.pdf',
    Body: documentBuffer,
  })
);

// Process asynchronously (for documents > 100 pages)
// Use StartDocumentTextDetection/StartDocumentAnalysis APIs
```

## Free Tier

AWS Textract offers a free tier:

- **1,000 pages per month** (DetectDocumentText) for the first 3 months
- **100 pages per month** (AnalyzeDocument) for the first 3 months

## Pricing

| API                       | Price per Page | Use Case                 |
| ------------------------- | -------------- | ------------------------ |
| DetectDocumentText        | $0.0015        | Text extraction          |
| AnalyzeDocument (Tables)  | $0.015         | Table extraction         |
| AnalyzeDocument (Forms)   | $0.05          | Form processing          |
| AnalyzeExpense            | $0.05          | Receipt/invoice          |
| AnalyzeID                 | $1.00/document | Identity verification    |
| AnalyzeDocument (Queries) | $0.065         | Natural language queries |

## Related Packages

- **@anyai/core** - Core types and interfaces
- **@anyai/aws-textract-capabilities** - Capabilities metadata and model information

## Support

- **Documentation**: [AWS Textract Developer Guide](https://docs.aws.amazon.com/textract/latest/dg/what-is.html)
- **API Reference**: [AWS Textract API Reference](https://docs.aws.amazon.com/textract/latest/dg/API_Reference.html)
- **Pricing**: [AWS Textract Pricing](https://aws.amazon.com/textract/pricing/)

## License

MIT
