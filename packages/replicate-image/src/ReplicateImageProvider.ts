import Replicate from 'replicate';
import type {
  IAsyncImageGenProvider,
  ImageGenProviderConfig,
  ImageGenRequest,
  ImageGenResponse,
  AsyncImageGenJob,
  AsyncImageGenStatus,
  AsyncImageGenJobStatus,
  WaitOptions,
  ImageFormat,
  ImageSize,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Supported Replicate models for image generation
 */
export type ReplicateModel = 'flux-1.1-pro' | 'ideogram-v3' | 'recraft-v3' | 'bytedance-seedream-3';

/**
 * Model version IDs for Replicate API
 */
const MODEL_VERSIONS: Record<ReplicateModel, string> = {
  'flux-1.1-pro': '80a09d66baa990429c2f5ae8a4306bf778a1b3775afd01cc2cc8bdbe9033769c',
  'ideogram-v3': '7f00c6f29324fb51a748bb7dafc205456f850d7320e54db3ae78a2cbded4ab20',
  'recraft-v3': 'a3d2a926e70e8b9b22b07feff09f47f4037cb3db1f481663513707e5b0f147fe',
  'bytedance-seedream-3': '745eb069a311b3a5c4f965934bf8240f37e883a4672ab49f2519bc02138c34d7',
};

/**
 * Replicate API prediction response
 */
interface ReplicatePrediction {
  id: string;
  status: string;
  created_at: string;
  started_at?: string;
  completed_at?: string;
  output?: string | string[];
  error?: unknown;
}

/**
 * Configuration for Replicate Image provider
 */
export interface ReplicateImageProviderConfig extends ImageGenProviderConfig {
  /**
   * Replicate API token (required)
   */
  apiKey: string;

  /**
   * Model to use for image generation
   * @default 'flux-1.1-pro'
   */
  model?: ReplicateModel;

  /**
   * Request timeout in milliseconds
   * @default 600000 (10 minutes)
   */
  timeout?: number;
}

/**
 * Replicate Image Generation Provider
 * Implements IAsyncImageGenProvider for Replicate's async prediction API
 *
 * Supports:
 * - FLUX 1.1 Pro: High-quality image generation with advanced controls
 * - Ideogram V3: Text rendering specialist with style presets
 * - Recraft V3: Vector and SVG generation with multiple styles
 */
export class ReplicateImageProvider implements IAsyncImageGenProvider {
  public readonly name = 'Replicate Image';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly ImageFormat[] = ['png', 'webp', 'jpeg'] as const;
  public readonly supportedSizes: readonly ImageSize[] = [
    '1024x1024',
    '1024x1792',
    '1792x1024',
  ] as const;

  private client: Replicate | null = null;
  private config: ReplicateImageProviderConfig | null = null;

  /**
   * Configure the Replicate Image provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public async configure(config: ImageGenProviderConfig): Promise<void> {
    const replicateConfig = config as ReplicateImageProviderConfig;

    if (!this.validateConfig(replicateConfig)) {
      throw new AIProviderError(
        'Invalid configuration for Replicate Image provider. API key is required.',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...replicateConfig };
    this.client = new Replicate({
      auth: replicateConfig.apiKey,
    });
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: ImageGenProviderConfig): boolean {
    const replicateConfig = config as ReplicateImageProviderConfig;
    return typeof replicateConfig.apiKey === 'string' && replicateConfig.apiKey.length > 0;
  }

  /**
   * Start asynchronous image generation
   * @param request - Image generation request
   * @returns Job information including job ID
   * @throws AIProviderError if request is invalid or submission fails
   */
  public async startGeneration(request: ImageGenRequest): Promise<AsyncImageGenJob> {
    this.ensureConfigured();
    this.validateRequest(request);

    try {
      const model = this.config!.model || 'flux-1.1-pro';
      const version = MODEL_VERSIONS[model];
      const input = this.buildModelInput(request, model);

      // Create prediction using Replicate API
      const prediction = await this.client!.predictions.create({
        version,
        input,
      });

      return this.convertPredictionToJob(prediction);
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Get current status of an async generation job
   * @param jobId - Unique job identifier
   * @returns Current job status
   * @throws AIProviderError if job not found or API error
   */
  public async getJobStatus(jobId: string): Promise<AsyncImageGenStatus> {
    this.ensureConfigured();

    try {
      const prediction = await this.client!.predictions.get(jobId);
      return this.convertPredictionToStatus(prediction);
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Wait for job completion with automatic polling
   * @param jobId - Unique job identifier
   * @param options - Wait options (max wait time, poll interval, progress callback)
   * @returns Final generation result
   * @throws AIProviderError if job fails, is canceled, or times out
   */
  public async waitForCompletion(jobId: string, options?: WaitOptions): Promise<ImageGenResponse> {
    this.ensureConfigured();

    const maxWaitTime = options?.maxWaitTime || 300000; // 5 minutes default
    const pollInterval = options?.pollInterval || 2000; // 2 seconds default
    const startTime = Date.now();

    // Polling loop - terminates when job reaches terminal state
    // eslint-disable-next-line no-constant-condition
    while (true) {
      // Check timeout
      if (Date.now() - startTime > maxWaitTime) {
        throw new AIProviderError(
          `Job ${jobId} timed out after ${maxWaitTime}ms`,
          'TIMEOUT',
          undefined,
          this.name
        );
      }

      // Get current status
      const status = await this.getJobStatus(jobId);

      // Call progress callback if provided
      if (options?.onProgress) {
        options.onProgress(status);
      }

      // Check terminal states
      if (status.status === 'succeeded') {
        if (!status.result) {
          throw new AIProviderError(
            `Job ${jobId} succeeded but no result available`,
            'EMPTY_RESPONSE',
            undefined,
            this.name
          );
        }
        return status.result;
      }

      if (status.status === 'failed') {
        throw new AIProviderError(
          status.error || `Job ${jobId} failed`,
          'API_ERROR',
          undefined,
          this.name
        );
      }

      if (status.status === 'canceled') {
        throw new AIProviderError(`Job ${jobId} was canceled`, 'CANCELED', undefined, this.name);
      }

      // Wait before next poll
      await new Promise((resolve) => setTimeout(resolve, pollInterval));
    }
  }

  /**
   * Cancel a running job
   * @param jobId - Unique job identifier
   * @throws AIProviderError if cancellation fails
   */
  public async cancelJob(jobId: string): Promise<void> {
    this.ensureConfigured();

    try {
      await this.client!.predictions.cancel(jobId);
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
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
    // Simplified health check - verify configuration exists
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
   * Validate image generation request
   * @param request - Request to validate
   * @throws AIProviderError if request is invalid
   */
  private validateRequest(request: ImageGenRequest): void {
    // Validate prompt
    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new AIProviderError('Prompt cannot be empty', 'INVALID_REQUEST', undefined, this.name);
    }

    // Validate size if provided
    if (request.size && !this.supportedSizes.includes(request.size)) {
      throw new AIProviderError(
        `Unsupported size: ${request.size}. Supported sizes: ${this.supportedSizes.join(', ')}`,
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    // Validate format if provided
    if (request.format && !this.supportedFormats.includes(request.format)) {
      throw new AIProviderError(
        `Unsupported format: ${request.format}. Supported formats: ${this.supportedFormats.join(', ')}`,
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }
  }

  /**
   * Build model-specific input parameters
   * @param request - Image generation request
   * @param model - Model identifier
   * @returns Model-specific input object
   */
  private buildModelInput(
    request: ImageGenRequest,
    model: ReplicateModel
  ): Record<string, unknown> {
    const input: Record<string, unknown> = {
      prompt: request.prompt,
    };

    // Map size to aspect ratio
    if (request.size) {
      input['aspect_ratio'] = this.sizeToAspectRatio(request.size);
    }

    // Add seed if provided
    if (request.seed !== undefined) {
      input['seed'] = request.seed;
    }

    // Model-specific parameters
    switch (model) {
      case 'flux-1.1-pro':
        return this.buildFluxInput(input, request);
      case 'ideogram-v3':
        return this.buildIdeogramInput(input, request);
      case 'recraft-v3':
        return this.buildRecraftInput(input, request);
      default:
        return input;
    }
  }

  /**
   * Build FLUX-specific input parameters
   * @param input - Base input object
   * @param request - Image generation request
   * @returns FLUX-specific input
   */
  private buildFluxInput(
    input: Record<string, unknown>,
    request: ImageGenRequest
  ): Record<string, unknown> {
    // FLUX Redux: image_prompt (reference image for FLUX Redux)
    if (request.sourceImage) {
      // Convert Buffer to base64 string if needed
      const imagePrompt =
        typeof request.sourceImage === 'string'
          ? request.sourceImage
          : request.sourceImage.toString('base64');
      input['image_prompt'] = imagePrompt;
    }

    // Custom dimensions (FLUX supports 256-1440px, multiples of 32)
    if (request.width && request.height) {
      // Validate dimensions
      if (request.width < 256 || request.width > 1440 || request.width % 32 !== 0) {
        throw new AIProviderError(
          `Invalid width: ${request.width}. Must be 256-1440px and multiple of 32`,
          'INVALID_REQUEST',
          undefined,
          this.name
        );
      }
      if (request.height < 256 || request.height > 1440 || request.height % 32 !== 0) {
        throw new AIProviderError(
          `Invalid height: ${request.height}. Must be 256-1440px and multiple of 32`,
          'INVALID_REQUEST',
          undefined,
          this.name
        );
      }
      input['width'] = request.width;
      input['height'] = request.height;
      // Remove aspect_ratio if custom dimensions are used
      delete input['aspect_ratio'];
    }

    // Output format
    if (request.format) {
      input['output_format'] = request.format;
    } else {
      input['output_format'] = this.config!.defaultFormat || 'webp';
    }

    // Output quality
    if (request.quality === 'hd') {
      input['output_quality'] = 95;
    } else {
      input['output_quality'] = 80;
    }

    // Safety tolerance (default: 2)
    input['safety_tolerance'] = 2;

    // Prompt upsampling (disabled by default)
    input['prompt_upsampling'] = false;

    return input;
  }

  /**
   * Build Ideogram-specific input parameters
   * @param input - Base input object
   * @param request - Image generation request
   * @returns Ideogram-specific input
   */
  private buildIdeogramInput(
    input: Record<string, unknown>,
    request: ImageGenRequest
  ): Record<string, unknown> {
    // Magic prompt (auto-enhancement) - configurable via config or default to Auto
    input['magic_prompt_option'] = 'Auto';

    // Style type
    if (request.style === 'vivid') {
      input['style_type'] = 'General';
    } else if (request.style === 'natural') {
      input['style_type'] = 'Realistic';
    } else {
      input['style_type'] = 'Auto';
    }

    // Resolution override (if custom dimensions specified)
    if (request.width && request.height) {
      input['resolution'] = `${request.width}x${request.height}`;
      // Remove aspect_ratio when resolution is specified
      delete input['aspect_ratio'];
    }

    // Negative prompt support
    if (request.negativePrompt) {
      input['negative_prompt'] = request.negativePrompt;
    }

    return input;
  }

  /**
   * Build Recraft-specific input parameters
   * @param input - Base input object
   * @param request - Image generation request
   * @returns Recraft-specific input
   */
  private buildRecraftInput(
    input: Record<string, unknown>,
    request: ImageGenRequest
  ): Record<string, unknown> {
    // Size (Recraft uses specific dimensions, not aspect ratio)
    if (request.width && request.height) {
      input['size'] = `${request.width}x${request.height}`;
      delete input['aspect_ratio'];
    } else if (request.size) {
      input['size'] = request.size;
      delete input['aspect_ratio'];
    } else {
      input['size'] = '1024x1024';
    }

    // Style - extended support for Recraft style variants
    if (request.style === 'vivid') {
      input['style'] = 'digital_illustration';
    } else if (request.style === 'natural') {
      input['style'] = 'realistic_image';
    } else {
      // Default to 'any' - provider will choose best style
      input['style'] = 'any';
    }

    return input;
  }

  /**
   * Map ImageSize to aspect ratio
   * @param size - Image size
   * @returns Aspect ratio string
   */
  private sizeToAspectRatio(size: ImageSize): string {
    const sizeMap: Record<ImageSize, string> = {
      '256x256': '1:1',
      '512x512': '1:1',
      '1024x1024': '1:1',
      '1024x1792': '9:16',
      '1792x1024': '16:9',
    };
    return sizeMap[size] || '1:1';
  }

  /**
   * Convert Replicate prediction to AsyncImageGenJob
   * @param prediction - Replicate prediction object
   * @returns AsyncImageGenJob
   */
  private convertPredictionToJob(prediction: ReplicatePrediction): AsyncImageGenJob {
    return {
      id: prediction.id,
      status: this.mapReplicateStatus(prediction.status),
      createdAt: new Date(prediction.created_at),
      startedAt: prediction.started_at ? new Date(prediction.started_at) : undefined,
      completedAt: prediction.completed_at ? new Date(prediction.completed_at) : undefined,
    };
  }

  /**
   * Convert Replicate prediction to AsyncImageGenStatus
   * @param prediction - Replicate prediction object
   * @returns AsyncImageGenStatus
   */
  private convertPredictionToStatus(prediction: ReplicatePrediction): AsyncImageGenStatus {
    const status: AsyncImageGenStatus = {
      jobId: prediction.id,
      status: this.mapReplicateStatus(prediction.status),
      createdAt: new Date(prediction.created_at),
      startedAt: prediction.started_at ? new Date(prediction.started_at) : undefined,
      completedAt: prediction.completed_at ? new Date(prediction.completed_at) : undefined,
    };

    // Add progress if available (Replicate doesn't provide this directly)
    // We can estimate based on status
    if (status.status === 'processing') {
      status.progress = 0.5; // Assume 50% when processing
    } else if (status.status === 'succeeded') {
      status.progress = 1.0;
    }

    // Add result if succeeded
    if (status.status === 'succeeded' && prediction.output) {
      status.result = this.convertOutputToResponse(prediction);
    }

    // Add error if failed
    if (status.status === 'failed' && prediction.error) {
      status.error =
        typeof prediction.error === 'string' ? prediction.error : JSON.stringify(prediction.error);
    }

    return status;
  }

  /**
   * Convert Replicate output to ImageGenResponse
   * @param prediction - Replicate prediction object
   * @returns ImageGenResponse
   */
  private convertOutputToResponse(prediction: ReplicatePrediction): ImageGenResponse {
    const model = this.config!.model || 'flux-1.1-pro';
    const size = '1024x1024' as ImageSize; // Default, should be extracted from metadata if available

    // Replicate output is typically a string URL or array of URLs
    let imageUrls: string[] = [];
    if (typeof prediction.output === 'string') {
      imageUrls = [prediction.output];
    } else if (Array.isArray(prediction.output)) {
      imageUrls = prediction.output;
    }

    const images = imageUrls.map((url) => ({
      url,
      format: (this.config!.defaultFormat as ImageFormat) || 'png',
      size,
    }));

    return {
      images,
      model,
    };
  }

  /**
   * Map Replicate status to AsyncImageGenJobStatus
   * @param status - Replicate status string
   * @returns AsyncImageGenJobStatus
   */
  private mapReplicateStatus(status: string): AsyncImageGenJobStatus {
    switch (status) {
      case 'starting':
        return 'starting';
      case 'processing':
        return 'processing';
      case 'succeeded':
        return 'succeeded';
      case 'failed':
        return 'failed';
      case 'canceled':
        return 'canceled';
      default:
        return 'processing'; // Default to processing for unknown states
    }
  }

  /**
   * Handle errors from Replicate API
   * @param error - Error object
   * @returns AIProviderError
   */
  private handleError(error: Error | AIProviderError): AIProviderError {
    if (error instanceof AIProviderError) {
      return error;
    }

    if (error instanceof Error) {
      // Check if it's a Replicate API error
      const message = error.message || 'Replicate API error';
      let errorCode = 'API_ERROR';

      // Try to extract more specific error codes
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

    return new AIProviderError('Unknown error occurred', 'API_ERROR', undefined, this.name);
  }
}
