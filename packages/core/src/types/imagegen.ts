/**
 * Image Generation Provider types
 * @packageDocumentation
 */

import type { AIProviderConfig } from './common.js';

/**
 * Interface for Image Generation providers
 */
export interface IImageGenProvider {
  /**
   * Provider name
   */
  readonly name: string;

  /**
   * Provider version
   */
  readonly version: string;

  /**
   * Supported image formats
   */
  readonly supportedFormats: readonly ImageFormat[];

  /**
   * Supported image sizes
   */
  readonly supportedSizes: readonly ImageSize[];

  /**
   * Configure the provider
   * @param config - Provider configuration
   */
  configure(config: ImageGenProviderConfig): void;

  /**
   * Generate image(s) from text prompt
   * @param request - Image generation request
   * @returns Generated image(s)
   */
  generateImage(request: ImageGenRequest): Promise<ImageGenResponse>;

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns True if configuration is valid
   */
  validateConfig(config: ImageGenProviderConfig): boolean;

  /**
   * Check provider health
   * @returns True if provider is healthy
   */
  healthCheck(): Promise<boolean>;

  /**
   * Edit existing image using mask (optional, not all providers support)
   * @param request - Image editing request
   * @returns Edited image(s)
   */
  editImage?(request: ImageEditRequest): Promise<ImageEditResponse>;
}

/**
 * Configuration for Image Generation providers
 */
export interface ImageGenProviderConfig extends AIProviderConfig {
  /**
   * Model identifier
   */
  model?: string;

  /**
   * Default image size
   */
  defaultSize?: ImageSize;

  /**
   * Default image quality
   */
  defaultQuality?: 'standard' | 'hd';

  /**
   * Default image format
   */
  defaultFormat?: ImageFormat;
}

/**
 * Image generation request
 */
export interface ImageGenRequest {
  /**
   * Text prompt describing the desired image
   */
  prompt: string;

  /**
   * Negative prompt (what to avoid in the image)
   */
  negativePrompt?: string;

  /**
   * Image size
   */
  size?: ImageSize;

  /**
   * Image format
   */
  format?: ImageFormat;

  /**
   * Image quality
   */
  quality?: 'standard' | 'hd';

  /**
   * Image style
   */
  style?: ImageStyle;

  /**
   * Number of images to generate
   */
  count?: number;

  /**
   * Random seed for reproducibility
   */
  seed?: number;

  /**
   * Source image for image-to-image generation (optional)
   *
   * When provided, the model will use this as a starting point and transform it
   * according to the prompt. This enables img2img workflows where an existing
   * image is modified rather than generated from scratch.
   *
   * **Supported by:**
   * - Stability AI (SD3 models: sd3-medium, sd3-large, sd3-large-turbo)
   * - Flux (coming soon)
   * - Midjourney (coming soon)
   *
   * **Format:** Can be either:
   * - `Buffer`: Raw image data
   * - `string`: Base64-encoded image data
   *
   * @example
   * ```typescript
   * // Text-to-image (normal generation)
   * const response1 = await provider.generateImage({
   *   prompt: "A beautiful sunset"
   * });
   *
   * // Image-to-image (transform existing image)
   * const response2 = await provider.generateImage({
   *   prompt: "Transform this into a watercolor painting",
   *   sourceImage: Buffer.from(imageData),
   *   strength: 0.7 // 70% transformation
   * });
   * ```
   */
  sourceImage?: Buffer | string;

  /**
   * Custom image width in pixels (provider-specific)
   *
   * When specified, overrides the width component of the `size` parameter.
   * Must be used together with `height` for custom dimensions.
   *
   * **Provider support:**
   * - FLUX 1.1 Pro: 256-1440px (must be multiple of 32)
   * - Other providers: Check provider capabilities
   *
   * **Note:** Most providers use predefined `size` instead.
   *
   * @example
   * ```typescript
   * // Custom dimensions for FLUX
   * width: 1024,
   * height: 768
   * ```
   */
  width?: number;

  /**
   * Custom image height in pixels (provider-specific)
   *
   * When specified, overrides the height component of the `size` parameter.
   * Must be used together with `width` for custom dimensions.
   *
   * **Provider support:**
   * - FLUX 1.1 Pro: 256-1440px (must be multiple of 32)
   * - Other providers: Check provider capabilities
   *
   * **Note:** Most providers use predefined `size` instead.
   *
   * @example
   * ```typescript
   * // Custom dimensions for FLUX
   * width: 1024,
   * height: 768
   * ```
   */
  height?: number;

  /**
   * Transformation strength for image-to-image generation (0.0-1.0)
   *
   * Controls how much the source image is transformed to match the prompt:
   * - **0.0**: Keep source image almost unchanged (minimal transformation)
   * - **0.5**: Balanced transformation (default, recommended)
   * - **1.0**: Complete transformation to match prompt (may lose original structure)
   *
   * **Only applies when `sourceImage` is provided.**
   *
   * Lower values preserve more of the original image structure, while higher
   * values give the model more creative freedom to interpret the prompt.
   *
   * @default 0.5
   *
   * @example
   * ```typescript
   * // Subtle changes (preserve original)
   * strength: 0.3
   *
   * // Moderate changes (balanced)
   * strength: 0.5
   *
   * // Heavy changes (creative reinterpretation)
   * strength: 0.8
   * ```
   */
  strength?: number;
}

/**
 * Image generation response
 */
export interface ImageGenResponse {
  /**
   * Generated images
   */
  images: Array<{
    /**
     * Image URL (if hosted)
     */
    url?: string;

    /**
     * Base64-encoded image data
     */
    data?: string;

    /**
     * Image format
     */
    format: ImageFormat;

    /**
     * Image size
     */
    size: ImageSize;

    /**
     * Random seed used (if applicable)
     */
    seed?: number;
  }>;

  /**
   * Model used for generation
   */
  model: string;

  /**
   * Revised/enhanced prompt (if provider modified it)
   */
  revisedPrompt?: string;
}

/**
 * Supported image formats
 */
export type ImageFormat = 'png' | 'jpeg' | 'webp';

/**
 * Supported image sizes
 */
export type ImageSize = '256x256' | '512x512' | '1024x1024' | '1024x1792' | '1792x1024';

/**
 * Image style
 */
export type ImageStyle = 'natural' | 'vivid';

/**
 * Image editing request (for inpainting/outpainting)
 */
export interface ImageEditRequest {
  /**
   * Original image to edit (Buffer or base64-encoded string)
   */
  image: Buffer | string;

  /**
   * Mask image defining areas to regenerate (Buffer or base64-encoded string)
   * Transparent areas (alpha channel) will be regenerated
   */
  mask?: Buffer | string;

  /**
   * Text prompt describing desired changes
   */
  prompt: string;

  /**
   * Image size for output
   */
  size?: ImageSize;

  /**
   * Number of images to generate
   */
  count?: number;
}

/**
 * Image editing response
 */
export interface ImageEditResponse {
  /**
   * Edited images
   */
  images: Array<{
    /**
     * Image URL (if hosted)
     */
    url?: string;

    /**
     * Base64-encoded image data
     */
    data?: string;

    /**
     * Image format
     */
    format: ImageFormat;

    /**
     * Image size
     */
    size: ImageSize;
  }>;

  /**
   * Model used for editing
   */
  model: string;
}

/**
 * Async image generation job status
 */
export type AsyncImageGenJobStatus =
  | 'starting'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'canceled';

/**
 * Async image generation job
 * Represents an asynchronous image generation task
 */
export interface AsyncImageGenJob {
  /**
   * Unique job identifier
   */
  id: string;

  /**
   * Current job status
   */
  status: AsyncImageGenJobStatus;

  /**
   * Job creation timestamp
   */
  createdAt: Date;

  /**
   * Job start timestamp (when processing began)
   */
  startedAt?: Date;

  /**
   * Job completion timestamp
   */
  completedAt?: Date;

  /**
   * Estimated time remaining in seconds (if available)
   */
  estimatedTimeRemaining?: number;

  /**
   * Progress percentage (0.0 - 1.0)
   */
  progress?: number;

  /**
   * Webhook URL for job completion notifications
   */
  webhookUrl?: string;
}

/**
 * Async image generation status
 * Full status information including result or error
 */
export interface AsyncImageGenStatus {
  /**
   * Job identifier
   */
  jobId: string;

  /**
   * Current job status
   */
  status: AsyncImageGenJobStatus;

  /**
   * Job creation timestamp
   */
  createdAt: Date;

  /**
   * Job start timestamp
   */
  startedAt?: Date;

  /**
   * Job completion timestamp
   */
  completedAt?: Date;

  /**
   * Progress percentage (0.0 - 1.0)
   */
  progress?: number;

  /**
   * Estimated time remaining in seconds
   */
  estimatedTimeRemaining?: number;

  /**
   * Generation result (only available when status is 'succeeded')
   */
  result?: ImageGenResponse;

  /**
   * Error message (only available when status is 'failed')
   */
  error?: string;
}

/**
 * Options for waiting for job completion
 */
export interface WaitOptions {
  /**
   * Maximum time to wait in milliseconds
   * @default 300000 (5 minutes)
   */
  maxWaitTime?: number;

  /**
   * Polling interval in milliseconds
   * @default 2000 (2 seconds)
   */
  pollInterval?: number;

  /**
   * Callback function called on each status update
   */
  onProgress?: (status: AsyncImageGenStatus) => void;
}

/**
 * Interface for Async Image Generation providers
 *
 * This interface is designed for image generation APIs that operate asynchronously,
 * where image generation is submitted as a job and results are retrieved by polling.
 *
 * **Use cases:**
 * - APIs that use a job queue system (e.g., Replicate, Runway)
 * - Long-running image generation tasks
 * - Batch image generation
 *
 * **Example providers:**
 * - Replicate (FLUX, Ideogram, Recraft)
 * - Runway Gen-4
 * - Midjourney (unofficial APIs)
 *
 * **Typical workflow:**
 * ```typescript
 * // 1. Start generation
 * const job = await provider.startGeneration({ prompt: "A sunset" });
 *
 * // 2. Poll status (optional)
 * const status = await provider.getJobStatus(job.id);
 *
 * // 3. Wait for completion (handles polling automatically)
 * const result = await provider.waitForCompletion(job.id, {
 *   maxWaitTime: 300000,
 *   pollInterval: 2000,
 *   onProgress: (status) => console.log(`Progress: ${status.progress}`)
 * });
 * ```
 */
export interface IAsyncImageGenProvider {
  /**
   * Provider name
   */
  readonly name: string;

  /**
   * Provider version
   */
  readonly version: string;

  /**
   * Supported image formats
   */
  readonly supportedFormats: readonly ImageFormat[];

  /**
   * Supported image sizes
   */
  readonly supportedSizes: readonly ImageSize[];

  /**
   * Configure the provider
   * @param config - Provider configuration
   */
  configure(config: ImageGenProviderConfig): Promise<void>;

  /**
   * Start asynchronous image generation
   *
   * Submits an image generation request and returns a job object immediately.
   * The actual generation happens asynchronously. Use `getJobStatus()` to check
   * progress or `waitForCompletion()` to wait for the result.
   *
   * @param request - Image generation request
   * @returns Job information including job ID
   * @throws AIProviderError if request is invalid or submission fails
   *
   * @example
   * ```typescript
   * const job = await provider.startGeneration({
   *   prompt: "A beautiful mountain landscape",
   *   size: "1024x1024"
   * });
   * console.log(`Job started: ${job.id}`);
   * ```
   */
  startGeneration(request: ImageGenRequest): Promise<AsyncImageGenJob>;

  /**
   * Get current status of an async generation job
   *
   * Retrieves the current status, progress, and result (if completed) of a job.
   *
   * @param jobId - Unique job identifier
   * @returns Current job status
   * @throws AIProviderError if job not found or API error
   *
   * @example
   * ```typescript
   * const status = await provider.getJobStatus(job.id);
   * console.log(`Status: ${status.status}, Progress: ${status.progress}`);
   *
   * if (status.status === 'succeeded') {
   *   console.log('Images:', status.result?.images);
   * }
   * ```
   */
  getJobStatus(jobId: string): Promise<AsyncImageGenStatus>;

  /**
   * Wait for job completion with automatic polling
   *
   * Polls the job status at regular intervals until it completes (succeeded, failed, or canceled).
   * This is a convenience method that handles the polling logic automatically.
   *
   * @param jobId - Unique job identifier
   * @param options - Wait options (max wait time, poll interval, progress callback)
   * @returns Final generation result
   * @throws AIProviderError if job fails, is canceled, or times out
   *
   * @example
   * ```typescript
   * const result = await provider.waitForCompletion(job.id, {
   *   maxWaitTime: 300000, // 5 minutes
   *   pollInterval: 2000,  // Check every 2 seconds
   *   onProgress: (status) => {
   *     console.log(`Progress: ${(status.progress || 0) * 100}%`);
   *   }
   * });
   * ```
   */
  waitForCompletion(jobId: string, options?: WaitOptions): Promise<ImageGenResponse>;

  /**
   * Cancel a running job
   *
   * Attempts to cancel an in-progress generation job. If the job is already
   * completed or failed, this operation may have no effect.
   *
   * @param jobId - Unique job identifier
   * @throws AIProviderError if cancellation fails
   *
   * @example
   * ```typescript
   * await provider.cancelJob(job.id);
   * console.log('Job canceled');
   * ```
   */
  cancelJob(jobId: string): Promise<void>;

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns True if configuration is valid
   */
  validateConfig(config: ImageGenProviderConfig): boolean;

  /**
   * Check provider health
   * @returns True if provider is healthy
   */
  healthCheck(): Promise<boolean>;

  /**
   * Start asynchronous image editing (optional, not all providers support)
   *
   * Similar to `startGeneration()` but for image editing tasks like inpainting.
   *
   * @param request - Image editing request
   * @returns Job information including job ID
   * @throws AIProviderError if editing not supported or request invalid
   */
  startEdit?(request: ImageEditRequest): Promise<AsyncImageGenJob>;
}
