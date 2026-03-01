/**
 * AWS Textract Provider
 * @packageDocumentation
 */

import {
  TextractClient,
  DetectDocumentTextCommand,
  AnalyzeDocumentCommand,
  AnalyzeExpenseCommand,
  AnalyzeIDCommand,
  type DetectDocumentTextCommandOutput,
  type AnalyzeDocumentCommandOutput,
  type AnalyzeExpenseCommandOutput,
  type AnalyzeIDCommandOutput,
  type Block,
} from '@aws-sdk/client-textract';

import type {
  IDocumentIntelligenceProvider,
  DocumentIntelligenceProviderConfig,
  DocumentAnalysisResult,
  TextExtractionResult,
  DocumentType,
  AIFile,
  Table,
  KeyValuePair,
} from '@anyai/core';

/**
 * Extended configuration for AWS Textract
 */
export interface AWSTextractConfig extends DocumentIntelligenceProviderConfig {
  secretAccessKey?: string;
  region?: string;
  model?: 'TABLES' | 'FORMS' | 'EXPENSE' | 'ID';
}

/**
 * AWS Textract Provider
 * Provides document analysis with ML-based text and table extraction
 */
export class AWSTextractProvider implements IDocumentIntelligenceProvider {
  public readonly name = 'AWS Textract';
  public readonly version = '1.0.0';
  public readonly supportedDocumentTypes: readonly DocumentType[] = [
    'invoice',
    'receipt',
    'contract',
    'form',
    'id',
    'generic',
  ];

  private client?: TextractClient;
  private config?: AWSTextractConfig;

  /**
   * Configure the provider with AWS credentials
   * @param config - Provider configuration
   * @throws Error if AWS Access Key ID is missing
   */
  public configure(config: DocumentIntelligenceProviderConfig): void {
    const awsConfig = config as AWSTextractConfig;

    if (!awsConfig.apiKey || awsConfig.apiKey.trim() === '') {
      throw new Error('AWS Access Key ID is required');
    }

    this.config = {
      ...awsConfig,
      region: awsConfig.region || process.env['AWS_REGION'] || 'us-east-1',
      secretAccessKey: awsConfig.secretAccessKey || process.env['AWS_SECRET_ACCESS_KEY'],
    };

    const accessKeyId = this.config.apiKey;
    const secretAccessKey = this.config.secretAccessKey || '';

    if (!accessKeyId) {
      throw new Error('AWS Access Key ID is required');
    }

    this.client = new TextractClient({
      region: this.config.region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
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
   * Extract text from document using DetectDocumentText API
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

      const command = new DetectDocumentTextCommand({
        Document: {
          Bytes: documentBytes,
        },
      });

      const response: DetectDocumentTextCommandOutput = await this.client.send(command);

      return this.transformToTextResult(response);
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`AWS Textract error: ${error.message}`);
      }
      throw new Error('Unknown error occurred during text extraction');
    }
  }

  /**
   * Analyze document using AnalyzeDocument/AnalyzeExpense/AnalyzeID API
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
      const model = this.config.model;

      if (model === 'EXPENSE') {
        return await this.analyzeExpense(documentBytes);
      } else if (model === 'ID') {
        return await this.analyzeID(documentBytes);
      } else {
        return await this.analyzeGenericDocument(documentBytes);
      }
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`AWS Textract error: ${error.message}`);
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
   * Analyze generic document with tables and forms
   * @param documentBytes - Document bytes
   * @returns Document analysis result
   */
  private async analyzeGenericDocument(documentBytes: Uint8Array): Promise<DocumentAnalysisResult> {
    const featureTypes: Array<'TABLES' | 'FORMS'> = [];

    if (this.config?.extractTables) {
      featureTypes.push('TABLES');
    }

    if (this.config?.extractKeyValues) {
      featureTypes.push('FORMS');
    }

    // If no features specified, default to TABLES and FORMS
    if (featureTypes.length === 0) {
      featureTypes.push('TABLES', 'FORMS');
    }

    const command = new AnalyzeDocumentCommand({
      Document: {
        Bytes: documentBytes,
      },
      FeatureTypes: featureTypes,
    });

    const response: AnalyzeDocumentCommandOutput = await this.client!.send(command);

    return this.transformToDocumentResult(response, 'generic');
  }

  /**
   * Analyze expense document (receipts, invoices)
   * @param documentBytes - Document bytes
   * @returns Document analysis result
   */
  private async analyzeExpense(documentBytes: Uint8Array): Promise<DocumentAnalysisResult> {
    const command = new AnalyzeExpenseCommand({
      Document: {
        Bytes: documentBytes,
      },
    });

    const response: AnalyzeExpenseCommandOutput = await this.client!.send(command);

    return this.transformExpenseToDocumentResult(response);
  }

  /**
   * Analyze identity document
   * @param documentBytes - Document bytes
   * @returns Document analysis result
   */
  private async analyzeID(documentBytes: Uint8Array): Promise<DocumentAnalysisResult> {
    const command = new AnalyzeIDCommand({
      DocumentPages: [
        {
          Bytes: documentBytes,
        },
      ],
    });

    const response: AnalyzeIDCommandOutput = await this.client!.send(command);

    return this.transformIDToDocumentResult(response);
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
   * Transform AWS Textract DetectDocumentText response to TextExtractionResult
   * @param response - AWS Textract response
   * @returns Text extraction result
   */
  private transformToTextResult(response: DetectDocumentTextCommandOutput): TextExtractionResult {
    const blocks = response.Blocks || [];
    const textBlocks = blocks.filter((block) => block.BlockType === 'LINE');
    const text = textBlocks.map((block) => block.Text || '').join('\n');

    const pageBlocks = blocks.filter((block) => block.BlockType === 'PAGE');
    const pages = pageBlocks.length || 1;

    // Calculate average confidence
    const confidenceScores = textBlocks
      .map((block) => block.Confidence || 0)
      .filter((confidence) => confidence > 0);
    const averageConfidence =
      confidenceScores.length > 0
        ? confidenceScores.reduce((sum, conf) => sum + conf, 0) / confidenceScores.length / 100
        : 0.95;

    return {
      text,
      pages,
      confidence: averageConfidence,
      language: 'en', // AWS Textract doesn't provide language detection in basic API
    };
  }

  /**
   * Transform AWS Textract AnalyzeDocument response to DocumentAnalysisResult
   * @param response - AWS Textract response
   * @param documentType - Document type
   * @returns Document analysis result
   */
  private transformToDocumentResult(
    response: AnalyzeDocumentCommandOutput,
    documentType: DocumentType
  ): DocumentAnalysisResult {
    const blocks = response.Blocks || [];

    // Extract text
    const textBlocks = blocks.filter((block) => block.BlockType === 'LINE');
    const text = textBlocks.map((block) => block.Text || '').join('\n');

    // Count pages
    const pageBlocks = blocks.filter((block) => block.BlockType === 'PAGE');
    const pages = pageBlocks.length || 1;

    // Extract tables
    const tables = this.extractTablesFromBlocks(blocks);

    // Extract key-value pairs
    const keyValuePairs = this.extractKeyValuePairs(blocks);

    // Calculate average confidence
    const confidence = this.calculateAverageConfidence(blocks);

    return {
      documentType,
      pages,
      text,
      tables: tables.length > 0 ? tables : undefined,
      keyValuePairs: keyValuePairs.length > 0 ? keyValuePairs : undefined,
      entities: undefined, // AWS Textract doesn't provide entity extraction directly
      confidence,
    };
  }

  /**
   * Transform expense analysis response to DocumentAnalysisResult
   * @param response - AWS Textract expense response
   * @returns Document analysis result
   */
  private transformExpenseToDocumentResult(
    response: AnalyzeExpenseCommandOutput
  ): DocumentAnalysisResult {
    const expenseDocuments = response.ExpenseDocuments || [];
    const firstDoc = expenseDocuments[0];

    if (!firstDoc) {
      throw new Error('No expense document found in response');
    }

    // Extract text from line items
    const text =
      firstDoc.LineItemGroups?.flatMap((group) =>
        group.LineItems?.map((item) =>
          item.LineItemExpenseFields?.map((field) => field.ValueDetection?.Text || '').join(' ')
        ).join('\n')
      ).join('\n') || '';

    // Extract key-value pairs from summary fields
    const keyValuePairs: KeyValuePair[] =
      firstDoc.SummaryFields?.map((field) => ({
        key: field.Type?.Text || '',
        value: field.ValueDetection?.Text || '',
        confidence: (field.ValueDetection?.Confidence || 95) / 100,
      })) || [];

    return {
      documentType: 'receipt',
      pages: 1,
      text,
      keyValuePairs,
      confidence: 0.95,
    };
  }

  /**
   * Transform ID analysis response to DocumentAnalysisResult
   * @param response - AWS Textract ID response
   * @returns Document analysis result
   */
  private transformIDToDocumentResult(response: AnalyzeIDCommandOutput): DocumentAnalysisResult {
    const identityDocuments = response.IdentityDocuments || [];
    const firstDoc = identityDocuments[0];

    if (!firstDoc) {
      throw new Error('No identity document found in response');
    }

    // Extract text from identity fields
    const text =
      firstDoc.IdentityDocumentFields?.map(
        (field) => `${field.Type?.Text || ''}: ${field.ValueDetection?.Text || ''}`
      ).join('\n') || '';

    // Extract key-value pairs
    const keyValuePairs: KeyValuePair[] =
      firstDoc.IdentityDocumentFields?.map((field) => ({
        key: field.Type?.Text || '',
        value: field.ValueDetection?.Text || '',
        confidence: (field.ValueDetection?.Confidence || 95) / 100,
      })) || [];

    return {
      documentType: 'id',
      pages: 1,
      text,
      keyValuePairs,
      confidence: 0.95,
    };
  }

  /**
   * Extract tables from blocks
   * @param blocks - AWS Textract blocks
   * @returns Array of tables
   */
  private extractTablesFromBlocks(blocks: Block[]): Table[] {
    const tableBlocks = blocks.filter((block) => block.BlockType === 'TABLE');
    const tables: Table[] = [];

    for (const tableBlock of tableBlocks) {
      const relationships = tableBlock.Relationships || [];
      const cellIds = relationships.find((rel) => rel.Type === 'CHILD')?.Ids || [];

      const cellBlocks = blocks.filter(
        (block) => block.BlockType === 'CELL' && cellIds.includes(block.Id || '')
      );

      if (cellBlocks.length === 0) continue;

      // Find max row and column
      const maxRow = Math.max(...cellBlocks.map((cell) => cell.RowIndex || 0));
      const maxCol = Math.max(...cellBlocks.map((cell) => cell.ColumnIndex || 0));

      const cells = cellBlocks.map((cell) => {
        // Extract text from cell
        const cellText = this.extractTextFromCell(cell, blocks);

        return {
          row: (cell.RowIndex || 1) - 1, // 0-indexed
          column: (cell.ColumnIndex || 1) - 1, // 0-indexed
          text: cellText,
          confidence: (cell.Confidence || 95) / 100,
        };
      });

      tables.push({
        rows: maxRow,
        columns: maxCol,
        cells,
      });
    }

    return tables;
  }

  /**
   * Extract text from a cell block
   * @param cellBlock - Cell block
   * @param allBlocks - All blocks
   * @returns Cell text
   */
  private extractTextFromCell(cellBlock: Block, allBlocks: Block[]): string {
    const relationships = cellBlock.Relationships || [];
    const childIds = relationships.find((rel) => rel.Type === 'CHILD')?.Ids || [];

    const childBlocks = allBlocks.filter((block) => childIds.includes(block.Id || ''));

    return childBlocks.map((block) => block.Text || '').join(' ');
  }

  /**
   * Extract key-value pairs from blocks
   * @param blocks - AWS Textract blocks
   * @returns Array of key-value pairs
   */
  private extractKeyValuePairs(blocks: Block[]): KeyValuePair[] {
    const keyBlocks = blocks.filter(
      (block) => block.BlockType === 'KEY_VALUE_SET' && block.EntityTypes?.includes('KEY')
    );

    const pairs: KeyValuePair[] = [];

    for (const keyBlock of keyBlocks) {
      const keyText = this.extractTextFromKeyValueBlock(keyBlock, blocks);

      // Find corresponding value block
      const valueRelationship = keyBlock.Relationships?.find((rel) => rel.Type === 'VALUE');
      if (!valueRelationship || !valueRelationship.Ids || valueRelationship.Ids.length === 0) {
        continue;
      }

      const valueBlockId = valueRelationship.Ids[0];
      const valueBlock = blocks.find((block) => block.Id === valueBlockId);

      if (!valueBlock) continue;

      const valueText = this.extractTextFromKeyValueBlock(valueBlock, blocks);

      pairs.push({
        key: keyText,
        value: valueText,
        confidence: (keyBlock.Confidence || 95) / 100,
      });
    }

    return pairs;
  }

  /**
   * Extract text from key-value block
   * @param kvBlock - Key-value block
   * @param allBlocks - All blocks
   * @returns Extracted text
   */
  private extractTextFromKeyValueBlock(kvBlock: Block, allBlocks: Block[]): string {
    const childRelationship = kvBlock.Relationships?.find((rel) => rel.Type === 'CHILD');
    if (!childRelationship || !childRelationship.Ids) {
      return '';
    }

    const childBlocks = allBlocks.filter((block) =>
      childRelationship.Ids?.includes(block.Id || '')
    );

    return childBlocks.map((block) => block.Text || '').join(' ');
  }

  /**
   * Calculate average confidence from blocks
   * @param blocks - AWS Textract blocks
   * @returns Average confidence score
   */
  private calculateAverageConfidence(blocks: Block[]): number {
    const confidenceScores = blocks
      .filter((block) => block.Confidence && block.Confidence > 0)
      .map((block) => block.Confidence!);

    if (confidenceScores.length === 0) {
      return 0.95;
    }

    return confidenceScores.reduce((sum, score) => sum + score, 0) / confidenceScores.length / 100;
  }
}
