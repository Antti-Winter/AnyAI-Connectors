/**
 * Music Generation Provider types
 * @packageDocumentation
 */

import type { AIProviderConfig } from './common.js';

/**
 * Interface for Music Generation providers
 */
export interface IMusicGenProvider {
  readonly name: string;
  readonly version: string;
  readonly supportedFormats: readonly MusicFormat[];
  readonly supportedGenres: readonly string[];
  readonly supportsAsync: boolean;

  configure(config: MusicGenProviderConfig): void;
  generateMusic(request: MusicGenRequest): Promise<MusicGenResponse>;
  getMusicStatus?(taskId: string): Promise<MusicJobStatus>;
  validateConfig(config: MusicGenProviderConfig): boolean;
  healthCheck(): Promise<boolean>;
}

export interface MusicGenProviderConfig extends AIProviderConfig {
  model?: string;
  defaultDuration?: number;
  defaultFormat?: MusicFormat;
}

export interface MusicGenRequest {
  prompt: string;
  lyrics?: string;
  title?: string;
  duration?: number;
  genre?: string;
  mood?: string;
  tempo?: number;
  key?: string;
  format?: MusicFormat;
  instrumental?: boolean;
  vocalGender?: 'male' | 'female';
  customMode?: boolean;
  styleWeight?: number;
  seed?: number;
}

export interface MusicGenResponse {
  taskId?: string;
  audioUrl?: string;
  audioData?: string;
  videoUrl?: string;
  imageUrl?: string;
  title?: string;
  lyrics?: string;
  format: MusicFormat;
  duration: number;
  genre?: string;
  mood?: string;
  tempo?: number;
  model: string;
  status?: 'pending' | 'processing' | 'completed' | 'failed';
}

export interface MusicJobStatus {
  taskId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  audioUrl?: string;
  videoUrl?: string;
  imageUrl?: string;
  title?: string;
  lyrics?: string;
  duration?: number;
  error?: string;
  progress?: number;
  createdAt?: string;
  completedAt?: string;
}

export type MusicFormat = 'mp3' | 'wav' | 'ogg';
