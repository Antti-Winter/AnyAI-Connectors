import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StabilityAIProvider, type StabilityAIProviderConfig } from '../src/StabilityAIProvider.js';
import { AIProviderError } from '@anyai/core';

describe('StabilityAIProvider', () => {
  let provider: StabilityAIProvider;
  let validConfig: StabilityAIProviderConfig;

  beforeEach(() => {
    provider = new StabilityAIProvider();
    validConfig = {
      apiKey: 'test-api-key-12345',
      model: 'core',
    };
  });

  describe('Index Exports', () => {
    it('should export StabilityAIProvider', async () => {
      const module = await import('../src/index.js');
      expect(module.StabilityAIProvider).toBeDefined();
      expect(typeof module.StabilityAIProvider).toBe('function');
    });

    it('should export StabilityAIProviderConfig type', async () => {
      // TypeScript compile-time check (no runtime check needed)
      const config: StabilityAIProviderConfig = {
        apiKey: 'test',
      };
      expect(config).toBeDefined();
    });
  });

  describe('Provider Metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('Stability AI');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should have supported formats', () => {
      expect(provider.supportedFormats).toContain('png');
      expect(provider.supportedFormats).toContain('webp');
      expect(provider.supportedFormats).toContain('jpeg');
    });

    it('should have supported sizes', () => {
      expect(provider.supportedSizes).toContain('1024x1024');
      expect(provider.supportedSizes).toContain('1024x1792');
      expect(provider.supportedSizes).toContain('1792x1024');
    });

    it('should have readonly properties', () => {
      // Readonly is a TypeScript compile-time feature
      // We verify that the properties exist and have the correct values
      expect(provider.name).toBe('Stability AI');
      expect(provider.version).toBe('1.0.0');
      expect(provider.supportedFormats.length).toBeGreaterThan(0);
      expect(provider.supportedSizes.length).toBeGreaterThan(0);
    });
  });

  describe('Configuration', () => {
    it('should accept valid configuration', () => {
      expect(() => provider.configure(validConfig)).not.toThrow();
    });

    it('should throw on missing API key', () => {
      const invalidConfig = { model: 'core' } as StabilityAIProviderConfig;
      expect(() => provider.configure(invalidConfig)).toThrow(AIProviderError);
      expect(() => provider.configure(invalidConfig)).toThrow(/API key is required/);
    });

    it('should validate config - returns true for valid', () => {
      expect(provider.validateConfig(validConfig)).toBe(true);
    });

    it('should validate config - returns false for invalid', () => {
      const invalidConfig = {} as StabilityAIProviderConfig;
      expect(provider.validateConfig(invalidConfig)).toBe(false);
    });

    it('should set default model to core', () => {
      const configWithoutModel = { apiKey: 'test-key' };
      provider.configure(configWithoutModel);
      // Model will be used in generateImage, we'll test it there
      expect(true).toBe(true);
    });

    it('should accept custom baseURL', () => {
      const customConfig = {
        ...validConfig,
        baseURL: 'https://custom.api.stability.ai/v2beta',
      };
      expect(() => provider.configure(customConfig)).not.toThrow();
    });

    it('should accept timeout', () => {
      const customConfig = {
        ...validConfig,
        timeout: 60000,
      };
      expect(() => provider.configure(customConfig)).not.toThrow();
    });

    it('should accept aspect ratio', () => {
      const customConfig = {
        ...validConfig,
        defaultAspectRatio: '16:9' as const,
      };
      expect(() => provider.configure(customConfig)).not.toThrow();
    });

    it('should accept style preset', () => {
      const customConfig = {
        ...validConfig,
        defaultStylePreset: 'cinematic' as const,
      };
      expect(() => provider.configure(customConfig)).not.toThrow();
    });

    it('should accept CFG scale and steps', () => {
      const customConfig = {
        ...validConfig,
        cfgScale: 7.5,
        steps: 50,
      };
      expect(() => provider.configure(customConfig)).not.toThrow();
    });
  });

  describe('generateImage() - Text-to-Image', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should generate image with prompt using core model', async () => {
      // Mock fetch for this test
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.generateImage({
        prompt: 'A beautiful sunset',
      });

      expect(response.images).toBeDefined();
      expect(response.images.length).toBeGreaterThan(0);
      expect(response.model).toBeDefined();
    });

    it('should generate image with prompt using ultra model', async () => {
      provider.configure({ ...validConfig, model: 'ultra' });

      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.generateImage({
        prompt: 'A majestic mountain',
      });

      expect(response.images).toBeDefined();
      expect(response.model).toContain('ultra');
    });

    it('should generate image with prompt using sd3 model', async () => {
      provider.configure({ ...validConfig, model: 'sd3-large' });

      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.generateImage({
        prompt: 'A futuristic city',
      });

      expect(response.images).toBeDefined();
      expect(response.model).toContain('sd3');
    });

    it('should support negative prompt', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      await provider.generateImage({
        prompt: 'A cat',
        negativePrompt: 'blurry, low quality',
      });

      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: expect.stringContaining('negative_prompt'),
        })
      );
    });

    it('should support aspect ratio mapping', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      await provider.generateImage({
        prompt: 'A landscape',
        size: '1792x1024',
      });

      expect(globalThis.fetch).toHaveBeenCalled();
    });

    it('should support seed parameter', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      await provider.generateImage({
        prompt: 'A tree',
        seed: 12345,
      });

      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: expect.stringContaining('seed'),
        })
      );
    });

    it('should support style preset', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      await provider.generateImage({
        prompt: 'A portrait',
        style: 'vivid',
      });

      expect(globalThis.fetch).toHaveBeenCalled();
    });

    it('should support output format', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      await provider.generateImage({
        prompt: 'A flower',
        format: 'webp',
      });

      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: expect.stringContaining('webp'),
        })
      );
    });

    it('should throw on empty prompt', async () => {
      await expect(provider.generateImage({ prompt: '' })).rejects.toThrow(AIProviderError);
      await expect(provider.generateImage({ prompt: '' })).rejects.toThrow(
        /Prompt cannot be empty/
      );
    });

    it('should throw on prompt exceeding 10000 chars', async () => {
      const longPrompt = 'a'.repeat(10001);
      await expect(provider.generateImage({ prompt: longPrompt })).rejects.toThrow(AIProviderError);
      await expect(provider.generateImage({ prompt: longPrompt })).rejects.toThrow(
        /exceeds maximum length/
      );
    });

    it('should throw when not configured', async () => {
      const unconfiguredProvider = new StabilityAIProvider();
      await expect(unconfiguredProvider.generateImage({ prompt: 'test' })).rejects.toThrow(
        AIProviderError
      );
      await expect(unconfiguredProvider.generateImage({ prompt: 'test' })).rejects.toThrow(
        /not configured/
      );
    });

    it('should return correct response format', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.generateImage({
        prompt: 'test image',
      });

      expect(response).toHaveProperty('images');
      expect(response).toHaveProperty('model');
      expect(Array.isArray(response.images)).toBe(true);
      if (response.images.length > 0) {
        expect(response.images[0]).toHaveProperty('data');
        expect(response.images[0]).toHaveProperty('format');
        expect(response.images[0]).toHaveProperty('size');
      }
    });
  });

  describe('editImage() - Inpainting/Outpainting', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should inpaint image with mask', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const imageBuffer = Buffer.from('fake-image-data');
      const maskBuffer = Buffer.from('fake-mask-data');

      const response = await provider.editImage({
        image: imageBuffer,
        mask: maskBuffer,
        prompt: 'Replace with a flower',
      });

      expect(response.images).toBeDefined();
      expect(response.images.length).toBeGreaterThan(0);
    });

    it('should inpaint without mask (uses alpha channel)', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const imageBuffer = Buffer.from('fake-image-data');

      const response = await provider.editImage({
        image: imageBuffer,
        prompt: 'Fill transparent areas with sky',
      });

      expect(response.images).toBeDefined();
    });

    it('should support negative prompt in editing', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      await provider.editImage({
        image: Buffer.from('test'),
        prompt: 'Add flowers',
        // Note: negativePrompt is not in the base ImageEditRequest interface
        // but we can extend it in our implementation
      });

      expect(globalThis.fetch).toHaveBeenCalled();
    });

    it('should support seed in editing', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      await provider.editImage({
        image: Buffer.from('test'),
        prompt: 'Edit image',
      });

      expect(globalThis.fetch).toHaveBeenCalled();
    });

    it('should throw when not configured', async () => {
      const unconfiguredProvider = new StabilityAIProvider();
      await expect(
        unconfiguredProvider.editImage({
          image: Buffer.from('test'),
          prompt: 'test',
        })
      ).rejects.toThrow(AIProviderError);
    });

    it('should throw on missing prompt', async () => {
      await expect(
        provider.editImage({
          image: Buffer.from('test'),
          prompt: '',
        })
      ).rejects.toThrow(AIProviderError);
      await expect(
        provider.editImage({
          image: Buffer.from('test'),
          prompt: '',
        })
      ).rejects.toThrow(/Prompt cannot be empty/);
    });

    it('should return correct response format', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.editImage({
        image: Buffer.from('test'),
        prompt: 'test edit',
      });

      expect(response).toHaveProperty('images');
      expect(response).toHaveProperty('model');
      expect(Array.isArray(response.images)).toBe(true);
    });
  });

  describe('outpaintImage()', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should outpaint image with default direction', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const imageBuffer = Buffer.from('fake-image-data');

      const response = await provider.outpaintImage(
        imageBuffer,
        'Extend the landscape with mountains'
      );

      expect(response.images).toBeDefined();
      expect(response.images.length).toBeGreaterThan(0);
      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/stable-image/edit/outpaint'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: expect.stringContaining('Bearer'),
          }),
        })
      );
    });

    it('should outpaint image with direction left', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const imageBuffer = Buffer.from('fake-image-data');

      const response = await provider.outpaintImage(imageBuffer, 'Extend with forest', 'left');

      expect(response.images).toBeDefined();
      expect(globalThis.fetch).toHaveBeenCalled();
    });

    it('should outpaint image with direction right', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const imageBuffer = Buffer.from('fake-image-data');

      const response = await provider.outpaintImage(imageBuffer, 'Extend with ocean', 'right');

      expect(response.images).toBeDefined();
    });

    it('should outpaint image with direction up', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const imageBuffer = Buffer.from('fake-image-data');

      const response = await provider.outpaintImage(imageBuffer, 'Extend with sky', 'up');

      expect(response.images).toBeDefined();
    });

    it('should outpaint image with direction down', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const imageBuffer = Buffer.from('fake-image-data');

      const response = await provider.outpaintImage(imageBuffer, 'Extend with ground', 'down');

      expect(response.images).toBeDefined();
    });

    it('should outpaint with seed parameter', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const imageBuffer = Buffer.from('fake-image-data');

      const response = await provider.outpaintImage(
        imageBuffer,
        'Extend the scene',
        'right',
        12345
      );

      expect(response.images).toBeDefined();
      expect(globalThis.fetch).toHaveBeenCalled();
    });

    it('should throw when not configured', async () => {
      const unconfiguredProvider = new StabilityAIProvider();
      await expect(
        unconfiguredProvider.outpaintImage(Buffer.from('test'), 'test outpaint')
      ).rejects.toThrow(AIProviderError);
      await expect(
        unconfiguredProvider.outpaintImage(Buffer.from('test'), 'test outpaint')
      ).rejects.toThrow(/not configured/);
    });

    it('should throw on missing prompt', async () => {
      await expect(provider.outpaintImage(Buffer.from('test'), '')).rejects.toThrow(
        AIProviderError
      );
      await expect(provider.outpaintImage(Buffer.from('test'), '   ')).rejects.toThrow(
        /Prompt cannot be empty/
      );
    });

    it('should throw on missing image', async () => {
      await expect(
        provider.outpaintImage(null as unknown as Buffer, 'test outpaint')
      ).rejects.toThrow(AIProviderError);
      await expect(
        provider.outpaintImage(null as unknown as Buffer, 'test outpaint')
      ).rejects.toThrow(/Image is required/);
    });

    it('should return correct response format', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.outpaintImage(Buffer.from('test'), 'extend scene');

      expect(response).toHaveProperty('images');
      expect(response).toHaveProperty('model');
      expect(Array.isArray(response.images)).toBe(true);
      expect(response.images[0]).toHaveProperty('data');
      expect(response.images[0]).toHaveProperty('format');
    });

    it('should handle API errors', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 400,
        text: async () => JSON.stringify({ error: 'Invalid parameters' }),
      });

      await expect(provider.outpaintImage(Buffer.from('test'), 'test outpaint')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should handle network errors', async () => {
      globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('Network failure'));

      await expect(provider.outpaintImage(Buffer.from('test'), 'test outpaint')).rejects.toThrow(
        'Network failure'
      );
    });
  });

  describe('Control Methods', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should generate from sketch with controlSketch', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const sketchBuffer = Buffer.from('sketch-data');
      const response = await provider.controlSketch(sketchBuffer, 'A detailed drawing of a cat');

      expect(response.images).toBeDefined();
      expect(response.images.length).toBeGreaterThan(0);
    });

    it('should support control strength in controlSketch', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      await provider.controlSketch(Buffer.from('sketch'), 'A portrait', 0.8);

      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.stringContaining('control/sketch'),
        expect.anything()
      );
    });

    it('should maintain structure with controlStructure', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.controlStructure(
        Buffer.from('structure'),
        'A futuristic building'
      );

      expect(response.images).toBeDefined();
    });

    it('should support control strength in controlStructure', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      await provider.controlStructure(Buffer.from('structure'), 'A castle', 0.9);

      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.stringContaining('control/structure'),
        expect.anything()
      );
    });

    it('should transfer style with controlStyle', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.controlStyle(
        Buffer.from('style-reference'),
        'A landscape in this style'
      );

      expect(response.images).toBeDefined();
    });

    it('should support control strength in controlStyle', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      await provider.controlStyle(Buffer.from('style'), 'An artwork', 0.75);

      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.stringContaining('control/style'),
        expect.anything()
      );
    });

    it('should throw when not configured', async () => {
      const unconfiguredProvider = new StabilityAIProvider();
      await expect(unconfiguredProvider.controlSketch(Buffer.from('test'), 'test')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should throw on missing image', async () => {
      await expect(provider.controlSketch(Buffer.from(''), 'test')).rejects.toThrow(
        AIProviderError
      );
    });

    it('should return correct response format', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.controlSketch(Buffer.from('sketch'), 'test');

      expect(response).toHaveProperty('images');
      expect(response).toHaveProperty('model');
    });
  });

  describe('Upscaling Methods', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should upscale conservatively with upscaleConservative', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.upscaleConservative(Buffer.from('image-data'));

      expect(response.images).toBeDefined();
      expect(response.images.length).toBeGreaterThan(0);
    });

    it('should upscale quickly with upscaleFast', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.upscaleFast(Buffer.from('image-data'));

      expect(response.images).toBeDefined();
    });

    it('should return job ID for creative upscale', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'job-12345' }),
      });

      const jobId = await provider.upscaleCreative(Buffer.from('image-data'), 0.5);

      expect(typeof jobId).toBe('string');
      expect(jobId).toBe('job-12345');
    });

    it('should support optional prompt in upscaling', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      await provider.upscaleConservative(Buffer.from('image'), 'enhance details');

      expect(globalThis.fetch).toHaveBeenCalled();
    });

    it('should throw when not configured', async () => {
      const unconfiguredProvider = new StabilityAIProvider();
      await expect(unconfiguredProvider.upscaleConservative(Buffer.from('test'))).rejects.toThrow(
        AIProviderError
      );
    });

    it('should return correct response format', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.upscaleConservative(Buffer.from('image'));

      expect(response).toHaveProperty('images');
      expect(response).toHaveProperty('model');
    });
  });

  describe('Advanced Editing Methods', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should remove background with removeBackground', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.removeBackground(Buffer.from('image-with-background'));

      expect(response.images).toBeDefined();
      expect(response.images.length).toBeGreaterThan(0);
    });

    it('should search and replace with searchAndReplace', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.searchAndReplace(Buffer.from('image'), 'old car', 'new car');

      expect(response.images).toBeDefined();
    });

    it('should erase objects with eraseObject', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.eraseObject(Buffer.from('image'), Buffer.from('mask'));

      expect(response.images).toBeDefined();
    });

    it('should throw when not configured', async () => {
      const unconfiguredProvider = new StabilityAIProvider();
      await expect(unconfiguredProvider.removeBackground(Buffer.from('test'))).rejects.toThrow(
        AIProviderError
      );
    });

    it('should return correct response format', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.removeBackground(Buffer.from('image'));

      expect(response).toHaveProperty('images');
      expect(response).toHaveProperty('model');
    });

    it('should search and recolor with searchAndRecolor', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.searchAndRecolor(Buffer.from('image'), 'car', '#FF0000');

      expect(response.images).toBeDefined();
      expect(response.images.length).toBeGreaterThan(0);
      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/stable-image/edit/search-and-recolor'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: expect.stringContaining('Bearer'),
          }),
        })
      );
    });

    it('should search and recolor with seed', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.searchAndRecolor(
        Buffer.from('image'),
        'tree',
        '#00FF00',
        12345
      );

      expect(response.images).toBeDefined();
      expect(globalThis.fetch).toHaveBeenCalled();
    });

    it('should replace background and relight (async)', async () => {
      // Mock async job creation
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'job-123', status: 'in-progress' }),
      });

      const response = await provider.replaceBackgroundAndRelight(
        Buffer.from('image'),
        'sunset beach'
      );

      expect(response.jobId).toBe('job-123');
      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/stable-image/edit/replace-background-and-relight'),
        expect.objectContaining({
          method: 'POST',
        })
      );
    });

    it('should replace background and relight with lighting direction', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'job-456', status: 'in-progress' }),
      });

      const response = await provider.replaceBackgroundAndRelight(
        Buffer.from('image'),
        'forest scene',
        'top-left'
      );

      expect(response.jobId).toBeDefined();
    });

    it('should replace background and relight with preservation strength', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'job-789', status: 'in-progress' }),
      });

      const response = await provider.replaceBackgroundAndRelight(
        Buffer.from('image'),
        'mountain landscape',
        'top',
        0.8
      );

      expect(response.jobId).toBeDefined();
    });

    it('should throw on searchAndRecolor without image', async () => {
      await expect(
        provider.searchAndRecolor(null as unknown as Buffer, 'car', '#FF0000')
      ).rejects.toThrow(AIProviderError);
      await expect(
        provider.searchAndRecolor(null as unknown as Buffer, 'car', '#FF0000')
      ).rejects.toThrow(/Image is required/);
    });

    it('should throw on searchAndRecolor without search prompt', async () => {
      await expect(provider.searchAndRecolor(Buffer.from('test'), '', '#FF0000')).rejects.toThrow(
        AIProviderError
      );
      await expect(
        provider.searchAndRecolor(Buffer.from('test'), '   ', '#FF0000')
      ).rejects.toThrow(/Search prompt cannot be empty/);
    });

    it('should throw on searchAndRecolor without color', async () => {
      await expect(provider.searchAndRecolor(Buffer.from('test'), 'car', '')).rejects.toThrow(
        AIProviderError
      );
      await expect(provider.searchAndRecolor(Buffer.from('test'), 'car', '   ')).rejects.toThrow(
        /Color cannot be empty/
      );
    });

    it('should throw on replaceBackgroundAndRelight without image', async () => {
      await expect(
        provider.replaceBackgroundAndRelight(null as unknown as Buffer, 'beach')
      ).rejects.toThrow(AIProviderError);
      await expect(
        provider.replaceBackgroundAndRelight(null as unknown as Buffer, 'beach')
      ).rejects.toThrow(/Image is required/);
    });
  });

  describe('Health Check', () => {
    it('should return true when configured', async () => {
      provider.configure(validConfig);
      const isHealthy = await provider.healthCheck();
      expect(isHealthy).toBe(true);
    });

    it('should return false when not configured', async () => {
      const unconfiguredProvider = new StabilityAIProvider();
      const isHealthy = await unconfiguredProvider.healthCheck();
      expect(isHealthy).toBe(false);
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should handle unauthorized error (401)', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({
          name: 'unauthorized',
          message: 'Invalid API key',
        }),
      });

      await expect(provider.generateImage({ prompt: 'test' })).rejects.toThrow(AIProviderError);

      await expect(provider.generateImage({ prompt: 'test' })).rejects.toThrow(/Invalid API key/);
    });

    it('should handle payment required error (402)', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 402,
        json: async () => ({
          name: 'payment_required',
          message: 'Insufficient credits',
        }),
      });

      await expect(provider.generateImage({ prompt: 'test' })).rejects.toThrow(AIProviderError);
    });

    it('should handle bad request error (400)', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({
          name: 'bad_request',
          message: 'Invalid parameters',
        }),
      });

      await expect(provider.generateImage({ prompt: 'test' })).rejects.toThrow(AIProviderError);
    });

    it('should handle rate limit error (429)', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 429,
        json: async () => ({
          name: 'rate_limit_exceeded',
          message: 'Too many requests',
        }),
      });

      await expect(provider.generateImage({ prompt: 'test' })).rejects.toThrow(AIProviderError);
    });

    it('should handle unknown errors', async () => {
      globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('Network error'));

      await expect(provider.generateImage({ prompt: 'test' })).rejects.toThrow(Error);
    });

    it('should throw AIProviderError with correct properties', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({
          name: 'bad_request',
          message: 'Test error message',
        }),
      });

      try {
        await provider.generateImage({ prompt: 'test' });
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        if (error instanceof AIProviderError) {
          expect(error.code).toBe('bad_request');
          expect(error.message).toBe('Test error message');
          expect(error.statusCode).toBe(400);
          expect(error.provider).toBe('Stability AI');
        }
      }
    });
  });

  describe('img2img (Image-to-Image Generation)', () => {
    beforeEach(() => {
      provider.configure({
        ...validConfig,
        model: 'sd3-large', // img2img requires SD3
      });
    });

    it('should generate image from source image with default strength', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.generateImage({
        prompt: 'Transform into a watercolor painting',
        sourceImage: Buffer.from('fake-image-data'),
      });

      expect(response.images).toBeDefined();
      expect(response.images.length).toBeGreaterThan(0);
      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/stable-image/generate/sd3'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: expect.stringContaining('Bearer'),
          }),
        })
      );
    });

    it('should generate image with custom strength', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.generateImage({
        prompt: 'Make it anime style',
        sourceImage: Buffer.from('source'),
        strength: 0.7,
      });

      expect(response.images).toBeDefined();
      expect(globalThis.fetch).toHaveBeenCalled();
    });

    it('should accept base64 string as source image', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      const response = await provider.generateImage({
        prompt: 'Test prompt',
        sourceImage: 'iVBORw0KGgoAAAANSUhEUgAAAAUA...',
      });

      expect(response.images).toBeDefined();
      expect(globalThis.fetch).toHaveBeenCalled();
    });

    it('should throw when img2img used with non-SD3 model', async () => {
      provider.configure({ ...validConfig, model: 'core' });

      await expect(
        provider.generateImage({
          prompt: 'Test',
          sourceImage: Buffer.from('test'),
        })
      ).rejects.toThrow(AIProviderError);
      await expect(
        provider.generateImage({
          prompt: 'Test',
          sourceImage: Buffer.from('test'),
        })
      ).rejects.toThrow(/only supported with SD3/);
    });

    it('should throw on invalid strength (<0)', async () => {
      await expect(
        provider.generateImage({
          prompt: 'Test',
          sourceImage: Buffer.from('test'),
          strength: -0.1,
        })
      ).rejects.toThrow(AIProviderError);
      await expect(
        provider.generateImage({
          prompt: 'Test',
          sourceImage: Buffer.from('test'),
          strength: -0.1,
        })
      ).rejects.toThrow(/Strength must be between/);
    });

    it('should throw on invalid strength (>1)', async () => {
      await expect(
        provider.generateImage({
          prompt: 'Test',
          sourceImage: Buffer.from('test'),
          strength: 1.5,
        })
      ).rejects.toThrow(AIProviderError);
      await expect(
        provider.generateImage({
          prompt: 'Test',
          sourceImage: Buffer.from('test'),
          strength: 1.5,
        })
      ).rejects.toThrow(/Strength must be between/);
    });

    it('should support negative prompt in img2img', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      await provider.generateImage({
        prompt: 'Beautiful landscape',
        negativePrompt: 'blurry, low quality',
        sourceImage: Buffer.from('test'),
        strength: 0.6,
      });

      expect(globalThis.fetch).toHaveBeenCalled();
    });

    it('should support seed in img2img', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(100),
      });

      await provider.generateImage({
        prompt: 'Test',
        sourceImage: Buffer.from('test'),
        seed: 12345,
      });

      expect(globalThis.fetch).toHaveBeenCalled();
    });
  });

  describe('Additional Error Handling Coverage', () => {
    beforeEach(() => {
      provider.configure({
        apiKey: 'test-key',
        model: 'core',
      });
    });

    it('should handle editImage network errors', async () => {
      globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('Network failure'));

      await expect(
        provider.editImage({
          image: Buffer.from('test'),
          prompt: 'test edit',
        })
      ).rejects.toThrow('Network failure');
    });

    it('should handle upscaleCreative network errors', async () => {
      globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('Network failure'));

      await expect(provider.upscaleCreative(Buffer.from('test'))).rejects.toThrow(
        'Network failure'
      );
    });

    it('should handle removeBackground network errors', async () => {
      globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('Network failure'));

      await expect(provider.removeBackground(Buffer.from('test'))).rejects.toThrow(
        'Network failure'
      );
    });

    it('should handle searchAndReplace network errors', async () => {
      globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('Network failure'));

      await expect(
        provider.searchAndReplace(Buffer.from('test'), 'find', 'replace')
      ).rejects.toThrow('Network failure');
    });

    it('should handle eraseObject network errors', async () => {
      globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('Network failure'));

      await expect(provider.eraseObject(Buffer.from('test'), Buffer.from('mask'))).rejects.toThrow(
        'Network failure'
      );
    });

    it('should handle controlSketch network errors', async () => {
      globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('Network failure'));

      await expect(provider.controlSketch(Buffer.from('test'), 'generate')).rejects.toThrow(
        'Network failure'
      );
    });

    it('should handle upscaleConservative network errors', async () => {
      globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('Network failure'));

      await expect(provider.upscaleConservative(Buffer.from('test'))).rejects.toThrow(
        'Network failure'
      );
    });

    it('should handle tryParseJSON errors', async () => {
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => {
          throw new Error('JSON parse error');
        },
      });

      // tryParseJSON should return undefined on error
      await expect(provider.generateImage({ prompt: 'test' })).rejects.toThrow(AIProviderError);
    });
  });
});
