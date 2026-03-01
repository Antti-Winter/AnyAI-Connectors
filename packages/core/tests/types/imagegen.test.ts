/**
 * Tests for Image Generation types
 * @packageDocumentation
 */

import { describe, it, expect } from 'vitest';
import type {
  ImageGenProviderConfig,
  ImageGenRequest,
  ImageGenResponse,
  ImageFormat,
  ImageSize,
  ImageStyle,
} from '../../src/types/imagegen.js';

describe('ImageGenProviderConfig', () => {
  it('should accept valid configuration', () => {
    const config: ImageGenProviderConfig = {
      apiKey: 'test-key',
      model: 'dall-e-3',
      defaultSize: '1024x1024',
      defaultQuality: 'hd',
    };

    expect(config.model).toBe('dall-e-3');
    expect(config.defaultSize).toBe('1024x1024');
    expect(config.defaultQuality).toBe('hd');
  });

  it('should extend AIProviderConfig', () => {
    const config: ImageGenProviderConfig = {
      apiKey: 'test-key',
      timeout: 60000,
    };

    expect(config.apiKey).toBe('test-key');
    expect(config.timeout).toBe(60000);
  });
});

describe('ImageGenRequest', () => {
  it('should create basic request', () => {
    const request: ImageGenRequest = {
      prompt: 'A beautiful sunset over mountains',
    };

    expect(request.prompt).toBe('A beautiful sunset over mountains');
  });

  it('should create request with all options', () => {
    const request: ImageGenRequest = {
      prompt: 'A cat',
      negativePrompt: 'blurry, low quality',
      size: '1024x1024',
      format: 'png',
      quality: 'hd',
      style: 'vivid',
      count: 4,
      seed: 42,
    };

    expect(request.prompt).toBe('A cat');
    expect(request.negativePrompt).toBe('blurry, low quality');
    expect(request.size).toBe('1024x1024');
    expect(request.format).toBe('png');
    expect(request.quality).toBe('hd');
    expect(request.style).toBe('vivid');
    expect(request.count).toBe(4);
    expect(request.seed).toBe(42);
  });

  it('should create img2img request with Buffer sourceImage', () => {
    const imageBuffer = Buffer.from('fake-image-data');
    const request: ImageGenRequest = {
      prompt: 'Transform into a watercolor painting',
      sourceImage: imageBuffer,
      strength: 0.7,
    };

    expect(request.prompt).toBe('Transform into a watercolor painting');
    expect(request.sourceImage).toBe(imageBuffer);
    expect(request.strength).toBe(0.7);
  });

  it('should create img2img request with base64 sourceImage', () => {
    const base64Image = 'iVBORw0KGgoAAAANSUhEUgAAAAUA...';
    const request: ImageGenRequest = {
      prompt: 'Make it anime style',
      sourceImage: base64Image,
      strength: 0.5,
    };

    expect(request.prompt).toBe('Make it anime style');
    expect(request.sourceImage).toBe(base64Image);
    expect(request.strength).toBe(0.5);
  });

  it('should create img2img request with default strength (undefined)', () => {
    const request: ImageGenRequest = {
      prompt: 'Add a sunset background',
      sourceImage: Buffer.from('test'),
    };

    expect(request.sourceImage).toBeDefined();
    expect(request.strength).toBeUndefined(); // Will default to 0.5 in provider
  });

  it('should create img2img request with all img2img options', () => {
    const request: ImageGenRequest = {
      prompt: 'Fantasy landscape',
      negativePrompt: 'blurry, low quality',
      sourceImage: Buffer.from('original-image'),
      strength: 0.8,
      seed: 12345,
      size: '1024x1024',
      format: 'png',
    };

    expect(request.prompt).toBe('Fantasy landscape');
    expect(request.sourceImage).toBeDefined();
    expect(request.strength).toBe(0.8);
    expect(request.seed).toBe(12345);
  });

  it('should allow text-to-image without sourceImage (backward compatible)', () => {
    const request: ImageGenRequest = {
      prompt: 'A beautiful sunset',
      // No sourceImage = regular text-to-image
    };

    expect(request.prompt).toBe('A beautiful sunset');
    expect(request.sourceImage).toBeUndefined();
    expect(request.strength).toBeUndefined();
  });
});

describe('ImageGenResponse', () => {
  it('should create response with single image', () => {
    const response: ImageGenResponse = {
      images: [
        {
          url: 'https://example.com/image.png',
          format: 'png',
          size: '1024x1024',
        },
      ],
      model: 'dall-e-3',
      revisedPrompt: 'A beautiful cat sitting on a windowsill',
    };

    expect(response.images).toHaveLength(1);
    expect(response.images[0].url).toBe('https://example.com/image.png');
    expect(response.model).toBe('dall-e-3');
    expect(response.revisedPrompt).toBeDefined();
  });

  it('should create response with multiple images', () => {
    const response: ImageGenResponse = {
      images: [
        { url: 'https://example.com/1.png', format: 'png', size: '512x512' },
        { url: 'https://example.com/2.png', format: 'png', size: '512x512' },
        { url: 'https://example.com/3.png', format: 'png', size: '512x512' },
      ],
      model: 'stable-diffusion-xl',
    };

    expect(response.images).toHaveLength(3);
    expect(response.revisedPrompt).toBeUndefined();
  });

  it('should create response with base64 data', () => {
    const response: ImageGenResponse = {
      images: [
        {
          data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
          format: 'png',
          size: '1024x1024',
        },
      ],
      model: 'dall-e-3',
    };

    expect(response.images[0].data).toBeDefined();
    expect(response.images[0].url).toBeUndefined();
  });
});

describe('ImageFormat', () => {
  it('should accept all valid formats', () => {
    const formats: ImageFormat[] = ['png', 'jpeg', 'webp'];

    formats.forEach((format) => {
      const f: ImageFormat = format;
      expect(f).toBe(format);
    });
  });
});

describe('ImageSize', () => {
  it('should accept standard sizes', () => {
    const sizes: ImageSize[] = ['256x256', '512x512', '1024x1024', '1024x1792', '1792x1024'];

    sizes.forEach((size) => {
      const s: ImageSize = size;
      expect(s).toBe(size);
    });
  });
});

describe('ImageStyle', () => {
  it('should accept valid styles', () => {
    const styles: ImageStyle[] = ['natural', 'vivid'];

    styles.forEach((style) => {
      const st: ImageStyle = style;
      expect(st).toBe(style);
    });
  });
});
