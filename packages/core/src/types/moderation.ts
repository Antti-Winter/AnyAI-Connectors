/**
 * Content Moderation Provider types
 * @packageDocumentation
 */

import type { AIProviderConfig } from './common.js';

/**
 * Interface for Content Moderation providers
 */
export interface IContentModerationProvider {
  readonly name: string;
  readonly version: string;
  readonly supportedCategories: readonly ModerationCategory[];

  configure(config: ModerationProviderConfig): void;
  moderateText(text: string): Promise<ModerationResult>;
  moderateImage(imageUrl: string): Promise<ModerationResult>;
  moderateVideo?(videoUrl: string): Promise<ModerationResult>;
  validateConfig(config: ModerationProviderConfig): boolean;
  healthCheck(): Promise<boolean>;
}

export interface ModerationProviderConfig extends AIProviderConfig {
  model?: string;
  threshold?: number;
  categories?: ModerationCategory[];
  /**
   * API secret for authentication (used by providers like Sightengine)
   */
  apiSecret?: string;
}

export interface ModerationResult {
  flagged: boolean;
  categories: Record<ModerationCategory, boolean>;
  categoryScores: Record<ModerationCategory, number>;
  overallScore: number;
  details?: string;
}

export type ModerationCategory =
  | 'hate'
  | 'hate/threatening'
  | 'harassment'
  | 'harassment/threatening'
  | 'self-harm'
  | 'self-harm/intent'
  | 'self-harm/instructions'
  | 'sexual'
  | 'sexual/minors'
  | 'violence'
  | 'violence/graphic'
  | 'illicit'
  | 'illicit/violent';
