/**
 * Tests for Document Intelligence types
 */

import { describe, it, expect } from 'vitest';
import type {
  IDocumentIntelligenceProvider,
  DocumentIntelligenceProviderConfig,
  DocumentAnalysisResult,
  TextExtractionResult,
  Table,
  TableCell,
  KeyValuePair,
  Entity,
  DocumentType,
} from '../../src/types/documentintelligence.js';
import type { AIFile } from '../../src/types/common.js';

describe('Document Intelligence Types', () => {
  describe('IDocumentIntelligenceProvider interface', () => {
    it('should enforce required properties', () => {
      const mockProvider: IDocumentIntelligenceProvider = {
        name: 'TestDocIntelProvider',
        version: '1.0.0',
        supportedDocumentTypes: ['invoice', 'receipt', 'contract'],
        configure: () => {},
        analyzeDocument: async () => ({
          documentType: 'invoice',
          pages: 1,
          text: 'Sample text',
          confidence: 0.95,
        }),
        extractText: async () => ({
          text: 'Extracted text',
          pages: 1,
          confidence: 0.98,
        }),
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      expect(mockProvider.name).toBe('TestDocIntelProvider');
      expect(mockProvider.version).toBe('1.0.0');
      expect(mockProvider.supportedDocumentTypes).toHaveLength(3);
    });

    it('should support all document types', () => {
      const documentTypes: DocumentType[] = [
        'invoice',
        'receipt',
        'contract',
        'form',
        'id',
        'generic',
      ];

      expect(documentTypes).toHaveLength(6);
      expect(documentTypes).toContain('invoice');
      expect(documentTypes).toContain('receipt');
      expect(documentTypes).toContain('id');
    });
  });

  describe('DocumentIntelligenceProviderConfig', () => {
    it('should extend AIProviderConfig with document-specific options', () => {
      const config: DocumentIntelligenceProviderConfig = {
        apiKey: 'test-key',
        model: 'doc-intel-v2',
        extractTables: true,
        extractKeyValues: true,
      };

      expect(config.apiKey).toBe('test-key');
      expect(config.model).toBe('doc-intel-v2');
      expect(config.extractTables).toBe(true);
      expect(config.extractKeyValues).toBe(true);
    });

    it('should allow minimal config with just apiKey', () => {
      const minimalConfig: DocumentIntelligenceProviderConfig = {
        apiKey: 'test-key',
      };

      expect(minimalConfig.apiKey).toBe('test-key');
      expect(minimalConfig.model).toBeUndefined();
      expect(minimalConfig.extractTables).toBeUndefined();
    });

    it('should support extraction flags separately', () => {
      const tablesOnly: DocumentIntelligenceProviderConfig = {
        apiKey: 'key',
        extractTables: true,
        extractKeyValues: false,
      };

      const keyValuesOnly: DocumentIntelligenceProviderConfig = {
        apiKey: 'key',
        extractTables: false,
        extractKeyValues: true,
      };

      expect(tablesOnly.extractTables).toBe(true);
      expect(tablesOnly.extractKeyValues).toBe(false);
      expect(keyValuesOnly.extractTables).toBe(false);
      expect(keyValuesOnly.extractKeyValues).toBe(true);
    });
  });

  describe('DocumentAnalysisResult', () => {
    it('should require documentType, pages, text, and confidence', () => {
      const result: DocumentAnalysisResult = {
        documentType: 'invoice',
        pages: 3,
        text: 'Document content here',
        confidence: 0.92,
      };

      expect(result.documentType).toBe('invoice');
      expect(result.pages).toBe(3);
      expect(result.text).toBe('Document content here');
      expect(result.confidence).toBe(0.92);
    });

    it('should support optional tables field', () => {
      const result: DocumentAnalysisResult = {
        documentType: 'invoice',
        pages: 2,
        text: 'Invoice content',
        confidence: 0.95,
        tables: [
          {
            rows: 3,
            columns: 4,
            cells: [
              { row: 0, column: 0, text: 'Item', confidence: 0.99 },
              { row: 0, column: 1, text: 'Quantity', confidence: 0.98 },
            ],
          },
        ],
      };

      expect(result.tables).toHaveLength(1);
      expect(result.tables?.[0]?.rows).toBe(3);
      expect(result.tables?.[0]?.columns).toBe(4);
    });

    it('should support optional keyValuePairs field', () => {
      const result: DocumentAnalysisResult = {
        documentType: 'invoice',
        pages: 1,
        text: 'Invoice',
        confidence: 0.93,
        keyValuePairs: [
          { key: 'Invoice Number', value: 'INV-2024-001', confidence: 0.98 },
          { key: 'Total Amount', value: '$1,234.56', confidence: 0.97 },
        ],
      };

      expect(result.keyValuePairs).toHaveLength(2);
      expect(result.keyValuePairs?.[0]?.key).toBe('Invoice Number');
      expect(result.keyValuePairs?.[1]?.value).toBe('$1,234.56');
    });

    it('should support optional entities field', () => {
      const result: DocumentAnalysisResult = {
        documentType: 'contract',
        pages: 5,
        text: 'Contract text',
        confidence: 0.91,
        entities: [
          { text: 'Acme Corporation', type: 'Organization', confidence: 0.96 },
          { text: '2024-01-15', type: 'Date', confidence: 0.99 },
          { text: '$50,000', type: 'Money', confidence: 0.98 },
        ],
      };

      expect(result.entities).toHaveLength(3);
      expect(result.entities?.[0]?.text).toBe('Acme Corporation');
      expect(result.entities?.[1]?.type).toBe('Date');
    });

    it('should support all optional fields together', () => {
      const result: DocumentAnalysisResult = {
        documentType: 'invoice',
        pages: 2,
        text: 'Complete invoice',
        confidence: 0.94,
        tables: [{ rows: 5, columns: 3, cells: [] }],
        keyValuePairs: [{ key: 'Invoice #', value: '12345', confidence: 0.99 }],
        entities: [{ text: 'Company Name', type: 'Organization', confidence: 0.97 }],
      };

      expect(result.tables).toBeDefined();
      expect(result.keyValuePairs).toBeDefined();
      expect(result.entities).toBeDefined();
    });

    it('should validate confidence is between 0 and 1', () => {
      const results: DocumentAnalysisResult[] = [
        {
          documentType: 'receipt',
          pages: 1,
          text: 'test1',
          confidence: 0.0,
        },
        {
          documentType: 'invoice',
          pages: 1,
          text: 'test2',
          confidence: 0.5,
        },
        {
          documentType: 'contract',
          pages: 1,
          text: 'test3',
          confidence: 1.0,
        },
      ];

      results.forEach((result) => {
        expect(result.confidence).toBeGreaterThanOrEqual(0);
        expect(result.confidence).toBeLessThanOrEqual(1);
      });
    });
  });

  describe('TextExtractionResult', () => {
    it('should require text, pages, and confidence', () => {
      const result: TextExtractionResult = {
        text: 'Extracted document text',
        pages: 3,
        confidence: 0.96,
      };

      expect(result.text).toBe('Extracted document text');
      expect(result.pages).toBe(3);
      expect(result.confidence).toBe(0.96);
    });

    it('should support optional language field', () => {
      const result: TextExtractionResult = {
        text: 'Document text',
        pages: 1,
        confidence: 0.98,
        language: 'en',
      };

      expect(result.language).toBe('en');
    });

    it('should validate confidence is between 0 and 1', () => {
      const results: TextExtractionResult[] = [
        { text: 'test1', pages: 1, confidence: 0.0 },
        { text: 'test2', pages: 1, confidence: 0.5 },
        { text: 'test3', pages: 1, confidence: 1.0 },
      ];

      results.forEach((result) => {
        expect(result.confidence).toBeGreaterThanOrEqual(0);
        expect(result.confidence).toBeLessThanOrEqual(1);
      });
    });
  });

  describe('Table', () => {
    it('should require rows, columns, and cells', () => {
      const table: Table = {
        rows: 4,
        columns: 3,
        cells: [
          { row: 0, column: 0, text: 'Header 1', confidence: 0.99 },
          { row: 0, column: 1, text: 'Header 2', confidence: 0.98 },
          { row: 1, column: 0, text: 'Data 1', confidence: 0.97 },
        ],
      };

      expect(table.rows).toBe(4);
      expect(table.columns).toBe(3);
      expect(table.cells).toHaveLength(3);
    });

    it('should support empty cells array', () => {
      const emptyTable: Table = {
        rows: 0,
        columns: 0,
        cells: [],
      };

      expect(emptyTable.cells).toHaveLength(0);
    });
  });

  describe('TableCell', () => {
    it('should require row, column, text, and confidence', () => {
      const cell: TableCell = {
        row: 1,
        column: 2,
        text: 'Cell content',
        confidence: 0.95,
      };

      expect(cell.row).toBe(1);
      expect(cell.column).toBe(2);
      expect(cell.text).toBe('Cell content');
      expect(cell.confidence).toBe(0.95);
    });

    it('should validate confidence is between 0 and 1', () => {
      const cells: TableCell[] = [
        { row: 0, column: 0, text: 'test1', confidence: 0.0 },
        { row: 0, column: 1, text: 'test2', confidence: 0.5 },
        { row: 0, column: 2, text: 'test3', confidence: 1.0 },
      ];

      cells.forEach((cell) => {
        expect(cell.confidence).toBeGreaterThanOrEqual(0);
        expect(cell.confidence).toBeLessThanOrEqual(1);
      });
    });

    it('should support zero-indexed rows and columns', () => {
      const cell: TableCell = {
        row: 0,
        column: 0,
        text: 'First cell',
        confidence: 0.99,
      };

      expect(cell.row).toBe(0);
      expect(cell.column).toBe(0);
    });
  });

  describe('KeyValuePair', () => {
    it('should require key, value, and confidence', () => {
      const pair: KeyValuePair = {
        key: 'Customer Name',
        value: 'John Doe',
        confidence: 0.97,
      };

      expect(pair.key).toBe('Customer Name');
      expect(pair.value).toBe('John Doe');
      expect(pair.confidence).toBe(0.97);
    });

    it('should validate confidence is between 0 and 1', () => {
      const pairs: KeyValuePair[] = [
        { key: 'key1', value: 'val1', confidence: 0.0 },
        { key: 'key2', value: 'val2', confidence: 0.5 },
        { key: 'key3', value: 'val3', confidence: 1.0 },
      ];

      pairs.forEach((pair) => {
        expect(pair.confidence).toBeGreaterThanOrEqual(0);
        expect(pair.confidence).toBeLessThanOrEqual(1);
      });
    });

    it('should support numeric values as strings', () => {
      const pair: KeyValuePair = {
        key: 'Total Amount',
        value: '1234.56',
        confidence: 0.98,
      };

      expect(pair.value).toBe('1234.56');
      expect(typeof pair.value).toBe('string');
    });
  });

  describe('Entity', () => {
    it('should require text, type, and confidence', () => {
      const entity: Entity = {
        text: 'Acme Corp',
        type: 'Organization',
        confidence: 0.96,
      };

      expect(entity.text).toBe('Acme Corp');
      expect(entity.type).toBe('Organization');
      expect(entity.confidence).toBe(0.96);
    });

    it('should validate confidence is between 0 and 1', () => {
      const entities: Entity[] = [
        { text: 'text1', type: 'type1', confidence: 0.0 },
        { text: 'text2', type: 'type2', confidence: 0.5 },
        { text: 'text3', type: 'type3', confidence: 1.0 },
      ];

      entities.forEach((entity) => {
        expect(entity.confidence).toBeGreaterThanOrEqual(0);
        expect(entity.confidence).toBeLessThanOrEqual(1);
      });
    });

    it('should support common entity types', () => {
      const commonTypes = ['Organization', 'Person', 'Date', 'Money', 'Location'];

      commonTypes.forEach((type) => {
        const entity: Entity = {
          text: 'Sample',
          type,
          confidence: 0.9,
        };

        expect(entity.type).toBe(type);
      });
    });
  });

  describe('Type Guards and Validation', () => {
    it('should validate DocumentType types', () => {
      const validTypes: DocumentType[] = [
        'invoice',
        'receipt',
        'contract',
        'form',
        'id',
        'generic',
      ];

      const expectedTypes = ['invoice', 'receipt', 'contract', 'form', 'id', 'generic'];

      validTypes.forEach((type) => {
        expect(expectedTypes).toContain(type);
      });
    });
  });

  describe('IDocumentIntelligenceProvider methods', () => {
    it('should validate configure method signature', () => {
      const mockProvider: IDocumentIntelligenceProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedDocumentTypes: ['invoice'],
        configure: (config: DocumentIntelligenceProviderConfig) => {
          expect(config).toBeDefined();
          expect(config.apiKey).toBe('test-key');
        },
        analyzeDocument: async () => ({
          documentType: 'invoice',
          pages: 1,
          text: 'test',
          confidence: 0.9,
        }),
        extractText: async () => ({
          text: 'test',
          pages: 1,
          confidence: 0.9,
        }),
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      mockProvider.configure({ apiKey: 'test-key' });
    });

    it('should validate analyzeDocument returns Promise<DocumentAnalysisResult>', async () => {
      const mockProvider: IDocumentIntelligenceProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedDocumentTypes: ['invoice', 'receipt'],
        configure: () => {},
        analyzeDocument: async (file: AIFile) => {
          expect(file.data).toBeDefined();
          return {
            documentType: 'invoice',
            pages: 2,
            text: 'Invoice content',
            confidence: 0.94,
            keyValuePairs: [{ key: 'Invoice #', value: '12345', confidence: 0.98 }],
          };
        },
        extractText: async () => ({
          text: 'test',
          pages: 1,
          confidence: 0.9,
        }),
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const result = await mockProvider.analyzeDocument({
        name: 'invoice.pdf',
        data: 'base64-data',
        mimeType: 'application/pdf',
      });

      expect(result.documentType).toBe('invoice');
      expect(result.pages).toBe(2);
      expect(result.keyValuePairs).toHaveLength(1);
    });

    it('should validate extractText returns Promise<TextExtractionResult>', async () => {
      const mockProvider: IDocumentIntelligenceProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedDocumentTypes: ['generic'],
        configure: () => {},
        analyzeDocument: async () => ({
          documentType: 'generic',
          pages: 1,
          text: 'test',
          confidence: 0.9,
        }),
        extractText: async (file: AIFile) => {
          expect(file.name).toBe('document.pdf');
          return {
            text: 'Extracted text from the document',
            pages: 5,
            confidence: 0.97,
            language: 'en',
          };
        },
        validateConfig: () => true,
        healthCheck: async () => true,
      };

      const result = await mockProvider.extractText({
        name: 'document.pdf',
        data: 'base64-data',
        mimeType: 'application/pdf',
      });

      expect(result.text).toBe('Extracted text from the document');
      expect(result.pages).toBe(5);
      expect(result.language).toBe('en');
    });

    it('should validate validateConfig returns boolean', () => {
      const mockProvider: IDocumentIntelligenceProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedDocumentTypes: ['invoice'],
        configure: () => {},
        analyzeDocument: async () => ({
          documentType: 'invoice',
          pages: 1,
          text: 'test',
          confidence: 0.9,
        }),
        extractText: async () => ({
          text: 'test',
          pages: 1,
          confidence: 0.9,
        }),
        validateConfig: (config: DocumentIntelligenceProviderConfig) => {
          return config.apiKey !== undefined && config.apiKey.length > 0;
        },
        healthCheck: async () => true,
      };

      expect(mockProvider.validateConfig({ apiKey: 'valid-key' })).toBe(true);
      expect(mockProvider.validateConfig({ apiKey: '' })).toBe(false);
    });

    it('should validate healthCheck returns Promise<boolean>', async () => {
      const mockProvider: IDocumentIntelligenceProvider = {
        name: 'TestProvider',
        version: '1.0.0',
        supportedDocumentTypes: ['invoice'],
        configure: () => {},
        analyzeDocument: async () => ({
          documentType: 'invoice',
          pages: 1,
          text: 'test',
          confidence: 0.9,
        }),
        extractText: async () => ({
          text: 'test',
          pages: 1,
          confidence: 0.9,
        }),
        validateConfig: () => true,
        healthCheck: async () => {
          // Simulate health check
          return true;
        },
      };

      const isHealthy = await mockProvider.healthCheck();
      expect(isHealthy).toBe(true);
    });
  });

  describe('Real-world scenarios', () => {
    it('should handle invoice analysis with complete data', () => {
      const result: DocumentAnalysisResult = {
        documentType: 'invoice',
        pages: 2,
        text: 'Invoice from Acme Corp to Customer Inc.',
        confidence: 0.95,
        tables: [
          {
            rows: 4,
            columns: 3,
            cells: [
              { row: 0, column: 0, text: 'Item', confidence: 0.99 },
              { row: 0, column: 1, text: 'Quantity', confidence: 0.99 },
              { row: 0, column: 2, text: 'Price', confidence: 0.99 },
              { row: 1, column: 0, text: 'Widget A', confidence: 0.97 },
              { row: 1, column: 1, text: '10', confidence: 0.98 },
              { row: 1, column: 2, text: '$100.00', confidence: 0.96 },
            ],
          },
        ],
        keyValuePairs: [
          { key: 'Invoice Number', value: 'INV-2024-001', confidence: 0.98 },
          { key: 'Date', value: '2024-01-15', confidence: 0.99 },
          { key: 'Total', value: '$1,234.56', confidence: 0.97 },
        ],
        entities: [
          { text: 'Acme Corp', type: 'Organization', confidence: 0.96 },
          { text: '2024-01-15', type: 'Date', confidence: 0.99 },
          { text: '$1,234.56', type: 'Money', confidence: 0.97 },
        ],
      };

      expect(result.documentType).toBe('invoice');
      expect(result.tables).toHaveLength(1);
      expect(result.keyValuePairs).toHaveLength(3);
      expect(result.entities).toHaveLength(3);
    });

    it('should handle receipt with simple structure', () => {
      const result: DocumentAnalysisResult = {
        documentType: 'receipt',
        pages: 1,
        text: 'Store receipt',
        confidence: 0.93,
        keyValuePairs: [
          { key: 'Store', value: 'SuperMart', confidence: 0.99 },
          { key: 'Date', value: '2024-01-20', confidence: 0.98 },
          { key: 'Total', value: '$45.67', confidence: 0.96 },
        ],
      };

      expect(result.documentType).toBe('receipt');
      expect(result.pages).toBe(1);
      expect(result.keyValuePairs).toHaveLength(3);
    });

    it('should handle contract with entities', () => {
      const result: DocumentAnalysisResult = {
        documentType: 'contract',
        pages: 10,
        text: 'Legal contract between parties',
        confidence: 0.91,
        entities: [
          { text: 'Acme Corporation', type: 'Organization', confidence: 0.97 },
          { text: 'John Smith', type: 'Person', confidence: 0.96 },
          { text: '2024-01-01', type: 'Date', confidence: 0.99 },
          { text: 'New York', type: 'Location', confidence: 0.95 },
        ],
      };

      expect(result.documentType).toBe('contract');
      expect(result.pages).toBe(10);
      expect(result.entities).toHaveLength(4);
    });
  });
});
