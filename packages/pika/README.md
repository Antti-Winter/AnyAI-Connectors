# @anyai/pika

Pika Labs video generation provider for the AnyAI framework. Generate stunning AI videos using Pika 2.2's text-to-video and image-to-video capabilities.

## Features

- **Pika 2.2 Support**: Latest Pika video generation model
- **Text-to-Video**: Generate videos from text prompts (up to 10 seconds)
- **Image-to-Video**: Animate static images with camera movements
- **Camera Controls**: Zoom, pan, rotate, and tilt effects via prompt engineering
- **Creative Effects**: Access to Pika's creative effects through prompts
- **Negative Prompts**: Specify what to exclude from generation
- **Seed Support**: Reproducible results with seed values
- **Webhook Support**: Receive notifications when jobs complete
- **HTTP Polling**: Check job status programmatically
- **TypeScript**: Full type safety and IntelliSense support

## Installation

```bash
npm install @anyai/pika @anyai/core
# or
pnpm add @anyai/pika @anyai/core
# or
yarn add @anyai/pika @anyai/core
```

## Quick Start

```typescript
import { PikaProvider } from '@anyai/pika';

// Configure the provider
const pika = new PikaProvider();
pika.configure({
  apiKey: process.env.PIKA_API_KEY!, // API Glue Bearer token
});

// Generate a text-to-video
const response = await pika.generateVideo({
  prompt: 'A serene forest with gentle rain, cinematic lighting',
  duration: 5,
  resolution: '720p',
});

console.log('Job ID:', response.jobId);
console.log('Status:', response.status);

// Poll for completion
let status = await pika.getJobStatus(response.jobId);
while (status.status === 'pending' || status.status === 'processing') {
  await new Promise((resolve) => setTimeout(resolve, 5000)); // Wait 5 seconds
  status = await pika.getJobStatus(response.jobId);
  console.log('Progress:', status.progress);
}

if (status.status === 'completed') {
  console.log('Video URL:', status.videoUrl);
} else {
  console.error('Generation failed:', status.error);
}
```

## API Reference

### PikaProvider

Main provider class implementing the `IVideoGenProvider` interface.

#### Properties

- `name: string` - Provider name ("Pika")
- `version: string` - Provider version
- `supportedFormats: readonly VideoFormat[]` - Supported video formats (["mp4"])
- `supportedResolutions: readonly VideoResolution[]` - Supported resolutions (["720p"])

#### Methods

##### `configure(config: PikaProviderConfig): void`

Configure the Pika provider with API credentials and options.

```typescript
pika.configure({
  apiKey: 'your-api-key', // Required: API Glue Bearer token
  baseURL: 'https://api.pikapikapika.io/v1', // Optional: Custom base URL
  timeout: 600000, // Optional: Request timeout (default: 10 minutes)
  webhookUrl: 'https://your-domain.com/webhook', // Optional: Webhook URL
});
```

##### `generateVideo(request: VideoGenRequest): Promise<VideoGenResponse>`

Generate a video from a text prompt or animate a source image.

```typescript
const response = await pika.generateVideo({
  prompt: 'A beautiful sunset over mountains', // Required
  sourceImage: 'https://example.com/image.jpg', // Optional: For image-to-video
  negativePrompt: 'people, text, watermark', // Optional: What to exclude
  duration: 5, // Optional: 1-10 seconds (default varies)
  resolution: '720p', // Optional: Only 720p supported via API
  fps: 24, // Optional: Frame rate (default: 24)
  seed: 12345, // Optional: For reproducible results
});
```

##### `getJobStatus(jobId: string): Promise<VideoJobStatus>`

Check the status of a video generation job.

```typescript
const status = await pika.getJobStatus(response.jobId);

console.log(status.status); // 'pending' | 'processing' | 'completed' | 'failed'
console.log(status.progress); // 0-100 (if available)
console.log(status.videoUrl); // Available when completed
console.log(status.error); // Available if failed
```

##### `validateConfig(config: VideoGenProviderConfig): boolean`

Validate provider configuration.

```typescript
const isValid = pika.validateConfig({
  apiKey: 'your-api-key',
});
```

##### `healthCheck(): Promise<boolean>`

Check if the provider is configured and ready.

```typescript
const isHealthy = await pika.healthCheck();
```

## Camera Controls

Pika supports camera movements through prompt engineering. Include these keywords in your prompt:

- **Zoom**: "zoom in", "zoom out", "slow zoom"
- **Pan**: "pan left", "pan right", "pan across"
- **Rotate**: "rotate clockwise", "rotate counterclockwise"
- **Tilt**: "tilt up", "tilt down"

### Examples

```typescript
// Zoom effect
await pika.generateVideo({
  prompt: 'Slow zoom into the city skyline at night',
  duration: 8,
});

// Pan effect
await pika.generateVideo({
  prompt: 'Pan across a mountain range at sunset',
  duration: 10,
});

// Bullet time effect
await pika.generateVideo({
  prompt: 'Bullet time effect circling around a person',
  duration: 6,
});
```

## Image-to-Video

Animate static images with Pika:

```typescript
await pika.generateVideo({
  prompt: 'Camera slowly pans across the landscape',
  sourceImage: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4',
  duration: 5,
  resolution: '720p',
});
```

## Negative Prompts

Exclude unwanted elements from your videos:

```typescript
await pika.generateVideo({
  prompt: 'A peaceful beach at sunset',
  negativePrompt: 'people, crowds, buildings, text',
  duration: 5,
});
```

## Reproducible Results

Use seeds for deterministic generation:

```typescript
const seed = 12345;

const response1 = await pika.generateVideo({
  prompt: 'A cat playing with yarn',
  seed,
});

const response2 = await pika.generateVideo({
  prompt: 'A cat playing with yarn',
  seed, // Same seed = similar results
});
```

## Webhook Support

Receive notifications when jobs complete:

```typescript
pika.configure({
  apiKey: process.env.PIKA_API_KEY!,
  webhookUrl: 'https://your-domain.com/pika-webhook',
});

// Your webhook endpoint receives:
// POST /pika-webhook
// {
//   "id": "job_123",
//   "status": "completed",
//   "videoUrl": "https://..."
// }
```

## Error Handling

The provider throws `AIProviderError` with specific error codes:

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await pika.generateVideo({
    prompt: 'Test video',
  });
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Error code:', error.code);
    console.error('Message:', error.message);
    console.error('Provider:', error.providerName);

    switch (error.code) {
      case 'NOT_CONFIGURED':
        console.error('Provider not configured. Call configure() first.');
        break;
      case 'INVALID_CONFIG':
        console.error('Invalid configuration. Check your API key.');
        break;
      case 'AUTHENTICATION_ERROR':
        console.error('Authentication failed. Verify your API key.');
        break;
      case 'RATE_LIMIT':
        console.error('Rate limit exceeded. Try again later.');
        break;
      case 'INVALID_REQUEST':
        console.error('Invalid request parameters.');
        break;
      case 'NOT_FOUND':
        console.error('Job not found.');
        break;
      case 'TIMEOUT':
        console.error('Request timed out.');
        break;
      default:
        console.error('API error occurred.');
    }
  }
}
```

## Testing

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests with coverage
pnpm test:coverage

# Run integration tests (requires PIKA_API_KEY env variable)
PIKA_API_KEY=your_api_key pnpm test
```

### Integration Tests

Integration tests require a valid Pika API key from API Glue:

```bash
# Set your API key
export PIKA_API_KEY=your_api_key_here

# Run tests
pnpm test
```

Without an API key, integration tests will be skipped automatically, but unit tests will still run.

## API Glue

This package uses **API Glue**, a community extension for Pika.art that provides programmatic API access.

### Getting API Access

1. Visit [pikapikapika.io](https://www.pikapikapika.io/)
2. Sign up and subscribe to a paid tier
3. Get your Bearer token from the dashboard
4. Use the token as your `apiKey` in the configuration

### Rate Limits

- **API Glue**: 1 request per second
- **Data Quota**: 10GB per month (for generations from image/video/audio)
- Text-only generations do not count toward the data quota

### Pricing

API Glue pricing is separate from Pika's official API:

- Check [pikapikapika.io/account](https://www.pikapikapika.io/account) for current pricing
- Pay-as-you-go model based on generation type and duration

## API Limitations

Via API Glue (community API):

- ✅ Text-to-video
- ✅ Image-to-video
- ✅ Camera controls (via prompts)
- ✅ Negative prompts
- ✅ Seed support
- ✅ Webhooks
- ✅ MP4 output at 720p
- ❌ Pikaffects (not available via API)
- ❌ Lip sync (not available via API)
- ❌ Sound effects (not available via API)
- ❌ 1080p output (720p only via API)

## Complete Example

```typescript
import { PikaProvider } from '@anyai/pika';
import { AIProviderError } from '@anyai/core';

async function generatePikaVideo() {
  // Initialize provider
  const pika = new PikaProvider();

  // Configure with API key
  pika.configure({
    apiKey: process.env.PIKA_API_KEY!,
    webhookUrl: 'https://your-domain.com/webhook', // Optional
    timeout: 600000, // 10 minutes
  });

  try {
    // Start video generation
    console.log('Starting video generation...');
    const response = await pika.generateVideo({
      prompt:
        'A cinematic shot of a futuristic city with flying cars, neon lights, rain, cyberpunk style',
      negativePrompt: 'people, text, watermark, low quality',
      duration: 8,
      resolution: '720p',
      seed: 42, // Reproducible results
      fps: 24,
    });

    console.log('Job created:', response.jobId);

    // Poll for completion
    let status = await pika.getJobStatus(response.jobId);
    let attempts = 0;
    const maxAttempts = 60; // 5 minutes max (60 * 5 seconds)

    while (
      (status.status === 'pending' || status.status === 'processing') &&
      attempts < maxAttempts
    ) {
      attempts++;
      console.log(`Status: ${status.status}, Progress: ${status.progress || 'N/A'}%`);

      if (status.estimatedTimeRemaining) {
        console.log(`Estimated time remaining: ${status.estimatedTimeRemaining}s`);
      }

      // Wait 5 seconds before next check
      await new Promise((resolve) => setTimeout(resolve, 5000));
      status = await pika.getJobStatus(response.jobId);
    }

    // Check final status
    if (status.status === 'completed') {
      console.log('✅ Video generated successfully!');
      console.log('Video URL:', status.videoUrl);
      return status.videoUrl;
    } else if (status.status === 'failed') {
      console.error('❌ Video generation failed:', status.error);
      throw new Error(status.error);
    } else {
      console.error('❌ Video generation timed out');
      throw new Error('Generation timed out after 5 minutes');
    }
  } catch (error) {
    if (error instanceof AIProviderError) {
      console.error(`❌ Provider error [${error.code}]:`, error.message);
    } else {
      console.error('❌ Unexpected error:', error);
    }
    throw error;
  }
}

// Run the example
generatePikaVideo()
  .then((videoUrl) => console.log('Done! Video:', videoUrl))
  .catch((error) => console.error('Failed:', error.message));
```

## TypeScript Types

```typescript
import type {
  PikaProviderConfig,
  PikaCameraControls,
  VideoGenRequest,
  VideoGenResponse,
  VideoJobStatus,
} from '@anyai/pika';
```

## Requirements

- Node.js >= 18
- TypeScript >= 5.0 (if using TypeScript)
- Valid Pika API Glue account and API key

## License

MIT

## Links

- [Pika Labs](https://pika.art/)
- [API Glue Documentation](https://www.pikapikapika.io/docs)
- [AnyAI Framework](https://github.com/anyai/anyai)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Contributing

Contributions are welcome! Please read our contributing guidelines before submitting pull requests.

## Support

For issues and questions:

- GitHub Issues: [anyai/anyai](https://github.com/anyai/anyai/issues)
- API Glue Support: [pikapikapika.io](https://www.pikapikapika.io/)

---

**Note**: This is an unofficial community package using API Glue. For official Pika API access, contact partnerships@pika.art.
