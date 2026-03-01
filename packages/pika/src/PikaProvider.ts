import axios, { type AxiosInstance } from 'axios';
import type {
  IVideoGenProvider,
  VideoGenProviderConfig,
  VideoGenRequest,
  VideoGenResponse,
  VideoJobStatus,
  VideoFormat,
  VideoResolution,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Configuration for Pika provider
 */
export interface PikaProviderConfig extends VideoGenProviderConfig {
  /**
   * Pika API key (Bearer token from API Glue)
   * @required
   */
  apiKey: string;

  /**
   * Base URL for Pika API
   * @default 'https://api.pikapikapika.io/v1'
   */
  baseURL?: string;

  /**
   * Request timeout in milliseconds
   * @default 600000 (10 minutes)
   */
  timeout?: number;

  /**
   * Webhook URL for job completion notifications
   * @optional
   */
  webhookUrl?: string;
}

/**
 * Camera control options for Pika video generation
 * NOTE: Only ONE camera control can be used at a time (API limitation)
 */
export type PikaCameraControls =
  | { zoom: 'in' | 'out' }
  | { pan: 'left' | 'right' | 'up' | 'down' }
  | { rotate: 'cw' | 'ccw' }
  | { tilt: 'up' | 'down' };

/**
 * Pika Labs Video Generation Provider
 * Implements IVideoGenProvider for Pika's AI video generation API via API Glue
 *
 * Supports:
 * - Text-to-video generation (up to 10 seconds)
 * - Image-to-video animation
 * - Pikaframes: Keyframe animation (Model 2.2/Pro)
 * - Pikaswaps: Object replacement (Pro only)
 * - Pikaffects: Creative effects (Inflate, Melt, Explode, etc.)
 * - Camera controls: zoom, pan, rotate, tilt (one at a time)
 * - 720p and 1080p output (Models 2.1+)
 * - Advanced parameters (guidanceScale, motion, ingredientsMode)
 * - Webhooks and HTTP polling
 */
export class PikaProvider implements IVideoGenProvider {
  public readonly name = 'Pika';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly VideoFormat[] = ['mp4'] as const;
  public readonly supportedResolutions: readonly VideoResolution[] = ['720p', '1080p'] as const;

  private client: AxiosInstance | null = null;
  private config: PikaProviderConfig | null = null;

  /**
   * Configure the Pika provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: VideoGenProviderConfig): void {
    const pikaConfig = config as PikaProviderConfig;

    if (!this.validateConfig(pikaConfig)) {
      throw new AIProviderError(
        'Invalid configuration for Pika provider. API key is required.',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...pikaConfig };
    this.client = axios.create({
      baseURL: pikaConfig.baseURL || 'https://api.pikapikapika.io/v1',
      timeout: pikaConfig.timeout || 600000,
      headers: {
        Authorization: `Bearer ${pikaConfig.apiKey}`,
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: VideoGenProviderConfig): boolean {
    const pikaConfig = config as PikaProviderConfig;
    return typeof pikaConfig.apiKey === 'string' && pikaConfig.apiKey.length > 0;
  }

  /**
   * Generate video from prompt and optional source image
   * @param request - Video generation request
   * @returns Video generation response with job ID
   * @throws AIProviderError if request is invalid or submission fails
   */
  public async generateVideo(request: VideoGenRequest): Promise<VideoGenResponse> {
    this.ensureConfigured();
    this.validateRequest(request);

    try {
      const requestBody = this.buildRequestBody(request);

      const response = await this.client!.post('/generate', requestBody);

      return {
        jobId: response.data.id,
        status: this.mapStatus(response.data.status),
        model: 'pika-2.2',
        duration: request.duration,
        resolution: request.resolution || '720p',
        format: 'mp4',
      };
    } catch (error) {
      if (error instanceof Error) {
        throw this.handleError(error);
      }
      throw new AIProviderError('Unknown error occurred', 'UNKNOWN_ERROR', undefined, this.name);
    }
  }

  /**
   * Get current status of a video generation job
   * @param jobId - Unique job identifier
   * @returns Current job status
   * @throws AIProviderError if job not found or API error
   */
  public async getJobStatus(jobId: string): Promise<VideoJobStatus> {
    this.ensureConfigured();

    try {
      const response = await this.client!.get(`/job/${jobId}`);

      const status: VideoJobStatus = {
        jobId: response.data.id,
        status: this.mapStatus(response.data.status),
        progress: response.data.progress,
      };

      // Add video URL if completed
      if (status.status === 'completed' && response.data.videoUrl) {
        status.videoUrl = response.data.videoUrl;
      }

      // Add error if failed
      if (status.status === 'failed' && response.data.error) {
        status.error = response.data.error;
      }

      // Add estimated time remaining if available
      if (response.data.estimatedTimeRemaining) {
        status.estimatedTimeRemaining = response.data.estimatedTimeRemaining;
      }

      return status;
    } catch (error) {
      if (error instanceof Error) {
        throw this.handleError(error);
      }
      throw new AIProviderError('Unknown error occurred', 'UNKNOWN_ERROR', undefined, this.name);
    }
  }

  /**
   * Check provider health
   * @returns True if provider is healthy
   */
  public async healthCheck(): Promise<boolean> {
    if (!this.client || !this.config) {
      return false;
    }
    return true;
  }

  /**
   * Ensure provider is configured
   * @throws AIProviderError if not configured
   */
  private ensureConfigured(): void {
    if (!this.client || !this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }
  }

  /**
   * Validate video generation request
   * @param request - Request to validate
   * @throws AIProviderError if request is invalid
   */
  private validateRequest(request: VideoGenRequest): void {
    // Validate prompt
    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new AIProviderError('Prompt cannot be empty', 'INVALID_REQUEST', undefined, this.name);
    }

    // Validate resolution if provided
    if (request.resolution && !this.supportedResolutions.includes(request.resolution)) {
      throw new AIProviderError(
        `Unsupported resolution: ${request.resolution}. Supported: ${this.supportedResolutions.join(', ')}`,
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    // Validate duration (Pika supports up to 10 seconds)
    if (request.duration && (request.duration < 1 || request.duration > 10)) {
      throw new AIProviderError(
        'Duration must be between 1 and 10 seconds',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    // Validate Pikaframes
    if (request.frames || request.frameDurations) {
      if (!request.frames || !request.frameDurations) {
        throw new AIProviderError(
          'Pikaframes requires both frames and frameDurations arrays',
          'INVALID_REQUEST',
          undefined,
          this.name
        );
      }

      if (request.frames.length !== request.frameDurations.length) {
        throw new AIProviderError(
          'Frame count must match frameDurations count',
          'INVALID_REQUEST',
          undefined,
          this.name
        );
      }

      if (request.frames.length > 2) {
        throw new AIProviderError(
          'Maximum 2 frames supported for Pikaframes',
          'INVALID_REQUEST',
          undefined,
          this.name
        );
      }

      // Validate frame durations (1-10s per frame)
      for (const duration of request.frameDurations) {
        if (duration < 1 || duration > 10) {
          throw new AIProviderError(
            'Frame duration must be between 1 and 10 seconds',
            'INVALID_REQUEST',
            undefined,
            this.name
          );
        }
      }
    }

    // Validate Pikaswaps
    if (request.swapPrompt && !request.sourceImage) {
      throw new AIProviderError(
        'swapPrompt requires sourceImage to be provided',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    // Validate Pikaffects
    if (request.pikaffect && !request.sourceImage) {
      throw new AIProviderError(
        'pikaffect requires sourceImage to be provided',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    // Validate guidanceScale (5-25)
    if (request.guidanceScale !== undefined) {
      if (request.guidanceScale < 5 || request.guidanceScale > 25) {
        throw new AIProviderError(
          'guidanceScale must be between 5 and 25',
          'INVALID_REQUEST',
          undefined,
          this.name
        );
      }
    }

    // Validate motion (1-4)
    if (request.motion !== undefined) {
      if (request.motion < 1 || request.motion > 4) {
        throw new AIProviderError(
          'motion must be between 1 and 4',
          'INVALID_REQUEST',
          undefined,
          this.name
        );
      }
    }

    // Validate ingredientsMode
    if (request.ingredientsMode && !['precise', 'creative'].includes(request.ingredientsMode)) {
      throw new AIProviderError(
        "ingredientsMode must be either 'precise' or 'creative'",
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }
  }

  /**
   * Build request body for Pika API
   * @param request - Video generation request
   * @returns Request body object
   */
  private buildRequestBody(request: VideoGenRequest): Record<string, unknown> {
    const body: Record<string, unknown> = {
      promptText: request.prompt,
      options: {
        aspectRatio: this.getAspectRatio(request.resolution || '720p'),
        frameRate: request.fps || 24,
      },
      parameters: {
        guidanceScale: request.guidanceScale || 12,
        motion: request.motion || 1,
      },
    };

    // Add resolution for Models 2.1+ (720p or 1080p)
    if (request.resolution === '1080p') {
      (body['options'] as Record<string, unknown>)['resolution'] = '1080p';
    }

    // Add duration for Models 2.1+ (5 or 10 seconds)
    if (request.duration) {
      (body['options'] as Record<string, unknown>)['duration'] = String(request.duration);
    }

    // Add ingredientsMode for Models 2.1/2.2/Turbo/Pro
    if (request.ingredientsMode) {
      (body['options'] as Record<string, unknown>)['ingredientsMode'] = request.ingredientsMode;
    }

    // Add negative prompt if provided
    if (request.negativePrompt) {
      (body['parameters'] as Record<string, unknown>)['negativePrompt'] = request.negativePrompt;
    }

    // Add seed if provided
    if (request.seed) {
      (body['parameters'] as Record<string, unknown>)['seed'] = request.seed;
    }

    // Add Pikaframes if provided (Model 2.2/Pro only)
    if (request.frames && request.frameDurations) {
      body['frames'] = request.frames;
      body['frameDurations'] = request.frameDurations;

      if (request.loop !== undefined) {
        body['loop'] = request.loop;
      }
    }

    // Add Pikaswaps if provided (Pro only)
    if (request.swapPrompt) {
      body['swapPrompt'] = request.swapPrompt;
    }

    // Add Pikaffects if provided (Model 1.5)
    if (request.pikaffect) {
      body['pikaffect'] = request.pikaffect;
    }

    // Add source image if provided (and not using Pikaframes)
    if (request.sourceImage && !request.frames) {
      body['image'] = request.sourceImage;
    }

    // Add camera controls if provided
    if (request.cameraControls) {
      body['camera'] = request.cameraControls;
    }

    // Add webhook URL if configured
    if (this.config!.webhookUrl) {
      body['webhookOverride'] = this.config!.webhookUrl;
    }

    return body;
  }

  /**
   * Get aspect ratio for resolution
   * @param resolution - Video resolution
   * @returns Aspect ratio string
   */
  private getAspectRatio(resolution: VideoResolution): string {
    const ratioMap: Record<VideoResolution, string> = {
      '480p': '16:9',
      '720p': '16:9',
      '1080p': '16:9',
      '4K': '16:9',
    };
    return ratioMap[resolution] || '16:9';
  }

  /**
   * Map Pika API status to VideoJobStatus
   * @param status - Pika API status
   * @returns Normalized status
   */
  private mapStatus(status: string): 'pending' | 'processing' | 'completed' | 'failed' {
    const statusLower = status.toLowerCase();

    if (statusLower === 'pending' || statusLower === 'queued') {
      return 'pending';
    }
    if (statusLower === 'processing' || statusLower === 'running') {
      return 'processing';
    }
    if (statusLower === 'completed' || statusLower === 'succeeded' || statusLower === 'success') {
      return 'completed';
    }
    if (statusLower === 'failed' || statusLower === 'error' || statusLower === 'cancelled') {
      return 'failed';
    }

    return 'processing';
  }

  /**
   * Handle errors from Pika API
   * @param error - Error object
   * @returns AIProviderError
   */
  private handleError(error: Error | AIProviderError): AIProviderError {
    if (error instanceof AIProviderError) {
      return error;
    }

    const message = error.message || 'Pika API error';
    let errorCode = 'API_ERROR';

    // Extract specific error codes
    if (message.includes('not found')) {
      errorCode = 'NOT_FOUND';
    } else if (message.includes('unauthorized') || message.includes('authentication')) {
      errorCode = 'AUTHENTICATION_ERROR';
    } else if (message.includes('rate limit')) {
      errorCode = 'RATE_LIMIT';
    } else if (message.includes('timeout')) {
      errorCode = 'TIMEOUT';
    }

    return new AIProviderError(message, errorCode, undefined, this.name);
  }
}
