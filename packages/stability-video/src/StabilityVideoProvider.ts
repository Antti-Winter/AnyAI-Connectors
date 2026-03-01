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
 * Configuration for Stability AI Video provider
 */
export interface StabilityVideoProviderConfig extends VideoGenProviderConfig {
  /**
   * API key (required)
   */
  apiKey: string;

  /**
   * Base URL for Stability AI API
   * @default 'https://api.stability.ai/v2beta'
   */
  baseURL?: string;

  /**
   * Request timeout in milliseconds
   * @default 120000 (2 minutes)
   */
  timeout?: number;

  /**
   * CFG scale (classifier-free guidance scale)
   * Controls how faithful the video is to the original image
   * Range: 0-10
   * @default 1.8
   */
  cfgScale?: number;

  /**
   * Motion bucket ID
   * Controls the magnitude of motion in the generated video
   * Range: 1-255
   * Higher values = more motion
   * @default 127
   */
  motionBucketId?: number;
}

/**
 * Stability AI Video Generation Provider
 * Implements IVideoGenProvider for Stability AI's Stable Video Diffusion API
 *
 * Supports:
 * - Image-to-video generation (2-3 seconds)
 * - Stable Video Diffusion 1.1
 * - 576x1024 resolution (720p)
 * - 14 or 25 frames
 * - 3-30 FPS
 * - CFG scale and motion control
 */
export class StabilityVideoProvider implements IVideoGenProvider {
  public readonly name = 'Stability AI Video';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly VideoFormat[] = ['mp4'] as const;
  public readonly supportedResolutions: readonly VideoResolution[] = ['720p'] as const;

  private config: StabilityVideoProviderConfig | null = null;
  private baseURL = 'https://api.stability.ai/v2beta';

  /**
   * Configure the Stability AI Video provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: VideoGenProviderConfig): void {
    const stabilityConfig = config as StabilityVideoProviderConfig;

    if (!this.validateConfig(stabilityConfig)) {
      throw new AIProviderError(
        'Invalid configuration for Stability AI Video provider. API key is required.',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    // Validate cfgScale range
    if (stabilityConfig.cfgScale !== undefined) {
      if (stabilityConfig.cfgScale < 0 || stabilityConfig.cfgScale > 10) {
        throw new AIProviderError(
          'cfg_scale must be between 0 and 10',
          'INVALID_CONFIG',
          undefined,
          this.name
        );
      }
    }

    // Validate motionBucketId range
    if (stabilityConfig.motionBucketId !== undefined) {
      if (stabilityConfig.motionBucketId < 1 || stabilityConfig.motionBucketId > 255) {
        throw new AIProviderError(
          'motion_bucket_id must be between 1 and 255',
          'INVALID_CONFIG',
          undefined,
          this.name
        );
      }
    }

    this.config = { ...stabilityConfig };
    if (stabilityConfig.baseURL) {
      this.baseURL = stabilityConfig.baseURL;
    }
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: VideoGenProviderConfig): boolean {
    const stabilityConfig = config as StabilityVideoProviderConfig;
    return typeof stabilityConfig.apiKey === 'string' && stabilityConfig.apiKey.length > 0;
  }

  /**
   * Generate video from image and text prompt
   * @param request - Video generation request
   * @returns Video generation response with job ID
   * @throws AIProviderError if request is invalid or submission fails
   */
  public async generateVideo(request: VideoGenRequest): Promise<VideoGenResponse> {
    this.ensureConfigured();
    this.validateRequest(request);

    const endpoint = '/image-to-video';

    try {
      const formData = this.buildRequestBody(request);

      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config!.apiKey}`,
          Accept: 'application/json',
        },
        body: formData,
      });

      if (!response.ok) {
        const errorBody = await this.tryParseJSON(response);
        throw this.handleError(response, errorBody);
      }

      const result = (await response.json()) as {
        id: string;
        status: string;
      };

      return {
        jobId: result.id,
        status: this.mapStatus(result.status),
        model: 'stable-video-diffusion-1.1',
        duration: request.duration || 2,
        resolution: request.resolution || '720p',
        format: 'mp4',
      };
    } catch (error) {
      if (error instanceof AIProviderError) {
        throw error;
      }
      throw new AIProviderError(
        error instanceof Error ? error.message : 'Unknown error occurred',
        'API_ERROR',
        undefined,
        this.name
      );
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

    const endpoint = `/image-to-video/result/${jobId}`;

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.config!.apiKey}`,
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        const errorBody = await this.tryParseJSON(response);
        throw this.handleError(response, errorBody);
      }

      const result = (await response.json()) as {
        id: string;
        status: string;
        video?: {
          url: string;
        };
        error?: string;
      };

      const status: VideoJobStatus = {
        jobId: result.id,
        status: this.mapStatus(result.status),
      };

      // Add video URL if completed
      if (status.status === 'completed' && result.video?.url) {
        status.videoUrl = result.video.url;
      }

      // Add error if failed
      if (status.status === 'failed' && result.error) {
        status.error = result.error;
      }

      return status;
    } catch (error) {
      if (error instanceof AIProviderError) {
        throw error;
      }
      throw new AIProviderError(
        error instanceof Error ? error.message : 'Unknown error occurred',
        'API_ERROR',
        undefined,
        this.name
      );
    }
  }

  /**
   * Check provider health
   * @returns True if provider is healthy
   */
  public async healthCheck(): Promise<boolean> {
    if (!this.config) {
      return false;
    }
    // Simplified health check - just verify configuration exists
    // In production, this could make a lightweight API call
    return true;
  }

  /**
   * Ensure provider is configured
   * @throws AIProviderError if not configured
   */
  private ensureConfigured(): void {
    if (!this.config) {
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

    // Validate source image (required for Stable Video Diffusion)
    if (!request.sourceImage) {
      throw new AIProviderError(
        'Source image is required for Stable Video Diffusion (image-to-video)',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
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
  }

  /**
   * Build request body for Stability AI Video API
   * @param request - Video generation request
   * @returns FormData object for multipart/form-data request
   */
  private buildRequestBody(request: VideoGenRequest): FormData {
    const formData = new FormData();

    // Add image (required)
    const imageBlob = this.imageToBlob(request.sourceImage!);
    formData.append('image', imageBlob, 'image.png');

    // Add seed if provided
    if (request.seed !== undefined) {
      formData.append('seed', request.seed.toString());
    }

    // Add cfg_scale (default: 1.8)
    const cfgScale = this.config!.cfgScale ?? 1.8;
    formData.append('cfg_scale', cfgScale.toString());

    // Add motion_bucket_id (default: 127)
    const motionBucketId = this.config!.motionBucketId ?? 127;
    formData.append('motion_bucket_id', motionBucketId.toString());

    return formData;
  }

  /**
   * Convert image source to Blob
   * @param imageSource - Image URL or base64 string
   * @returns Blob object
   */
  private imageToBlob(imageSource: string): Blob {
    // Check if it's a base64 string (data URL format)
    if (imageSource.startsWith('data:')) {
      // Extract MIME type and base64 data
      const matches = imageSource.match(/^data:([^;]+);base64,(.+)$/);
      if (!matches || !matches[2]) {
        throw new AIProviderError(
          'Invalid base64 image format. Expected format: data:image/type;base64,<data>',
          'INVALID_REQUEST',
          undefined,
          this.name
        );
      }
      const mimeType = matches[1];
      const base64Data = matches[2];
      const buffer = Buffer.from(base64Data, 'base64');
      return new Blob([buffer], { type: mimeType });
    }

    // If it's a URL (http:// or https://), create a text blob with the URL
    // The Stability AI API accepts image URLs directly in the form data
    if (imageSource.startsWith('http://') || imageSource.startsWith('https://')) {
      return new Blob([imageSource], { type: 'text/plain' });
    }

    // If it's neither data URL nor HTTP(S) URL, treat it as an error
    throw new AIProviderError(
      'Invalid image source. Must be a data URL (data:image/...) or HTTP(S) URL',
      'INVALID_REQUEST',
      undefined,
      this.name
    );
  }

  /**
   * Map Stability AI status to VideoJobStatus
   * @param status - Stability AI status
   * @returns Normalized status
   */
  private mapStatus(status: string): 'pending' | 'processing' | 'completed' | 'failed' {
    const statusLower = status.toLowerCase();

    if (statusLower === 'in-progress' || statusLower === 'processing') {
      return 'processing';
    }
    if (statusLower === 'complete' || statusLower === 'completed' || statusLower === 'success') {
      return 'completed';
    }
    if (statusLower === 'failed' || statusLower === 'error') {
      return 'failed';
    }

    // Default to pending for unknown statuses
    return 'pending';
  }

  /**
   * Try to parse JSON from response, return undefined if failed
   * @param response - Fetch response
   * @returns Parsed JSON or undefined
   */
  private async tryParseJSON(response: Response): Promise<unknown> {
    try {
      return await response.json();
    } catch {
      return undefined;
    }
  }

  /**
   * Handle errors from Stability AI API
   * @param response - Fetch response
   * @param body - Response body (if available)
   * @returns AIProviderError
   */
  private handleError(response: Response, body?: unknown): AIProviderError {
    let errorCode = 'API_ERROR';
    let errorMessage = 'Unknown error occurred';

    if (body && typeof body === 'object' && body !== null) {
      if ('name' in body && typeof body.name === 'string') {
        errorCode = body.name;
      }
      if ('message' in body && typeof body.message === 'string') {
        errorMessage = body.message;
      }
    }

    return new AIProviderError(errorMessage, errorCode, response.status, this.name);
  }
}
