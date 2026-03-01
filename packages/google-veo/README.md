# @anyai/google-veo

Google Veo 2 video generation provider for AnyAI framework.

## Features

- **Veo 2**: High-quality text-to-video generation (8 seconds @ 720p, 24 fps)
- **Veo 3.1**: Advanced text-to-video and image-to-video (4s, 6s, or 8s @ 720p or 1080p)
- **Physics Simulation**: Real-world physics and cinematic styles
- **Aspect Ratio Control**: Support for 16:9 (landscape) and 9:16 (portrait)
- **Negative Prompts**: Specify unwanted elements in generated videos
- **Seed-based Determinism**: Reproducible results with seed parameter
- **Complex Instructions**: Advanced camera controls and scene understanding
- **Async Job Management**: Non-blocking video generation with job status polling
- **High Resolution**: Support for 720p and 1080p videos

## Installation

```bash
npm install @anyai/google-veo
# or
pnpm add @anyai/google-veo
# or
yarn add @anyai/google-veo
```

## Quick Start

### Text-to-Video

```typescript
import { VeoProvider } from '@anyai/google-veo';

const provider = new VeoProvider();

// Configure with your Google AI API key
provider.configure({
  apiKey: process.env.GOOGLE_AI_API_KEY!,
  model: 'veo-3.1-generate-preview',
});

// Generate video from text prompt
const response = await provider.generateVideo({
  prompt:
    'A serene mountain landscape at sunrise, cinematic camera movement sweeping across valleys',
  duration: 8,
  resolution: '1080p',
});

console.log('Job ID:', response.jobId);
console.log('Status:', response.status);

// Poll for job completion (typically 11 seconds to 6 minutes)
const status = await provider.getJobStatus(response.jobId);

if (status.status === 'completed') {
  console.log('Video URL:', status.videoUrl);
}
```

### Image-to-Video

```typescript
import { VeoProvider } from '@anyai/google-veo';

const provider = new VeoProvider();

provider.configure({
  apiKey: process.env.GOOGLE_AI_API_KEY!,
});

// Generate video from image with optional prompt for guidance
const response = await provider.generateVideo({
  prompt: 'Animate this landscape with gentle camera movement and morning mist',
  sourceImage: 'data:image/png;base64,...', // Base64-encoded image
  duration: 6,
  resolution: '720p',
});

console.log('Job ID:', response.jobId);
```

### Using Negative Prompts

```typescript
const response = await provider.generateVideo({
  prompt: 'A peaceful beach at sunset',
  negativePrompt: 'people, crowds, noise, buildings, cars',
  duration: 8,
  resolution: '1080p',
});
```

### Reproducible Generation with Seed

```typescript
const response = await provider.generateVideo({
  prompt: 'A futuristic cityscape at night',
  seed: 12345, // Same seed produces similar (but not identical) results
  duration: 8,
  resolution: '1080p',
});
```

## API Reference

### VeoProvider

#### Configuration

```typescript
provider.configure({
  apiKey: string;              // Required: Google AI API key
  model?: string;              // Optional: Model to use (default: 'veo-3.1-generate-preview')
  baseURL?: string;            // Optional: API base URL (default: Google AI endpoint)
  timeout?: number;            // Optional: Request timeout in ms (default: 600000)
  defaultDuration?: number;    // Optional: Default video duration (default: 8)
  defaultResolution?: string;  // Optional: Default resolution (default: '720p')
});
```

**Supported Models:**

- `veo-3.1-generate-preview`: Latest Veo 3.1 model (text-to-video and image-to-video)

#### Methods

##### `generateVideo(request: VideoGenRequest): Promise<VideoGenResponse>`

Generate a video from text prompt or image+text.

**Parameters:**

```typescript
{
  prompt: string;              // Required: Text description of the video
  sourceImage?: string;        // Optional: Base64-encoded image (data URL format)
  negativePrompt?: string;     // Optional: Elements to avoid in the video
  duration?: number;           // Optional: Video duration (4, 6, or 8 seconds)
  resolution?: string;         // Optional: '720p' or '1080p'
  seed?: number;               // Optional: Seed for deterministic generation
}
```

**Returns:**

```typescript
{
  jobId: string; // Job identifier for polling
  status: string; // 'pending' | 'processing' | 'completed' | 'failed'
  model: string; // Model used for generation
  duration: number; // Video duration in seconds
  resolution: string; // Video resolution
  format: string; // Video format (always 'mp4')
}
```

##### `getJobStatus(jobId: string): Promise<VideoJobStatus>`

Get the current status of a video generation job.

**Returns:**

```typescript
{
  jobId: string;               // Job identifier
  status: string;              // 'pending' | 'processing' | 'completed' | 'failed'
  videoUrl?: string;           // Download URL (when completed)
  error?: string;              // Error message (when failed)
}
```

##### `healthCheck(): Promise<boolean>`

Check if the provider is properly configured and healthy.

## Supported Parameters

### Duration

- **4 seconds**: Quick generation
- **6 seconds**: Moderate length
- **8 seconds**: Full-length video (default)

### Resolution

- **720p**: 1280x720 (16:9) - Faster generation
- **1080p**: 1920x1080 (16:9) - Higher quality (8s only)

### Aspect Ratio

- **16:9**: Landscape (default)
- **9:16**: Portrait (configurable)

## Prompt Guidelines

### Best Practices

1. **Be Specific**: Include details about camera movement, lighting, and style

   ```typescript
   'A cinematic dolly shot moving through a misty forest at dawn, soft golden lighting';
   ```

2. **Use Descriptive Language**: Mention textures, colors, and atmosphere

   ```typescript
   'Smooth ocean waves with sparkling sunlight reflections, serene and peaceful';
   ```

3. **Camera Controls**: Specify camera movements for better results

   ```typescript
   'Slow tracking shot of a bustling city street, camera moving forward smoothly';
   ```

4. **Physics and Realism**: Veo excels at realistic physics simulation
   ```typescript
   'Water droplets falling in slow motion, creating realistic ripples on a pond surface';
   ```

### Negative Prompts

Use negative prompts to avoid unwanted elements:

```typescript
negativePrompt: 'blurry, distorted, unrealistic, cartoon, anime, low quality';
```

## Error Handling

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.generateVideo({
    prompt: 'A beautiful landscape',
    duration: 8,
  });
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Error code:', error.code);
    console.error('Error message:', error.message);
    console.error('Status code:', error.statusCode);
  }
}
```

## Polling for Completion

Video generation is asynchronous. Poll for completion:

```typescript
async function waitForCompletion(jobId: string): Promise<string> {
  const maxAttempts = 60; // 10 minutes (10s interval)
  let attempts = 0;

  while (attempts < maxAttempts) {
    const status = await provider.getJobStatus(jobId);

    if (status.status === 'completed') {
      return status.videoUrl!;
    }

    if (status.status === 'failed') {
      throw new Error(`Video generation failed: ${status.error}`);
    }

    // Wait 10 seconds before next poll
    await new Promise((resolve) => setTimeout(resolve, 10000));
    attempts++;
  }

  throw new Error('Video generation timed out');
}

const response = await provider.generateVideo({ prompt: '...' });
const videoUrl = await waitForCompletion(response.jobId);
console.log('Video ready:', videoUrl);
```

## Pricing

Google Veo 2 pricing: **$0.35 per second** of video generated.

Example costs:

- 4-second video: $1.40
- 6-second video: $2.10
- 8-second video: $2.80

## Getting Your API Key

1. Visit [Google AI Studio](https://aistudio.google.com/)
2. Sign in with your Google account
3. Click "Get API Key" in the top right
4. Create a new API key or use an existing one
5. Set the key as an environment variable:
   ```bash
   export GOOGLE_AI_API_KEY="your-api-key-here"
   ```

## Limitations

- Maximum video duration: 8 seconds
- Only supports 16:9 aspect ratio (landscape)
- Image URLs are not directly supported (use base64-encoded images)
- Seed provides similar but not identical results

## Related Packages

- [@anyai/core](https://www.npmjs.com/package/@anyai/core) - Core interfaces and types
- [@anyai/runway](https://www.npmjs.com/package/@anyai/runway) - Runway ML video generation
- [@anyai/pika](https://www.npmjs.com/package/@anyai/pika) - Pika Labs video generation
- [@anyai/stability-video](https://www.npmjs.com/package/@anyai/stability-video) - Stability AI video generation

## License

MIT

## Support

For issues and questions:

- [GitHub Issues](https://github.com/anyai/anyai/issues)
- [Documentation](https://docs.anyai.dev)
