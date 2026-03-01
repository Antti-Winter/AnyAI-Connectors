import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NovaCanvasProvider } from '../src/NovaCanvasProvider.js';
import type { ImageGenRequest } from '@anyai/core';

// Mock AWS SDK
vi.mock('@aws-sdk/client-bedrock-runtime', () => {
  const mockSend = vi.fn();

  return {
    BedrockRuntimeClient: vi.fn().mockImplementation(() => ({
      send: mockSend,
    })),
    InvokeModelCommand: vi.fn().mockImplementation((params) => params),
    __mockSend: mockSend,
  };
});

const { __mockSend } = (await import('@aws-sdk/client-bedrock-runtime')) as {
  __mockSend: ReturnType<typeof vi.fn>;
};

describe('NovaCanvasProvider', () => {
  let provider: NovaCanvasProvider;

  beforeEach(() => {
    provider = new NovaCanvasProvider();
    vi.clearAllMocks();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Amazon Nova Canvas');
    });

    it('should have version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support PNG, JPEG, and WebP formats', () => {
      expect(provider.supportedFormats).toContain('png');
      expect(provider.supportedFormats).toContain('jpeg');
      expect(provider.supportedFormats).toContain('webp');
    });

    it('should support standard image sizes', () => {
      expect(provider.supportedSizes).toContain('1024x1024');
      expect(provider.supportedSizes).toContain('1024x1792');
      expect(provider.supportedSizes).toContain('1792x1024');
    });
  });

  describe('Configuration', () => {
    it('should validate configuration with required fields', () => {
      const validConfig = {
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'test-key',
          secretAccessKey: 'test-secret',
        },
      };
      expect(provider.validateConfig(validConfig)).toBe(true);
    });

    it('should reject configuration without region', () => {
      const invalidConfig = {
        credentials: {
          accessKeyId: 'test-key',
          secretAccessKey: 'test-secret',
        },
      };
      expect(provider.validateConfig(invalidConfig as never)).toBe(false);
    });

    it('should reject configuration without credentials', () => {
      const invalidConfig = {
        region: 'us-east-1',
      };
      expect(provider.validateConfig(invalidConfig as never)).toBe(false);
    });

    it('should reject configuration with empty accessKeyId', () => {
      const invalidConfig = {
        region: 'us-east-1',
        credentials: {
          accessKeyId: '',
          secretAccessKey: 'test-secret',
        },
      };
      expect(provider.validateConfig(invalidConfig)).toBe(false);
    });

    it('should reject configuration with empty secretAccessKey', () => {
      const invalidConfig = {
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'test-key',
          secretAccessKey: '',
        },
      };
      expect(provider.validateConfig(invalidConfig)).toBe(false);
    });

    it('should configure provider successfully', () => {
      const config = {
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'test-key',
          secretAccessKey: 'test-secret',
        },
      };
      expect(() => provider.configure(config)).not.toThrow();
    });

    it('should throw error when configuring with invalid config', () => {
      const invalidConfig = {
        region: '',
        credentials: {
          accessKeyId: 'test-key',
          secretAccessKey: 'test-secret',
        },
      };
      expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
    });
  });

  describe('Image Generation - TEXT_IMAGE', () => {
    beforeEach(() => {
      provider.configure({
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'test-key',
          secretAccessKey: 'test-secret',
        },
      });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new NovaCanvasProvider();
      const request: ImageGenRequest = {
        prompt: 'A beautiful sunset',
      };
      await expect(unconfiguredProvider.generateImage(request)).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should generate image with minimal request', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64EncodedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      const request: ImageGenRequest = {
        prompt: 'A beautiful sunset over mountains',
      };

      const response = await provider.generateImage(request);

      expect(response).toBeDefined();
      expect(response.images).toHaveLength(1);
      expect(response.images[0].data).toBe('base64EncodedImageData');
      expect(response.images[0].format).toBe('png');
      expect(response.model).toBe('amazon.nova-canvas-v1:0');
    });

    it('should include seed in request when provided', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64EncodedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      const request: ImageGenRequest = {
        prompt: 'A robot',
        seed: 12345,
      };

      await provider.generateImage(request);

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.imageGenerationConfig.seed).toBe(12345);
    });

    it('should include custom dimensions when provided', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64EncodedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      const request: ImageGenRequest = {
        prompt: 'A landscape',
        width: 1024,
        height: 768,
      };

      await provider.generateImage(request);

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.imageGenerationConfig.width).toBe(1024);
      expect(requestBody.imageGenerationConfig.height).toBe(768);
    });

    it('should reject prompt that is too long', async () => {
      const longPrompt = 'A'.repeat(5001);
      const request: ImageGenRequest = {
        prompt: longPrompt,
      };

      await expect(provider.generateImage(request)).rejects.toThrow(
        'Prompt exceeds maximum length'
      );
    });

    it('should reject empty prompt', async () => {
      const request: ImageGenRequest = {
        prompt: '',
      };

      await expect(provider.generateImage(request)).rejects.toThrow('Prompt cannot be empty');
    });

    it('should reject invalid dimensions (not divisible by 16)', async () => {
      const request: ImageGenRequest = {
        prompt: 'A landscape',
        width: 1000,
        height: 750,
      };

      await expect(provider.generateImage(request)).rejects.toThrow('must be divisible by 16');
    });

    it('should reject dimensions below minimum (320px)', async () => {
      const request: ImageGenRequest = {
        prompt: 'A small image',
        width: 256,
        height: 256,
      };

      await expect(provider.generateImage(request)).rejects.toThrow('must be between 320 and 4096');
    });

    it('should reject dimensions above maximum (4096px)', async () => {
      const request: ImageGenRequest = {
        prompt: 'A huge image',
        width: 5000,
        height: 5000,
      };

      await expect(provider.generateImage(request)).rejects.toThrow('must be between 320 and 4096');
    });

    it('should reject total pixel count exceeding limit', async () => {
      const request: ImageGenRequest = {
        prompt: 'A very large image',
        width: 2048,
        height: 2048,
      };

      await expect(provider.generateImage(request)).rejects.toThrow(
        'Total pixel count exceeds maximum'
      );
    });

    it('should use default dimensions when not provided', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64EncodedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      const request: ImageGenRequest = {
        prompt: 'A sunset',
      };

      await provider.generateImage(request);

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.imageGenerationConfig.width).toBe(1024);
      expect(requestBody.imageGenerationConfig.height).toBe(1024);
    });

    it('should use correct model ID', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64EncodedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      const request: ImageGenRequest = {
        prompt: 'A robot',
      };

      await provider.generateImage(request);

      const commandArgs = __mockSend.mock.calls[0][0];
      expect(commandArgs.modelId).toBe('amazon.nova-canvas-v1:0');
    });

    it('should set taskType to TEXT_IMAGE', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64EncodedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      const request: ImageGenRequest = {
        prompt: 'A robot',
      };

      await provider.generateImage(request);

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.taskType).toBe('TEXT_IMAGE');
    });
  });

  describe('Image Editing - INPAINTING', () => {
    beforeEach(() => {
      provider.configure({
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'test-key',
          secretAccessKey: 'test-secret',
        },
      });
    });

    it('should perform inpainting with image and mask', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64EditedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      const response = await provider.editImage({
        image: Buffer.from('sourceImage'),
        mask: Buffer.from('maskImage'),
        prompt: 'Replace with a tree',
      });

      expect(response).toBeDefined();
      expect(response.images).toHaveLength(1);
      expect(response.images[0].data).toBe('base64EditedImageData');
      expect(response.model).toBe('amazon.nova-canvas-v1:0');
    });

    it('should use INPAINTING taskType', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64EditedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      await provider.editImage({
        image: Buffer.from('sourceImage'),
        mask: Buffer.from('maskImage'),
        prompt: 'Replace with a tree',
      });

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.taskType).toBe('INPAINTING');
    });

    it('should reject edit without image', async () => {
      await expect(
        provider.editImage({
          image: '',
          mask: Buffer.from('maskImage'),
          prompt: 'Replace with a tree',
        })
      ).rejects.toThrow('Image is required');
    });

    it('should reject edit without mask', async () => {
      await expect(
        provider.editImage({
          image: Buffer.from('sourceImage'),
          prompt: 'Replace with a tree',
        })
      ).rejects.toThrow('Mask is required for inpainting');
    });

    it('should reject edit with empty prompt', async () => {
      await expect(
        provider.editImage({
          image: Buffer.from('sourceImage'),
          mask: Buffer.from('maskImage'),
          prompt: '',
        })
      ).rejects.toThrow('Prompt cannot be empty');
    });
  });

  describe('Image Editing - OUTPAINTING', () => {
    beforeEach(() => {
      provider.configure({
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'test-key',
          secretAccessKey: 'test-secret',
        },
      });
    });

    it('should perform outpainting with image and mask', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64OutpaintedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      const response = await provider.outpaintImage({
        image: Buffer.from('sourceImage'),
        mask: Buffer.from('maskImage'),
        prompt: 'Extend with a beautiful garden',
      });

      expect(response).toBeDefined();
      expect(response.images).toHaveLength(1);
      expect(response.images[0].data).toBe('base64OutpaintedImageData');
      expect(response.model).toBe('amazon.nova-canvas-v1:0');
    });

    it('should use OUTPAINTING taskType', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64OutpaintedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      await provider.outpaintImage({
        image: Buffer.from('sourceImage'),
        mask: Buffer.from('maskImage'),
        prompt: 'Extend the scene',
      });

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.taskType).toBe('OUTPAINTING');
    });

    it('should support outPaintingMode parameter', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64OutpaintedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      await provider.outpaintImage({
        image: Buffer.from('sourceImage'),
        mask: Buffer.from('maskImage'),
        prompt: 'Extend with mountains',
        outPaintingMode: 'PRECISE',
      });

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.outPaintingParams.outPaintingMode).toBe('PRECISE');
    });

    it('should support negativeText parameter', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64OutpaintedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      await provider.outpaintImage({
        image: Buffer.from('sourceImage'),
        mask: Buffer.from('maskImage'),
        prompt: 'Extend with nature',
        negativeText: 'buildings, urban',
      });

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.outPaintingParams.negativeText).toBe('buildings, urban');
    });

    it('should support maskPrompt instead of mask image', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64OutpaintedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      await provider.outpaintImage({
        image: Buffer.from('sourceImage'),
        prompt: 'Extend to the sides',
        maskPrompt: 'sides of the image',
      });

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.outPaintingParams.maskPrompt).toBe('sides of the image');
    });

    it('should reject outpainting without image', async () => {
      await expect(
        provider.outpaintImage({
          image: '',
          mask: Buffer.from('maskImage'),
          prompt: 'Extend',
        })
      ).rejects.toThrow('Image is required');
    });

    it('should reject outpainting without prompt', async () => {
      await expect(
        provider.outpaintImage({
          image: Buffer.from('sourceImage'),
          mask: Buffer.from('maskImage'),
          prompt: '',
        })
      ).rejects.toThrow('Prompt cannot be empty');
    });

    it('should reject outpainting without mask or maskPrompt', async () => {
      await expect(
        provider.outpaintImage({
          image: Buffer.from('sourceImage'),
          prompt: 'Extend',
        })
      ).rejects.toThrow('Either mask or maskPrompt is required');
    });
  });

  describe('Background Removal', () => {
    beforeEach(() => {
      provider.configure({
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'test-key',
          secretAccessKey: 'test-secret',
        },
      });
    });

    it('should remove background from image', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64TransparentImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      const response = await provider.removeBackground({
        image: Buffer.from('sourceImage'),
      });

      expect(response).toBeDefined();
      expect(response.images).toHaveLength(1);
      expect(response.images[0].data).toBe('base64TransparentImageData');
      expect(response.model).toBe('amazon.nova-canvas-v1:0');
    });

    it('should use BACKGROUND_REMOVAL taskType', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64TransparentImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      await provider.removeBackground({
        image: Buffer.from('sourceImage'),
      });

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.taskType).toBe('BACKGROUND_REMOVAL');
    });

    it('should reject background removal without image', async () => {
      await expect(
        provider.removeBackground({
          image: '',
        })
      ).rejects.toThrow('Image is required');
    });
  });

  describe('Virtual Try-On', () => {
    beforeEach(() => {
      provider.configure({
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'test-key',
          secretAccessKey: 'test-secret',
        },
      });
    });

    it('should perform virtual try-on with source and reference images', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64TryOnImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      const response = await provider.virtualTryOn({
        sourceImage: Buffer.from('personImage'),
        referenceImage: Buffer.from('garmentImage'),
      });

      expect(response).toBeDefined();
      expect(response.images).toHaveLength(1);
      expect(response.images[0].data).toBe('base64TryOnImageData');
      expect(response.model).toBe('amazon.nova-canvas-v1:0');
    });

    it('should use VIRTUAL_TRY_ON taskType', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64TryOnImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      await provider.virtualTryOn({
        sourceImage: Buffer.from('personImage'),
        referenceImage: Buffer.from('garmentImage'),
      });

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.taskType).toBe('VIRTUAL_TRY_ON');
    });

    it('should reject try-on without source image', async () => {
      await expect(
        provider.virtualTryOn({
          sourceImage: '',
          referenceImage: Buffer.from('garmentImage'),
        })
      ).rejects.toThrow('Source image is required');
    });

    it('should reject try-on without reference image', async () => {
      await expect(
        provider.virtualTryOn({
          sourceImage: Buffer.from('personImage'),
          referenceImage: '',
        })
      ).rejects.toThrow('Reference image is required');
    });
  });

  describe('Color-Guided Generation', () => {
    beforeEach(() => {
      provider.configure({
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'test-key',
          secretAccessKey: 'test-secret',
        },
      });
    });

    it('should generate image with color guidance', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64ColorGuidedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      const response = await provider.generateWithColorGuidance({
        prompt: 'A sunset landscape',
        colors: ['#FF8080', '#FFB280', '#FFE680'],
      });

      expect(response).toBeDefined();
      expect(response.images).toHaveLength(1);
      expect(response.images[0].data).toBe('base64ColorGuidedImageData');
      expect(response.model).toBe('amazon.nova-canvas-v1:0');
    });

    it('should use COLOR_GUIDED_GENERATION taskType', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64ColorGuidedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      await provider.generateWithColorGuidance({
        prompt: 'A sunset landscape',
        colors: ['#FF8080', '#FFB280'],
      });

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.taskType).toBe('COLOR_GUIDED_GENERATION');
    });

    it('should support reference image', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64ColorGuidedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      await provider.generateWithColorGuidance({
        prompt: 'A landscape',
        colors: ['#FF8080'],
        referenceImage: Buffer.from('referenceImage'),
      });

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.colorGuidedGenerationParams.referenceImage).toBeDefined();
    });

    it('should support negative text', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64ColorGuidedImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      await provider.generateWithColorGuidance({
        prompt: 'A landscape',
        colors: ['#FF8080'],
        negativeText: 'buildings, urban',
      });

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.colorGuidedGenerationParams.negativeText).toBe('buildings, urban');
    });

    it('should reject without prompt', async () => {
      await expect(
        provider.generateWithColorGuidance({
          prompt: '',
          colors: ['#FF8080'],
        })
      ).rejects.toThrow('Prompt cannot be empty');
    });

    it('should reject without colors', async () => {
      await expect(
        provider.generateWithColorGuidance({
          prompt: 'A landscape',
          colors: [],
        })
      ).rejects.toThrow('At least one color is required');
    });
  });

  describe('Image Variation', () => {
    beforeEach(() => {
      provider.configure({
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'test-key',
          secretAccessKey: 'test-secret',
        },
      });
    });

    it('should generate image variation', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64VariationImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      const response = await provider.generateVariation({
        images: [Buffer.from('sourceImage')],
        similarityStrength: 0.7,
      });

      expect(response).toBeDefined();
      expect(response.images).toHaveLength(1);
      expect(response.images[0].data).toBe('base64VariationImageData');
      expect(response.model).toBe('amazon.nova-canvas-v1:0');
    });

    it('should use IMAGE_VARIATION taskType', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64VariationImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      await provider.generateVariation({
        images: [Buffer.from('sourceImage')],
        similarityStrength: 0.7,
      });

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.taskType).toBe('IMAGE_VARIATION');
    });

    it('should support text prompt', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64VariationImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      await provider.generateVariation({
        images: [Buffer.from('sourceImage')],
        prompt: 'Make it more vibrant',
        similarityStrength: 0.7,
      });

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.imageVariationParams.text).toBe('Make it more vibrant');
    });

    it('should support multiple input images', async () => {
      const mockResponse = {
        body: new TextEncoder().encode(
          JSON.stringify({
            images: ['base64VariationImageData'],
          })
        ),
      };
      __mockSend.mockResolvedValue(mockResponse);

      await provider.generateVariation({
        images: [Buffer.from('image1'), Buffer.from('image2')],
        similarityStrength: 0.7,
      });

      const commandArgs = __mockSend.mock.calls[0][0];
      const requestBody = JSON.parse(commandArgs.body);
      expect(requestBody.imageVariationParams.images).toHaveLength(2);
    });

    it('should validate similarityStrength range', async () => {
      await expect(
        provider.generateVariation({
          images: [Buffer.from('sourceImage')],
          similarityStrength: 0.1,
        })
      ).rejects.toThrow('Similarity strength must be between 0.2 and 1.0');
    });

    it('should reject without images', async () => {
      await expect(
        provider.generateVariation({
          images: [],
          similarityStrength: 0.7,
        })
      ).rejects.toThrow('At least one image is required');
    });
  });

  describe('Health Check', () => {
    it('should return false when not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true when configured', async () => {
      provider.configure({
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'test-key',
          secretAccessKey: 'test-secret',
        },
      });

      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      provider.configure({
        region: 'us-east-1',
        credentials: {
          accessKeyId: 'test-key',
          secretAccessKey: 'test-secret',
        },
      });
    });

    it('should handle AWS API errors', async () => {
      __mockSend.mockRejectedValue(new Error('AWS API Error'));

      const request: ImageGenRequest = {
        prompt: 'A sunset',
      };

      await expect(provider.generateImage(request)).rejects.toThrow('AWS API Error');
    });

    it('should handle malformed response', async () => {
      __mockSend.mockResolvedValue({
        body: new TextEncoder().encode('invalid json'),
      });

      const request: ImageGenRequest = {
        prompt: 'A sunset',
      };

      await expect(provider.generateImage(request)).rejects.toThrow();
    });

    it('should handle response without images', async () => {
      __mockSend.mockResolvedValue({
        body: new TextEncoder().encode(JSON.stringify({})),
      });

      const request: ImageGenRequest = {
        prompt: 'A sunset',
      };

      await expect(provider.generateImage(request)).rejects.toThrow('No images returned from API');
    });
  });
});
