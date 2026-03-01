import RunwayML from '@runwayml/sdk';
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
 * Supported Runway models
 */
export type RunwayModel = 'gen4_turbo' | 'gen3a_turbo' | 'veo3' | 'veo3.1' | 'veo3.1_fast';

/**
 * Configuration for Runway provider
 */
export interface RunwayProviderConfig extends VideoGenProviderConfig {
  /**
   * Runway API secret (required)
   */
  apiKey: string;

  /**
   * Model to use for video generation
   * - gen4_turbo: Fast image-to-video (2-10s)
   * - gen3a_turbo: Image-to-video (5s or 10s)
   * - veo3: Text-to-video (8s)
   * - veo3.1: Text-to-video (4s, 6s, or 8s)
   * - veo3.1_fast: Text-to-video fast (4s, 6s, or 8s)
   * @default 'gen4_turbo'
   */
  model?: RunwayModel;

  /**
   * Runway API version
   * @default '2024-11-06'
   */
  runwayVersion?: string;

  /**
   * Request timeout in milliseconds
   * @default 600000 (10 minutes)
   */
  timeout?: number;
}

/**
 * Runway Video Generation Provider
 * Implements IVideoGenProvider for Runway's Gen-4 and Veo video generation APIs
 *
 * Supports:
 * - Gen-4 Turbo: Fast image-to-video (2-10s)
 * - Gen-3a Turbo: Image-to-video (5s or 10s)
 * - Veo3: Text-to-video (8s)
 * - Veo3.1: Text-to-video (4s, 6s, or 8s)
 * - Veo3.1_fast: Fast text-to-video (4s, 6s, or 8s)
 */
export class RunwayProvider implements IVideoGenProvider {
  public readonly name = 'Runway';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly VideoFormat[] = ['mp4'] as const;
  public readonly supportedResolutions: readonly VideoResolution[] = ['720p', '1080p'] as const;

  private client: RunwayML | null = null;
  private config: RunwayProviderConfig | null = null;

  /**
   * Configure the Runway provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: VideoGenProviderConfig): void {
    const runwayConfig = config as RunwayProviderConfig;

    if (!this.validateConfig(runwayConfig)) {
      throw new AIProviderError(
        'Invalid configuration for Runway provider. API key is required.',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...runwayConfig };
    this.client = new RunwayML({
      apiKey: runwayConfig.apiKey,
      runwayVersion: runwayConfig.runwayVersion || '2024-11-06',
      timeout: runwayConfig.timeout || 600000,
    });
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: VideoGenProviderConfig): boolean {
    const runwayConfig = config as RunwayProviderConfig;
    return typeof runwayConfig.apiKey === 'string' && runwayConfig.apiKey.length > 0;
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

    const model = this.config!.model || 'gen4_turbo';

    try {
      // Determine if this is image-to-video or text-to-video
      const hasImages =
        request.sourceImage !== undefined ||
        (request.multipleImages && request.multipleImages.length > 0);
      const isVeoModel = model.startsWith('veo');

      if (hasImages) {
        return await this.generateImageToVideo(request, model);
      } else if (isVeoModel) {
        return await this.generateTextToVideo(request, model);
      } else {
        throw new AIProviderError(
          'Gen-4 models require a source image or reference images. Use Veo models for text-to-video.',
          'INVALID_REQUEST',
          undefined,
          this.name
        );
      }
    } catch (error) {
      if (error instanceof Error) {
        throw this.handleError(error);
      }
      throw new AIProviderError('Unknown error occurred', 'UNKNOWN_ERROR', undefined, this.name);
    }
  }

  /**
   * Generate video from image and text prompt
   * @param request - Video generation request
   * @param model - Model to use
   * @returns Video generation response
   */
  private async generateImageToVideo(
    request: VideoGenRequest,
    model: RunwayModel
  ): Promise<VideoGenResponse> {
    const ratio = this.resolutionToRatio(request.resolution || '720p', model);
    const duration = this.getDuration(request.duration, model);

    // Handle image input - support sourceImage, multipleImages, and imagePosition
    let promptImage: string | { url: string; position: 'first' | 'last' } | undefined;

    if (request.sourceImage) {
      // Single source image with optional position
      if (request.imagePosition === 'last') {
        promptImage = {
          url: request.sourceImage,
          position: 'last',
        };
      } else {
        promptImage = request.sourceImage;
      }
    } else if (request.multipleImages && request.multipleImages.length > 0) {
      // Multiple images - use first one as main promptImage
      // Additional images can be referenced in prompt with @mention
      promptImage = request.multipleImages[0];
    }

    const createParams: Record<string, unknown> = {
      model: model as 'gen4_turbo' | 'gen3a_turbo' | 'veo3.1' | 'veo3.1_fast' | 'veo3',
      promptImage,
      promptText: request.prompt,
      ratio,
      duration,
      seed: request.seed,
    };

    // Add watermark parameter if specified
    if (request.watermark !== undefined) {
      createParams['watermark'] = request.watermark;
    }

    const task = await this.client!.imageToVideo.create(
      createParams as unknown as Parameters<RunwayML['imageToVideo']['create']>[0]
    );

    return {
      jobId: task.id,
      status: 'pending',
      model,
      duration: request.duration,
      resolution: request.resolution,
      format: 'mp4',
    };
  }

  /**
   * Generate video from text prompt only (Veo models)
   * @param request - Video generation request
   * @param model - Model to use
   * @returns Video generation response
   */
  private async generateTextToVideo(
    request: VideoGenRequest,
    model: RunwayModel
  ): Promise<VideoGenResponse> {
    const ratio = this.resolutionToRatioVeo(request.resolution || '720p');
    const duration = this.getDurationVeo(request.duration, model);

    const createParams: Record<string, unknown> = {
      model: model as 'veo3.1' | 'veo3.1_fast' | 'veo3',
      promptText: request.prompt,
      ratio,
      duration,
    };

    // Add seed if supported and provided
    if (request.seed !== undefined) {
      createParams['seed'] = request.seed;
    }

    const task = await this.client!.textToVideo.create(
      createParams as unknown as Parameters<RunwayML['textToVideo']['create']>[0]
    );

    return {
      jobId: task.id,
      status: 'pending',
      model,
      duration: request.duration,
      resolution: request.resolution,
      format: 'mp4',
    };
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
      const task = await this.client!.tasks.retrieve(jobId);

      // Cast task to access properties that may vary across SDK versions
      const taskData = task as unknown as Record<string, unknown>;

      const status: VideoJobStatus = {
        jobId: task.id,
        status: this.mapTaskStatus(task.status),
        progress: taskData['progress'] as number | undefined,
      };

      // Add video URL if completed
      const output = taskData['output'] as string[] | undefined;
      if (status.status === 'completed' && output && output.length > 0) {
        status.videoUrl = output[0];
      }

      // Add error if failed
      const failure = taskData['failure'] as string | undefined;
      if (status.status === 'failed' && failure) {
        status.error = failure;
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

    const model = this.config!.model || 'gen4_turbo';
    const isVeoModel = model.startsWith('veo');

    // Validate source image for Gen-4 models (either sourceImage or multipleImages)
    const hasImages =
      request.sourceImage || (request.multipleImages && request.multipleImages.length > 0);
    if (!isVeoModel && !hasImages) {
      throw new AIProviderError(
        'Source image or reference images required for Gen-4 models',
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
   * Get duration for the request
   * @param duration - Requested duration
   * @param _model - Model being used (unused)
   * @returns Duration value
   */
  private getDuration(
    duration: number | undefined,
    _model: RunwayModel
  ): 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | undefined {
    if (!duration) return undefined;

    // Validate duration range
    if (duration >= 2 && duration <= 10) {
      return duration as 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
    }

    return undefined;
  }

  /**
   * Get duration for Veo models
   * @param duration - Requested duration
   * @param model - Model being used
   * @returns Duration value
   */
  private getDurationVeo(duration: number | undefined, model: RunwayModel): 4 | 6 | 8 {
    if (!duration) {
      // Default based on model
      return model === 'veo3' ? 8 : 4;
    }

    // Veo3 only supports 8 seconds
    if (model === 'veo3') {
      return 8;
    }

    // Veo3.1 and Veo3.1_fast support 4, 6, or 8
    if (duration === 4 || duration === 6 || duration === 8) {
      return duration;
    }

    // Default to 4
    return 4;
  }

  /**
   * Convert resolution to aspect ratio for Gen-4 models
   * @param resolution - Video resolution
   * @param model - Model being used
   * @returns Aspect ratio string
   */
  private resolutionToRatio(
    resolution: VideoResolution,
    model: RunwayModel
  ):
    | '1280:720'
    | '720:1280'
    | '1104:832'
    | '832:1104'
    | '960:960'
    | '1584:672'
    | '1280:768'
    | '768:1280'
    | '1080:1920'
    | '1920:1080' {
    // Gen4 Turbo ratios
    if (model === 'gen4_turbo') {
      const ratioMap: Record<VideoResolution, '1280:720' | '960:960'> = {
        '480p': '960:960',
        '720p': '1280:720',
        '1080p': '1280:720',
        '4K': '1280:720',
      };
      return ratioMap[resolution] || '1280:720';
    }

    // Gen3a Turbo ratios
    if (model === 'gen3a_turbo') {
      const ratioMap: Record<VideoResolution, '1280:768' | '768:1280'> = {
        '480p': '1280:768',
        '720p': '1280:768',
        '1080p': '1280:768',
        '4K': '1280:768',
      };
      return ratioMap[resolution] || '1280:768';
    }

    // Veo model ratios
    const ratioMap: Record<VideoResolution, '1280:720' | '1920:1080'> = {
      '480p': '1280:720',
      '720p': '1280:720',
      '1080p': '1920:1080',
      '4K': '1920:1080',
    };
    return ratioMap[resolution] || '1280:720';
  }

  /**
   * Convert resolution to aspect ratio for Veo models
   * @param resolution - Video resolution
   * @returns Aspect ratio string
   */
  private resolutionToRatioVeo(
    resolution: VideoResolution
  ): '1280:720' | '720:1280' | '1080:1920' | '1920:1080' {
    const ratioMap: Record<VideoResolution, '1280:720' | '1920:1080'> = {
      '480p': '1280:720',
      '720p': '1280:720',
      '1080p': '1920:1080',
      '4K': '1920:1080',
    };
    return ratioMap[resolution] || '1280:720';
  }

  /**
   * Map Runway task status to VideoJobStatus
   * @param status - Runway task status
   * @returns Normalized status
   */
  private mapTaskStatus(
    status: 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'PENDING' | 'CANCELLED' | 'THROTTLED'
  ): 'pending' | 'processing' | 'completed' | 'failed' {
    switch (status) {
      case 'PENDING':
      case 'THROTTLED':
        return 'pending';
      case 'RUNNING':
        return 'processing';
      case 'SUCCEEDED':
        return 'completed';
      case 'FAILED':
      case 'CANCELLED':
        return 'failed';
      default:
        return 'processing';
    }
  }

  /**
   * Handle errors from Runway API
   * @param error - Error object
   * @returns AIProviderError
   */
  private handleError(error: Error | AIProviderError): AIProviderError {
    if (error instanceof AIProviderError) {
      return error;
    }

    const message = error.message || 'Runway API error';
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
