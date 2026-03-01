import OpenAI from 'openai';
import type {
  IImageGenProvider,
  ImageGenProviderConfig,
  ImageGenRequest,
  ImageGenResponse,
  ImageFormat,
  ImageSize,
  ImageEditRequest,
  ImageEditResponse,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Configuration specifically for DALL-E provider
 */
export interface DallEProviderConfig extends ImageGenProviderConfig {
  apiKey: string;
  model?: 'dall-e-3' | 'dall-e-2' | 'gpt-image-1';
  baseURL?: string;
  timeout?: number;
}

/**
 * OpenAI DALL-E 3 and GPT-Image-1 Image Generation Provider
 * Implements IImageGenProvider for OpenAI's image generation API
 *
 * Supports:
 * - DALL-E 3: High-quality image generation with HD quality, vivid/natural styles
 * - GPT-Image-1: Advanced text rendering and inpainting capabilities
 * - Standard sizes: 1024x1024, 1024x1792, 1792x1024
 */
export class DallEProvider implements IImageGenProvider {
  public readonly name = 'DALL-E';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly ImageFormat[] = ['png'] as const;
  public readonly supportedSizes: readonly ImageSize[] = [
    '1024x1024',
    '1024x1792',
    '1792x1024',
  ] as const;

  private client: OpenAI | null = null;
  private config: DallEProviderConfig | null = null;

  /**
   * Configure the DALL-E provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: DallEProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for DALL-E provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...config };
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseURL,
      timeout: config.timeout,
    });
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: ImageGenProviderConfig): boolean {
    const dallEConfig = config as DallEProviderConfig;
    return typeof dallEConfig.apiKey === 'string' && dallEConfig.apiKey.length > 0;
  }

  /**
   * Generate image(s) from text prompt
   * @param request - Image generation request
   * @returns Generated image(s)
   * @throws AIProviderError on API errors or validation errors
   */
  public async generateImage(request: ImageGenRequest): Promise<ImageGenResponse> {
    this.ensureConfigured();

    // Validate request
    this.validateRequest(request);

    try {
      const model = this.config!.model || 'dall-e-3';
      const size = request.size || this.config!.defaultSize || '1024x1024';
      const quality = request.quality || this.config!.defaultQuality || 'standard';

      // Build request parameters
      const params: OpenAI.ImageGenerateParams = {
        model,
        prompt: request.prompt,
        size: size as '1024x1024' | '1024x1792' | '1792x1024',
        quality,
        n: 1, // DALL-E 3 only supports n=1
        response_format: 'url', // Return URLs instead of base64
      };

      // Add style for DALL-E 3
      if (model === 'dall-e-3' && request.style) {
        params.style = request.style;
      }

      // Generate image
      const response = await this.client!.images.generate(params);

      // Convert response
      return this.convertResponse(response, model, size);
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

    try {
      // Simple health check: try to list models (lightweight operation)
      // Note: OpenAI doesn't have a dedicated health endpoint for images
      // We just verify the client is configured
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Edit/inpaint an image using GPT-Image-1
   * @param request - Image editing request
   * @returns Edited image(s)
   * @throws AIProviderError if model doesn't support editing or on API errors
   */
  public async editImage(request: ImageEditRequest): Promise<ImageEditResponse> {
    this.ensureConfigured();

    const model = this.config!.model || 'gpt-image-1';

    // Only gpt-image-1 supports image editing
    if (model !== 'gpt-image-1') {
      throw new AIProviderError(
        `Image editing is only supported with gpt-image-1 model. Current model: ${model}`,
        'NOT_SUPPORTED',
        undefined,
        this.name
      );
    }

    // Validate request
    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new AIProviderError('Prompt cannot be empty', 'INVALID_REQUEST', undefined, this.name);
    }

    if (!request.image) {
      throw new AIProviderError(
        'Image is required for editing',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    try {
      const requestedSize = request.size || this.config!.defaultSize || '1024x1024';

      // Image editing only supports specific sizes (256x256, 512x512, 1024x1024, etc.)
      // Map DALL-E 3 sizes to compatible editing sizes
      let editSize: '256x256' | '512x512' | '1024x1024' = '1024x1024';
      if (requestedSize === '256x256' || requestedSize === '512x512') {
        editSize = requestedSize;
      }

      // Convert image and mask to File objects if they're buffers
      const imageFile = this.bufferToFile(request.image, 'image.png');
      const maskFile = request.mask ? this.bufferToFile(request.mask, 'mask.png') : undefined;

      // Build request parameters
      const params: OpenAI.ImageEditParams = {
        model,
        image: imageFile,
        prompt: request.prompt,
        size: editSize,
        n: request.count || 1,
        response_format: 'url',
      };

      // Add mask if provided
      if (maskFile) {
        params.mask = maskFile;
      }

      // Edit image
      const response = await this.client!.images.edit(params);

      // Convert response
      if (!response.data || response.data.length === 0) {
        throw new AIProviderError(
          'No images returned from API',
          'EMPTY_RESPONSE',
          undefined,
          this.name
        );
      }

      const images = response.data.map((item) => ({
        url: item.url,
        format: 'png' as ImageFormat,
        size: editSize as ImageSize,
      }));

      return {
        images,
        model,
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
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

    // Validate prompt length (DALL-E 3 supports up to 4000 characters)
    if (request.prompt.length > 4000) {
      throw new AIProviderError(
        'Prompt exceeds maximum length of 4000 characters',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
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

    // Validate quality if provided
    if (request.quality && !['standard', 'hd'].includes(request.quality)) {
      throw new AIProviderError(
        `Invalid quality: ${request.quality}. Must be 'standard' or 'hd'`,
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    // Validate style if provided
    if (request.style && !['natural', 'vivid'].includes(request.style)) {
      throw new AIProviderError(
        `Invalid style: ${request.style}. Must be 'natural' or 'vivid'`,
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    // DALL-E 3 only supports generating 1 image at a time
    // DALL-E 2 and GPT-Image-1 support up to 10 images
    const model = this.config!.model || 'dall-e-3';
    if (model === 'dall-e-3' && request.count && request.count > 1) {
      throw new AIProviderError(
        'DALL-E 3 only supports generating 1 image at a time (count=1)',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }
  }

  /**
   * Convert OpenAI response to ImageGenResponse
   * @param response - OpenAI response
   * @param model - Model used
   * @param size - Image size
   * @returns Converted response
   */
  private convertResponse(
    response: OpenAI.ImagesResponse,
    model: string,
    size: ImageSize
  ): ImageGenResponse {
    if (!response.data || response.data.length === 0) {
      throw new AIProviderError(
        'No images returned from API',
        'EMPTY_RESPONSE',
        undefined,
        this.name
      );
    }

    const images = response.data.map((item) => ({
      url: item.url,
      format: 'png' as ImageFormat,
      size,
    }));

    return {
      images,
      model,
      revisedPrompt: response.data[0]?.revised_prompt,
    };
  }

  /**
   * Convert Buffer or base64 string to File object for OpenAI API
   * @param data - Buffer or base64 string
   * @param filename - Filename for the file
   * @returns File object
   */
  private bufferToFile(data: Buffer | string, filename: string): File {
    let buffer: Buffer;

    if (typeof data === 'string') {
      // Assume base64 string
      buffer = Buffer.from(data, 'base64');
    } else {
      buffer = data;
    }

    // Create File object from buffer
    const blob = new Blob([buffer], { type: 'image/png' });
    return new File([blob], filename, { type: 'image/png' });
  }

  /**
   * Handle errors from OpenAI API
   * @param error - Error object
   * @returns AIProviderError
   */
  private handleError(error: Error | AIProviderError): AIProviderError {
    if (error instanceof AIProviderError) {
      return error;
    }
    if (error instanceof OpenAI.APIError) {
      return new AIProviderError(
        error.message || 'OpenAI API error',
        error.code || 'API_ERROR',
        error.status,
        this.name
      );
    }
    return new AIProviderError(error.message, 'API_ERROR', undefined, this.name);
  }
}
