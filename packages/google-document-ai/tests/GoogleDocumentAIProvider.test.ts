/**
 * Google Document AI Provider Tests
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { GoogleDocumentAIProvider } from '../src/GoogleDocumentAIProvider.js';
import type {
  DocumentIntelligenceProviderConfig,
  DocumentAnalysisResult,
  TextExtractionResult,
} from '@anyai/core';

describe('GoogleDocumentAIProvider', () => {
  let provider: GoogleDocumentAIProvider;

  beforeEach(() => {
    provider = new GoogleDocumentAIProvider();
  });

  describe('Provider metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('Google Document AI');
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
      expect(provider.supportedDocumentTypes).toContain('contract');
    });
  });

  describe('Configuration', () => {
    it('should configure with Google Cloud credentials', () => {
      const config: DocumentIntelligenceProviderConfig = {
        apiKey: 'test-project-id',
        baseURL: 'https://us-documentai.googleapis.com',
      };

      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should throw error if project ID (apiKey) is missing', () => {
      const config: DocumentIntelligenceProviderConfig = {
        apiKey: '',
      };

      expect(() => provider.configure(config)).toThrow('Project ID is required');
    });

    it('should validate configuration correctly', () => {
      const validConfig: DocumentIntelligenceProviderConfig = {
        apiKey: 'test-project-id',
      };

      expect(provider.validateConfig(validConfig)).toBe(true);
    });

    it('should invalidate configuration with empty project ID', () => {
      const invalidConfig: DocumentIntelligenceProviderConfig = {
        apiKey: '',
      };

      expect(provider.validateConfig(invalidConfig)).toBe(false);
    });
  });

  describe('Text extraction', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: process.env.GOOGLE_PROJECT_ID || 'test-project',
        baseURL: 'https://us-documentai.googleapis.com',
      });
    });

    it('should extract text from document', async () => {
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
      const unconfiguredProvider = new GoogleDocumentAIProvider();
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
      provider.configure({
        apiKey: process.env.GOOGLE_PROJECT_ID || 'test-project',
        baseURL: 'https://us-documentai.googleapis.com',
      });
    });

    it('should analyze document with tables', async () => {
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
      provider.configure({
        apiKey: process.env.GOOGLE_PROJECT_ID || 'test-project',
        baseURL: 'https://us-documentai.googleapis.com',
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
      provider.configure({
        apiKey: process.env.GOOGLE_PROJECT_ID || 'test-project',
        baseURL: 'https://us-documentai.googleapis.com',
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
      const unconfiguredProvider = new GoogleDocumentAIProvider();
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
        apiKey: 'test-project',
        baseURL: 'https://us-documentai.googleapis.com',
      });

      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });
  });

  describe('Error handling', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: process.env.GOOGLE_PROJECT_ID || 'test-project',
        baseURL: 'https://us-documentai.googleapis.com',
      });
    });

    it('should handle invalid document format', async () => {
      const invalidDocument = {
        name: 'test.txt',
        content: 'plain text content',
        mimeType: 'text/plain',
      };

      await expect(provider.extractText(invalidDocument)).rejects.toThrow();
    });

    it('should handle API errors gracefully', async () => {
      provider.configure({
        apiKey: 'invalid-project-id',
        baseURL: 'https://us-documentai.googleapis.com',
      });

      const mockDocument = {
        name: 'test.pdf',
        content: Buffer.from('mock pdf'),
        mimeType: 'application/pdf',
      };

      await expect(provider.extractText(mockDocument)).rejects.toThrow();
    });
  });

  describe('Google-specific features', () => {
    it('should support form parser', async () => {
      provider.configure({
        apiKey: process.env.GOOGLE_PROJECT_ID || 'test-project',
        baseURL: 'https://us-documentai.googleapis.com',
        model: 'form-parser',
      });

      const mockDocument = {
        name: 'form.pdf',
        content: Buffer.from('mock form pdf'),
        mimeType: 'application/pdf',
      };

      const result = await provider.analyzeDocument(mockDocument);
      expect(result).toBeDefined();
    });

    it('should support invoice parser', async () => {
      provider.configure({
        apiKey: process.env.GOOGLE_PROJECT_ID || 'test-project',
        baseURL: 'https://us-documentai.googleapis.com',
        model: 'invoice-parser',
      });

      const mockDocument = {
        name: 'invoice.pdf',
        content: Buffer.from('mock invoice pdf'),
        mimeType: 'application/pdf',
      };

      const result = await provider.analyzeDocument(mockDocument);
      expect(result.documentType).toBe('invoice');
    });

    it('should support receipt parser', async () => {
      provider.configure({
        apiKey: process.env.GOOGLE_PROJECT_ID || 'test-project',
        baseURL: 'https://us-documentai.googleapis.com',
        model: 'receipt-parser',
      });

      const mockDocument = {
        name: 'receipt.pdf',
        content: Buffer.from('mock receipt pdf'),
        mimeType: 'application/pdf',
      };

      const result = await provider.analyzeDocument(mockDocument);
      expect(result.documentType).toBe('receipt');
    });
  });

  describe('Supported formats', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: process.env.GOOGLE_PROJECT_ID || 'test-project',
        baseURL: 'https://us-documentai.googleapis.com',
      });
    });

    it('should support PDF documents', async () => {
      const pdfDocument = {
        name: 'test.pdf',
        content: Buffer.from('mock pdf'),
        mimeType: 'application/pdf',
      };

      await expect(provider.extractText(pdfDocument)).resolves.toBeDefined();
    });

    it('should support JPEG images', async () => {
      const jpegDocument = {
        name: 'test.jpg',
        content: Buffer.from('mock jpeg'),
        mimeType: 'image/jpeg',
      };

      await expect(provider.extractText(jpegDocument)).resolves.toBeDefined();
    });

    it('should support PNG images', async () => {
      const pngDocument = {
        name: 'test.png',
        content: Buffer.from('mock png'),
        mimeType: 'image/png',
      };

      await expect(provider.extractText(pngDocument)).resolves.toBeDefined();
    });
  });
});
