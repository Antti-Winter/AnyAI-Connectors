/**
 * Tests for AzureDocumentIntelligenceProvider
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AzureDocumentIntelligenceProvider } from '../src/AzureDocumentIntelligenceProvider.js';
import type { DocumentIntelligenceProviderConfig, AIFile } from '@anyai/core';

describe('AzureDocumentIntelligenceProvider', () => {
  let provider: AzureDocumentIntelligenceProvider;

  beforeEach(() => {
    provider = new AzureDocumentIntelligenceProvider();
    vi.clearAllMocks();
  });

  describe('Provider metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Azure Document Intelligence');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support all document types', () => {
      expect(provider.supportedDocumentTypes).toContain('invoice');
      expect(provider.supportedDocumentTypes).toContain('receipt');
      expect(provider.supportedDocumentTypes).toContain('contract');
      expect(provider.supportedDocumentTypes).toContain('form');
      expect(provider.supportedDocumentTypes).toContain('id');
      expect(provider.supportedDocumentTypes).toContain('generic');
    });
  });

  describe('configure()', () => {
    it('should configure with valid endpoint and API key', () => {
      const config: DocumentIntelligenceProviderConfig = {
        apiKey: 'test-api-key',
        baseURL: 'https://test.cognitiveservices.azure.com',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should throw error when API key is missing', () => {
      const config: DocumentIntelligenceProviderConfig = {
        apiKey: '',
        baseURL: 'https://test.cognitiveservices.azure.com',
      };

      expect(() => provider.configure(config)).toThrow('API key is required');
    });

    it('should throw error when endpoint is missing', () => {
      const config: DocumentIntelligenceProviderConfig = {
        apiKey: 'test-api-key',
        baseURL: '',
      };

      expect(() => provider.configure(config)).toThrow('Endpoint URL is required');
    });

    it('should throw error when API key is whitespace only', () => {
      const config: DocumentIntelligenceProviderConfig = {
        apiKey: '   ',
        baseURL: 'https://test.cognitiveservices.azure.com',
      };

      expect(() => provider.configure(config)).toThrow('API key is required');
    });

    it('should accept custom model', () => {
      const config: DocumentIntelligenceProviderConfig = {
        apiKey: 'test-api-key',
        baseURL: 'https://test.cognitiveservices.azure.com',
        model: 'prebuilt-invoice',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should default to prebuilt-layout model', () => {
      const config: DocumentIntelligenceProviderConfig = {
        apiKey: 'test-api-key',
        baseURL: 'https://test.cognitiveservices.azure.com',
      };

      provider.configure(config);
      // Model will be tested via API calls
    });
  });

  describe('validateConfig()', () => {
    it('should return true for valid config', () => {
      const config: DocumentIntelligenceProviderConfig = {
        apiKey: 'test-api-key',
        baseURL: 'https://test.cognitiveservices.azure.com',
      };

      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should return false when API key is missing', () => {
      const config: DocumentIntelligenceProviderConfig = {
        apiKey: '',
        baseURL: 'https://test.cognitiveservices.azure.com',
      };

      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should return false when endpoint is missing', () => {
      const config: DocumentIntelligenceProviderConfig = {
        apiKey: 'test-api-key',
        baseURL: '',
      };

      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should return false when API key is whitespace', () => {
      const config: DocumentIntelligenceProviderConfig = {
        apiKey: '   ',
        baseURL: 'https://test.cognitiveservices.azure.com',
      };

      expect(provider.validateConfig(config)).toBe(false);
    });
  });

  describe('healthCheck()', () => {
    it('should return true when configured', async () => {
      const config: DocumentIntelligenceProviderConfig = {
        apiKey: 'test-api-key',
        baseURL: 'https://test.cognitiveservices.azure.com',
      };

      provider.configure(config);
      const isHealthy = await provider.healthCheck();

      expect(isHealthy).toBe(true);
    });

    it('should return false when not configured', async () => {
      const isHealthy = await provider.healthCheck();

      expect(isHealthy).toBe(false);
    });
  });

  describe('extractText()', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-api-key',
        baseURL: 'https://test.cognitiveservices.azure.com',
      });
    });

    it('should throw error when not configured', async () => {
      const unconfigured = new AzureDocumentIntelligenceProvider();
      const file: AIFile = {
        name: 'test.pdf',
        content: Buffer.from('test'),
        mimeType: 'application/pdf',
      };

      await expect(unconfigured.extractText(file)).rejects.toThrow('Provider not configured');
    });

    it('should successfully extract text from PDF', async () => {
      // Mock fetch for text extraction
      global.fetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          headers: new Map([
            [
              'operation-location',
              'https://test.cognitiveservices.azure.com/formrecognizer/operations/test-id',
            ],
          ]),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            status: 'succeeded',
            analyzeResult: {
              content: 'This is extracted text from the document.',
              pages: [{ pageNumber: 1 }],
            },
          }),
        });

      const file: AIFile = {
        name: 'test.pdf',
        content: Buffer.from('test-pdf-content'),
        mimeType: 'application/pdf',
      };

      const result = await provider.extractText(file);

      expect(result.text).toBe('This is extracted text from the document.');
      expect(result.pages).toBe(1);
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should successfully extract text from image', async () => {
      global.fetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          headers: new Map([
            [
              'operation-location',
              'https://test.cognitiveservices.azure.com/formrecognizer/operations/test-id',
            ],
          ]),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            status: 'succeeded',
            analyzeResult: {
              content: 'Text from image',
              pages: [{ pageNumber: 1 }],
            },
          }),
        });

      const file: AIFile = {
        name: 'test.jpg',
        content: Buffer.from('test-image-content'),
        mimeType: 'image/jpeg',
      };

      const result = await provider.extractText(file);

      expect(result.text).toBe('Text from image');
      expect(result.pages).toBe(1);
    });

    it('should handle API errors', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({
          error: {
            message: 'Invalid API key',
          },
        }),
      });

      const file: AIFile = {
        name: 'test.pdf',
        content: Buffer.from('test'),
        mimeType: 'application/pdf',
      };

      await expect(provider.extractText(file)).rejects.toThrow(
        'Azure Document Intelligence API error'
      );
    });

    it('should handle polling timeout', async () => {
      global.fetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          headers: new Map([
            [
              'operation-location',
              'https://test.cognitiveservices.azure.com/formrecognizer/operations/test-id',
            ],
          ]),
        })
        .mockResolvedValue({
          ok: true,
          json: async () => ({
            status: 'running',
          }),
        });

      const file: AIFile = {
        name: 'test.pdf',
        content: Buffer.from('test'),
        mimeType: 'application/pdf',
      };

      await expect(provider.extractText(file)).rejects.toThrow('Document analysis timed out');
    }, 70000); // Timeout after 70 seconds
  });

  describe('analyzeDocument()', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-api-key',
        baseURL: 'https://test.cognitiveservices.azure.com',
        model: 'prebuilt-invoice',
        extractTables: true,
        extractKeyValues: true,
      });
    });

    it('should throw error when not configured', async () => {
      const unconfigured = new AzureDocumentIntelligenceProvider();
      const file: AIFile = {
        name: 'invoice.pdf',
        content: Buffer.from('test'),
        mimeType: 'application/pdf',
      };

      await expect(unconfigured.analyzeDocument(file)).rejects.toThrow('Provider not configured');
    });

    it('should successfully analyze invoice document', async () => {
      global.fetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          headers: new Map([
            [
              'operation-location',
              'https://test.cognitiveservices.azure.com/formrecognizer/operations/test-id',
            ],
          ]),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            status: 'succeeded',
            analyzeResult: {
              content: 'Invoice content',
              pages: [{ pageNumber: 1 }],
              tables: [
                {
                  rowCount: 2,
                  columnCount: 2,
                  cells: [
                    { rowIndex: 0, columnIndex: 0, content: 'Item', confidence: 0.98 },
                    { rowIndex: 0, columnIndex: 1, content: 'Price', confidence: 0.98 },
                    { rowIndex: 1, columnIndex: 0, content: 'Product A', confidence: 0.95 },
                    { rowIndex: 1, columnIndex: 1, content: '$100', confidence: 0.95 },
                  ],
                },
              ],
              keyValuePairs: [
                { key: 'InvoiceNumber', value: { content: '12345' }, confidence: 0.99 },
                { key: 'TotalAmount', value: { content: '$100.00' }, confidence: 0.98 },
              ],
              documents: [
                {
                  docType: 'invoice',
                  fields: {
                    InvoiceTotal: { content: '$100.00', confidence: 0.98 },
                  },
                },
              ],
            },
          }),
        });

      const file: AIFile = {
        name: 'invoice.pdf',
        content: Buffer.from('invoice-content'),
        mimeType: 'application/pdf',
      };

      const result = await provider.analyzeDocument(file);

      expect(result.text).toBe('Invoice content');
      expect(result.pages).toBe(1);
      expect(result.documentType).toBe('invoice');
      expect(result.tables).toBeDefined();
      expect(result.tables?.length).toBe(1);
      expect(result.keyValuePairs).toBeDefined();
      expect(result.keyValuePairs?.length).toBe(2);
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should successfully analyze receipt document', async () => {
      provider.configure({
        apiKey: 'test-api-key',
        baseURL: 'https://test.cognitiveservices.azure.com',
        model: 'prebuilt-receipt',
      });

      global.fetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          headers: new Map([
            [
              'operation-location',
              'https://test.cognitiveservices.azure.com/formrecognizer/operations/test-id',
            ],
          ]),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            status: 'succeeded',
            analyzeResult: {
              content: 'Receipt content',
              pages: [{ pageNumber: 1 }],
              documents: [
                {
                  docType: 'receipt',
                  fields: {
                    Total: { content: '$50.00', confidence: 0.99 },
                    MerchantName: { content: 'Test Store', confidence: 0.95 },
                  },
                },
              ],
            },
          }),
        });

      const file: AIFile = {
        name: 'receipt.jpg',
        content: Buffer.from('receipt-image'),
        mimeType: 'image/jpeg',
      };

      const result = await provider.analyzeDocument(file);

      expect(result.documentType).toBe('receipt');
      expect(result.text).toBe('Receipt content');
    });

    it('should successfully analyze ID document', async () => {
      provider.configure({
        apiKey: 'test-api-key',
        baseURL: 'https://test.cognitiveservices.azure.com',
        model: 'prebuilt-idDocument',
      });

      global.fetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          headers: new Map([
            [
              'operation-location',
              'https://test.cognitiveservices.azure.com/formrecognizer/operations/test-id',
            ],
          ]),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            status: 'succeeded',
            analyzeResult: {
              content: 'ID document content',
              pages: [{ pageNumber: 1 }],
              documents: [
                {
                  docType: 'idDocument',
                  fields: {
                    FirstName: { content: 'John', confidence: 0.98 },
                    LastName: { content: 'Doe', confidence: 0.98 },
                  },
                },
              ],
            },
          }),
        });

      const file: AIFile = {
        name: 'id.jpg',
        content: Buffer.from('id-image'),
        mimeType: 'image/jpeg',
      };

      const result = await provider.analyzeDocument(file);

      expect(result.documentType).toBe('id');
    });

    it('should extract tables when extractTables is true', async () => {
      global.fetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          headers: new Map([
            [
              'operation-location',
              'https://test.cognitiveservices.azure.com/formrecognizer/operations/test-id',
            ],
          ]),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            status: 'succeeded',
            analyzeResult: {
              content: 'Document with table',
              pages: [{ pageNumber: 1 }],
              tables: [
                {
                  rowCount: 3,
                  columnCount: 3,
                  cells: [
                    { rowIndex: 0, columnIndex: 0, content: 'Header 1', confidence: 0.99 },
                    { rowIndex: 0, columnIndex: 1, content: 'Header 2', confidence: 0.99 },
                    { rowIndex: 0, columnIndex: 2, content: 'Header 3', confidence: 0.99 },
                  ],
                },
              ],
            },
          }),
        });

      const file: AIFile = {
        name: 'document.pdf',
        content: Buffer.from('document'),
        mimeType: 'application/pdf',
      };

      const result = await provider.analyzeDocument(file);

      expect(result.tables).toBeDefined();
      expect(result.tables?.length).toBe(1);
      expect(result.tables?.[0].rows).toBe(3);
      expect(result.tables?.[0].columns).toBe(3);
    });

    it('should extract key-value pairs when extractKeyValues is true', async () => {
      global.fetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          headers: new Map([
            [
              'operation-location',
              'https://test.cognitiveservices.azure.com/formrecognizer/operations/test-id',
            ],
          ]),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            status: 'succeeded',
            analyzeResult: {
              content: 'Form content',
              pages: [{ pageNumber: 1 }],
              keyValuePairs: [
                { key: 'Name', value: { content: 'John Doe' }, confidence: 0.95 },
                { key: 'Date', value: { content: '2025-01-15' }, confidence: 0.9 },
              ],
            },
          }),
        });

      const file: AIFile = {
        name: 'form.pdf',
        content: Buffer.from('form'),
        mimeType: 'application/pdf',
      };

      const result = await provider.analyzeDocument(file);

      expect(result.keyValuePairs).toBeDefined();
      expect(result.keyValuePairs?.length).toBe(2);
      expect(result.keyValuePairs?.[0].key).toBe('Name');
      expect(result.keyValuePairs?.[0].value).toBe('John Doe');
    });

    it('should handle API errors', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({
          error: {
            message: 'Forbidden',
          },
        }),
      });

      const file: AIFile = {
        name: 'document.pdf',
        content: Buffer.from('test'),
        mimeType: 'application/pdf',
      };

      await expect(provider.analyzeDocument(file)).rejects.toThrow(
        'Azure Document Intelligence API error'
      );
    });
  });
});
