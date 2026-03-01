import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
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
 * AWS credentials configuration
 */
export interface AWSCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
}

/**
 * Configuration for Amazon Nova Canvas provider
 */
export interface NovaCanvasProviderConfig extends ImageGenProviderConfig {
  /**
   * AWS region (e.g., "us-east-1", "eu-west-1", "ap-northeast-1")
   */
  region: string;

  /**
   * AWS credentials (accessKeyId, secretAccessKey, optional sessionToken)
   * Required for authentication
   */
  credentials: AWSCredentials;

  /**
   * Request timeout in milliseconds
   */
  timeout?: number;
}

/**
 * Outpainting request parameters
 */
export interface OutpaintingRequest {
  /**
   * Source image (Buffer or base64 string)
   */
  image: Buffer | string;

  /**
   * Text prompt describing the desired outpainting
   */
  prompt: string;

  /**
   * Mask image (Buffer or base64 string) - white areas will be outpainted
   */
  mask?: Buffer | string;

  /**
   * Natural language mask prompt (alternative to mask image)
   */
  maskPrompt?: string;

  /**
   * Outpainting mode: DEFAULT (soft mask) or PRECISE (sharp mask)
   */
  outPaintingMode?: 'DEFAULT' | 'PRECISE';

  /**
   * Negative prompt (what to avoid)
   */
  negativeText?: string;

  /**
   * Number of images to generate
   */
  count?: number;

  /**
   * Output size
   */
  size?: ImageSize;
}

/**
 * Background removal request parameters
 */
export interface BackgroundRemovalRequest {
  /**
   * Source image (Buffer or base64 string)
   */
  image: Buffer | string;

  /**
   * Number of images to generate
   */
  count?: number;

  /**
   * Output size
   */
  size?: ImageSize;
}

/**
 * Virtual try-on request parameters
 */
export interface VirtualTryOnRequest {
  /**
   * Source image - person/object to apply reference to (Buffer or base64 string)
   */
  sourceImage: Buffer | string;

  /**
   * Reference image - garment/object to superimpose (Buffer or base64 string)
   */
  referenceImage: Buffer | string;

  /**
   * Number of images to generate
   */
  count?: number;

  /**
   * Output size
   */
  size?: ImageSize;
}

/**
 * Color-guided generation request parameters
 */
export interface ColorGuidedGenerationRequest {
  /**
   * Text prompt describing the desired image
   */
  prompt: string;

  /**
   * Array of hex color values (e.g., ["#FF8080", "#FFB280"])
   */
  colors: string[];

  /**
   * Optional reference image (Buffer or base64 string)
   */
  referenceImage?: Buffer | string;

  /**
   * Negative prompt (what to avoid)
   */
  negativeText?: string;

  /**
   * Number of images to generate
   */
  count?: number;

  /**
   * Image width
   */
  width?: number;

  /**
   * Image height
   */
  height?: number;

  /**
   * Random seed for reproducibility
   */
  seed?: number;
}

/**
 * Image variation request parameters
 */
export interface ImageVariationRequest {
  /**
   * Array of source images (Buffer or base64 string)
   */
  images: Array<Buffer | string>;

  /**
   * Similarity strength (0.2-1.0)
   * Lower = more variation, Higher = more similar to source
   */
  similarityStrength: number;

  /**
   * Optional text prompt to guide the variation
   */
  prompt?: string;

  /**
   * Negative prompt (what to avoid)
   */
  negativeText?: string;

  /**
   * Number of images to generate
   */
  count?: number;

  /**
   * Output size
   */
  size?: ImageSize;
}

/**
 * Amazon Nova Canvas Image Generation Provider
 * Implements IImageGenProvider for AWS Bedrock Nova Canvas API
 *
 * Amazon Nova Canvas supports:
 * - Text-to-image generation (2048x2048 max resolution)
 * - Inpainting (modify areas inside mask)
 * - Outpainting (extend areas outside mask)
 * - Background removal (transparent backgrounds)
 * - Virtual try-on (superimpose objects)
 * - Color-guided generation
 * - Image variations
 * - 8 pre-trained style options
 *
 * Regions: us-east-1, eu-west-1, ap-northeast-1
 */
export class NovaCanvasProvider implements IImageGenProvider {
  public readonly name = 'Amazon Nova Canvas';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly ImageFormat[] = ['png', 'jpeg', 'webp'] as const;
  public readonly supportedSizes: readonly ImageSize[] = [
    '1024x1024',
    '1024x1792',
    '1792x1024',
  ] as const;

  private client: BedrockRuntimeClient | null = null;
  private config: NovaCanvasProviderConfig | null = null;
  private readonly modelId = 'amazon.nova-canvas-v1:0';

  /**
   * Configure the Nova Canvas provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: NovaCanvasProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError(
        'Invalid configuration for Amazon Nova Canvas provider',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...config };

    const clientConfig: {
      region: string;
      credentials: AWSCredentials;
      requestHandler?: { requestTimeout: number };
    } = {
      region: config.region,
      credentials: config.credentials,
    };

    if (config.timeout) {
      clientConfig.requestHandler = { requestTimeout: config.timeout };
    }

    this.client = new BedrockRuntimeClient(clientConfig);
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: ImageGenProviderConfig): boolean {
    const novaConfig = config as NovaCanvasProviderConfig;

    if (!novaConfig.region || novaConfig.region.length === 0) {
      return false;
    }

    if (!novaConfig.credentials) {
      return false;
    }

    const { accessKeyId, secretAccessKey } = novaConfig.credentials;
    if (
      !accessKeyId ||
      accessKeyId.length === 0 ||
      !secretAccessKey ||
      secretAccessKey.length === 0
    ) {
      return false;
    }

    return true;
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

    try {
      const width = request.width || this.parseDimensions(request.size).width || 1024;
      const height = request.height || this.parseDimensions(request.size).height || 1024;

      this.validateDimensions(width, height);

      const requestBody = {
        taskType: 'TEXT_IMAGE',
        textToImageParams: {
          text: request.prompt,
        },
        imageGenerationConfig: {
          quality: 'standard',
          width,
          height,
          numberOfImages: request.count || 1,
          ...(request.seed !== undefined ? { seed: request.seed } : {}),
        },
      };

      const command = new InvokeModelCommand({
        modelId: this.modelId,
        body: JSON.stringify(requestBody),
        contentType: 'application/json',
        accept: 'application/json',
      });

      const response = await this.client!.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));

      return this.convertResponse(responseBody, width, height);
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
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

    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new AIProviderError('Prompt cannot be empty', 'INVALID_REQUEST', undefined, this.name);
    }

    if (!request.image || (typeof request.image === 'string' && request.image.length === 0)) {
      throw new AIProviderError(
        'Image is required for editing',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    if (!request.mask) {
      throw new AIProviderError(
        'Mask is required for inpainting',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    try {
      const imageBase64 = this.toBase64(request.image);
      const maskBase64 = this.toBase64(request.mask);

      const requestBody = {
        taskType: 'INPAINTING',
        inPaintingParams: {
          text: request.prompt,
          image: imageBase64,
          maskImage: maskBase64,
        },
        imageGenerationConfig: {
          quality: 'standard',
          numberOfImages: request.count || 1,
        },
      };

      const command = new InvokeModelCommand({
        modelId: this.modelId,
        body: JSON.stringify(requestBody),
        contentType: 'application/json',
        accept: 'application/json',
      });

      const response = await this.client!.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));

      if (!responseBody.images || responseBody.images.length === 0) {
        throw new AIProviderError(
          'No images returned from API',
          'EMPTY_RESPONSE',
          undefined,
          this.name
        );
      }

      const size = request.size || '1024x1024';
      const images = responseBody.images.map((data: string) => ({
        data,
        format: 'png' as ImageFormat,
        size,
      }));

      return {
        images,
        model: this.modelId,
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Outpaint/extend an image beyond its boundaries
   * @param request - Outpainting request
   * @returns Outpainted image(s)
   * @throws AIProviderError on API errors
   */
  public async outpaintImage(request: OutpaintingRequest): Promise<ImageEditResponse> {
    this.ensureConfigured();

    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new AIProviderError('Prompt cannot be empty', 'INVALID_REQUEST', undefined, this.name);
    }

    if (!request.image || (typeof request.image === 'string' && request.image.length === 0)) {
      throw new AIProviderError(
        'Image is required for outpainting',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    if (!request.mask && !request.maskPrompt) {
      throw new AIProviderError(
        'Either mask or maskPrompt is required for outpainting',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    try {
      const imageBase64 = this.toBase64(request.image);

      const outPaintingParams: {
        text: string;
        image: string;
        maskImage?: string;
        maskPrompt?: string;
        outPaintingMode?: string;
        negativeText?: string;
      } = {
        text: request.prompt,
        image: imageBase64,
      };

      if (request.mask) {
        outPaintingParams.maskImage = this.toBase64(request.mask);
      }

      if (request.maskPrompt) {
        outPaintingParams.maskPrompt = request.maskPrompt;
      }

      if (request.outPaintingMode) {
        outPaintingParams.outPaintingMode = request.outPaintingMode;
      }

      if (request.negativeText) {
        outPaintingParams.negativeText = request.negativeText;
      }

      const requestBody = {
        taskType: 'OUTPAINTING',
        outPaintingParams,
        imageGenerationConfig: {
          quality: 'standard',
          numberOfImages: request.count || 1,
        },
      };

      const command = new InvokeModelCommand({
        modelId: this.modelId,
        body: JSON.stringify(requestBody),
        contentType: 'application/json',
        accept: 'application/json',
      });

      const response = await this.client!.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));

      if (!responseBody.images || responseBody.images.length === 0) {
        throw new AIProviderError(
          'No images returned from API',
          'EMPTY_RESPONSE',
          undefined,
          this.name
        );
      }

      const size = request.size || '1024x1024';
      const images = responseBody.images.map((data: string) => ({
        data,
        format: 'png' as ImageFormat,
        size,
      }));

      return {
        images,
        model: this.modelId,
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Remove background from an image
   * @param request - Background removal request
   * @returns Image with transparent background
   * @throws AIProviderError on API errors
   */
  public async removeBackground(request: BackgroundRemovalRequest): Promise<ImageEditResponse> {
    this.ensureConfigured();

    if (!request.image || (typeof request.image === 'string' && request.image.length === 0)) {
      throw new AIProviderError(
        'Image is required for background removal',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    try {
      const imageBase64 = this.toBase64(request.image);

      const requestBody = {
        taskType: 'BACKGROUND_REMOVAL',
        backgroundRemovalParams: {
          image: imageBase64,
        },
        imageGenerationConfig: {
          quality: 'standard',
          numberOfImages: request.count || 1,
        },
      };

      const command = new InvokeModelCommand({
        modelId: this.modelId,
        body: JSON.stringify(requestBody),
        contentType: 'application/json',
        accept: 'application/json',
      });

      const response = await this.client!.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));

      if (!responseBody.images || responseBody.images.length === 0) {
        throw new AIProviderError(
          'No images returned from API',
          'EMPTY_RESPONSE',
          undefined,
          this.name
        );
      }

      const size = request.size || '1024x1024';
      const images = responseBody.images.map((data: string) => ({
        data,
        format: 'png' as ImageFormat,
        size,
      }));

      return {
        images,
        model: this.modelId,
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Virtual try-on: superimpose objects from reference image onto source image
   * @param request - Virtual try-on request
   * @returns Image with virtual try-on applied
   * @throws AIProviderError on API errors
   */
  public async virtualTryOn(request: VirtualTryOnRequest): Promise<ImageEditResponse> {
    this.ensureConfigured();

    if (
      !request.sourceImage ||
      (typeof request.sourceImage === 'string' && request.sourceImage.length === 0)
    ) {
      throw new AIProviderError(
        'Source image is required for virtual try-on',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    if (
      !request.referenceImage ||
      (typeof request.referenceImage === 'string' && request.referenceImage.length === 0)
    ) {
      throw new AIProviderError(
        'Reference image is required for virtual try-on',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    try {
      const sourceImageBase64 = this.toBase64(request.sourceImage);
      const referenceImageBase64 = this.toBase64(request.referenceImage);

      const requestBody = {
        taskType: 'VIRTUAL_TRY_ON',
        virtualTryOnParams: {
          sourceImage: sourceImageBase64,
          referenceImage: referenceImageBase64,
        },
        imageGenerationConfig: {
          quality: 'standard',
          numberOfImages: request.count || 1,
        },
      };

      const command = new InvokeModelCommand({
        modelId: this.modelId,
        body: JSON.stringify(requestBody),
        contentType: 'application/json',
        accept: 'application/json',
      });

      const response = await this.client!.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));

      if (!responseBody.images || responseBody.images.length === 0) {
        throw new AIProviderError(
          'No images returned from API',
          'EMPTY_RESPONSE',
          undefined,
          this.name
        );
      }

      const size = request.size || '1024x1024';
      const images = responseBody.images.map((data: string) => ({
        data,
        format: 'png' as ImageFormat,
        size,
      }));

      return {
        images,
        model: this.modelId,
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Generate image with color palette guidance
   * @param request - Color-guided generation request
   * @returns Generated image(s)
   * @throws AIProviderError on API errors
   */
  public async generateWithColorGuidance(
    request: ColorGuidedGenerationRequest
  ): Promise<ImageGenResponse> {
    this.ensureConfigured();

    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new AIProviderError('Prompt cannot be empty', 'INVALID_REQUEST', undefined, this.name);
    }

    if (!request.colors || request.colors.length === 0) {
      throw new AIProviderError(
        'At least one color is required for color-guided generation',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    try {
      const width = request.width || 1024;
      const height = request.height || 1024;

      const colorGuidedGenerationParams: {
        text: string;
        colors: string[];
        referenceImage?: string;
        negativeText?: string;
      } = {
        text: request.prompt,
        colors: request.colors,
      };

      if (request.referenceImage) {
        colorGuidedGenerationParams.referenceImage = this.toBase64(request.referenceImage);
      }

      if (request.negativeText) {
        colorGuidedGenerationParams.negativeText = request.negativeText;
      }

      const requestBody = {
        taskType: 'COLOR_GUIDED_GENERATION',
        colorGuidedGenerationParams,
        imageGenerationConfig: {
          quality: 'standard',
          width,
          height,
          numberOfImages: request.count || 1,
          ...(request.seed !== undefined ? { seed: request.seed } : {}),
        },
      };

      const command = new InvokeModelCommand({
        modelId: this.modelId,
        body: JSON.stringify(requestBody),
        contentType: 'application/json',
        accept: 'application/json',
      });

      const response = await this.client!.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));

      return this.convertResponse(responseBody, width, height);
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Generate variations of existing images
   * @param request - Image variation request
   * @returns Generated variation(s)
   * @throws AIProviderError on API errors
   */
  public async generateVariation(request: ImageVariationRequest): Promise<ImageGenResponse> {
    this.ensureConfigured();

    if (!request.images || request.images.length === 0) {
      throw new AIProviderError(
        'At least one image is required for image variation',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    if (request.similarityStrength < 0.2 || request.similarityStrength > 1.0) {
      throw new AIProviderError(
        'Similarity strength must be between 0.2 and 1.0',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    try {
      const imagesBase64 = request.images.map((img) => this.toBase64(img));

      const imageVariationParams: {
        images: string[];
        similarityStrength: number;
        text?: string;
        negativeText?: string;
      } = {
        images: imagesBase64,
        similarityStrength: request.similarityStrength,
      };

      if (request.prompt) {
        imageVariationParams.text = request.prompt;
      }

      if (request.negativeText) {
        imageVariationParams.negativeText = request.negativeText;
      }

      const requestBody = {
        taskType: 'IMAGE_VARIATION',
        imageVariationParams,
        imageGenerationConfig: {
          quality: 'standard',
          numberOfImages: request.count || 1,
        },
      };

      const command = new InvokeModelCommand({
        modelId: this.modelId,
        body: JSON.stringify(requestBody),
        contentType: 'application/json',
        accept: 'application/json',
      });

      const response = await this.client!.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));

      const size = request.size || '1024x1024';
      if (!responseBody.images || responseBody.images.length === 0) {
        throw new AIProviderError(
          'No images returned from API',
          'EMPTY_RESPONSE',
          undefined,
          this.name
        );
      }

      const images = responseBody.images.map((data: string) => ({
        data,
        format: 'png' as ImageFormat,
        size,
      }));

      return {
        images,
        model: this.modelId,
      };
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
   * Validate image generation request
   * @param request - Request to validate
   * @throws AIProviderError if request is invalid
   */
  private validateRequest(request: ImageGenRequest): void {
    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new AIProviderError('Prompt cannot be empty', 'INVALID_REQUEST', undefined, this.name);
    }

    if (request.prompt.length > 5000) {
      throw new AIProviderError(
        'Prompt exceeds maximum length of 5000 characters',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }
  }

  /**
   * Validate image dimensions according to Nova Canvas constraints
   * @param width - Image width
   * @param height - Image height
   * @throws AIProviderError if dimensions are invalid
   */
  private validateDimensions(width: number, height: number): void {
    if (width < 320 || width > 4096) {
      throw new AIProviderError(
        'Width must be between 320 and 4096 pixels',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    if (height < 320 || height > 4096) {
      throw new AIProviderError(
        'Height must be between 320 and 4096 pixels',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    if (width % 16 !== 0 || height % 16 !== 0) {
      throw new AIProviderError(
        'Width and height must be divisible by 16',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    const totalPixels = width * height;
    if (totalPixels >= 4194304) {
      throw new AIProviderError(
        'Total pixel count exceeds maximum of 4,194,304 (must be less than 4,194,304)',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }

    const aspectRatio = width / height;
    if (aspectRatio < 0.25 || aspectRatio > 4) {
      throw new AIProviderError(
        'Aspect ratio must be between 1:4 and 4:1',
        'INVALID_REQUEST',
        undefined,
        this.name
      );
    }
  }

  /**
   * Parse dimensions from ImageSize string
   * @param size - Image size string (e.g., "1024x1024")
   * @returns Width and height
   */
  private parseDimensions(size?: ImageSize): { width: number; height: number } {
    if (!size) {
      return { width: 1024, height: 1024 };
    }

    const parts = size.split('x');
    const widthStr = parts[0];
    const heightStr = parts[1];

    if (!widthStr || !heightStr) {
      return { width: 1024, height: 1024 };
    }

    return {
      width: parseInt(widthStr, 10),
      height: parseInt(heightStr, 10),
    };
  }

  /**
   * Convert Buffer or base64 string to base64 string
   * @param data - Buffer or base64 string
   * @returns Base64 string
   */
  private toBase64(data: Buffer | string): string {
    if (typeof data === 'string') {
      return data;
    }
    return data.toString('base64');
  }

  /**
   * Convert Nova Canvas response to ImageGenResponse
   * @param responseBody - Response body from API
   * @param width - Image width
   * @param height - Image height
   * @returns ImageGenResponse
   */
  private convertResponse(
    responseBody: { images?: string[] },
    width: number,
    height: number
  ): ImageGenResponse {
    if (!responseBody.images || responseBody.images.length === 0) {
      throw new AIProviderError(
        'No images returned from API',
        'EMPTY_RESPONSE',
        undefined,
        this.name
      );
    }

    const size = `${width}x${height}` as ImageSize;
    const images = responseBody.images.map((data) => ({
      data,
      format: 'png' as ImageFormat,
      size,
    }));

    return {
      images,
      model: this.modelId,
    };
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
      const message = error.message || 'AWS Bedrock API error';
      let errorCode = 'API_ERROR';

      if (message.toLowerCase().includes('not found')) {
        errorCode = 'NOT_FOUND';
      } else if (
        message.toLowerCase().includes('unauthorized') ||
        message.toLowerCase().includes('authentication')
      ) {
        errorCode = 'AUTHENTICATION_ERROR';
      } else if (
        message.toLowerCase().includes('throttl') ||
        message.toLowerCase().includes('rate limit')
      ) {
        errorCode = 'RATE_LIMIT';
      } else if (message.toLowerCase().includes('timeout')) {
        errorCode = 'TIMEOUT';
      }

      return new AIProviderError(message, errorCode, undefined, this.name);
    }

    return new AIProviderError('Unknown error occurred', 'API_ERROR', undefined, this.name);
  }
}
