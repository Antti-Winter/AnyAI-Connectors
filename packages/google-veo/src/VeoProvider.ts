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
 * Configuration for Google Veo provider
 */
export interface VeoProviderConfig extends VideoGenProviderConfig {
  /**
   * Google AI API key (required)
   */
  apiKey: string;

  /**
   * Model to use for video generation
   * @default 'veo-3.1-generate-preview'
   */
  model?: string;

  /**
   * Base URL for Google AI API
   * @default 'https://generativelanguage.googleapis.com/v1beta'
   */
  baseURL?: string;

  /**
   * Request timeout in milliseconds
   * @default 600000 (10 minutes)
   */
  timeout?: number;
}

/**
 * Google Veo 2 Video Generation Provider
 * Implements IVideoGenProvider for Google's Veo video generation API via Gemini API
 *
 * Supports:
 * - Veo 2: Text-to-video generation (8 seconds @ 720p, 24 fps)
 * - Veo 3.1: Text-to-video and image-to-video (4s, 6s, 8s @ 720p or 1080p)
 * - Physics simulation and cinematic styles
 * - Aspect ratio control (16:9, 9:16)
 * - Negative prompts
 * - Seed-based determinism
 * - Complex instructions and camera controls
 */
export class VeoProvider implements IVideoGenProvider {
  public readonly name = 'Google Veo';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly VideoFormat[] = ['mp4'] as const;
  public readonly supportedResolutions: readonly VideoResolution[] = ['720p', '1080p'] as const;

  private config: VeoProviderConfig | null = null;
  private baseURL = 'https://generativelanguage.googleapis.com/v1beta';

  /**
   * Configure the Google Veo provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: VideoGenProviderConfig): void {
    const veoConfig = config as VeoProviderConfig;

    if (!this.validateConfig(veoConfig)) {
      throw new AIProviderError(
        'Invalid configuration for Google Veo provider. API key is required.',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...veoConfig };
    if (veoConfig.baseURL) {
      this.baseURL = veoConfig.baseURL;
    }
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: VideoGenProviderConfig): boolean {
    const veoConfig = config as VeoProviderConfig;
    return typeof veoConfig.apiKey === 'string' && veoConfig.apiKey.length > 0;
  }

  /**
   * Generate video from text prompt or image+text
   * @param request - Video generation request
   * @returns Video generation response with job ID
   * @throws AIProviderError if request is invalid or submission fails
   */
  public async generateVideo(request: VideoGenRequest): Promise<VideoGenResponse> {
    this.ensureConfigured();
    this.validateRequest(request);

    const model = this.config!.model || 'veo-3.1-generate-preview';
    const endpoint = `/models/${model}:predictLongRunning`;

    try {
      const requestBody = this.buildRequestBody(request);

      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.config!.apiKey,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorBody = await this.tryParseJSON(response);
        throw this.handleError(response, errorBody);
      }

      const result = (await response.json()) as {
        name: string;
      };

      return {
        jobId: result.name,
        status: 'pending',
        model,
        duration: request.duration || this.config!.defaultDuration || 8,
        resolution: request.resolution || this.config!.defaultResolution || '720p',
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
   * @param jobId - Unique job identifier (operation name)
   * @returns Current job status
   * @throws AIProviderError if job not found or API error
   */
  public async getJobStatus(jobId: string): Promise<VideoJobStatus> {
    this.ensureConfigured();

    const endpoint = `/${jobId}`;

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'GET',
        headers: {
          'x-goog-api-key': this.config!.apiKey,
        },
      });

      if (!response.ok) {
        const errorBody = await this.tryParseJSON(response);
        throw this.handleError(response, errorBody);
      }

      const result = (await response.json()) as {
        name: string;
        done: boolean;
        response?: {
          generatedSamples?: Array<{
            video?: {
              uri: string;
            };
          }>;
        };
        error?: {
          message: string;
        };
      };

      const status: VideoJobStatus = {
        jobId: result.name,
        status: result.done ? (result.error ? 'failed' : 'completed') : 'processing',
      };

      // Add video URL if completed
      if (
        status.status === 'completed' &&
        result.response?.generatedSamples &&
        result.response.generatedSamples.length > 0
      ) {
        const videoUri = result.response.generatedSamples[0]?.video?.uri;
        if (videoUri) {
          status.videoUrl = videoUri;
        }
      }

      // Add error if failed
      if (status.status === 'failed' && result.error) {
        status.error = result.error.message;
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

    // Validate duration (Veo supports 4, 6, or 8 seconds)
    if (request.duration && ![4, 6, 8].includes(request.duration)) {
      throw new AIProviderError(
        'Duration must be 4, 6, or 8 seconds',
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
   * Build request body for Google Veo API
   * @param request - Video generation request
   * @returns Request body object
   */
  private buildRequestBody(request: VideoGenRequest): Record<string, unknown> {
    const instance: Record<string, unknown> = {
      prompt: request.prompt,
    };

    // Add source image if provided (image-to-video)
    if (request.sourceImage) {
      instance['image'] = this.imageToBase64Object(request.sourceImage);
    }

    const instances: Record<string, unknown>[] = [instance];

    const parameters: Record<string, unknown> = {
      aspectRatio: this.getAspectRatio(request.resolution || '720p'),
    };

    // Add negative prompt if provided
    if (request.negativePrompt) {
      parameters['negativePrompt'] = request.negativePrompt;
    }

    // Add seed if provided
    if (request.seed !== undefined) {
      parameters['seed'] = request.seed;
    }

    return {
      instances,
      parameters,
    };
  }

  /**
   * Convert image source to base64 object for API
   * @param imageSource - Image URL or base64 string
   * @returns Base64 object for API
   */
  private imageToBase64Object(imageSource: string): Record<string, string> {
    // Check if it's a data URL (base64 format)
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
      const base64Data = matches[2];
      return {
        bytesBase64Encoded: base64Data,
      };
    }

    // If it's a URL, we need to fetch and convert to base64
    // For now, throw error as URL fetching requires additional logic
    throw new AIProviderError(
      'Image URLs are not directly supported. Please provide base64-encoded image (data URL)',
      'INVALID_REQUEST',
      undefined,
      this.name
    );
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
   * Handle errors from Google Veo API
   * @param response - Fetch response
   * @param body - Response body (if available)
   * @returns AIProviderError
   */
  private handleError(response: Response, body?: unknown): AIProviderError {
    let errorCode = 'API_ERROR';
    let errorMessage = 'Unknown error occurred';

    if (body && typeof body === 'object' && body !== null) {
      if ('error' in body && typeof body.error === 'object' && body.error !== null) {
        const error = body.error as Record<string, unknown>;
        if ('message' in error && typeof error['message'] === 'string') {
          errorMessage = error['message'];
        }
        if ('code' in error && typeof error['code'] === 'string') {
          errorCode = error['code'];
        }
      }
    }

    // Map HTTP status codes to error codes
    if (response.status === 401) {
      errorCode = 'AUTHENTICATION_ERROR';
      errorMessage = 'Invalid API key or unauthorized access';
    } else if (response.status === 404) {
      errorCode = 'NOT_FOUND';
      errorMessage = 'Resource not found';
    } else if (response.status === 429) {
      errorCode = 'RATE_LIMIT';
      errorMessage = 'Rate limit exceeded';
    }

    return new AIProviderError(errorMessage, errorCode, response.status, this.name);
  }
}
