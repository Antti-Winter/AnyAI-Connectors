/**
 * @file ReplicateVideoProvider.ts
 * @description Replicate Video Generation Provider implementation
 * Supports Hailuo 2, Veo 2, Kling 2.5 Turbo Pro, and Wan 2.1 models
 */

import Replicate from 'replicate';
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
 * Supported Replicate video models
 */
export type ReplicateVideoModel = 'hailuo-02' | 'veo-2' | 'kling-v2.5-turbo-pro' | 'wan-2.1-t2v';

/**
 * Model identifiers for Replicate API
 */
const MODEL_IDENTIFIERS: Record<ReplicateVideoModel, string> = {
  'hailuo-02': 'minimax/hailuo-02',
  'veo-2': 'google/veo-2',
  'kling-v2.5-turbo-pro': 'kwaivgi/kling-v2.5-turbo-pro',
  'wan-2.1-t2v': 'wavespeedai/wan-2.1-t2v-720p',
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
  error?: string | Error;
  logs?: string;
}

/**
 * Configuration for Replicate Video provider
 */
export interface ReplicateVideoProviderConfig extends VideoGenProviderConfig {
  /**
   * Replicate API token (required)
   */
  apiKey: string;

  /**
   * Model to use for video generation
   * @default 'hailuo-02'
   */
  model?: ReplicateVideoModel;

  /**
   * Request timeout in milliseconds
   * @default 600000 (10 minutes)
   */
  timeout?: number;
}

/**
 * Replicate Video Generation Provider
 * Implements IVideoGenProvider for Replicate's async prediction API
 *
 * Supports:
 * - Hailuo 2: Text/image-to-video (6-10s, 768p/1080p)
 * - Veo 2: Text-to-video with advanced physics simulation
 * - Kling 2.5 Turbo Pro: Pro-level text/image-to-video with cinematic depth
 * - Wan 2.1: Text-to-video 720p with accelerated inference
 */
export class ReplicateVideoProvider implements IVideoGenProvider {
  public readonly name = 'Replicate Video';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly VideoFormat[] = ['mp4'] as const;
  public readonly supportedResolutions: readonly VideoResolution[] = [
    '480p',
    '720p',
    '1080p',
  ] as const;

  private client: Replicate | null = null;
  private config: ReplicateVideoProviderConfig | null = null;

  /**
   * Configure the Replicate Video provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: VideoGenProviderConfig): void {
    const replicateConfig = config as ReplicateVideoProviderConfig;

    if (!this.validateConfig(replicateConfig)) {
      throw new AIProviderError(
        'Invalid configuration for Replicate Video provider. API key is required.',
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
  public validateConfig(config: VideoGenProviderConfig): boolean {
    const replicateConfig = config as ReplicateVideoProviderConfig;
    return typeof replicateConfig.apiKey === 'string' && replicateConfig.apiKey.length > 0;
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
      const model = this.config!.model || 'hailuo-02';
      const modelIdentifier = MODEL_IDENTIFIERS[model];
      const input = this.buildModelInput(request, model);

      // Create prediction using Replicate API
      const prediction = (await this.client!.predictions.create({
        model: modelIdentifier,
        input,
      })) as ReplicatePrediction;

      return this.convertPredictionToResponse(prediction, model);
    } catch (error) {
      throw this.handleError(error as Error);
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
      const prediction = (await this.client!.predictions.get(jobId)) as ReplicatePrediction;
      return this.convertPredictionToStatus(prediction);
    } catch (error) {
      throw this.handleError(error as Error);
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

    // Validate duration for specific models
    const model = this.config!.model || 'hailuo-02';
    if (request.duration !== undefined) {
      if (model === 'hailuo-02' && (request.duration < 1 || request.duration > 10)) {
        throw new AIProviderError(
          'Duration must be between 1 and 10 seconds for Hailuo 2',
          'INVALID_REQUEST',
          undefined,
          this.name
        );
      }
    }
  }

  /**
   * Build model-specific input parameters
   * @param request - Video generation request
   * @param model - Model identifier
   * @returns Model-specific input object
   */
  private buildModelInput(
    request: VideoGenRequest,
    model: ReplicateVideoModel
  ): Record<string, unknown> {
    const input: Record<string, unknown> = {
      prompt: request.prompt,
    };

    // Add seed if provided
    if (request.seed !== undefined) {
      input['seed'] = request.seed;
    }

    // Model-specific parameters
    switch (model) {
      case 'hailuo-02':
        return this.buildHailuoInput(input, request);
      case 'veo-2':
        return this.buildVeoInput(input, request);
      case 'kling-v2.5-turbo-pro':
        return this.buildKlingInput(input, request);
      case 'wan-2.1-t2v':
        return this.buildWanInput(input, request);
      default:
        return input;
    }
  }

  /**
   * Build Hailuo 2 specific input parameters
   * @param input - Base input object
   * @param request - Video generation request
   * @returns Hailuo-specific input
   */
  private buildHailuoInput(
    input: Record<string, unknown>,
    request: VideoGenRequest
  ): Record<string, unknown> {
    // Duration (6s or 10s)
    if (request.duration) {
      input['duration'] = request.duration <= 6 ? 6 : 10;
    } else {
      input['duration'] = 6;
    }

    // Quality (standard = 768p, pro = 1080p)
    if (request.resolution === '1080p') {
      input['quality'] = 'pro';
    } else {
      input['quality'] = 'standard';
    }

    // Image-to-video support
    if (request.sourceImage) {
      input['image'] = request.sourceImage;
    }

    return input;
  }

  /**
   * Build Veo 2 specific input parameters
   * @param input - Base input object
   * @param request - Video generation request
   * @returns Veo-specific input
   */
  private buildVeoInput(
    input: Record<string, unknown>,
    request: VideoGenRequest
  ): Record<string, unknown> {
    // Veo 2 supports text-to-video primarily
    // Duration and other parameters handled by model defaults

    // Negative prompt support
    if (request.negativePrompt) {
      input['negative_prompt'] = request.negativePrompt;
    }

    return input;
  }

  /**
   * Build Kling 2.5 Turbo Pro specific input parameters
   * @param input - Base input object
   * @param request - Video generation request
   * @returns Kling-specific input
   */
  private buildKlingInput(
    input: Record<string, unknown>,
    request: VideoGenRequest
  ): Record<string, unknown> {
    // Duration support
    if (request.duration) {
      input['duration'] = request.duration;
    }

    // Image-to-video support
    if (request.sourceImage) {
      input['image'] = request.sourceImage;
    }

    // Resolution/quality
    if (request.resolution) {
      input['resolution'] = request.resolution;
    }

    return input;
  }

  /**
   * Build Wan 2.1 specific input parameters
   * @param input - Base input object
   * @param request - Video generation request
   * @returns Wan-specific input
   */
  private buildWanInput(
    input: Record<string, unknown>,
    request: VideoGenRequest
  ): Record<string, unknown> {
    // Wan 2.1 is 720p text-to-video
    // Duration and other parameters handled by model

    if (request.duration) {
      input['duration'] = request.duration;
    }

    return input;
  }

  /**
   * Convert Replicate prediction to VideoGenResponse
   * @param prediction - Replicate prediction object
   * @param model - Model identifier
   * @returns VideoGenResponse
   */
  private convertPredictionToResponse(
    prediction: ReplicatePrediction,
    model: ReplicateVideoModel
  ): VideoGenResponse {
    return {
      jobId: prediction.id,
      status: this.mapReplicateStatus(prediction.status),
      model,
      format: 'mp4',
    };
  }

  /**
   * Convert Replicate prediction to VideoJobStatus
   * @param prediction - Replicate prediction object
   * @returns VideoJobStatus
   */
  private convertPredictionToStatus(prediction: ReplicatePrediction): VideoJobStatus {
    const status: VideoJobStatus = {
      jobId: prediction.id,
      status: this.mapReplicateStatus(prediction.status),
    };

    // Add video URL if completed
    if (status.status === 'completed' && prediction.output) {
      if (typeof prediction.output === 'string') {
        status.videoUrl = prediction.output;
      } else if (Array.isArray(prediction.output) && prediction.output.length > 0) {
        status.videoUrl = prediction.output[0];
      }
    }

    // Add error if failed
    if (status.status === 'failed' && prediction.error) {
      status.error =
        typeof prediction.error === 'string' ? prediction.error : JSON.stringify(prediction.error);
    }

    // Estimate progress based on status
    if (status.status === 'processing') {
      status.progress = 0.5; // Assume 50% when processing
    } else if (status.status === 'completed') {
      status.progress = 1.0;
    }

    return status;
  }

  /**
   * Map Replicate status to VideoJobStatus
   * @param status - Replicate status string
   * @returns Normalized status
   * @public For testing purposes
   */
  public mapReplicateStatus(status: string): 'pending' | 'processing' | 'completed' | 'failed' {
    switch (status) {
      case 'starting':
        return 'pending';
      case 'processing':
        return 'processing';
      case 'succeeded':
        return 'completed';
      case 'failed':
        return 'failed';
      case 'canceled':
        return 'failed';
      default:
        return 'processing';
    }
  }

  /**
   * Parse error code from error message
   * @param message - Error message
   * @returns Error code
   * @public For testing purposes
   */
  public parseErrorCode(message: string): string {
    const lowerMessage = message.toLowerCase();

    if (lowerMessage.includes('not found')) {
      return 'NOT_FOUND';
    } else if (lowerMessage.includes('unauthorized') || lowerMessage.includes('authentication')) {
      return 'AUTHENTICATION_ERROR';
    } else if (lowerMessage.includes('rate limit')) {
      return 'RATE_LIMIT';
    } else if (lowerMessage.includes('timeout') || lowerMessage.includes('timed out')) {
      return 'TIMEOUT';
    }
    return 'API_ERROR';
  }

  /**
   * Handle errors from Replicate API
   * @param error - Error object
   * @returns AIProviderError
   */
  private handleError(error: Error): Error {
    const message = error.message || 'Replicate API error';
    const errorCode = this.parseErrorCode(message);
    return new AIProviderError(message, errorCode, undefined, this.name);
  }
}
