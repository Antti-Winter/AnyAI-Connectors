/**
 * Google Document AI Provider
 * @packageDocumentation
 */

import { DocumentProcessorServiceClient, protos } from '@google-cloud/documentai';

import type {
  IDocumentIntelligenceProvider,
  DocumentIntelligenceProviderConfig,
  DocumentAnalysisResult,
  TextExtractionResult,
  DocumentType,
  AIFile,
  Table,
  KeyValuePair,
  Entity,
} from '@anyai/core';

/**
 * Extended configuration for Google Document AI
 */
export interface GoogleDocumentAIConfig extends DocumentIntelligenceProviderConfig {
  location?: string;
  processorId?: string;
}

/**
 * Google Document AI Provider
 * Provides document analysis with Enterprise OCR and specialized processors
 */
export class GoogleDocumentAIProvider implements IDocumentIntelligenceProvider {
  public readonly name = 'Google Document AI';
  public readonly version = '1.0.0';
  public readonly supportedDocumentTypes: readonly DocumentType[] = [
    'invoice',
    'receipt',
    'contract',
    'form',
    'id',
    'generic',
  ];

  private client?: DocumentProcessorServiceClient;
  private config?: GoogleDocumentAIConfig;
  private readonly defaultLocation = 'us';
  private readonly defaultProcessor = 'general-processor';

  /**
   * Configure the provider with Google Cloud credentials
   * @param config - Provider configuration
   * @throws Error if project ID is missing
   */
  public configure(config: DocumentIntelligenceProviderConfig): void {
    const googleConfig = config as GoogleDocumentAIConfig;

    if (!googleConfig.apiKey || googleConfig.apiKey.trim() === '') {
      throw new Error('Project ID is required');
    }

    this.config = {
      ...googleConfig,
      location: googleConfig.location || this.defaultLocation,
      model: googleConfig.model || this.defaultProcessor,
    };

    // Initialize Document AI client
    // Note: In production, credentials would be loaded from environment or key file
    this.client = new DocumentProcessorServiceClient({
      projectId: this.config.apiKey,
    });
  }

  /**
   * Validate configuration
   * @param config - Configuration to validate
   * @returns True if configuration is valid
   */
  public validateConfig(config: DocumentIntelligenceProviderConfig): boolean {
    return !!config.apiKey && config.apiKey.trim() !== '';
  }

  /**
   * Extract text from document using Document AI OCR
   * @param file - Document file to process
   * @returns Text extraction result
   * @throws Error if provider is not configured or API request fails
   */
  public async extractText(file: AIFile): Promise<TextExtractionResult> {
    if (!this.client || !this.config) {
      throw new Error('Provider not configured. Call configure() first.');
    }

    try {
      const documentBytes = this.getDocumentBytes(file.content);

      // Construct processor name
      const processorName = this.getProcessorName('ocr-processor');

      // Create process request
      const request: protos.google.cloud.documentai.v1.IProcessRequest = {
        name: processorName,
        rawDocument: {
          content: documentBytes,
          mimeType: file.mimeType,
        },
      };

      // Process document
      const [response] = await this.client.processDocument(request);

      return this.transformToTextResult(response);
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Google Document AI error: ${error.message}`);
      }
      throw new Error('Unknown error occurred during text extraction');
    }
  }

  /**
   * Analyze document using specialized processors
   * @param file - Document file to analyze
   * @returns Document analysis result
   * @throws Error if provider is not configured or API request fails
   */
  public async analyzeDocument(file: AIFile): Promise<DocumentAnalysisResult> {
    if (!this.client || !this.config) {
      throw new Error('Provider not configured. Call configure() first.');
    }

    try {
      const documentBytes = this.getDocumentBytes(file.content);

      // Determine processor based on model config
      const processorType = this.mapModelToProcessor(this.config.model || this.defaultProcessor);
      const processorName = this.getProcessorName(processorType);

      // Create process request
      const request: protos.google.cloud.documentai.v1.IProcessRequest = {
        name: processorName,
        rawDocument: {
          content: documentBytes,
          mimeType: file.mimeType,
        },
      };

      // Process document
      const [response] = await this.client.processDocument(request);

      return this.transformToDocumentResult(response);
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Google Document AI error: ${error.message}`);
      }
      throw new Error('Unknown error occurred during document analysis');
    }
  }

  /**
   * Check if the provider is healthy and configured
   * @returns True if provider is configured
   */
  public async healthCheck(): Promise<boolean> {
    return !!this.client && !!this.config;
  }

  /**
   * Get processor name in correct format
   * @param processorType - Type of processor
   * @returns Full processor name
   */
  private getProcessorName(processorType: string): string {
    const projectId = this.config?.apiKey || '';
    const location = this.config?.location || this.defaultLocation;
    const processorId = this.config?.processorId || processorType;

    return `projects/${projectId}/locations/${location}/processors/${processorId}`;
  }

  /**
   * Map model name to processor type
   * @param model - Model name
   * @returns Processor type
   */
  private mapModelToProcessor(model: string): string {
    const processorMap: Record<string, string> = {
      'form-parser': 'form-parser',
      'invoice-parser': 'invoice-parser',
      'receipt-parser': 'receipt-parser',
      'general-processor': 'general-processor',
      'ocr-processor': 'ocr-processor',
    };

    return processorMap[model] || 'general-processor';
  }

  /**
   * Get document bytes from various input types
   * @param content - File content
   * @returns Uint8Array of document bytes
   */
  private getDocumentBytes(content: string | Buffer | Blob): Uint8Array {
    if (content instanceof Buffer) {
      return new Uint8Array(content);
    } else if (content instanceof Blob) {
      throw new Error('Blob content type not yet supported');
    } else if (typeof content === 'string') {
      return new TextEncoder().encode(content);
    }
    throw new Error('Unsupported content type');
  }

  /**
   * Transform Document AI response to TextExtractionResult
   * @param response - Document AI response
   * @returns Text extraction result
   */
  private transformToTextResult(
    response: protos.google.cloud.documentai.v1.IProcessResponse
  ): TextExtractionResult {
    const document = response.document;

    if (!document) {
      throw new Error('No document in response');
    }

    const text = document.text || '';
    const pages = document.pages?.length || 1;

    // Calculate average confidence from pages
    const confidenceScores: number[] = [];
    if (document.pages) {
      for (const page of document.pages) {
        if (page.blocks) {
          for (const block of page.blocks) {
            if (block.layout?.confidence) {
              confidenceScores.push(block.layout.confidence);
            }
          }
        }
      }
    }

    const averageConfidence =
      confidenceScores.length > 0
        ? confidenceScores.reduce((sum, conf) => sum + conf, 0) / confidenceScores.length
        : 0.95;

    // Detect language from first paragraph if available
    let language = 'en';
    if (
      document.pages &&
      document.pages[0] &&
      document.pages[0].paragraphs &&
      document.pages[0].paragraphs[0]
    ) {
      const firstParagraph = document.pages[0].paragraphs[0];
      if (
        firstParagraph.layout?.textAnchor?.textSegments &&
        firstParagraph.layout.textAnchor.textSegments[0]
      ) {
        // Language detection would typically use external service
        language = 'en'; // Default
      }
    }

    return {
      text,
      pages,
      confidence: averageConfidence,
      language,
    };
  }

  /**
   * Transform Document AI response to DocumentAnalysisResult
   * @param response - Document AI response
   * @returns Document analysis result
   */
  private transformToDocumentResult(
    response: protos.google.cloud.documentai.v1.IProcessResponse
  ): DocumentAnalysisResult {
    const document = response.document;

    if (!document) {
      throw new Error('No document in response');
    }

    const text = document.text || '';
    const pages = document.pages?.length || 1;

    // Extract document type from entities or default to generic
    let documentType: DocumentType = 'generic';
    if (document.entities && document.entities.length > 0) {
      const firstEntity = document.entities[0];
      if (firstEntity && firstEntity.type) {
        documentType = this.mapEntityTypeToDocumentType(firstEntity.type);
      }
    }

    // Extract tables
    const tables = this.extractTables(document);

    // Extract key-value pairs from form fields
    const keyValuePairs = this.extractKeyValuePairs(document);

    // Extract entities
    const entities = this.extractEntities(document);

    // Calculate average confidence
    const confidence = this.calculateAverageConfidence(document);

    return {
      documentType,
      pages,
      text,
      tables: tables.length > 0 && this.config?.extractTables ? tables : undefined,
      keyValuePairs:
        keyValuePairs.length > 0 && this.config?.extractKeyValues ? keyValuePairs : undefined,
      entities: entities.length > 0 ? entities : undefined,
      confidence,
    };
  }

  /**
   * Map Google Document AI entity type to AnyAI DocumentType
   * @param entityType - Google entity type
   * @returns AnyAI document type
   */
  private mapEntityTypeToDocumentType(entityType: string): DocumentType {
    const typeMapping: Record<string, DocumentType> = {
      invoice: 'invoice',
      receipt: 'receipt',
      contract: 'contract',
      form: 'form',
      'identity-document': 'id',
      generic: 'generic',
    };

    return typeMapping[entityType.toLowerCase()] || 'generic';
  }

  /**
   * Extract tables from document
   * @param document - Processed document
   * @returns Array of tables
   */
  private extractTables(document: protos.google.cloud.documentai.v1.IDocument): Table[] {
    const tables: Table[] = [];

    if (!document.pages) {
      return tables;
    }

    for (const page of document.pages) {
      if (!page.tables) continue;

      for (const table of page.tables) {
        const headerRows = table.headerRows || [];
        const bodyRows = table.bodyRows || [];
        const allRows = [...headerRows, ...bodyRows];

        if (allRows.length === 0) continue;

        const cells: Array<{
          row: number;
          column: number;
          text: string;
          confidence: number;
        }> = [];

        let rowIndex = 0;
        for (const row of allRows) {
          if (!row.cells) continue;

          for (const cell of row.cells) {
            const textSegments = cell.layout?.textAnchor?.textSegments || [];
            let cellText = '';

            for (const segment of textSegments) {
              const startIndex = parseInt(segment.startIndex?.toString() || '0', 10);
              const endIndex = parseInt(segment.endIndex?.toString() || '0', 10);
              cellText += (document.text || '').substring(startIndex, endIndex);
            }

            cells.push({
              row: rowIndex,
              column: cell.layout?.textAnchor?.textSegments?.[0]?.startIndex
                ? cells.filter((c) => c.row === rowIndex).length
                : 0,
              text: cellText.trim(),
              confidence: cell.layout?.confidence || 0.95,
            });
          }
          rowIndex++;
        }

        const maxRow = Math.max(...cells.map((c) => c.row), 0) + 1;
        const maxCol = Math.max(...cells.map((c) => c.column), 0) + 1;

        tables.push({
          rows: maxRow,
          columns: maxCol,
          cells,
        });
      }
    }

    return tables;
  }

  /**
   * Extract key-value pairs from form fields
   * @param document - Processed document
   * @returns Array of key-value pairs
   */
  private extractKeyValuePairs(
    document: protos.google.cloud.documentai.v1.IDocument
  ): KeyValuePair[] {
    const pairs: KeyValuePair[] = [];

    if (!document.pages) {
      return pairs;
    }

    for (const page of document.pages) {
      if (!page.formFields) continue;

      for (const field of page.formFields) {
        const keySegments = field.fieldName?.textAnchor?.textSegments || [];
        const valueSegments = field.fieldValue?.textAnchor?.textSegments || [];

        let key = '';
        for (const segment of keySegments) {
          const startIndex = parseInt(segment.startIndex?.toString() || '0', 10);
          const endIndex = parseInt(segment.endIndex?.toString() || '0', 10);
          key += (document.text || '').substring(startIndex, endIndex);
        }

        let value = '';
        for (const segment of valueSegments) {
          const startIndex = parseInt(segment.startIndex?.toString() || '0', 10);
          const endIndex = parseInt(segment.endIndex?.toString() || '0', 10);
          value += (document.text || '').substring(startIndex, endIndex);
        }

        pairs.push({
          key: key.trim(),
          value: value.trim(),
          confidence: field.fieldName?.confidence || 0.95,
        });
      }
    }

    return pairs;
  }

  /**
   * Extract entities from document
   * @param document - Processed document
   * @returns Array of entities
   */
  private extractEntities(document: protos.google.cloud.documentai.v1.IDocument): Entity[] {
    const entities: Entity[] = [];

    if (!document.entities) {
      return entities;
    }

    for (const entity of document.entities) {
      const textSegments = entity.textAnchor?.textSegments || [];
      let text = '';

      for (const segment of textSegments) {
        const startIndex = parseInt(segment.startIndex?.toString() || '0', 10);
        const endIndex = parseInt(segment.endIndex?.toString() || '0', 10);
        text += (document.text || '').substring(startIndex, endIndex);
      }

      entities.push({
        text: text.trim(),
        type: entity.type || 'unknown',
        confidence: entity.confidence || 0.95,
      });
    }

    return entities;
  }

  /**
   * Calculate average confidence from document
   * @param document - Processed document
   * @returns Average confidence score
   */
  private calculateAverageConfidence(
    document: protos.google.cloud.documentai.v1.IDocument
  ): number {
    const confidenceScores: number[] = [];

    // Collect confidence from pages
    if (document.pages) {
      for (const page of document.pages) {
        if (page.blocks) {
          for (const block of page.blocks) {
            if (block.layout?.confidence) {
              confidenceScores.push(block.layout.confidence);
            }
          }
        }
      }
    }

    // Collect confidence from entities
    if (document.entities) {
      for (const entity of document.entities) {
        if (entity.confidence) {
          confidenceScores.push(entity.confidence);
        }
      }
    }

    if (confidenceScores.length === 0) {
      return 0.95;
    }

    return confidenceScores.reduce((sum, score) => sum + score, 0) / confidenceScores.length;
  }
}
