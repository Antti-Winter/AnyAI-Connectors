# @anyai/replicate-video

Replicate Video Generation provider for AnyAI - supporting multiple state-of-the-art video generation models through a unified interface.

## Supported Models

- **Hailuo 2** - Text/image-to-video (6-10s, 768p/1080p, real-world physics)
- **Veo 2** - State-of-the-art text-to-video with advanced physics simulation
- **Kling 2.5 Turbo Pro** - Pro-level text/image-to-video with cinematic depth
- **Wan 2.1** - Text-to-video 720p with accelerated inference

## Installation

```bash
npm install @anyai/replicate-video @anyai/core
```

## Usage

### Basic Text-to-Video

```typescript
import { ReplicateVideoProvider } from '@anyai/replicate-video';

const provider = new ReplicateVideoProvider();

// Configure with your Replicate API token
provider.configure({
  apiKey: process.env.REPLICATE_API_TOKEN!,
  model: 'hailuo-02', // Optional, defaults to hailuo-02
});

// Generate video
const response = await provider.generateVideo({
  prompt: 'A serene sunset over calm ocean waters with gentle waves',
  duration: 6,
  resolution: '720p',
});

console.log('Job ID:', response.jobId);
console.log('Status:', response.status);
```

### Image-to-Video Generation

```typescript
const response = await provider.generateVideo({
  prompt: 'The scene slowly comes to life with gentle motion',
  sourceImage: 'https://example.com/input-image.jpg',
  duration: 6,
  resolution: '720p',
});
```

### Checking Job Status

```typescript
const status = await provider.getJobStatus(response.jobId);

console.log('Status:', status.status);
console.log('Progress:', status.progress);

if (status.status === 'completed') {
  console.log('Video URL:', status.videoUrl);
}
```

### Using Different Models

```typescript
// Hailuo 2 - Best for real-world physics
provider.configure({
  apiKey: process.env.REPLICATE_API_TOKEN!,
  model: 'hailuo-02',
});

// Veo 2 - State-of-the-art, advanced physics
provider.configure({
  apiKey: process.env.REPLICATE_API_TOKEN!,
  model: 'veo-2',
});

// Kling 2.5 Turbo Pro - Cinematic depth and motion
provider.configure({
  apiKey: process.env.REPLICATE_API_TOKEN!,
  model: 'kling-v2.5-turbo-pro',
});

// Wan 2.1 - Fast inference, 720p
provider.configure({
  apiKey: process.env.REPLICATE_API_TOKEN!,
  model: 'wan-2.1-t2v',
});
```

## API Reference

### `ReplicateVideoProvider`

#### Configuration

```typescript
interface ReplicateVideoProviderConfig {
  /**
   * Replicate API token (required)
   */
  apiKey: string;

  /**
   * Model to use for video generation
   * @default 'hailuo-02'
   */
  model?: 'hailuo-02' | 'veo-2' | 'kling-v2.5-turbo-pro' | 'wan-2.1-t2v';

  /**
   * Request timeout in milliseconds
   * @default 600000 (10 minutes)
   */
  timeout?: number;

  /**
   * Default video resolution
   */
  defaultResolution?: '480p' | '720p' | '1080p';

  /**
   * Default video duration in seconds
   */
  defaultDuration?: number;
}
```

#### Video Generation Request

```typescript
interface VideoGenRequest {
  /**
   * Text prompt describing the video to generate
   */
  prompt: string;

  /**
   * Negative prompt (what to avoid in the video)
   * Supported by: Veo 2
   */
  negativePrompt?: string;

  /**
   * Video duration in seconds
   * - Hailuo 2: 6 or 10 seconds
   * - Other models: varies by model
   */
  duration?: number;

  /**
   * Video resolution
   * Supported: 480p, 720p, 1080p (varies by model)
   */
  resolution?: '480p' | '720p' | '1080p';

  /**
   * Output video format
   * @default 'mp4'
   */
  format?: 'mp4';

  /**
   * Frames per second
   */
  fps?: number;

  /**
   * Random seed for reproducibility
   */
  seed?: number;

  /**
   * Source image for image-to-video generation
   * Can be a URL or base64-encoded string
   */
  sourceImage?: string;
}
```

#### Video Generation Response

```typescript
interface VideoGenResponse {
  /**
   * Unique job identifier
   */
  jobId: string;

  /**
   * Current job status
   */
  status: 'pending' | 'processing' | 'completed' | 'failed';

  /**
   * Video URL (available when status is 'completed')
   */
  videoUrl?: string;

  /**
   * Video data as base64 string (if applicable)
   */
  videoData?: string;

  /**
   * Video duration in seconds
   */
  duration?: number;

  /**
   * Video resolution
   */
  resolution?: '480p' | '720p' | '1080p';

  /**
   * Video format
   */
  format?: 'mp4';

  /**
   * Model used for generation
   */
  model: string;

  /**
   * Error message (if status is 'failed')
   */
  error?: string;
}
```

#### Job Status

```typescript
interface VideoJobStatus {
  /**
   * Unique job identifier
   */
  jobId: string;

  /**
   * Current job status
   */
  status: 'pending' | 'processing' | 'completed' | 'failed';

  /**
   * Job progress (0.0 to 1.0)
   */
  progress?: number;

  /**
   * Video URL (available when status is 'completed')
   */
  videoUrl?: string;

  /**
   * Error message (if status is 'failed')
   */
  error?: string;

  /**
   * Estimated time remaining in milliseconds
   */
  estimatedTimeRemaining?: number;
}
```

## Model Comparison

| Model                   | Text-to-Video | Image-to-Video | Max Duration | Resolutions | Special Features                  |
| ----------------------- | ------------- | -------------- | ------------ | ----------- | --------------------------------- |
| **Hailuo 2**            | ✅            | ✅             | 10s          | 768p, 1080p | Real-world physics simulation     |
| **Veo 2**               | ✅            | ❌             | ~8s          | 720p, 1080p | Advanced physics, negative prompt |
| **Kling 2.5 Turbo Pro** | ✅            | ✅             | Variable     | 720p, 1080p | Cinematic depth, camera control   |
| **Wan 2.1**             | ✅            | ❌             | Variable     | 720p        | Fast inference                    |

## Error Handling

```typescript
try {
  const response = await provider.generateVideo(request);
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Error code:', error.code);
    console.error('Error message:', error.message);
    console.error('Provider:', error.provider);
  }
}
```

Common error codes:

- `INVALID_CONFIG` - Invalid configuration
- `NOT_CONFIGURED` - Provider not configured
- `INVALID_REQUEST` - Invalid request parameters
- `AUTHENTICATION_ERROR` - Invalid API key
- `RATE_LIMIT` - Rate limit exceeded
- `TIMEOUT` - Request timeout
- `NOT_FOUND` - Resource not found
- `API_ERROR` - Generic API error

## Environment Variables

```bash
# Required
REPLICATE_API_TOKEN=r8_...

# Optional
REPLICATE_TIMEOUT=600000  # 10 minutes
```

## Testing

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Run tests in watch mode
pnpm test:watch
```

## License

MIT

## Contributing

Contributions are welcome! Please read the contributing guidelines in the root of the repository.

## Support

- [Documentation](https://docs.anyai.dev)
- [GitHub Issues](https://github.com/anyai/anyai/issues)
- [Discord Community](https://discord.gg/anyai)

## Related Packages

- [@anyai/core](https://www.npmjs.com/package/@anyai/core) - Core types and utilities
- [@anyai/runway](https://www.npmjs.com/package/@anyai/runway) - Runway video generation
- [@anyai/pika](https://www.npmjs.com/package/@anyai/pika) - Pika video generation
- [@anyai/stability-video](https://www.npmjs.com/package/@anyai/stability-video) - Stability AI video generation
- [@anyai/google-veo](https://www.npmjs.com/package/@anyai/google-veo) - Google Veo video generation
