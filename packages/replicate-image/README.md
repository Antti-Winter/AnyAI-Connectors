# @anyai/replicate-image

Replicate Image Generation provider for the AnyAI unified AI framework, supporting FLUX 1.1 Pro, Ideogram V3, Recraft V3, and Bytedance Seedream-3 models.

## Overview

`@anyai/replicate-image` provides a TypeScript implementation of asynchronous image generation using Replicate's prediction API. It implements the `IAsyncImageGenProvider` interface from `@anyai/core`, enabling job-based image generation with polling support.

## Installation

```bash
npm install @anyai/replicate-image @anyai/core
# or
pnpm add @anyai/replicate-image @anyai/core
# or
yarn add @anyai/replicate-image @anyai/core
```

## Supported Models

### FLUX 1.1 Pro

- **Capabilities**: High-quality image generation with advanced controls
- **Special Features**:
  - FLUX Redux (image-to-image via `sourceImage`)
  - Custom dimensions (256-1440px, multiples of 32)
  - Aspect ratio control
- **Pricing**: $0.04 per image

### Ideogram V3 Balanced

- **Capabilities**: Text rendering specialist
- **Special Features**:
  - Accurate text rendering in images
  - 60+ style presets
  - Magic prompt enhancement
  - Negative prompt support
  - Resolution override
- **Pricing**: $0.08 per image

### Recraft V3

- **Capabilities**: Vector and SVG generation
- **Special Features**:
  - SVG/vector output
  - Multiple artistic styles (realistic, digital illustration, pixel art, hand-drawn)
  - Custom dimensions
- **Pricing**: $0.05 per image

### Bytedance Seedream-3

- **Capabilities**: Advanced image generation
- **Pricing**: $0.06 per image

## Quick Start

```typescript
import { ReplicateImageProvider } from '@anyai/replicate-image';

// Initialize provider
const provider = new ReplicateImageProvider();

// Configure with API key
await provider.configure({
  apiKey: process.env.REPLICATE_API_TOKEN!,
  model: 'flux-1.1-pro', // or 'ideogram-v3', 'recraft-v3', 'bytedance-seedream-3'
  timeout: 600000, // 10 minutes (optional)
});

// Generate image (async job-based)
const job = await provider.startGeneration({
  prompt: 'A serene mountain landscape at sunset with vibrant colors',
  size: '1024x1024',
  quality: 'standard',
  n: 1,
});

console.log(`Job started: ${job.jobId}`);

// Wait for completion
const response = await provider.waitForCompletion(job.jobId, {
  pollInterval: 2000, // 2 seconds
  timeout: 600000, // 10 minutes
});

console.log(`Image URL: ${response.images[0].url}`);
```

## Advanced Usage

### FLUX 1.1 Pro with FLUX Redux (image-to-image)

```typescript
await provider.configure({
  apiKey: process.env.REPLICATE_API_TOKEN!,
  model: 'flux-1.1-pro',
});

const job = await provider.startGeneration({
  prompt: 'Same scene but in cyberpunk style',
  sourceImage: 'https://example.com/original-image.jpg', // FLUX Redux
  size: '1024x1024',
  quality: 'hd',
  n: 1,
});

const response = await provider.waitForCompletion(job.jobId);
```

### FLUX 1.1 Pro with Custom Dimensions

```typescript
const job = await provider.startGeneration({
  prompt: 'A wide panoramic landscape',
  width: 1440, // 256-1440px, must be multiple of 32
  height: 768, // 256-1440px, must be multiple of 32
  quality: 'hd',
  n: 1,
});
```

### Ideogram V3 with Text Rendering

```typescript
await provider.configure({
  apiKey: process.env.REPLICATE_API_TOKEN!,
  model: 'ideogram-v3',
});

const job = await provider.startGeneration({
  prompt: 'A vintage movie poster with the text "ADVENTURE AWAITS"',
  style: 'design', // One of 60+ style presets
  negativePrompt: 'blurry, low quality, distorted text',
  size: '1024x1024',
  n: 1,
});

const response = await provider.waitForCompletion(job.jobId);
```

### Recraft V3 for Vector/SVG Generation

```typescript
await provider.configure({
  apiKey: process.env.REPLICATE_API_TOKEN!,
  model: 'recraft-v3',
});

const job = await provider.startGeneration({
  prompt: 'A minimalist logo of a mountain peak',
  style: 'digital_illustration', // 'realistic_image', 'pixel_art', 'hand_drawn', 'any'
  width: 1024,
  height: 1024,
  n: 1,
});

const response = await provider.waitForCompletion(job.jobId);
// response.images[0].url contains SVG or raster image
```

### Manual Job Status Polling

```typescript
const job = await provider.startGeneration({
  prompt: 'A futuristic cityscape',
  size: '1024x1024',
  n: 1,
});

// Poll manually
while (true) {
  const status = await provider.getJobStatus(job.jobId);

  console.log(`Status: ${status.status}`);

  if (status.status === 'succeeded') {
    console.log('Images:', status.results);
    break;
  } else if (status.status === 'failed') {
    console.error('Generation failed:', status.error);
    break;
  }

  // Wait before next poll
  await new Promise((resolve) => setTimeout(resolve, 2000));
}
```

### Cancel a Running Job

```typescript
const job = await provider.startGeneration({
  prompt: 'A complex scene',
  size: '1024x1024',
  n: 1,
});

// Cancel after 10 seconds if not completed
setTimeout(async () => {
  await provider.cancelJob(job.jobId);
  console.log('Job cancelled');
}, 10000);
```

## API Reference

### `ReplicateImageProvider`

#### Methods

##### `configure(config: ReplicateImageProviderConfig): Promise<void>`

Configure the provider with API credentials and settings.

**Parameters:**

- `config.apiKey` (string, required): Replicate API token
- `config.model` (ReplicateModel, optional): Model to use (default: 'flux-1.1-pro')
- `config.timeout` (number, optional): Request timeout in milliseconds (default: 600000)

##### `startGeneration(request: ImageGenRequest): Promise<AsyncImageGenJob>`

Start an asynchronous image generation job.

**Parameters:**

- `request.prompt` (string, required): Text description of the image
- `request.sourceImage` (string | Buffer, optional): Source image for FLUX Redux (FLUX only)
- `request.size` (ImageSize, optional): Predefined size ('1024x1024', '1024x1792', '1792x1024')
- `request.width` (number, optional): Custom width (FLUX/Recraft: 256-1440px, multiple of 32)
- `request.height` (number, optional): Custom height (FLUX/Recraft: 256-1440px, multiple of 32)
- `request.quality` ('standard' | 'hd', optional): Image quality
- `request.style` (string, optional): Style preset (Ideogram/Recraft)
- `request.negativePrompt` (string, optional): Negative prompt (Ideogram)
- `request.n` (number, optional): Number of images to generate (default: 1)

**Returns:** `AsyncImageGenJob` with `jobId`, `status`, `createdAt`

##### `getJobStatus(jobId: string): Promise<AsyncImageGenStatus>`

Get the current status of a generation job.

**Returns:** `AsyncImageGenStatus` with `status`, `progress`, `results`, `error`

##### `waitForCompletion(jobId: string, options?: WaitOptions): Promise<ImageGenResponse>`

Wait for a job to complete and return the final result.

**Parameters:**

- `options.pollInterval` (number, optional): Polling interval in ms (default: 2000)
- `options.timeout` (number, optional): Max wait time in ms (default: 600000)
- `options.onProgress` (callback, optional): Progress callback

**Returns:** `ImageGenResponse` with generated images

##### `cancelJob(jobId: string): Promise<void>`

Cancel a running generation job.

##### `validateConfig(config: ImageGenProviderConfig): boolean`

Validate provider configuration.

## Model-Specific Parameters

### FLUX 1.1 Pro

```typescript
{
  prompt: string;
  sourceImage?: string | Buffer; // FLUX Redux
  width?: number;  // 256-1440px, multiple of 32
  height?: number; // 256-1440px, multiple of 32
  size?: ImageSize; // Overridden by width/height
  quality?: 'standard' | 'hd';
  seed?: number;
}
```

### Ideogram V3

```typescript
{
  prompt: string;
  style?: string; // 60+ presets: 'auto', 'general', 'realistic', 'design', etc.
  negativePrompt?: string;
  width?: number;  // Custom resolution
  height?: number; // Custom resolution
  size?: ImageSize;
  seed?: number;
}
```

### Recraft V3

```typescript
{
  prompt: string;
  style?: 'realistic_image' | 'digital_illustration' | 'pixel_art' | 'hand_drawn' | 'any';
  width?: number;
  height?: number;
  size?: ImageSize;
}
```

## Error Handling

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const job = await provider.startGeneration({ prompt: '...' });
  const response = await provider.waitForCompletion(job.jobId);
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error(`Error code: ${error.code}`);
    console.error(`Status: ${error.statusCode}`);
    console.error(`Provider: ${error.provider}`);
    console.error(`Message: ${error.message}`);
  }
}
```

### Common Error Codes

- `INVALID_CONFIG`: Invalid provider configuration
- `NOT_CONFIGURED`: Provider not configured (call `configure()` first)
- `API_ERROR`: Replicate API error
- `INVALID_REQUEST`: Invalid generation request
- `JOB_TIMEOUT`: Job exceeded timeout limit
- `JOB_FAILED`: Generation failed
- `JOB_CANCELLED`: Job was cancelled

## TypeScript Support

Full TypeScript support with strict type checking:

```typescript
import type { ReplicateModel, ReplicateImageProviderConfig } from '@anyai/replicate-image';

import type {
  ImageGenRequest,
  ImageGenResponse,
  AsyncImageGenJob,
  AsyncImageGenStatus,
} from '@anyai/core';
```

## Testing

The package includes comprehensive tests with mocked Replicate API:

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Watch mode
pnpm test:watch
```

**Note:** Tests use mocked Replicate SDK to avoid API costs during development. Integration tests with real API keys will be added once API credentials are available.

## Environment Variables

```bash
REPLICATE_API_TOKEN=r8_...  # Your Replicate API token
```

Get your API token from: https://replicate.com/account/api-tokens

## Capabilities Registry

For AI-readable metadata about this provider, install the capabilities package:

```bash
pnpm add @anyai/replicate-image-capabilities
```

See [`@anyai/replicate-image-capabilities`](../replicate-image-capabilities) for details.

## Related Packages

- `@anyai/core` - Core types and interfaces
- `@anyai/replicate-image-capabilities` - Provider capabilities metadata
- `@anyai/dall-e` - DALL-E image generation provider
- `@anyai/stability-ai` - Stability AI image generation provider

## Contributing

This package is part of the AnyAI monorepo. See the main repository for contribution guidelines.

## License

MIT

## Links

- **Replicate Documentation**: https://replicate.com/docs
- **FLUX 1.1 Pro**: https://replicate.com/black-forest-labs/flux-1.1-pro
- **Ideogram V3**: https://replicate.com/ideogram-ai/ideogram-v2
- **Recraft V3**: https://replicate.com/recraft-ai/recraft-v3
- **Bytedance Seedream**: https://replicate.com/bytedance/seedream

## Support

- **Issues**: https://github.com/anyai/anyai/issues
- **Documentation**: https://github.com/anyai/anyai
