/**
 * Azure Document Intelligence Provider
 * @packageDocumentation
 */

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
 * Azure Document Intelligence API response structure
 */
interface AzureAnalyzeResult {
  status: string;
  analyzeResult?: {
    content: string;
    pages: Array<{ pageNumber: number }>;
    tables?: Array<{
      rowCount: number;
      columnCount: number;
      cells: Array<{
        rowIndex: number;
        columnIndex: number;
        content: string;
        confidence: number;
      }>;
    }>;
    keyValuePairs?: Array<{
      key: string;
      value: { content: string };
      confidence: number;
    }>;
    documents?: Array<{
      docType: string;
      fields: Record<string, { content: string; confidence: number }>;
    }>;
  };
}

/**
 * Azure Document Intelligence Provider
 * Provides document analysis with GPT-4o OCR and prebuilt models
 */
export class AzureDocumentIntelligenceProvider implements IDocumentIntelligenceProvider {
  public readonly name = 'Azure Document Intelligence';
  public readonly version = '1.0.0';
  public readonly supportedDocumentTypes: readonly DocumentType[] = [
    'invoice',
    'receipt',
    'contract',
    'form',
    'id',
    'generic',
  ];

  private config?: DocumentIntelligenceProviderConfig;
  private readonly apiVersion = '2024-11-30';
  private readonly defaultModel = 'prebuilt-layout';
  private readonly maxPollingAttempts = 60;
  private readonly pollingIntervalMs = 1000;

  /**
   * Configure the provider with API credentials
   * @param config - Provider configuration
   * @throws Error if API key or endpoint is missing or invalid
   */
  public configure(config: DocumentIntelligenceProviderConfig): void {
    if (!config.apiKey || config.apiKey.trim() === '') {
      throw new Error('API key is required');
    }

    if (!config.baseURL || config.baseURL.trim() === '') {
      throw new Error('Endpoint URL is required');
    }

    this.config = {
      ...config,
      model: config.model || this.defaultModel,
    };
  }

  /**
   * Validate configuration
   * @param config - Configuration to validate
   * @returns True if configuration is valid
   */
  public validateConfig(config: DocumentIntelligenceProviderConfig): boolean {
    return (
      !!config.apiKey &&
      config.apiKey.trim() !== '' &&
      !!config.baseURL &&
      config.baseURL.trim() !== ''
    );
  }

  /**
   * Extract text from document
   * @param file - Document file to process
   * @returns Text extraction result
   * @throws Error if provider is not configured or API request fails
   */
  public async extractText(file: AIFile): Promise<TextExtractionResult> {
    if (!this.config) {
      throw new Error('Provider not configured. Call configure() first.');
    }

    const analyzeUrl = `${this.config.baseURL}/formrecognizer/documentModels/prebuilt-read:analyze?api-version=${this.apiVersion}`;

    try {
      // Start analysis
      const response = await fetch(analyzeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': file.mimeType,
          'Ocp-Apim-Subscription-Key': this.config.apiKey || '',
        },
        body: file.content,
      });

      if (!response.ok) {
        const errorData = (await response.json()) as {
          error?: { message?: string };
        };
        throw new Error(
          `Azure Document Intelligence API error (${response.status}): ${errorData.error?.message || 'Unknown error'}`
        );
      }

      // Get operation location for polling
      const operationLocation = response.headers.get('operation-location');
      if (!operationLocation) {
        throw new Error('No operation location returned from API');
      }

      // Poll for results
      const result = await this.pollForResults(operationLocation);

      return this.transformToTextResult(result);
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Unknown error occurred during text extraction');
    }
  }

  /**
   * Analyze document
   * @param file - Document file to analyze
   * @returns Document analysis result
   * @throws Error if provider is not configured or API request fails
   */
  public async analyzeDocument(file: AIFile): Promise<DocumentAnalysisResult> {
    if (!this.config) {
      throw new Error('Provider not configured. Call configure() first.');
    }

    const model = this.config.model || this.defaultModel;
    const analyzeUrl = `${this.config.baseURL}/formrecognizer/documentModels/${model}:analyze?api-version=${this.apiVersion}`;

    try {
      // Start analysis
      const response = await fetch(analyzeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': file.mimeType,
          'Ocp-Apim-Subscription-Key': this.config.apiKey || '',
        },
        body: file.content,
      });

      if (!response.ok) {
        const errorData = (await response.json()) as {
          error?: { message?: string };
        };
        throw new Error(
          `Azure Document Intelligence API error (${response.status}): ${errorData.error?.message || 'Unknown error'}`
        );
      }

      // Get operation location for polling
      const operationLocation = response.headers.get('operation-location');
      if (!operationLocation) {
        throw new Error('No operation location returned from API');
      }

      // Poll for results
      const result = await this.pollForResults(operationLocation);

      return this.transformToDocumentResult(result);
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Unknown error occurred during document analysis');
    }
  }

  /**
   * Check if the provider is healthy and configured
   * @returns True if provider is configured
   */
  public async healthCheck(): Promise<boolean> {
    return !!this.config;
  }

  /**
   * Poll for analysis results
   * @param operationUrl - Operation URL to poll
   * @returns Analysis result
   * @throws Error if polling times out or fails
   */
  private async pollForResults(operationUrl: string): Promise<AzureAnalyzeResult> {
    let attempts = 0;

    while (attempts < this.maxPollingAttempts) {
      const response = await fetch(operationUrl, {
        method: 'GET',
        headers: {
          'Ocp-Apim-Subscription-Key': this.config?.apiKey || '',
        },
      });

      if (!response.ok) {
        const errorData = (await response.json()) as {
          error?: { message?: string };
        };
        throw new Error(
          `Azure Document Intelligence API error (${response.status}): ${errorData.error?.message || 'Unknown error'}`
        );
      }

      const result = (await response.json()) as AzureAnalyzeResult;

      if (result.status === 'succeeded') {
        return result;
      }

      if (result.status === 'failed') {
        throw new Error('Document analysis failed');
      }

      // Wait before next poll
      await new Promise((resolve) => setTimeout(resolve, this.pollingIntervalMs));
      attempts++;
    }

    throw new Error('Document analysis timed out');
  }

  /**
   * Transform Azure result to TextExtractionResult
   * @param result - Azure analyze result
   * @returns Text extraction result
   */
  private transformToTextResult(result: AzureAnalyzeResult): TextExtractionResult {
    if (!result.analyzeResult) {
      throw new Error('No analyze result returned');
    }

    return {
      text: result.analyzeResult.content,
      pages: result.analyzeResult.pages.length,
      confidence: 0.95, // Azure doesn't provide overall confidence for read model
      language: 'en', // Could be enhanced with language detection
    };
  }

  /**
   * Transform Azure result to DocumentAnalysisResult
   * @param result - Azure analyze result
   * @returns Document analysis result
   */
  private transformToDocumentResult(result: AzureAnalyzeResult): DocumentAnalysisResult {
    if (!result.analyzeResult) {
      throw new Error('No analyze result returned');
    }

    const documentType = this.mapDocumentType(
      result.analyzeResult.documents?.[0]?.docType || 'generic'
    );

    return {
      documentType,
      pages: result.analyzeResult.pages.length,
      text: result.analyzeResult.content,
      tables: this.extractTables(result.analyzeResult),
      keyValuePairs: this.extractKeyValuePairs(result.analyzeResult),
      entities: this.extractEntities(result.analyzeResult),
      confidence: this.calculateAverageConfidence(result.analyzeResult),
    };
  }

  /**
   * Map Azure document type to AnyAI DocumentType
   * @param azureType - Azure document type
   * @returns AnyAI document type
   */
  private mapDocumentType(azureType: string): DocumentType {
    const typeMapping: Record<string, DocumentType> = {
      invoice: 'invoice',
      'prebuilt-invoice': 'invoice',
      receipt: 'receipt',
      'prebuilt-receipt': 'receipt',
      contract: 'contract',
      idDocument: 'id',
      'prebuilt-idDocument': 'id',
      form: 'form',
      generic: 'generic',
    };

    return typeMapping[azureType] || 'generic';
  }

  /**
   * Extract tables from analyze result
   * @param analyzeResult - Azure analyze result
   * @returns Array of tables
   */
  private extractTables(analyzeResult: AzureAnalyzeResult['analyzeResult']): Table[] | undefined {
    if (!analyzeResult?.tables || !this.config?.extractTables) {
      return undefined;
    }

    return analyzeResult.tables.map((table) => ({
      rows: table.rowCount,
      columns: table.columnCount,
      cells: table.cells.map((cell) => ({
        row: cell.rowIndex,
        column: cell.columnIndex,
        text: cell.content,
        confidence: cell.confidence,
      })),
    }));
  }

  /**
   * Extract key-value pairs from analyze result
   * @param analyzeResult - Azure analyze result
   * @returns Array of key-value pairs
   */
  private extractKeyValuePairs(
    analyzeResult: AzureAnalyzeResult['analyzeResult']
  ): KeyValuePair[] | undefined {
    if (!analyzeResult?.keyValuePairs || !this.config?.extractKeyValues) {
      return undefined;
    }

    return analyzeResult.keyValuePairs.map((pair) => ({
      key: pair.key,
      value: pair.value.content,
      confidence: pair.confidence,
    }));
  }

  /**
   * Extract entities from analyze result
   * @param _analyzeResult - Azure analyze result (currently unused)
   * @returns Array of entities
   */
  private extractEntities(
    _analyzeResult: AzureAnalyzeResult['analyzeResult']
  ): Entity[] | undefined {
    // Azure Document Intelligence doesn't directly provide entities in the same way
    // This could be enhanced with custom entity extraction logic
    return undefined;
  }

  /**
   * Calculate average confidence from analyze result
   * @param analyzeResult - Azure analyze result
   * @returns Average confidence score
   */
  private calculateAverageConfidence(analyzeResult: AzureAnalyzeResult['analyzeResult']): number {
    if (!analyzeResult) {
      return 0;
    }

    const confidenceScores: number[] = [];

    // Collect confidence from tables
    if (analyzeResult.tables) {
      for (const table of analyzeResult.tables) {
        for (const cell of table.cells) {
          confidenceScores.push(cell.confidence);
        }
      }
    }

    // Collect confidence from key-value pairs
    if (analyzeResult.keyValuePairs) {
      for (const pair of analyzeResult.keyValuePairs) {
        confidenceScores.push(pair.confidence);
      }
    }

    // Collect confidence from document fields
    if (analyzeResult.documents) {
      for (const doc of analyzeResult.documents) {
        for (const field of Object.values(doc.fields)) {
          confidenceScores.push(field.confidence);
        }
      }
    }

    if (confidenceScores.length === 0) {
      return 0.95; // Default confidence if no specific scores available
    }

    return confidenceScores.reduce((sum, score) => sum + score, 0) / confidenceScores.length;
  }
}
