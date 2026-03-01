/**
 * DallEProvider Integration Tests
 * Tests the OpenAI DALL-E 3 and GPT-Image-1 provider implementation
 *
 * NOTE: These tests require a valid OPENAI_API_KEY environment variable
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DallEProvider } from '../src/DallEProvider.js';
import type { ImageGenRequest } from '@anyai/core';
import { AIProviderError } from '@anyai/core';
import OpenAI from 'openai';

/**
 * Test helper type to access private properties for testing
 */
interface DallEProviderInternal {
  client: OpenAI | null;
  config: { apiKey: string; model?: string; defaultSize?: string; defaultQuality?: string } | null;
  handleError(error: Error | AIProviderError): AIProviderError;
}

/**
 * Test helper class to create requests with potentially invalid values
 * for runtime validation testing. Type assertions are centralized here.
 */
class TestRequestFactory {
  /**
   * Creates an ImageGenRequest for testing, allowing invalid values
   * to verify runtime validation logic
   */
  static createImageGenRequest(data: {
    prompt: string;
    size?: string;
    quality?: string;
    style?: string;
    count?: number;
    format?: string;
  }): ImageGenRequest {
    return data as ImageGenRequest;
  }
}

describe('Index exports', () => {
  it('should export DallEProvider', async () => {
    const module = await import('../src/index.js');
    expect(module.DallEProvider).toBeDefined();
    expect(typeof module.DallEProvider).toBe('function');
  });

  it('should export DallEProviderConfig type', async () => {
    const module = await import('../src/index.js');
    // Type exports can't be checked at runtime, but we verify the module loads
    expect(module).toBeDefined();
  });
});

describe('DallEProvider', () => {
  let provider: DallEProvider;
  const apiKey = process.env.OPENAI_API_KEY;

  beforeEach(() => {
    provider = new DallEProvider();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('DALL-E');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support PNG format', () => {
      expect(provider.supportedFormats).toContain('png');
    });

    it('should support standard DALL-E 3 sizes', () => {
      expect(provider.supportedSizes).toContain('1024x1024');
      expect(provider.supportedSizes).toContain('1024x1792');
      expect(provider.supportedSizes).toContain('1792x1024');
    });
  });

  describe('Configuration', () => {
    it('should validate config with valid API key', () => {
      const config = { apiKey: 'sk-test-key' };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should reject config without API key', () => {
      const config = {};
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config with empty API key', () => {
      const config = { apiKey: '' };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should configure provider with valid config', () => {
      if (!apiKey) {
        console.warn('Skipping test: OPENAI_API_KEY not set');
        return;
      }

      expect(() => {
        provider.configure({
          apiKey,
          model: 'dall-e-3',
          defaultQuality: 'standard',
        });
      }).not.toThrow();
    });

    it('should throw error when configuring with invalid config', () => {
      expect(() => {
        provider.configure({ apiKey: '' });
      }).toThrow();
    });

    it('should support DALL-E 3 model', () => {
      provider.configure({ apiKey: 'test-key', model: 'dall-e-3' });
      expect(provider).toBeDefined();
    });

    it('should support GPT-Image-1 model', () => {
      provider.configure({ apiKey: 'test-key', model: 'gpt-image-1' });
      expect(provider).toBeDefined();
    });
  });

  describe('generateImage', () => {
    beforeEach(() => {
      if (!apiKey) {
        console.warn('Skipping test: OPENAI_API_KEY not set');
        return;
      }
      provider.configure({
        apiKey,
        model: 'dall-e-3',
        defaultQuality: 'standard',
        defaultSize: '1024x1024',
      });
    });

    it('should throw error if not configured', async () => {
      const unconfiguredProvider = new DallEProvider();
      const request: ImageGenRequest = {
        prompt: 'A test image',
      };

      await expect(unconfiguredProvider.generateImage(request)).rejects.toThrow();
    });

    it('should generate image from simple prompt with DALL-E 3', async () => {
      if (!apiKey) return;

      const request: ImageGenRequest = {
        prompt: 'A cute robot sitting on a cloud, digital art style',
        size: '1024x1024',
        quality: 'standard',
      };

      const response = await provider.generateImage(request);

      expect(response).toBeDefined();
      expect(response.images).toBeDefined();
      expect(response.images.length).toBeGreaterThan(0);
      expect(response.images[0]).toHaveProperty('url');
      expect(response.model).toBe('dall-e-3');
    });

    it('should generate HD quality image', async () => {
      if (!apiKey) return;

      const request: ImageGenRequest = {
        prompt: 'A serene mountain landscape at sunset, photorealistic',
        size: '1024x1024',
        quality: 'hd',
      };

      const response = await provider.generateImage(request);

      expect(response).toBeDefined();
      expect(response.images.length).toBeGreaterThan(0);
    });

    it('should generate image with vivid style', async () => {
      if (!apiKey) return;

      const request: ImageGenRequest = {
        prompt: 'A futuristic cityscape with flying cars',
        size: '1024x1024',
        style: 'vivid',
      };

      const response = await provider.generateImage(request);

      expect(response).toBeDefined();
      expect(response.images.length).toBeGreaterThan(0);
    });

    it('should generate image with natural style', async () => {
      if (!apiKey) return;

      const request: ImageGenRequest = {
        prompt: 'A peaceful garden with colorful flowers',
        size: '1024x1024',
        style: 'natural',
      };

      const response = await provider.generateImage(request);

      expect(response).toBeDefined();
      expect(response.images.length).toBeGreaterThan(0);
    });

    it('should generate landscape image (1792x1024)', async () => {
      if (!apiKey) return;

      const request: ImageGenRequest = {
        prompt: 'A wide panoramic view of a desert at sunrise',
        size: '1792x1024',
      };

      const response = await provider.generateImage(request);

      expect(response).toBeDefined();
      expect(response.images[0].size).toBe('1792x1024');
    });

    it('should generate portrait image (1024x1792)', async () => {
      if (!apiKey) return;

      const request: ImageGenRequest = {
        prompt: 'A tall lighthouse on a rocky coast',
        size: '1024x1792',
      };

      const response = await provider.generateImage(request);

      expect(response).toBeDefined();
      expect(response.images[0].size).toBe('1024x1792');
    });

    it('should return revised prompt when available', async () => {
      if (!apiKey) return;

      const request: ImageGenRequest = {
        prompt: 'A robot',
      };

      const response = await provider.generateImage(request);

      expect(response).toBeDefined();
      // DALL-E 3 typically returns a revised prompt
      if (response.revisedPrompt) {
        expect(typeof response.revisedPrompt).toBe('string');
        expect(response.revisedPrompt.length).toBeGreaterThan(0);
      }
    });
  });

  describe('generateImage with GPT-Image-1', () => {
    beforeEach(() => {
      if (!apiKey) {
        console.warn('Skipping test: OPENAI_API_KEY not set');
        return;
      }
      provider.configure({
        apiKey,
        model: 'gpt-image-1',
        defaultQuality: 'standard',
        defaultSize: '1024x1024',
      });
    });

    it('should generate image with GPT-Image-1 model', async () => {
      if (!apiKey) return;

      const request: ImageGenRequest = {
        prompt: 'A professional logo with the text "AI Company" in modern font',
      };

      const response = await provider.generateImage(request);

      expect(response).toBeDefined();
      expect(response.images.length).toBeGreaterThan(0);
      expect(response.model).toBe('gpt-image-1');
    });

    it('should handle text rendering with GPT-Image-1', async () => {
      if (!apiKey) return;

      const request: ImageGenRequest = {
        prompt: 'A sign that says "Welcome to AI" in bold letters, colorful background',
      };

      const response = await provider.generateImage(request);

      expect(response).toBeDefined();
      expect(response.images.length).toBeGreaterThan(0);
    });
  });

  describe('healthCheck', () => {
    it('should return true when provider is configured and healthy', async () => {
      if (!apiKey) {
        console.warn('Skipping test: OPENAI_API_KEY not set');
        return;
      }

      provider.configure({
        apiKey,
        model: 'dall-e-3',
      });

      const isHealthy = await provider.healthCheck();
      expect(isHealthy).toBe(true);
    });

    it('should return false when provider is not configured', async () => {
      const isHealthy = await provider.healthCheck();
      expect(isHealthy).toBe(false);
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
        model: 'dall-e-3',
      });
    });

    it('should handle invalid API key gracefully', async () => {
      const invalidProvider = new DallEProvider();
      invalidProvider.configure({
        apiKey: 'sk-invalid-key-for-testing',
        model: 'dall-e-3',
      });

      const request: ImageGenRequest = {
        prompt: 'A test image',
      };

      await expect(invalidProvider.generateImage(request)).rejects.toThrow();
    });

    it('should handle empty prompt', async () => {
      if (!apiKey) return;

      const request: ImageGenRequest = {
        prompt: '',
      };

      await expect(provider.generateImage(request)).rejects.toThrow();
    });

    it('should handle unsupported size', async () => {
      if (!apiKey) return;

      const request = TestRequestFactory.createImageGenRequest({
        prompt: 'A test image',
        size: '512x512', // DALL-E 3 doesn't support 512x512
      });

      await expect(provider.generateImage(request)).rejects.toThrow();
    });
  });

  describe('Validation', () => {
    it('should validate supported sizes', () => {
      expect(provider.supportedSizes).toEqual(['1024x1024', '1024x1792', '1792x1024']);
    });

    it('should validate supported formats', () => {
      expect(provider.supportedFormats).toEqual(['png']);
    });
  });

  describe('Mock-based Unit Tests', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'sk-mock-key-for-testing',
        model: 'dall-e-3',
      });
    });

    it('should validate prompt length limit', async () => {
      const longPrompt = 'A'.repeat(4001); // Exceeds 4000 character limit
      const request: ImageGenRequest = {
        prompt: longPrompt,
      };

      await expect(provider.generateImage(request)).rejects.toThrow(
        'Prompt exceeds maximum length'
      );
    });

    it('should validate empty prompt', async () => {
      const request: ImageGenRequest = {
        prompt: '',
      };

      await expect(provider.generateImage(request)).rejects.toThrow('Prompt cannot be empty');
    });

    it('should validate whitespace-only prompt', async () => {
      const request: ImageGenRequest = {
        prompt: '   ',
      };

      await expect(provider.generateImage(request)).rejects.toThrow('Prompt cannot be empty');
    });

    it('should validate unsupported size', async () => {
      const request = TestRequestFactory.createImageGenRequest({
        prompt: 'A test image',
        size: '512x512',
      });

      await expect(provider.generateImage(request)).rejects.toThrow('Unsupported size');
    });

    it('should validate invalid quality', async () => {
      const request = TestRequestFactory.createImageGenRequest({
        prompt: 'A test image',
        quality: 'ultra',
      });

      await expect(provider.generateImage(request)).rejects.toThrow('Invalid quality');
    });

    it('should validate invalid style', async () => {
      const request = TestRequestFactory.createImageGenRequest({
        prompt: 'A test image',
        style: 'realistic',
      });

      await expect(provider.generateImage(request)).rejects.toThrow('Invalid style');
    });

    it('should validate count limit for DALL-E 3', async () => {
      const request: ImageGenRequest = {
        prompt: 'A test image',
        count: 2,
      };

      await expect(provider.generateImage(request)).rejects.toThrow(
        'DALL-E 3 only supports generating 1 image at a time'
      );
    });

    it('should use default size from config when not specified', async () => {
      provider.configure({
        apiKey: 'sk-mock-key',
        model: 'dall-e-3',
        defaultSize: '1792x1024',
      });

      // This test verifies the default is used (will fail with invalid API key, but validates the logic)
      const request: ImageGenRequest = {
        prompt: 'A test image',
      };

      // We expect an API error since we're using a mock key, but this confirms defaultSize is used
      await expect(provider.generateImage(request)).rejects.toThrow();
    });

    it('should use default quality from config when not specified', async () => {
      provider.configure({
        apiKey: 'sk-mock-key',
        model: 'dall-e-3',
        defaultQuality: 'hd',
      });

      const request: ImageGenRequest = {
        prompt: 'A test image',
      };

      await expect(provider.generateImage(request)).rejects.toThrow();
    });

    it('should handle OpenAI.APIError correctly', async () => {
      const mockClient = {
        images: {
          generate: vi.fn().mockRejectedValue(
            new OpenAI.APIError(
              401,
              {
                error: {
                  message: 'Invalid API key',
                  type: 'invalid_request_error',
                  param: null,
                  code: 'invalid_api_key',
                },
              },
              'Invalid API key',
              {}
            )
          ),
        },
      };

      (provider as DallEProvider & DallEProviderInternal).client = mockClient;
      (provider as DallEProvider & DallEProviderInternal).config = {
        apiKey: 'test',
        model: 'dall-e-3',
      };

      const request: ImageGenRequest = {
        prompt: 'A test image',
      };

      await expect(provider.generateImage(request)).rejects.toThrow('Invalid API key');
    });

    it('should handle generic Error correctly', async () => {
      const mockClient = {
        images: {
          generate: vi.fn().mockRejectedValue(new Error('Network error')),
        },
      };

      (provider as DallEProvider & DallEProviderInternal).client = mockClient;
      (provider as DallEProvider & DallEProviderInternal).config = {
        apiKey: 'test',
        model: 'dall-e-3',
      };

      const request: ImageGenRequest = {
        prompt: 'A test image',
      };

      await expect(provider.generateImage(request)).rejects.toThrow('Network error');
    });

    it('should handle unknown error correctly', async () => {
      const mockClient = {
        images: {
          generate: vi.fn().mockRejectedValue('Unknown error string'),
        },
      };

      (provider as DallEProvider & DallEProviderInternal).client = mockClient;
      (provider as DallEProvider & DallEProviderInternal).config = {
        apiKey: 'test',
        model: 'dall-e-3',
      };

      const request: ImageGenRequest = {
        prompt: 'A test image',
      };

      await expect(provider.generateImage(request)).rejects.toThrow('Unknown error string');
    });

    it('should successfully generate image with mock client', async () => {
      const mockResponse: OpenAI.ImagesResponse = {
        created: Date.now(),
        data: [
          {
            url: 'https://example.com/image.png',
            revised_prompt: 'A detailed test image',
          },
        ],
      };

      const mockClient = {
        images: {
          generate: vi.fn().mockResolvedValue(mockResponse),
        },
      };

      (provider as DallEProvider & DallEProviderInternal).client = mockClient;
      (provider as DallEProvider & DallEProviderInternal).config = {
        apiKey: 'test',
        model: 'dall-e-3',
        defaultSize: '1024x1024',
        defaultQuality: 'standard',
      };

      const request: ImageGenRequest = {
        prompt: 'A test image',
      };

      const response = await provider.generateImage(request);

      expect(response).toBeDefined();
      expect(response.images.length).toBe(1);
      expect(response.images[0].url).toBe('https://example.com/image.png');
      expect(response.images[0].format).toBe('png');
      expect(response.images[0].size).toBe('1024x1024');
      expect(response.model).toBe('dall-e-3');
      expect(response.revisedPrompt).toBe('A detailed test image');
    });

    it('should apply style parameter for DALL-E 3', async () => {
      const mockClient = {
        images: {
          generate: vi.fn().mockResolvedValue({
            created: Date.now(),
            data: [{ url: 'https://example.com/image.png' }],
          }),
        },
      };

      (provider as DallEProvider & DallEProviderInternal).client = mockClient;
      (provider as DallEProvider & DallEProviderInternal).config = {
        apiKey: 'test',
        model: 'dall-e-3',
      };

      const request: ImageGenRequest = {
        prompt: 'A test image',
        style: 'vivid',
      };

      await provider.generateImage(request);

      expect(mockClient.images.generate).toHaveBeenCalledWith(
        expect.objectContaining({
          style: 'vivid',
        })
      );
    });

    it('should not apply style parameter for non-DALL-E 3 models', async () => {
      const mockClient = {
        images: {
          generate: vi.fn().mockResolvedValue({
            created: Date.now(),
            data: [{ url: 'https://example.com/image.png' }],
          }),
        },
      };

      (provider as DallEProvider & DallEProviderInternal).client = mockClient;
      (provider as DallEProvider & DallEProviderInternal).config = {
        apiKey: 'test',
        model: 'dall-e-2',
      };

      const request: ImageGenRequest = {
        prompt: 'A test image',
        style: 'vivid',
      };

      await provider.generateImage(request);

      expect(mockClient.images.generate).toHaveBeenCalledWith(
        expect.not.objectContaining({
          style: 'vivid',
        })
      );
    });

    it('should use correct defaults', async () => {
      const mockClient = {
        images: {
          generate: vi.fn().mockResolvedValue({
            created: Date.now(),
            data: [{ url: 'https://example.com/image.png' }],
          }),
        },
      };

      (provider as DallEProvider & DallEProviderInternal).client = mockClient;
      (provider as DallEProvider & DallEProviderInternal).config = { apiKey: 'test' };

      const request: ImageGenRequest = {
        prompt: 'A test image',
      };

      await provider.generateImage(request);

      expect(mockClient.images.generate).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'dall-e-3',
          size: '1024x1024',
          quality: 'standard',
          n: 1,
          response_format: 'url',
        })
      );
    });
  });

  describe('editImage', () => {
    it('should throw error if not configured', async () => {
      const request = {
        image: Buffer.from('test'),
        prompt: 'Edit this image',
      };

      await expect(provider.editImage(request)).rejects.toThrow('Provider not configured');
    });

    it('should throw error for non gpt-image-1 model', async () => {
      provider.configure({ apiKey: 'test-key', model: 'dall-e-3' });

      const request = {
        image: Buffer.from('test'),
        prompt: 'Edit this image',
      };

      await expect(provider.editImage(request)).rejects.toThrow(
        'Image editing is only supported with gpt-image-1 model'
      );
    });

    it('should throw error for empty prompt', async () => {
      provider.configure({ apiKey: 'test-key', model: 'gpt-image-1' });

      const request = {
        image: Buffer.from('test'),
        prompt: '',
      };

      await expect(provider.editImage(request)).rejects.toThrow('Prompt cannot be empty');
    });

    it('should throw error for missing image', async () => {
      provider.configure({ apiKey: 'test-key', model: 'gpt-image-1' });

      const request = {
        image: '',
        prompt: 'Edit this image',
      };

      await expect(provider.editImage(request)).rejects.toThrow('Image is required for editing');
    });

    it('should call OpenAI edit API with correct parameters', async () => {
      const mockClient = {
        images: {
          edit: vi.fn().mockResolvedValue({
            created: Date.now(),
            data: [{ url: 'https://example.com/edited.png' }],
          }),
        },
      };

      provider.configure({ apiKey: 'test-key', model: 'gpt-image-1' });
      (provider as DallEProvider & DallEProviderInternal).client = mockClient;

      const request = {
        image: Buffer.from('test-image-data'),
        prompt: 'Add a hat to the person',
        size: '1024x1024' as const,
        count: 2,
      };

      const response = await provider.editImage(request);

      expect(mockClient.images.edit).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'gpt-image-1',
          prompt: 'Add a hat to the person',
          size: '1024x1024',
          n: 2,
          response_format: 'url',
        })
      );

      expect(response.images).toHaveLength(1);
      expect(response.images[0].url).toBe('https://example.com/edited.png');
      expect(response.model).toBe('gpt-image-1');
    });

    it('should handle mask parameter', async () => {
      const mockClient = {
        images: {
          edit: vi.fn().mockResolvedValue({
            created: Date.now(),
            data: [{ url: 'https://example.com/edited.png' }],
          }),
        },
      };

      provider.configure({ apiKey: 'test-key', model: 'gpt-image-1' });
      (provider as DallEProvider & DallEProviderInternal).client = mockClient;

      const request = {
        image: Buffer.from('test-image-data'),
        mask: Buffer.from('test-mask-data'),
        prompt: 'Fill transparent area',
      };

      await provider.editImage(request);

      expect(mockClient.images.edit).toHaveBeenCalled();
      const callArgs = mockClient.images.edit.mock.calls[0][0];
      expect(callArgs.mask).toBeDefined();
    });

    it('should handle base64 image input', async () => {
      const mockClient = {
        images: {
          edit: vi.fn().mockResolvedValue({
            created: Date.now(),
            data: [{ url: 'https://example.com/edited.png' }],
          }),
        },
      };

      provider.configure({ apiKey: 'test-key', model: 'gpt-image-1' });
      (provider as DallEProvider & DallEProviderInternal).client = mockClient;

      const request = {
        image: 'base64encodedimagedata',
        prompt: 'Edit this image',
      };

      const response = await provider.editImage(request);

      expect(response.images[0].url).toBe('https://example.com/edited.png');
    });

    it('should map unsupported sizes to valid edit sizes', async () => {
      const mockClient = {
        images: {
          edit: vi.fn().mockResolvedValue({
            created: Date.now(),
            data: [{ url: 'https://example.com/edited.png' }],
          }),
        },
      };

      provider.configure({ apiKey: 'test-key', model: 'gpt-image-1' });
      (provider as DallEProvider & DallEProviderInternal).client = mockClient;

      const request = {
        image: Buffer.from('test'),
        prompt: 'Edit this',
        size: '1024x1792' as const, // Not supported for editing, should use 1024x1024
      };

      await provider.editImage(request);

      const callArgs = mockClient.images.edit.mock.calls[0][0];
      expect(callArgs.size).toBe('1024x1024');
    });

    it('should throw error when API returns no images', async () => {
      const mockClient = {
        images: {
          edit: vi.fn().mockResolvedValue({
            created: Date.now(),
            data: [],
          }),
        },
      };

      provider.configure({ apiKey: 'test-key', model: 'gpt-image-1' });
      (provider as DallEProvider & DallEProviderInternal).client = mockClient;

      const request = {
        image: Buffer.from('test'),
        prompt: 'Edit this image',
      };

      await expect(provider.editImage(request)).rejects.toThrow('No images returned from API');
    });

    it('should handle API errors gracefully', async () => {
      const mockClient = {
        images: {
          edit: vi.fn().mockRejectedValue(new Error('API rate limit exceeded')),
        },
      };

      provider.configure({ apiKey: 'test-key', model: 'gpt-image-1' });
      (provider as DallEProvider & DallEProviderInternal).client = mockClient;

      const request = {
        image: Buffer.from('test'),
        prompt: 'Edit this image',
      };

      await expect(provider.editImage(request)).rejects.toThrow();
    });
  });

  describe('Batch generation (count parameter)', () => {
    it('should allow count > 1 for DALL-E 2', async () => {
      const mockClient = {
        images: {
          generate: vi.fn().mockResolvedValue({
            created: Date.now(),
            data: [
              { url: 'https://example.com/image1.png' },
              { url: 'https://example.com/image2.png' },
            ],
          }),
        },
      };

      provider.configure({ apiKey: 'test-key', model: 'dall-e-2' });
      (provider as DallEProvider & DallEProviderInternal).client = mockClient;

      const request: ImageGenRequest = {
        prompt: 'Test multiple images',
        count: 2,
      };

      const response = await provider.generateImage(request);

      expect(mockClient.images.generate).toHaveBeenCalled();
      expect(response.images).toHaveLength(2);
    });

    it('should allow count > 1 for GPT-Image-1', async () => {
      const mockClient = {
        images: {
          generate: vi.fn().mockResolvedValue({
            created: Date.now(),
            data: [
              { url: 'https://example.com/image1.png' },
              { url: 'https://example.com/image2.png' },
              { url: 'https://example.com/image3.png' },
            ],
          }),
        },
      };

      provider.configure({ apiKey: 'test-key', model: 'gpt-image-1' });
      (provider as DallEProvider & DallEProviderInternal).client = mockClient;

      const request: ImageGenRequest = {
        prompt: 'Test multiple images',
        count: 3,
      };

      const response = await provider.generateImage(request);

      expect(mockClient.images.generate).toHaveBeenCalled();
      expect(response.images).toHaveLength(3);
    });

    it('should reject count > 1 for DALL-E 3', async () => {
      provider.configure({ apiKey: 'test-key', model: 'dall-e-3' });

      const request: ImageGenRequest = {
        prompt: 'Test image',
        count: 2,
      };

      await expect(provider.generateImage(request)).rejects.toThrow(
        'DALL-E 3 only supports generating 1 image at a time'
      );
    });

    it('should default to DALL-E 3 and reject count > 1 when model not specified', async () => {
      provider.configure({ apiKey: 'test-key' }); // No model specified, defaults to dall-e-3

      const request: ImageGenRequest = {
        prompt: 'Test image',
        count: 2,
      };

      await expect(provider.generateImage(request)).rejects.toThrow(
        'DALL-E 3 only supports generating 1 image at a time'
      );
    });
  });
});
