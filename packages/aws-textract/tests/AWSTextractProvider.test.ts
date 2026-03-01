/**
 * AWS Textract Provider Tests
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AWSTextractProvider } from '../src/AWSTextractProvider.js';
import type {
  DocumentIntelligenceProviderConfig,
  DocumentAnalysisResult,
  TextExtractionResult,
} from '@anyai/core';

describe('AWSTextractProvider', () => {
  let provider: AWSTextractProvider;
  const awsAccessKeyId = process.env.AWS_ACCESS_KEY_ID;

  beforeEach(() => {
    provider = new AWSTextractProvider();
  });

  describe('Provider metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('AWS Textract');
    });

    it('should have version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support document types', () => {
      expect(provider.supportedDocumentTypes).toContain('invoice');
      expect(provider.supportedDocumentTypes).toContain('receipt');
      expect(provider.supportedDocumentTypes).toContain('form');
      expect(provider.supportedDocumentTypes).toContain('id');
      expect(provider.supportedDocumentTypes).toContain('generic');
    });
  });

  describe('Configuration', () => {
    it('should configure with AWS credentials', () => {
      const config: DocumentIntelligenceProviderConfig = {
        apiKey: 'test-access-key-id',
        // AWS Textract uses additional config: secretAccessKey, region
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should throw error if API key (accessKeyId) is missing', () => {
      const config: DocumentIntelligenceProviderConfig = {
        apiKey: '',
      };

      expect(() => provider.configure(config)).toThrow('AWS Access Key ID is required');
    });

    it('should validate configuration correctly', () => {
      const validConfig: DocumentIntelligenceProviderConfig = {
        apiKey: 'test-access-key-id',
      };

      expect(provider.validateConfig(validConfig)).toBe(true);
    });

    it('should invalidate configuration with empty API key', () => {
      const invalidConfig: DocumentIntelligenceProviderConfig = {
        apiKey: '',
      };

      expect(provider.validateConfig(invalidConfig)).toBe(false);
    });
  });

  describe('Text extraction', () => {
    beforeEach(() => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }
      provider.configure({
        apiKey: awsAccessKeyId,
      });
    });

    it('should extract text from document', async () => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }

      const mockDocument = {
        name: 'test.pdf',
        content: Buffer.from('mock pdf content'),
        mimeType: 'application/pdf',
      };

      const result: TextExtractionResult = await provider.extractText(mockDocument);

      expect(result).toBeDefined();
      expect(result.text).toBeDefined();
      expect(typeof result.text).toBe('string');
      expect(result.pages).toBeGreaterThan(0);
      expect(result.confidence).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });

    it('should throw error if provider not configured', async () => {
      const unconfiguredProvider = new AWSTextractProvider();
      const mockDocument = {
        name: 'test.pdf',
        content: Buffer.from('mock pdf content'),
        mimeType: 'application/pdf',
      };

      await expect(unconfiguredProvider.extractText(mockDocument)).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should handle empty document', async () => {
      const emptyDocument = {
        name: 'empty.pdf',
        content: Buffer.from(''),
        mimeType: 'application/pdf',
      };

      await expect(provider.extractText(emptyDocument)).rejects.toThrow();
    });
  });

  describe('Document analysis', () => {
    beforeEach(() => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }
      provider.configure({
        apiKey: awsAccessKeyId,
      });
    });

    it('should analyze document with tables', async () => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }

      const mockDocument = {
        name: 'invoice.pdf',
        content: Buffer.from('mock invoice pdf'),
        mimeType: 'application/pdf',
      };

      const result: DocumentAnalysisResult = await provider.analyzeDocument(mockDocument);

      expect(result).toBeDefined();
      expect(result.documentType).toBeDefined();
      expect(result.text).toBeDefined();
      expect(result.pages).toBeGreaterThan(0);
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should extract tables when enabled', async () => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }
      provider.configure({
        apiKey: awsAccessKeyId,
        extractTables: true,
      });

      const mockDocument = {
        name: 'table.pdf',
        content: Buffer.from('mock table pdf'),
        mimeType: 'application/pdf',
      };

      const result: DocumentAnalysisResult = await provider.analyzeDocument(mockDocument);

      if (result.tables) {
        expect(Array.isArray(result.tables)).toBe(true);
      }
    });

    it('should extract key-value pairs when enabled', async () => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }
      provider.configure({
        apiKey: awsAccessKeyId,
        extractKeyValues: true,
      });

      const mockDocument = {
        name: 'form.pdf',
        content: Buffer.from('mock form pdf'),
        mimeType: 'application/pdf',
      };

      const result: DocumentAnalysisResult = await provider.analyzeDocument(mockDocument);

      if (result.keyValuePairs) {
        expect(Array.isArray(result.keyValuePairs)).toBe(true);
      }
    });

    it('should throw error if provider not configured', async () => {
      const unconfiguredProvider = new AWSTextractProvider();
      const mockDocument = {
        name: 'test.pdf',
        content: Buffer.from('mock pdf content'),
        mimeType: 'application/pdf',
      };

      await expect(unconfiguredProvider.analyzeDocument(mockDocument)).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should handle different document types', async () => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }
      const documentTypes = ['invoice', 'receipt', 'form', 'id', 'generic'];

      for (const docType of documentTypes) {
        const mockDocument = {
          name: `test-${docType}.pdf`,
          content: Buffer.from(`mock ${docType} pdf`),
          mimeType: 'application/pdf',
        };

        const result = await provider.analyzeDocument(mockDocument);
        expect(result.documentType).toBeDefined();
      }
    });
  });

  describe('Health check', () => {
    it('should return false when not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true when configured', async () => {
      provider.configure({
        apiKey: 'test-key',
      });

      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });
  });

  describe('Error handling', () => {
    beforeEach(() => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }
      provider.configure({
        apiKey: awsAccessKeyId,
      });
    });

    it('should handle invalid document format', async () => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }

      const invalidDocument = {
        name: 'test.txt',
        content: 'plain text content',
        mimeType: 'text/plain',
      };

      await expect(provider.extractText(invalidDocument)).rejects.toThrow();
    });

    it('should handle API errors gracefully', async () => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }
      provider.configure({
        apiKey: 'invalid-key',
      });

      const mockDocument = {
        name: 'test.pdf',
        content: Buffer.from('mock pdf'),
        mimeType: 'application/pdf',
      };

      await expect(provider.extractText(mockDocument)).rejects.toThrow();
    });
  });

  describe('AWS-specific features', () => {
    it('should support queries feature', async () => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }
      provider.configure({
        apiKey: awsAccessKeyId,
      });

      const mockDocument = {
        name: 'contract.pdf',
        content: Buffer.from('mock contract pdf'),
        mimeType: 'application/pdf',
      };

      const result = await provider.analyzeDocument(mockDocument);
      expect(result).toBeDefined();
    });

    it('should support expense analysis (receipts/invoices)', async () => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }
      provider.configure({
        apiKey: awsAccessKeyId,
        model: 'EXPENSE',
      });

      const mockDocument = {
        name: 'receipt.jpg',
        content: Buffer.from('mock receipt image'),
        mimeType: 'image/jpeg',
      };

      const result = await provider.analyzeDocument(mockDocument);
      expect(result.documentType).toBe('receipt');
    });

    it('should support identity document analysis', async () => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }
      provider.configure({
        apiKey: awsAccessKeyId,
        model: 'ID',
      });

      const mockDocument = {
        name: 'passport.jpg',
        content: Buffer.from('mock passport image'),
        mimeType: 'image/jpeg',
      };

      const result = await provider.analyzeDocument(mockDocument);
      expect(result.documentType).toBe('id');
    });
  });

  describe('Supported formats', () => {
    beforeEach(() => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }
      provider.configure({
        apiKey: awsAccessKeyId,
      });
    });

    it('should support PDF documents', async () => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }

      const pdfDocument = {
        name: 'test.pdf',
        content: Buffer.from('mock pdf'),
        mimeType: 'application/pdf',
      };

      await expect(provider.extractText(pdfDocument)).resolves.toBeDefined();
    });

    it('should support JPEG images', async () => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }
      const jpegDocument = {
        name: 'test.jpg',
        content: Buffer.from('mock jpeg'),
        mimeType: 'image/jpeg',
      };

      await expect(provider.extractText(jpegDocument)).resolves.toBeDefined();
    });

    it('should support PNG images', async () => {
      if (!awsAccessKeyId) {
        console.warn('Skipping test: AWS_ACCESS_KEY_ID not set');
        return;
      }
      const pngDocument = {
        name: 'test.png',
        content: Buffer.from('mock png'),
        mimeType: 'image/png',
      };

      await expect(provider.extractText(pngDocument)).resolves.toBeDefined();
    });
  });
});
