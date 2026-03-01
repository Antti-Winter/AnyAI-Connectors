# @anyai/stability-ai

Stability AI provider for the AnyAI platform. Access Stable Diffusion models including SDXL, SD3, Core, and Ultra for high-quality image generation, editing, and manipulation.

## Features

- ✅ **Multiple Models**: Core, Ultra, SD3 Medium/Large/Turbo
- ✅ **Text-to-Image**: High-quality image generation
- ✅ **Image-to-Image**: Transform existing images
- ✅ **Inpainting**: Replace specific areas with masks
- ✅ **Outpainting**: Extend images beyond their borders
- ✅ **Style Presets**: 17+ artistic styles
- ✅ **Advanced Controls**: CFG scale, steps, seed control
- ✅ **ControlNet**: Sketch, structure, and style guidance
- ✅ **Upscaling**: Conservative, creative, fast modes
- ✅ **Editing Tools**: Background removal, search-and-replace, erase

## Installation

```bash
pnpm add @anyai/stability-ai @anyai/core
```

## Basic Usage

```typescript
import { StabilityAIProvider } from '@anyai/stability-ai';

// Initialize provider
const provider = new StabilityAIProvider();

// Configure with Stability AI API key
provider.configure({
  apiKey: process.env.STABILITY_API_KEY,
  model: 'core', // or 'ultra', 'sd3-large', etc.
});

// Generate an image
const response = await provider.generateImage({
  prompt: 'A majestic mountain landscape at golden hour',
  aspectRatio: '16:9',
  stylePreset: 'photographic',
});

console.log('Generated image URL:', response.images[0].url);
```

## Available Models

| Model             | Best For        | Quality   | Speed     | Cost   |
| ----------------- | --------------- | --------- | --------- | ------ |
| `core`            | General purpose | High      | Fast      | Low    |
| `ultra`           | Maximum quality | Highest   | Slow      | High   |
| `sd3-large`       | Best overall    | Very High | Medium    | Medium |
| `sd3-large-turbo` | Fast generation | High      | Very Fast | Low    |
| `sd3-medium`      | Balanced        | High      | Fast      | Low    |

## Style Presets

- `3d-model`: 3D rendered style
- `analog-film`: Analog film aesthetic
- `anime`: Anime/manga style
- `cinematic`: Cinematic look
- `comic-book`: Comic book art
- `digital-art`: Digital artwork
- `enhance`: Enhanced details
- `fantasy-art`: Fantasy illustration
- `isometric`: Isometric perspective
- `line-art`: Line drawing
- `low-poly`: Low-poly 3D
- `neon-punk`: Cyberpunk neon
- `origami`: Paper art
- `photographic`: Realistic photo
- `pixel-art`: Retro pixel art
- `tile-texture`: Seamless texture

## Text-to-Image Generation

```typescript
const response = await provider.generateImage({
  prompt: 'A futuristic cyberpunk city at night',
  negativePrompt: 'blurry, low quality, distorted',
  aspectRatio: '16:9',
  stylePreset: 'neon-punk',
  seed: 12345, // For reproducible results
});
```

## Image-to-Image

Transform an existing image:

```typescript
const response = await provider.generateImage({
  prompt: 'Transform into a watercolor painting',
  image: inputImageBuffer, // Buffer or base64
  strength: 0.7, // 0.0-1.0: How much to change the image
});
```

## Inpainting

Replace specific areas using a mask:

```typescript
const response = await provider.editImage({
  image: originalImage,
  mask: maskImage, // White = replace, Black = keep
  prompt: 'A beautiful sunset sky',
});
```

## Outpainting

Extend images beyond their borders:

```typescript
const response = await provider.editImage({
  image: originalImage,
  prompt: 'Extend the scenery naturally',
  left: 512, // Pixels to extend left
  right: 512,
  up: 0,
  down: 0,
});
```

## Advanced Controls (SD3 Models)

### CFG Scale

Control how strictly the model follows the prompt:

```typescript
const response = await provider.generateImage({
  prompt: 'A dragon',
  cfgScale: 7, // 1-35: Higher = stricter adherence to prompt
});
```

### Steps

Control generation quality/detail:

```typescript
const response = await provider.generateImage({
  prompt: 'Detailed portrait',
  steps: 50, // 10-150: More steps = more detail (slower)
});
```

### Negative Prompts

Specify what to avoid:

```typescript
const response = await provider.generateImage({
  prompt: 'A beautiful landscape',
  negativePrompt: 'people, cars, buildings, text, watermark',
});
```

## Configuration Options

```typescript
provider.configure({
  apiKey: 'your-stability-api-key',
  model: 'sd3-large', // Default model
  defaultAspectRatio: '16:9',
  defaultStylePreset: 'photographic',
  cfgScale: 7, // CFG scale (1-35)
  steps: 30, // Diffusion steps (10-150)
  baseURL: 'https://api.stability.ai/v2beta',
  timeout: 120000,
});
```

## Aspect Ratios

Supported aspect ratios:

- `1:1` - Square (1024x1024)
- `16:9` - Landscape (1344x768)
- `21:9` - Ultra-wide (1536x640)
- `2:3` - Portrait (832x1216)
- `3:2` - Landscape (1216x832)
- `4:5` - Portrait (896x1152)
- `5:4` - Landscape (1152x896)
- `9:16` - Vertical (768x1344)
- `9:21` - Ultra-tall (640x1536)

## Error Handling

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.generateImage({
    prompt: 'A sunset',
  });
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Error code:', error.code);
    console.error('Message:', error.message);
    console.error('Provider:', error.provider);
  }
}
```

## Pricing

Stability AI pricing varies by model:

- **Core**: ~$0.02 per image
- **SD3 Medium**: ~$0.035 per image
- **SD3 Large**: ~$0.065 per image
- **Ultra**: ~$0.08 per image

Visit https://stability.ai/pricing for current pricing.

## Getting an API Key

1. Visit https://platform.stability.ai
2. Sign up or log in
3. Navigate to API Keys
4. Create a new API key
5. Use the key in your configuration

## Best Practices

1. **Use Negative Prompts**: Improve quality by specifying what to avoid
2. **Experiment with CFG Scale**: 7-12 typically works best
3. **Steps vs Speed**: 20-40 steps balance quality and speed
4. **Style Presets**: Use presets for consistent artistic direction
5. **Seed for Consistency**: Use the same seed for variations
6. **Aspect Ratio**: Choose based on use case (social media, prints, etc.)

## License

MIT

## Links

- [Stability AI Platform](https://platform.stability.ai)
- [API Documentation](https://platform.stability.ai/docs/api-reference)
- [Pricing](https://stability.ai/pricing)
