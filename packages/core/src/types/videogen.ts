/**
 * Video Generation Provider types
 * @packageDocumentation
 */

import type { AIProviderConfig } from './common.js';

/**
 * Interface for Video Generation providers
 */
export interface IVideoGenProvider {
  readonly name: string;
  readonly version: string;
  readonly supportedFormats: readonly VideoFormat[];
  readonly supportedResolutions: readonly VideoResolution[];

  configure(config: VideoGenProviderConfig): void;
  generateVideo(request: VideoGenRequest): Promise<VideoGenResponse>;
  getJobStatus(jobId: string): Promise<VideoJobStatus>;
  validateConfig(config: VideoGenProviderConfig): boolean;
  healthCheck(): Promise<boolean>;
}

export interface VideoGenProviderConfig extends AIProviderConfig {
  model?: string;
  defaultDuration?: number;
  defaultResolution?: VideoResolution;
  defaultFormat?: VideoFormat;
}

export interface VideoGenRequest {
  prompt: string;
  negativePrompt?: string;
  duration?: number;
  resolution?: VideoResolution;
  format?: VideoFormat;
  fps?: number;
  seed?: number;
  sourceImage?: string;

  // Pika-specific features
  /**
   * Pikaframes: Array of frame URLs for keyframe animation (Model 2.2/Pro only)
   * Minimum 2 frames, maximum 2 frames for smooth transitions
   */
  frames?: string[];

  /**
   * Frame durations in seconds (1-10s per frame, or max 10s total for 2 frames)
   * Must match the number of frames
   */
  frameDurations?: number[];

  /**
   * Enable looping animation (Pikaframes)
   */
  loop?: boolean;

  /**
   * Pikaswaps: Target object/area prompt for replacement (Pro only)
   * Requires sourceImage to be provided
   */
  swapPrompt?: string;

  /**
   * Pikaffects: Creative effect to apply (Model 1.5)
   * Options: 'Inflate It', 'Melt It', 'Explode It', 'Peel It', 'Poke It', 'Tear It', 'Levitate It', etc.
   */
  pikaffect?: string;

  /**
   * Guidance scale: How closely to follow the prompt (5-25)
   * Higher values = more faithful to prompt
   * @default 12
   */
  guidanceScale?: number;

  /**
   * Motion strength (1-4)
   * Higher values = more motion in the generated video
   * @default 1
   */
  motion?: number;

  /**
   * Ingredients mode for generation style (Models 2.1/2.2/Turbo/Pro)
   * 'precise': More accurate to prompt
   * 'creative': More creative interpretation
   */
  ingredientsMode?: 'precise' | 'creative';

  /**
   * Camera controls for Pika video generation
   * NOTE: Only ONE camera control can be used at a time (API limitation)
   * Options: zoom (in/out), pan (left/right/up/down), rotate (cw/ccw), tilt (up/down)
   */
  cameraControls?:
    | { zoom: 'in' | 'out' }
    | { pan: 'left' | 'right' | 'up' | 'down' }
    | { rotate: 'cw' | 'ccw' }
    | { tilt: 'up' | 'down' };

  // Runway-specific features
  /**
   * Include Runway watermark in output video
   * @default true
   */
  watermark?: boolean;

  /**
   * Position of source image in video
   * 'first': Video starts with the image (default)
   * 'last': Video ends with the image
   */
  imagePosition?: 'first' | 'last';

  /**
   * Multiple reference images for consistent style/characters
   * Used for Gen-4 References feature
   */
  multipleImages?: string[];
}

export interface VideoGenResponse {
  jobId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  videoUrl?: string;
  videoData?: string;
  duration?: number;
  resolution?: VideoResolution;
  format?: VideoFormat;
  model: string;
  error?: string;
}

export interface VideoJobStatus {
  jobId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress?: number;
  videoUrl?: string;
  error?: string;
  estimatedTimeRemaining?: number;
}

export type VideoFormat = 'mp4' | 'webm' | 'gif';
export type VideoResolution = '480p' | '720p' | '1080p' | '4K';
