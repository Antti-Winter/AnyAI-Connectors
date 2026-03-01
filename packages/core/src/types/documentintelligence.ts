/**
 * Document Intelligence Provider types
 * @packageDocumentation
 */

import type { AIProviderConfig, AIFile } from './common.js';

/**
 * Interface for Document Intelligence providers
 */
export interface IDocumentIntelligenceProvider {
  readonly name: string;
  readonly version: string;
  readonly supportedDocumentTypes: readonly DocumentType[];

  configure(config: DocumentIntelligenceProviderConfig): void;
  analyzeDocument(file: AIFile): Promise<DocumentAnalysisResult>;
  extractText(file: AIFile): Promise<TextExtractionResult>;
  validateConfig(config: DocumentIntelligenceProviderConfig): boolean;
  healthCheck(): Promise<boolean>;
}

export interface DocumentIntelligenceProviderConfig extends AIProviderConfig {
  model?: string;
  extractTables?: boolean;
  extractKeyValues?: boolean;
}

export interface DocumentAnalysisResult {
  documentType: DocumentType;
  pages: number;
  text: string;
  tables?: Table[];
  keyValuePairs?: KeyValuePair[];
  entities?: Entity[];
  confidence: number;
}

export interface TextExtractionResult {
  text: string;
  pages: number;
  confidence: number;
  language?: string;
}

export interface Table {
  rows: number;
  columns: number;
  cells: TableCell[];
}

export interface TableCell {
  row: number;
  column: number;
  text: string;
  confidence: number;
}

export interface KeyValuePair {
  key: string;
  value: string;
  confidence: number;
}

export interface Entity {
  text: string;
  type: string;
  confidence: number;
}

export type DocumentType = 'invoice' | 'receipt' | 'contract' | 'form' | 'id' | 'generic';
