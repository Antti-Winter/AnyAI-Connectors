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
 * Available style presets for Stability AI
 */
export type StylePreset =
  | '3d-model'
  | 'analog-film'
  | 'anime'
  | 'cinematic'
  | 'comic-book'
  | 'digital-art'
  | 'enhance'
  | 'fantasy-art'
  | 'isometric'
  | 'line-art'
  | 'low-poly'
  | 'modeling-compound'
  | 'neon-punk'
  | 'origami'
  | 'photographic'
  | 'pixel-art'
  | 'tile-texture';

/**
 * Stability AI provider configuration
 */
export interface StabilityAIProviderConfig extends ImageGenProviderConfig {
  /**
   * API key (required)
   */
  apiKey: string;

  /**
   * Model to use for text-to-image generation
   * @default 'core'
   */
  model?: 'core' | 'ultra' | 'sd3-medium' | 'sd3-large' | 'sd3-large-turbo';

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
   * Default aspect ratio for generation
   * @default '1:1'
   */
  defaultAspectRatio?: '1:1' | '16:9' | '21:9' | '2:3' | '3:2' | '4:5' | '5:4' | '9:16' | '9:21';

  /**
   * Default style preset
   */
  defaultStylePreset?: StylePreset;

  /**
   * CFG scale for SD3 models
   * @default 7
   */
  cfgScale?: number;

  /**
   * Number of diffusion steps (SD3 models)
   * @default 30
   */
  steps?: number;
}

/**
 * Stability AI Image Generation Provider
 * Implements IImageGenProvider for Stability AI v2beta REST API
 *
 * Supports:
 * - Text-to-image generation (core, ultra, SD3)
 * - Image editing (inpainting, outpainting)
 * - Control features (sketch, structure, style)
 * - Upscaling (conservative, creative, fast)
 * - Advanced editing (remove background, search-and-replace, erase)
 */
export class StabilityAIProvider implements IImageGenProvider {
  public readonly name = 'Stability AI';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly ImageFormat[] = ['png', 'webp', 'jpeg'] as const;
  public readonly supportedSizes: readonly ImageSize[] = [
    '1024x1024',
    '1024x1792',
    '1792x1024',
  ] as const;

  private config: StabilityAIProviderConfig | null = null;
  private baseURL = 'https://api.stability.ai/v2beta';

  /**
   * Configure the Stability AI provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: ImageGenProviderConfig): void {
    const stabilityConfig = config as StabilityAIProviderConfig;

    if (!this.validateConfig(stabilityConfig)) {
      throw new AIProviderError(
        'Invalid configuration for Stability AI provider. API key is required.',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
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
  public validateConfig(config: ImageGenProviderConfig): boolean {
    const stabilityConfig = config as StabilityAIProviderConfig;
    return typeof stabilityConfig.apiKey === 'string' && stabilityConfig.apiKey.length > 0;
  }

  /**
   * Generate image(s) from text prompt
   * @param request - Image generation request
   * @returns Generated image(s)
   * @throws AIProviderError on API errors or validation errors
   */
  public async generateImage(request: ImageGenRequest): Promise<ImageGenResponse> {
    this.ensureConfigured();
    this.validateRequest(request);

    const model = this.config!.model || 'core';

    // IMG2IMG: Image-to-image generation (SD3 models only)
    if (request.sourceImage) {
      // Validate that SD3 model is used
      if (!model.startsWith('sd3')) {
        throw new AIProviderError(
          'Image-to-image generation is only supported with SD3 models (sd3-medium, sd3-large, sd3-large-turbo)',
          'INVALID_REQUEST',
          undefined,
          this.name
        );
      }

      const endpoint = this.getGenerationEndpoint(model);
      return this.generateImageFromImage(request, endpoint, model);
    }

    // TEXT-TO-IMAGE: Original generation logic
    const endpoint = this.getGenerationEndpoint(model);

    // Build request body
    const body: Record<string, unknown> = {
      prompt: request.prompt,
    };

    // Add optional parameters
    if (request.negativePrompt) {
      body['negative_prompt'] = request.negativePrompt;
    }

    if (request.seed !== undefined) {
      body['seed'] = request.seed;
    }

    if (request.format) {
      body['output_format'] = request.format;
    } else {
      body['output_format'] = this.config!.defaultFormat || 'png';
    }

    // Map size to aspect ratio
    if (request.size) {
      body['aspect_ratio'] = this.sizeToAspectRatio(request.size);
    } else if (this.config!.defaultAspectRatio) {
      body['aspect_ratio'] = this.config!.defaultAspectRatio;
    }

    // Style preset (for core/ultra, not SD3)
    if (request.style && !model.startsWith('sd3')) {
      // Map ImageStyle to StylePreset if possible
      const styleMap: Record<string, StylePreset> = {
        vivid: 'cinematic',
        natural: 'photographic',
      };
      body['style_preset'] = styleMap[request.style] || this.config!.defaultStylePreset;
    } else if (this.config!.defaultStylePreset && !model.startsWith('sd3')) {
      body['style_preset'] = this.config!.defaultStylePreset;
    }

    // SD3-specific parameters
    if (model.startsWith('sd3')) {
      body['model'] = model;
      if (this.config!.cfgScale) {
        body['cfg_scale'] = this.config!.cfgScale;
      }
      if (this.config!.steps) {
        body['steps'] = this.config!.steps;
      }
    }

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config!.apiKey}`,
          'Content-Type': 'application/json',
          Accept: 'image/*',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorBody = await this.tryParseJSON(response);
        throw this.handleError(response, errorBody);
      }

      const imageBuffer = await response.arrayBuffer();
      const base64Data = Buffer.from(imageBuffer).toString('base64');

      const resultSize =
        request.size || this.aspectRatioToSize((body['aspect_ratio'] as string) || '1:1');

      return {
        images: [
          {
            data: base64Data,
            format: (body['output_format'] as ImageFormat) || 'png',
            size: resultSize,
            seed: request.seed,
          },
        ],
        model: model.startsWith('sd3') ? model : `stable-image-${model}`,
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
   * Edit/inpaint an image
   * @param request - Image editing request
   * @returns Edited image(s)
   * @throws AIProviderError on API errors
   */
  public async editImage(request: ImageEditRequest): Promise<ImageEditResponse> {
    this.ensureConfigured();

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
      // Use inpainting endpoint
      const endpoint = '/stable-image/edit/inpaint';

      const formData = new FormData();
      formData.append('prompt', request.prompt);

      // Convert image to Blob
      const imageBlob = this.bufferToBlob(request.image);
      formData.append('image', imageBlob, 'image.png');

      // Add mask if provided
      if (request.mask) {
        const maskBlob = this.bufferToBlob(request.mask);
        formData.append('mask', maskBlob, 'mask.png');
      }

      // Add output format
      formData.append('output_format', this.config!.defaultFormat || 'png');

      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config!.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorBody = await this.tryParseJSON(response);
        throw this.handleError(response, errorBody);
      }

      const imageBuffer = await response.arrayBuffer();
      const base64Data = Buffer.from(imageBuffer).toString('base64');

      return {
        images: [
          {
            data: base64Data,
            format: (this.config!.defaultFormat as ImageFormat) || 'png',
            size: request.size || '1024x1024',
          },
        ],
        model: 'stable-image-inpaint',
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
   * Outpaint (extend) an image beyond its boundaries
   * @param image - Source image to extend
   * @param prompt - What to generate in the extended areas
   * @param direction - Direction to extend (left, right, up, down)
   * @param seed - Optional seed for deterministic generation
   * @returns Extended image(s)
   * @throws AIProviderError on API errors or validation errors
   */
  public async outpaintImage(
    image: Buffer | string,
    prompt: string,
    direction?: 'left' | 'right' | 'up' | 'down',
    seed?: number
  ): Promise<ImageEditResponse> {
    this.ensureConfigured();

    // Validate request
    if (!prompt || prompt.trim().length === 0) {
      throw new AIProviderError('Prompt cannot be empty', 'INVALID_REQUEST', undefined, this.name);
    }

    if (!image) {
      throw new AIProviderError(
        'Image is required for outpainting',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    try {
      // Use outpainting endpoint
      const endpoint = '/stable-image/edit/outpaint';

      const formData = new FormData();
      formData.append('prompt', prompt);

      // Convert image to Blob
      const imageBlob =
        typeof image === 'string'
          ? this.bufferToBlob(Buffer.from(image, 'base64'))
          : this.bufferToBlob(image);
      formData.append('image', imageBlob, 'image.png');

      // Add optional direction
      if (direction) {
        formData.append('direction', direction);
      }

      // Add optional seed
      if (seed !== undefined) {
        formData.append('seed', seed.toString());
      }

      // Add output format
      formData.append('output_format', this.config!.defaultFormat || 'png');

      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config!.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorBody = await this.tryParseJSON(response);
        throw this.handleError(response, errorBody);
      }

      const imageBuffer = await response.arrayBuffer();
      const base64Data = Buffer.from(imageBuffer).toString('base64');

      return {
        images: [
          {
            data: base64Data,
            format: (this.config!.defaultFormat as ImageFormat) || 'png',
            size: '1024x1024', // Outpaint maintains or extends the original size
          },
        ],
        model: 'stable-image-outpaint',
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
   * Generate image from sketch with control
   * @param image - Sketch or edge reference image
   * @param prompt - What to generate
   * @param controlStrength - How closely to follow sketch (0.0-1.0)
   * @returns Generated image
   */
  public async controlSketch(
    image: Buffer | string,
    prompt: string,
    controlStrength?: number
  ): Promise<ImageGenResponse> {
    return this.controlGenerate('sketch', image, prompt, controlStrength);
  }

  /**
   * Generate image maintaining structural integrity
   * @param image - Structure reference image
   * @param prompt - What to generate
   * @param controlStrength - How closely to follow structure (0.0-1.0)
   * @returns Generated image
   */
  public async controlStructure(
    image: Buffer | string,
    prompt: string,
    controlStrength?: number
  ): Promise<ImageGenResponse> {
    return this.controlGenerate('structure', image, prompt, controlStrength);
  }

  /**
   * Generate image with style transfer
   * @param image - Style reference image
   * @param prompt - What to generate
   * @param controlStrength - How closely to mimic style (0.0-1.0)
   * @returns Generated image
   */
  public async controlStyle(
    image: Buffer | string,
    prompt: string,
    controlStrength?: number
  ): Promise<ImageGenResponse> {
    return this.controlGenerate('style', image, prompt, controlStrength);
  }

  /**
   * Upscale image conservatively (preserve integrity)
   * @param image - Image to upscale
   * @param prompt - Optional guidance
   * @returns Upscaled image (20-40x)
   */
  public async upscaleConservative(
    image: Buffer | string,
    prompt?: string
  ): Promise<ImageGenResponse> {
    return this.upscale('conservative', image, prompt);
  }

  /**
   * Fast upscale
   * @param image - Image to upscale
   * @returns Upscaled image
   */
  public async upscaleFast(image: Buffer | string): Promise<ImageGenResponse> {
    return this.upscale('fast', image);
  }

  /**
   * Upscale image creatively (allow reinterpretation)
   * @param image - Image to upscale
   * @param creativity - Reinterpretation scale
   * @returns Job ID for polling
   */
  public async upscaleCreative(image: Buffer | string, creativity?: number): Promise<string> {
    this.ensureConfigured();

    if (
      !image ||
      (typeof image === 'string' && image.length === 0) ||
      (Buffer.isBuffer(image) && image.length === 0)
    ) {
      throw new AIProviderError(
        'Image is required for upscaling',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    try {
      const endpoint = '/stable-image/upscale/creative';

      const formData = new FormData();
      const imageBlob = this.bufferToBlob(image);
      formData.append('image', imageBlob, 'image.png');

      if (creativity !== undefined) {
        formData.append('creativity', creativity.toString());
      }

      formData.append('output_format', this.config!.defaultFormat || 'png');

      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config!.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorBody = await this.tryParseJSON(response);
        throw this.handleError(response, errorBody);
      }

      const result = (await response.json()) as { id: string };
      return result.id;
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
   * Remove background from image
   * @param image - Source image
   * @returns Image with transparent background
   */
  public async removeBackground(image: Buffer | string): Promise<ImageGenResponse> {
    this.ensureConfigured();

    if (
      !image ||
      (typeof image === 'string' && image.length === 0) ||
      (Buffer.isBuffer(image) && image.length === 0)
    ) {
      throw new AIProviderError('Image is required', 'INVALID_REQUEST', undefined, this.name);
    }

    try {
      const endpoint = '/stable-image/edit/remove-background';

      const formData = new FormData();
      const imageBlob = this.bufferToBlob(image);
      formData.append('image', imageBlob, 'image.png');
      formData.append('output_format', 'png'); // Must be PNG for transparency

      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config!.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorBody = await this.tryParseJSON(response);
        throw this.handleError(response, errorBody);
      }

      const imageBuffer = await response.arrayBuffer();
      const base64Data = Buffer.from(imageBuffer).toString('base64');

      return {
        images: [
          {
            data: base64Data,
            format: 'png',
            size: '1024x1024',
          },
        ],
        model: 'stable-image-remove-background',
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
   * Search and replace elements in image
   * @param image - Source image
   * @param searchPrompt - What to find
   * @param replacePrompt - What to replace with
   * @returns Edited image
   */
  public async searchAndReplace(
    image: Buffer | string,
    searchPrompt: string,
    replacePrompt: string
  ): Promise<ImageGenResponse> {
    this.ensureConfigured();

    if (
      !image ||
      (typeof image === 'string' && image.length === 0) ||
      (Buffer.isBuffer(image) && image.length === 0)
    ) {
      throw new AIProviderError('Image is required', 'INVALID_REQUEST', undefined, this.name);
    }

    try {
      const endpoint = '/stable-image/edit/search-and-replace';

      const formData = new FormData();
      const imageBlob = this.bufferToBlob(image);
      formData.append('image', imageBlob, 'image.png');
      formData.append('search_prompt', searchPrompt);
      formData.append('prompt', replacePrompt);
      formData.append('output_format', this.config!.defaultFormat || 'png');

      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config!.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorBody = await this.tryParseJSON(response);
        throw this.handleError(response, errorBody);
      }

      const imageBuffer = await response.arrayBuffer();
      const base64Data = Buffer.from(imageBuffer).toString('base64');

      return {
        images: [
          {
            data: base64Data,
            format: (this.config!.defaultFormat as ImageFormat) || 'png',
            size: '1024x1024',
          },
        ],
        model: 'stable-image-search-and-replace',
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
   * Erase objects from image
   * @param image - Source image
   * @param mask - What to erase
   * @returns Image with erased areas filled
   */
  public async eraseObject(
    image: Buffer | string,
    mask: Buffer | string
  ): Promise<ImageGenResponse> {
    this.ensureConfigured();

    if (
      !image ||
      (typeof image === 'string' && image.length === 0) ||
      (Buffer.isBuffer(image) && image.length === 0)
    ) {
      throw new AIProviderError('Image is required', 'INVALID_REQUEST', undefined, this.name);
    }

    try {
      const endpoint = '/stable-image/edit/erase';

      const formData = new FormData();
      const imageBlob = this.bufferToBlob(image);
      const maskBlob = this.bufferToBlob(mask);
      formData.append('image', imageBlob, 'image.png');
      formData.append('mask', maskBlob, 'mask.png');
      formData.append('output_format', this.config!.defaultFormat || 'png');

      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config!.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorBody = await this.tryParseJSON(response);
        throw this.handleError(response, errorBody);
      }

      const imageBuffer = await response.arrayBuffer();
      const base64Data = Buffer.from(imageBuffer).toString('base64');

      return {
        images: [
          {
            data: base64Data,
            format: (this.config!.defaultFormat as ImageFormat) || 'png',
            size: '1024x1024',
          },
        ],
        model: 'stable-image-erase',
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
   * Search and recolor specific elements in an image
   * @param image - Source image
   * @param searchPrompt - What to recolor
   * @param color - Target color (hex or RGB)
   * @param seed - Optional seed for deterministic generation
   * @returns Recolored image
   * @throws AIProviderError on API errors or validation errors
   */
  public async searchAndRecolor(
    image: Buffer | string,
    searchPrompt: string,
    color: string,
    seed?: number
  ): Promise<ImageEditResponse> {
    this.ensureConfigured();

    // Validate request
    if (!image) {
      throw new AIProviderError(
        'Image is required for search and recolor',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    if (!searchPrompt || searchPrompt.trim().length === 0) {
      throw new AIProviderError(
        'Search prompt cannot be empty',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    if (!color || color.trim().length === 0) {
      throw new AIProviderError('Color cannot be empty', 'INVALID_REQUEST', undefined, this.name);
    }

    try {
      // Use search-and-recolor endpoint
      const endpoint = '/stable-image/edit/search-and-recolor';

      const formData = new FormData();
      formData.append('search_prompt', searchPrompt);
      formData.append('color', color);

      // Convert image to Blob
      const imageBlob =
        typeof image === 'string'
          ? this.bufferToBlob(Buffer.from(image, 'base64'))
          : this.bufferToBlob(image);
      formData.append('image', imageBlob, 'image.png');

      // Add optional seed
      if (seed !== undefined) {
        formData.append('seed', seed.toString());
      }

      // Add output format
      formData.append('output_format', this.config!.defaultFormat || 'png');

      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config!.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorBody = await this.tryParseJSON(response);
        throw this.handleError(response, errorBody);
      }

      const imageBuffer = await response.arrayBuffer();
      const base64Data = Buffer.from(imageBuffer).toString('base64');

      return {
        images: [
          {
            data: base64Data,
            format: (this.config!.defaultFormat as ImageFormat) || 'png',
            size: '1024x1024',
          },
        ],
        model: 'stable-image-search-and-recolor',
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
   * Replace background and adjust lighting (async operation)
   * @param image - Subject image
   * @param backgroundPrompt - New background description
   * @param lightingDirection - Light source direction
   * @param preservationStrength - How much to preserve original subject (0.0-1.0)
   * @param seed - Optional seed for deterministic generation
   * @returns Job ID for polling
   * @throws AIProviderError on API errors or validation errors
   */
  public async replaceBackgroundAndRelight(
    image: Buffer | string,
    backgroundPrompt?: string,
    lightingDirection?: string,
    preservationStrength?: number,
    seed?: number
  ): Promise<{ jobId: string; status: string }> {
    this.ensureConfigured();

    // Validate request
    if (!image) {
      throw new AIProviderError(
        'Image is required for replace background and relight',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    try {
      // Use replace-background-and-relight endpoint (async)
      const endpoint = '/stable-image/edit/replace-background-and-relight';

      const formData = new FormData();

      // Convert image to Blob
      const imageBlob =
        typeof image === 'string'
          ? this.bufferToBlob(Buffer.from(image, 'base64'))
          : this.bufferToBlob(image);
      formData.append('image', imageBlob, 'image.png');

      // Add optional background prompt
      if (backgroundPrompt) {
        formData.append('background_prompt', backgroundPrompt);
      }

      // Add optional lighting direction
      if (lightingDirection) {
        formData.append('lighting_direction', lightingDirection);
      }

      // Add optional preservation strength
      if (preservationStrength !== undefined) {
        formData.append('preservation_strength', preservationStrength.toString());
      }

      // Add optional seed
      if (seed !== undefined) {
        formData.append('seed', seed.toString());
      }

      // Add output format
      formData.append('output_format', this.config!.defaultFormat || 'png');

      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config!.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorBody = await this.tryParseJSON(response);
        throw this.handleError(response, errorBody);
      }

      // Async endpoint returns JSON with job ID
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = (await response.json()) as any;

      return {
        jobId: result.id || result.generation_id,
        status: result.status || 'in-progress',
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
   * Image-to-image generation (SD3 models only)
   * @param request - Image generation request with sourceImage
   * @param endpoint - API endpoint
   * @param model - Model identifier
   * @returns Generated image
   * @private
   */
  private async generateImageFromImage(
    request: ImageGenRequest,
    endpoint: string,
    model: string
  ): Promise<ImageGenResponse> {
    const formData = new FormData();

    // Required fields
    formData.append('prompt', request.prompt);

    // Source image
    const imageBlob =
      typeof request.sourceImage === 'string'
        ? this.bufferToBlob(Buffer.from(request.sourceImage, 'base64'))
        : this.bufferToBlob(request.sourceImage as Buffer);
    formData.append('image', imageBlob, 'source.png');

    // Strength (0.0-1.0) with validation
    const strength = request.strength ?? 0.5;
    if (strength < 0 || strength > 1) {
      throw new AIProviderError(
        'Strength must be between 0.0 and 1.0',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }
    formData.append('strength', strength.toString());

    // Optional fields
    if (request.negativePrompt) {
      formData.append('negative_prompt', request.negativePrompt);
    }
    if (request.seed !== undefined) {
      formData.append('seed', request.seed.toString());
    }
    if (this.config!.cfgScale) {
      formData.append('cfg_scale', this.config!.cfgScale.toString());
    }

    // SD3-specific parameters
    formData.append('model', model);
    formData.append('output_format', request.format || this.config!.defaultFormat || 'png');

    try {
      // API call
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config!.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorBody = await this.tryParseJSON(response);
        throw this.handleError(response, errorBody);
      }

      const imageBuffer = await response.arrayBuffer();
      const base64Data = Buffer.from(imageBuffer).toString('base64');

      return {
        images: [
          {
            data: base64Data,
            format:
              (request.format as ImageFormat) ||
              (this.config!.defaultFormat as ImageFormat) ||
              'png',
            size: request.size || '1024x1024',
            seed: request.seed,
          },
        ],
        model,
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
   * Validate image generation request
   * @param request - Request to validate
   * @throws AIProviderError if request is invalid
   */
  private validateRequest(request: ImageGenRequest): void {
    // Validate prompt
    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new AIProviderError('Prompt cannot be empty', 'INVALID_REQUEST', undefined, this.name);
    }

    // Validate prompt length (v2beta limit is ~10000 chars)
    if (request.prompt.length > 10000) {
      throw new AIProviderError(
        'Prompt exceeds maximum length of 10000 characters',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }
  }

  /**
   * Get generation endpoint based on model
   * @param model - Model identifier
   * @returns Endpoint path
   */
  private getGenerationEndpoint(model: string): string {
    if (model === 'core') {
      return '/stable-image/generate/core';
    } else if (model === 'ultra') {
      return '/stable-image/generate/ultra';
    } else if (model.startsWith('sd3')) {
      return '/stable-image/generate/sd3';
    }
    return '/stable-image/generate/core';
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
   * Map aspect ratio to ImageSize
   * @param aspectRatio - Aspect ratio string
   * @returns Image size
   */
  private aspectRatioToSize(aspectRatio: string): ImageSize {
    const ratioMap: Record<string, ImageSize> = {
      '1:1': '1024x1024',
      '9:16': '1024x1792',
      '16:9': '1792x1024',
      '21:9': '1792x1024',
      '2:3': '1024x1792',
      '3:2': '1792x1024',
      '4:5': '1024x1024',
      '5:4': '1024x1024',
    };
    return ratioMap[aspectRatio] || '1024x1024';
  }

  /**
   * Convert Buffer or base64 string to Blob
   * @param data - Buffer or base64 string
   * @returns Blob object
   */
  private bufferToBlob(data: Buffer | string): Blob {
    let buffer: Buffer;

    if (typeof data === 'string') {
      // Assume base64 string
      buffer = Buffer.from(data, 'base64');
    } else {
      buffer = data;
    }

    return new Blob([buffer], { type: 'image/png' });
  }

  /**
   * Generic control generation method
   * @param controlType - Type of control (sketch, structure, style)
   * @param image - Reference image
   * @param prompt - Generation prompt
   * @param controlStrength - Strength of control
   * @returns Generated image
   */
  private async controlGenerate(
    controlType: 'sketch' | 'structure' | 'style',
    image: Buffer | string,
    prompt: string,
    controlStrength?: number
  ): Promise<ImageGenResponse> {
    this.ensureConfigured();

    if (
      !image ||
      (typeof image === 'string' && image.length === 0) ||
      (Buffer.isBuffer(image) && image.length === 0)
    ) {
      throw new AIProviderError(
        'Image is required for control generation',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    if (!prompt || prompt.trim().length === 0) {
      throw new AIProviderError('Prompt cannot be empty', 'INVALID_REQUEST', undefined, this.name);
    }

    try {
      const endpoint = `/stable-image/control/${controlType}`;

      const formData = new FormData();
      const imageBlob = this.bufferToBlob(image);
      formData.append('image', imageBlob, 'image.png');
      formData.append('prompt', prompt);

      if (controlStrength !== undefined) {
        formData.append('control_strength', controlStrength.toString());
      }

      formData.append('output_format', this.config!.defaultFormat || 'png');

      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config!.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorBody = await this.tryParseJSON(response);
        throw this.handleError(response, errorBody);
      }

      const imageBuffer = await response.arrayBuffer();
      const base64Data = Buffer.from(imageBuffer).toString('base64');

      return {
        images: [
          {
            data: base64Data,
            format: (this.config!.defaultFormat as ImageFormat) || 'png',
            size: '1024x1024',
          },
        ],
        model: `stable-image-control-${controlType}`,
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
   * Generic upscale method
   * @param mode - Upscale mode (conservative, fast)
   * @param image - Image to upscale
   * @param prompt - Optional guidance
   * @returns Upscaled image
   */
  private async upscale(
    mode: 'conservative' | 'fast',
    image: Buffer | string,
    prompt?: string
  ): Promise<ImageGenResponse> {
    this.ensureConfigured();

    if (
      !image ||
      (typeof image === 'string' && image.length === 0) ||
      (Buffer.isBuffer(image) && image.length === 0)
    ) {
      throw new AIProviderError(
        'Image is required for upscaling',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    try {
      const endpoint = `/stable-image/upscale/${mode}`;

      const formData = new FormData();
      const imageBlob = this.bufferToBlob(image);
      formData.append('image', imageBlob, 'image.png');

      if (prompt) {
        formData.append('prompt', prompt);
      }

      formData.append('output_format', this.config!.defaultFormat || 'png');

      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config!.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorBody = await this.tryParseJSON(response);
        throw this.handleError(response, errorBody);
      }

      const imageBuffer = await response.arrayBuffer();
      const base64Data = Buffer.from(imageBuffer).toString('base64');

      return {
        images: [
          {
            data: base64Data,
            format: (this.config!.defaultFormat as ImageFormat) || 'png',
            size: '1024x1024', // Upscaled size, actual will be larger
          },
        ],
        model: `stable-image-upscale-${mode}`,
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
