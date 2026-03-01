# @anyai/runway

Runway ML video generation provider for AnyAI framework.

## Features

- **Gen-4 Turbo**: Fast image-to-video generation (2-10 seconds, ~30s processing)
- **Gen-3a Turbo**: High-quality image-to-video (5s or 10s)
- **Veo Models**: Text-to-video generation powered by Google's Veo
  - Veo3: 8-second videos
  - Veo3.1: 4, 6, or 8-second videos
  - Veo3.1 Fast: Rapid text-to-video generation
- **Async Job Management**: Non-blocking video generation with job status polling
- **High Resolution**: Support for 720p and 1080p videos
- **Reproducible Results**: Seed parameter for consistent outputs

## Installation

```bash
npm install @anyai/runway
# or
pnpm add @anyai/runway
# or
yarn add @anyai/runway
```

## Quick Start

### Image-to-Video with Gen-4 Turbo

```typescript
import { RunwayProvider } from '@anyai/runway';

const provider = new RunwayProvider();

// Configure with your Runway API key
provider.configure({
  apiKey: process.env.RUNWAYML_API_SECRET!,
  model: 'gen4_turbo',
});

// Generate video from an image
const response = await provider.generateVideo({
  prompt: 'A peaceful forest scene with gentle wind blowing through trees',
  sourceImage: 'https://example.com/forest.jpg',
  duration: 5,
  resolution: '1080p',
});

console.log('Job ID:', response.jobId);
console.log('Status:', response.status);

// Poll for job completion
const status = await provider.getJobStatus(response.jobId);

if (status.status === 'completed') {
  console.log('Video URL:', status.videoUrl);
}
```

### Text-to-Video with Veo Models

```typescript
import { RunwayProvider } from '@anyai/runway';

const provider = new RunwayProvider();

// Configure with Veo model
provider.configure({
  apiKey: process.env.RUNWAYML_API_SECRET!,
  model: 'veo3.1_fast',
});

// Generate video from text only
const response = await provider.generateVideo({
  prompt: 'A serene mountain landscape at sunrise with mist rolling through valleys',
  duration: 4,
  resolution: '720p',
});

console.log('Job ID:', response.jobId);
```

## API Reference

### RunwayProvider

#### Configuration

```typescript
provider.configure({
  apiKey: string;              // Required: Runway API secret
  model?: RunwayModel;         // Optional: Model to use (default: 'gen4_turbo')
  runwayVersion?: string;      // Optional: API version (default: '2024-11-06')
  timeout?: number;            // Optional: Request timeout in ms (default: 600000)
});
```

**Supported Models:**

- `gen4_turbo`: Fast image-to-video (2-10s duration)
- `gen3a_turbo`: Image-to-video (5s or 10s duration)
- `veo3`: Text-to-video (8s duration)
- `veo3.1`: Text-to-video (4s, 6s, or 8s duration)
- `veo3.1_fast`: Fast text-to-video (4s, 6s, or 8s duration)

#### Methods

##### `generateVideo(request: VideoGenRequest): Promise<VideoGenResponse>`

Generate a video from a prompt and optional source image.

**Parameters:**

- `prompt` (string, required): Text description of desired video
- `sourceImage` (string, optional): URL or base64 data URI of source image
  - Required for Gen-4 models
  - Optional for Veo models (text-to-video)
- `duration` (number, optional): Video length in seconds
  - Gen-4 Turbo: 2-10 seconds
  - Gen-3a Turbo: 5 or 10 seconds
  - Veo3: 8 seconds only
  - Veo3.1/Veo3.1 Fast: 4, 6, or 8 seconds
- `resolution` (VideoResolution, optional): '720p' | '1080p'
- `seed` (number, optional): Random seed for reproducibility

**Returns:**

- `jobId`: Unique job identifier
- `status`: 'pending' | 'processing' | 'completed' | 'failed'
- `model`: Model used for generation
- `duration`: Video duration
- `resolution`: Video resolution
- `format`: 'mp4'

**Example:**

```typescript
const response = await provider.generateVideo({
  prompt: 'Camera pans across a misty mountain landscape at dawn',
  sourceImage: 'https://example.com/mountain.jpg',
  duration: 10,
  resolution: '1080p',
  seed: 12345,
});
```

##### `getJobStatus(jobId: string): Promise<VideoJobStatus>`

Get the current status of a video generation job.

**Returns:**

- `jobId`: Job identifier
- `status`: Current job status
- `progress`: Progress value (0-1)
- `videoUrl`: URL to generated video (when completed)
- `error`: Error message (if failed)

**Example:**

```typescript
const status = await provider.getJobStatus('task-abc123');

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
  apiKey: 'key_abc123',
  model: 'gen4_turbo',
});
```

## Model Comparison

### Gen-4 Turbo

- **Type**: Image-to-video
- **Speed**: ~30 seconds for 5-second video
- **Duration**: 2-10 seconds
- **Quality**: High-quality physics and motion
- **Best for**: Fast iteration, production workflows
- **Requires**: Source image

### Gen-3a Turbo

- **Type**: Image-to-video
- **Speed**: Moderate
- **Duration**: 5 or 10 seconds
- **Quality**: Balanced quality and speed
- **Best for**: High-quality image animations
- **Requires**: Source image

### Veo3

- **Type**: Text-to-video
- **Speed**: Standard
- **Duration**: 8 seconds only
- **Quality**: High-quality Google Veo technology
- **Best for**: Text-only video generation
- **Requires**: Text prompt only

### Veo3.1 / Veo3.1 Fast

- **Type**: Text-to-video
- **Speed**: Fast (Veo3.1 Fast is fastest)
- **Duration**: 4, 6, or 8 seconds
- **Quality**: Latest Google Veo technology
- **Best for**: Flexible duration text-to-video
- **Requires**: Text prompt only

## Important Notes

### Model Requirements

- **Gen-4 models** (gen4_turbo, gen3a_turbo) **require** a source image
- **Veo models** (veo3, veo3.1, veo3.1_fast) work with text prompts only

### API Key Format

Runway API keys should start with `key_`. Get your API key from the [Runway Developer Platform](https://dev.runwayml.com/).

### Rate Limits

Runway API has rate limits based on your subscription tier. The provider will throw an `AIProviderError` with code `'RATE_LIMIT'` if you exceed your limits.

### Async Nature

Video generation is inherently async. The `generateVideo()` method returns immediately with a job ID. You must poll `getJobStatus()` to check completion status.

### Video URL Expiration

Generated video URLs expire within 24-48 hours. Download and store videos in your own storage system for long-term access.

## Testing

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Run integration tests (requires API key)
export RUNWAYML_API_SECRET=key_your_api_secret
pnpm test
```

**Note**: Integration tests require a valid Runway API key set in the `RUNWAYML_API_SECRET` environment variable. Without it, integration tests are skipped but unit tests run.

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
        console.log('Fix request parameters');
        break;
      case 'NOT_CONFIGURED':
        console.log('Call configure() first');
        break;
      default:
        console.log('Unknown error occurred');
    }
  }
}
```

## Complete Example

```typescript
import { RunwayProvider } from '@anyai/runway';

async function generateVideoWithPolling() {
  const provider = new RunwayProvider();

  provider.configure({
    apiKey: process.env.RUNWAYML_API_SECRET!,
    model: 'gen4_turbo',
  });

  // Submit video generation job
  const response = await provider.generateVideo({
    prompt: 'Waves gently crash on a sandy beach at sunset',
    sourceImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e',
    duration: 5,
    resolution: '1080p',
  });

  console.log(`Job submitted: ${response.jobId}`);

  // Poll until completion
  let status = await provider.getJobStatus(response.jobId);

  while (status.status === 'pending' || status.status === 'processing') {
    console.log(`Status: ${status.status}, Progress: ${(status.progress || 0) * 100}%`);

    // Wait 5 seconds before next poll
    await new Promise((resolve) => setTimeout(resolve, 5000));

    status = await provider.getJobStatus(response.jobId);
  }

  if (status.status === 'completed') {
    console.log('Video generated successfully!');
    console.log('Download URL:', status.videoUrl);
  } else {
    console.error('Video generation failed:', status.error);
  }
}

generateVideoWithPolling().catch(console.error);
```

## TypeScript Support

This package is written in TypeScript and includes full type definitions.

```typescript
import type { RunwayProviderConfig, RunwayModel } from '@anyai/runway';

import type {
  VideoGenRequest,
  VideoGenResponse,
  VideoJobStatus,
  VideoFormat,
  VideoResolution,
} from '@anyai/core';
```

## Links

- [Runway Developer Platform](https://dev.runwayml.com/)
- [Runway API Documentation](https://docs.dev.runwayml.com/)
- [AnyAI Framework](https://github.com/anyai/anyai)

## License

MIT

## Contributing

Contributions are welcome! Please read the [contributing guidelines](../../CONTRIBUTING.md) before submitting pull requests.
