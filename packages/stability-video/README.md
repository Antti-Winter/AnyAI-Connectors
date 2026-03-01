# @anyai/stability-video

Stability AI Stable Video Diffusion provider for AnyAI framework.

## Features

- **Stable Video Diffusion 1.1**: State-of-the-art image-to-video generation
- **Image-to-Video**: Transform static images into dynamic 2-3 second video clips
- **720p Resolution**: High-quality 576x1024 video output
- **Motion Control**: Fine-tune motion magnitude with `motion_bucket_id` parameter (1-255)
- **Guidance Control**: Adjust faithfulness to source image with `cfg_scale` parameter (0-10)
- **Async Job Management**: Non-blocking video generation with job status polling
- **Reproducible Results**: Seed parameter for consistent outputs
- **Flexible FPS**: Support for 3-30 frames per second

## Installation

```bash
npm install @anyai/stability-video
# or
pnpm add @anyai/stability-video
# or
yarn add @anyai/stability-video
```

## Quick Start

### Image-to-Video Generation

```typescript
import { StabilityVideoProvider } from '@anyai/stability-video';

const provider = new StabilityVideoProvider();

// Configure with your Stability AI API key
provider.configure({
  apiKey: process.env.STABILITY_API_KEY!,
});

// Generate video from an image
const response = await provider.generateVideo({
  prompt: 'A peaceful forest scene with gentle wind blowing through trees',
  sourceImage: 'https://example.com/forest.jpg',
});

console.log('Job ID:', response.jobId);
console.log('Status:', response.status);

// Poll for job completion
const status = await provider.getJobStatus(response.jobId);

if (status.status === 'completed') {
  console.log('Video URL:', status.videoUrl);
}
```

### Advanced Configuration

```typescript
import { StabilityVideoProvider } from '@anyai/stability-video';

const provider = new StabilityVideoProvider();

// Configure with custom motion and guidance parameters
provider.configure({
  apiKey: process.env.STABILITY_API_KEY!,
  cfgScale: 2.5, // Higher = more faithful to prompt (0-10)
  motionBucketId: 180, // Higher = more motion (1-255)
});

// Generate video with seed for reproducibility
const response = await provider.generateVideo({
  prompt: 'Camera slowly pans across a serene lake at sunset',
  sourceImage: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4',
  seed: 12345,
});

console.log('Job ID:', response.jobId);
```

## API Reference

### StabilityVideoProvider

#### Configuration

```typescript
provider.configure({
  apiKey: string;              // Required: Stability AI API key
  cfgScale?: number;           // Optional: CFG scale (0-10, default: 1.8)
  motionBucketId?: number;     // Optional: Motion magnitude (1-255, default: 127)
  baseURL?: string;            // Optional: API base URL (default: 'https://api.stability.ai/v2beta')
  timeout?: number;            // Optional: Request timeout in ms (default: 120000)
});
```

**Configuration Parameters:**

- **`cfgScale`**: Classifier-free guidance scale
  - Range: 0-10
  - Default: 1.8
  - Lower values: More creative interpretation
  - Higher values: More faithful to source image

- **`motionBucketId`**: Controls motion magnitude
  - Range: 1-255
  - Default: 127
  - Lower values: Subtle, minimal motion
  - Higher values: Dynamic, pronounced motion

#### Methods

##### `generateVideo(request: VideoGenRequest): Promise<VideoGenResponse>`

Generate a video from a source image and text prompt.

**Parameters:**

- `prompt` (string, required): Text description of desired video motion/scene
- `sourceImage` (string, required): URL or base64 data URI of source image
  - Supported formats: JPEG, PNG, WebP
  - Accepts HTTP(S) URLs or base64 data URLs
- `seed` (number, optional): Random seed for reproducibility
- `resolution` (VideoResolution, optional): '720p' (default)
- `duration` (number, optional): Video duration (2-3 seconds)

**Returns:**

- `jobId`: Unique job identifier
- `status`: 'pending' | 'processing' | 'completed' | 'failed'
- `model`: 'stable-video-diffusion-1.1'
- `duration`: Video duration
- `resolution`: Video resolution
- `format`: 'mp4'

**Example:**

```typescript
const response = await provider.generateVideo({
  prompt: 'Waves gently rolling across the water surface',
  sourceImage: 'https://example.com/ocean.jpg',
  seed: 54321,
});
```

##### `getJobStatus(jobId: string): Promise<VideoJobStatus>`

Get the current status of a video generation job.

**Returns:**

- `jobId`: Job identifier
- `status`: Current job status
- `videoUrl`: URL to generated video (when completed)
- `error`: Error message (if failed)

**Example:**

```typescript
const status = await provider.getJobStatus('generation_abc123');

if (status.status === 'completed') {
  console.log('Video ready:', status.videoUrl);
} else if (status.status === 'failed') {
  console.error('Generation failed:', status.error);
}
```

##### `healthCheck(): Promise<boolean>`

Check if the provider is properly configured.

**Example:**

```typescript
const isHealthy = await provider.healthCheck();
console.log('Provider ready:', isHealthy);
```

##### `validateConfig(config: VideoGenProviderConfig): boolean`

Validate a configuration object.

**Example:**

```typescript
const isValid = provider.validateConfig({
  apiKey: 'sk-abc123',
  cfgScale: 2.0,
  motionBucketId: 150,
});
```

## Important Notes

### Model Requirements

- **Stable Video Diffusion** requires a source image
- This is an **image-to-video** model only (not text-to-video)
- Source image should be clear and well-composed for best results

### API Key Format

Stability AI API keys typically start with `sk-`. Get your API key from the [Stability AI Developer Platform](https://platform.stability.ai/).

### Image Format Support

- **Supported**: JPEG, PNG, WebP
- **Input Methods**:
  - HTTP(S) URLs: `https://example.com/image.jpg`
  - Base64 data URLs: `data:image/jpeg;base64,<data>`

### Rate Limits

Stability AI API has rate limits based on your subscription tier. The provider will throw an `AIProviderError` with code `'RATE_LIMIT'` if you exceed your limits.

### Async Nature

Video generation is inherently async. The `generateVideo()` method returns immediately with a job ID. You must poll `getJobStatus()` to check completion status.

**Typical Generation Time**: 30-120 seconds depending on complexity and server load.

### Video URL Expiration

Generated video URLs expire within 24-48 hours. Download and store videos in your own storage system for long-term access.

## Parameter Guidelines

### CFG Scale Recommendations

- **0.5-1.0**: Very creative, loose interpretation
- **1.5-2.0**: Balanced creativity and faithfulness (recommended)
- **2.5-4.0**: High faithfulness to source image
- **5.0+**: Maximum adherence to source (may limit natural motion)

### Motion Bucket ID Recommendations

- **1-50**: Minimal, subtle motion (gentle breathing, slight movement)
- **50-127**: Moderate motion (default, natural movement)
- **127-200**: Pronounced motion (active scenes, moving objects)
- **200-255**: Maximum motion (dynamic, fast-paced action)

## Testing

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Run integration tests (requires API key)
export STABILITY_API_KEY=sk-your_api_key
pnpm test
```

**Note**: Integration tests require a valid Stability AI API key set in the `STABILITY_API_KEY` environment variable. Without it, integration tests are skipped but unit tests run.

## Error Handling

The provider throws `AIProviderError` for all errors:

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.generateVideo(request);
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error(`Error [${error.code}]:`, error.message);

    switch (error.code) {
      case 'AUTHENTICATION_ERROR':
        console.log('Check your API key');
        break;
      case 'RATE_LIMIT':
        console.log('Rate limit exceeded, wait before retrying');
        break;
      case 'INVALID_REQUEST':
        console.log('Fix request parameters (check image format, prompts, etc.)');
        break;
      case 'NOT_CONFIGURED':
        console.log('Call configure() first');
        break;
      case 'INVALID_CONFIG':
        console.log('Check configuration parameters (cfgScale, motionBucketId)');
        break;
      default:
        console.log('Unknown error occurred');
    }
  }
}
```

## Complete Example

```typescript
import { StabilityVideoProvider } from '@anyai/stability-video';

async function generateVideoWithPolling() {
  const provider = new StabilityVideoProvider();

  provider.configure({
    apiKey: process.env.STABILITY_API_KEY!,
    cfgScale: 1.8,
    motionBucketId: 127,
  });

  // Submit video generation job
  const response = await provider.generateVideo({
    prompt: 'Gentle waves rolling across the ocean at sunset with soft reflections',
    sourceImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e',
    seed: 12345,
  });

  console.log(`Job submitted: ${response.jobId}`);

  // Poll until completion
  let status = await provider.getJobStatus(response.jobId);

  while (status.status === 'pending' || status.status === 'processing') {
    console.log(`Status: ${status.status}`);

    // Wait 10 seconds before next poll
    await new Promise((resolve) => setTimeout(resolve, 10000));

    status = await provider.getJobStatus(response.jobId);
  }

  if (status.status === 'completed') {
    console.log('Video generated successfully!');
    console.log('Download URL:', status.videoUrl);

    // Download and save video
    const videoResponse = await fetch(status.videoUrl!);
    const videoBuffer = await videoResponse.arrayBuffer();
    // Save videoBuffer to file...
  } else {
    console.error('Video generation failed:', status.error);
  }
}

generateVideoWithPolling().catch(console.error);
```

## TypeScript Support

This package is written in TypeScript and includes full type definitions.

```typescript
import type { StabilityVideoProviderConfig } from '@anyai/stability-video';

import type {
  VideoGenRequest,
  VideoGenResponse,
  VideoJobStatus,
  VideoFormat,
  VideoResolution,
} from '@anyai/core';
```

## Links

- [Stability AI Developer Platform](https://platform.stability.ai/)
- [Stable Video Diffusion Documentation](https://platform.stability.ai/docs/getting-started/stable-video-diffusion)
- [AnyAI Framework](https://github.com/anyai/anyai)

## License

MIT

## Contributing

Contributions are welcome! Please read the [contributing guidelines](../../CONTRIBUTING.md) before submitting pull requests.
