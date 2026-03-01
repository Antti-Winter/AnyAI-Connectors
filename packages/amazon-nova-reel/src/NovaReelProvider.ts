/**
 * @file NovaReelProvider.ts
 * @description Amazon Nova Reel Video Generation Provider implementation
 * Supports up to 2-minute multi-shot videos with consistent style
 */

import {
  BedrockRuntimeClient,
  StartAsyncInvokeCommand,
  GetAsyncInvokeCommand,
} from '@aws-sdk/client-bedrock-runtime';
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
 * AWS credentials configuration
 */
export interface AWSCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
}

/**
 * Configuration for Amazon Nova Reel provider
 */
export interface NovaReelProviderConfig extends VideoGenProviderConfig {
  /**
   * AWS region (e.g., "us-east-1")
   */
  region: string;

  /**
   * AWS credentials (accessKeyId, secretAccessKey, optional sessionToken)
   * Required for authentication
   */
  credentials: AWSCredentials;

  /**
   * S3 bucket URI for output videos (e.g., "s3://my-bucket/videos")
   * Required for async video generation
   */
  s3OutputUri: string;

  /**
   * Request timeout in milliseconds
   * @default 600000 (10 minutes)
   */
  timeout?: number;
}

/**
 * Amazon Nova Reel Video Generation Provider
 * Implements IVideoGenProvider for AWS Bedrock Nova Reel API
 *
 * Amazon Nova Reel supports:
 * - Text-to-video generation
 * - Text+image-to-video generation
 * - Up to 2-minute multi-shot videos
 * - 1280x720 @ 24fps
 * - Style consistency across shots
 * - Invisible watermarks
 *
 * Region: us-east-1 (US East N. Virginia)
 * Model: amazon.nova-reel-v1:1
 * Generation time: ~90s for 6s video, ~14-17 minutes for 2min video
 */
export class NovaReelProvider implements IVideoGenProvider {
  public readonly name = 'Amazon Nova Reel';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly VideoFormat[] = ['mp4'] as const;
  public readonly supportedResolutions: readonly VideoResolution[] = ['720p'] as const;

  private client: BedrockRuntimeClient | null = null;
  private config: NovaReelProviderConfig | null = null;
  private readonly modelId = 'amazon.nova-reel-v1:1';

  /**
   * Configure the Nova Reel provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: VideoGenProviderConfig): void {
    const novaReelConfig = config as NovaReelProviderConfig;

    if (!this.validateConfig(novaReelConfig)) {
      throw new AIProviderError(
        'Invalid configuration for Amazon Nova Reel provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...novaReelConfig };

    const clientConfig: {
      region: string;
      credentials: AWSCredentials;
      requestHandler?: { requestTimeout: number };
    } = {
      region: novaReelConfig.region,
      credentials: novaReelConfig.credentials,
    };

    if (novaReelConfig.timeout) {
      clientConfig.requestHandler = { requestTimeout: novaReelConfig.timeout };
    }

    this.client = new BedrockRuntimeClient(clientConfig);
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: VideoGenProviderConfig): boolean {
    const novaReelConfig = config as NovaReelProviderConfig;

    if (!novaReelConfig.region || novaReelConfig.region.length === 0) {
      return false;
    }

    if (!novaReelConfig.credentials) {
      return false;
    }

    const { accessKeyId, secretAccessKey } = novaReelConfig.credentials;
    if (
      !accessKeyId ||
      accessKeyId.length === 0 ||
      !secretAccessKey ||
      secretAccessKey.length === 0
    ) {
      return false;
    }

    if (!novaReelConfig.s3OutputUri || novaReelConfig.s3OutputUri.length === 0) {
      return false;
    }

    return true;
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
      const modelInput = this.buildModelInput(request);

      const command = new StartAsyncInvokeCommand({
        modelId: this.modelId,
        modelInput: JSON.stringify(modelInput),
        outputDataConfig: {
          s3OutputDataConfig: {
            s3Uri: this.config!.s3OutputUri,
          },
        },
      });

      const response = await this.client!.send(command);

      if (!response.invocationArn) {
        throw new AIProviderError(
          'No invocation ARN returned from API',
          'EMPTY_RESPONSE',
          undefined,
          this.name
        );
      }

      return {
        jobId: response.invocationArn,
        status: 'pending',
        model: this.modelId,
        format: 'mp4',
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Get current status of a video generation job
   * @param jobId - Unique job identifier (invocationArn)
   * @returns Current job status
   * @throws AIProviderError if job not found or API error
   */
  public async getJobStatus(jobId: string): Promise<VideoJobStatus> {
    this.ensureConfigured();

    if (!jobId || jobId.trim().length === 0) {
      throw new AIProviderError('Job ID cannot be empty', 'INVALID_REQUEST', undefined, this.name);
    }

    try {
      const command = new GetAsyncInvokeCommand({
        invocationArn: jobId,
      });

      const response = await this.client!.send(command);

      const status: VideoJobStatus = {
        jobId,
        status: this.mapBedrockStatus(response.status || 'InProgress'),
      };

      // Add video URL if completed and output location available
      if (status.status === 'completed' && response.outputDataConfig?.s3OutputDataConfig?.s3Uri) {
        status.videoUrl = response.outputDataConfig.s3OutputDataConfig.s3Uri;
      }

      // Add error if failed
      if (status.status === 'failed' && response.failureMessage) {
        status.error = response.failureMessage;
      }

      return status;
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
    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new AIProviderError('Prompt cannot be empty', 'INVALID_REQUEST', undefined, this.name);
    }

    if (request.resolution && !this.supportedResolutions.includes(request.resolution)) {
      throw new AIProviderError(
        `Unsupported resolution: ${request.resolution}. Supported: ${this.supportedResolutions.join(', ')}`,
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    if (request.duration !== undefined) {
      if (request.duration < 1 || request.duration > 120) {
        throw new AIProviderError(
          'Duration must be between 1 and 120 seconds',
          'INVALID_REQUEST',
          undefined,
          this.name
        );
      }
    }
  }

  /**
   * Build model input for StartAsyncInvoke
   * @param request - Video generation request
   * @returns Model input document
   */
  private buildModelInput(request: VideoGenRequest): Record<string, unknown> {
    const textToVideoParams: Record<string, unknown> = {
      text: request.prompt,
    };

    if (request.sourceImage) {
      textToVideoParams['images'] = [request.sourceImage];
    }

    const videoGenerationConfig: Record<string, unknown> = {
      durationSeconds: request.duration || 6,
      fps: request.fps || 24,
      dimension: request.resolution === '720p' ? '1280x720' : '1280x720',
    };

    if (request.seed !== undefined) {
      videoGenerationConfig['seed'] = request.seed;
    }

    return {
      taskType: 'TEXT_VIDEO',
      textToVideoParams,
      videoGenerationConfig,
    };
  }

  /**
   * Map Bedrock async status to VideoJobStatus
   * @param status - Bedrock status string
   * @returns Normalized status
   */
  private mapBedrockStatus(status: string): 'pending' | 'processing' | 'completed' | 'failed' {
    switch (status) {
      case 'InProgress':
        return 'processing';
      case 'Completed':
        return 'completed';
      case 'Failed':
        return 'failed';
      default:
        return 'pending';
    }
  }

  /**
   * Handle errors and convert to AIProviderError
   * @param error - Error object
   * @returns AIProviderError
   */
  private handleError(error: Error | AIProviderError): AIProviderError {
    if (error instanceof AIProviderError) {
      return error;
    }

    if (error instanceof Error) {
      return new AIProviderError(error.message, 'API_ERROR', undefined, this.name);
    }

    return new AIProviderError('Unknown error occurred', 'UNKNOWN_ERROR', undefined, this.name);
  }
}
