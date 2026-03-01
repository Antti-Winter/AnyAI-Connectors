# @anyai/amazon-nova-reel

Amazon Nova Reel provider for AnyAI - AI video generation up to 2 minutes with multi-shot support and style consistency.

## Features

- **Multi-Shot Videos** - Generate videos up to 2 minutes with consistent style across shots
- **Text-to-Video** - Create videos from natural language prompts
- **Image-to-Video** - Bring static images to life with motion
- **1280x720 @ 24fps** - High-quality HD video output
- **Style Consistency** - Maintain visual coherence across multi-shot sequences
- **Invisible Watermarks** - Built-in content provenance
- **AWS Bedrock Integration** - Enterprise-grade security and compliance

## Installation

```bash
npm install @anyai/amazon-nova-reel @anyai/core
```

## Prerequisites

1. **AWS Account** with Amazon Bedrock access
2. **AWS Credentials** (Access Key ID + Secret Access Key)
3. **S3 Bucket** for video output storage
4. **Region**: US East (N. Virginia) - `us-east-1`

## Usage

### Basic Text-to-Video

```typescript
import { NovaReelProvider } from '@anyai/amazon-nova-reel';

const provider = new NovaReelProvider();

// Configure with AWS credentials and S3 bucket
provider.configure({
  region: 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
  s3OutputUri: 's3://my-bucket/videos',
});

// Generate video (async operation)
const response = await provider.generateVideo({
  prompt: 'A serene sunset over calm ocean waters with gentle waves',
  duration: 6, // seconds
});

console.log('Job ID:', response.jobId); // ARN of async invocation
console.log('Status:', response.status); // 'pending'
```

### Image-to-Video Generation

```typescript
const response = await provider.generateVideo({
  prompt: 'The forest scene slowly comes to life with wind rustling through leaves',
  sourceImage: 'https://example.com/forest-scene.jpg',
  duration: 10,
});
```

### Advanced Options

```typescript
const response = await provider.generateVideo({
  prompt: 'A cinematic drone shot over mountains at sunrise',
  duration: 30, // 1-120 seconds supported
  fps: 24, // frames per second
  resolution: '720p',
  seed: 42, // for reproducible results
});
```

### Checking Job Status

```typescript
// Video generation is asynchronous - poll for status
const status = await provider.getJobStatus(response.jobId);

console.log('Status:', status.status); // 'pending' | 'processing' | 'completed' | 'failed'

if (status.status === 'completed') {
  console.log('Video URL:', status.videoUrl); // S3 URI
}

if (status.status === 'failed') {
  console.log('Error:', status.error);
}
```

### Polling Pattern

```typescript
async function waitForVideo(jobId: string, maxAttempts = 60): Promise<VideoJobStatus> {
  for (let i = 0; i < maxAttempts; i++) {
    const status = await provider.getJobStatus(jobId);

    if (status.status === 'completed' || status.status === 'failed') {
      return status;
    }

    // Wait before next check (recommended: 15-30 seconds)
    await new Promise((resolve) => setTimeout(resolve, 20000));
  }

  throw new Error('Video generation timeout');
}

// Usage
const response = await provider.generateVideo({ prompt: '...' });
const finalStatus = await waitForVideo(response.jobId);

if (finalStatus.status === 'completed') {
  console.log('Video ready:', finalStatus.videoUrl);
}
```

## API Reference

### `NovaReelProvider`

#### Configuration

```typescript
interface NovaReelProviderConfig {
  region: string; // AWS region (e.g., "us-east-1")
  credentials: AWSCredentials; // AWS access credentials
  s3OutputUri: string; // S3 bucket URI for videos (e.g., "s3://my-bucket/videos")
  timeout?: number; // Request timeout in ms (default: 600000)
}

interface AWSCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string; // Optional for temporary credentials
}
```

#### Methods

##### `configure(config: NovaReelProviderConfig): void`

Configure the provider with AWS credentials and S3 output location.

##### `generateVideo(request: VideoGenRequest): Promise<VideoGenResponse>`

Start an asynchronous video generation job.

**Parameters:**

- `prompt` (string, required) - Natural language description of the video
- `sourceImage` (string, optional) - URL or path to source image for image-to-video
- `duration` (number, optional) - Video duration in seconds (1-120, default: 6)
- `fps` (number, optional) - Frames per second (default: 24)
- `resolution` (string, optional) - Video resolution (default: '720p')
- `seed` (number, optional) - Random seed for reproducibility

**Returns:**

```typescript
{
  jobId: string; // AWS invocation ARN
  status: 'pending';
  model: 'amazon.nova-reel-v1:1';
  format: 'mp4';
}
```

##### `getJobStatus(jobId: string): Promise<VideoJobStatus>`

Get the current status of a video generation job.

**Returns:**

```typescript
{
  jobId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  videoUrl?: string; // S3 URI when completed
  error?: string; // Error message if failed
}
```

##### `validateConfig(config: VideoGenProviderConfig): boolean`

Validate configuration without applying it.

##### `healthCheck(): Promise<boolean>`

Check if the provider is configured and healthy.

## Generation Times

- **6-second video**: ~90 seconds
- **2-minute video**: ~14-17 minutes

## Supported Parameters

- **Duration**: 1-120 seconds
- **Resolution**: 720p (1280x720)
- **FPS**: 24 (recommended)
- **Format**: MP4

## Error Codes

The provider wraps AWS Bedrock errors in `AIProviderError` with specific codes:

- `NOT_CONFIGURED` - Provider not configured
- `INVALID_CONFIG` - Invalid configuration
- `INVALID_REQUEST` - Invalid video generation request
- `AUTHENTICATION_ERROR` - AWS credentials invalid
- `NOT_FOUND` - Resource not found
- `RATE_LIMIT` - API rate limit exceeded
- `TIMEOUT` - Request timeout
- `API_ERROR` - Generic API error
- `EMPTY_RESPONSE` - No response from API

## IAM Permissions

Your AWS credentials need the following permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["bedrock:InvokeModel", "bedrock:StartAsyncInvoke", "bedrock:GetAsyncInvoke"],
      "Resource": "arn:aws:bedrock:us-east-1::foundation-model/amazon.nova-reel-v1:1"
    },
    {
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:GetObject"],
      "Resource": "arn:aws:s3:::your-bucket-name/*"
    }
  ]
}
```

## Best Practices

1. **S3 Bucket Lifecycle** - Configure S3 lifecycle policies to manage storage costs
2. **Polling Interval** - Use 15-30 second intervals when polling job status
3. **Error Handling** - Always implement retry logic for transient failures
4. **Cost Management** - Video generation costs apply per second of generated video
5. **Region** - Nova Reel is only available in `us-east-1`

## Examples

### Complete Workflow

```typescript
import { NovaReelProvider } from '@anyai/amazon-nova-reel';

async function generateAndDownloadVideo() {
  const provider = new NovaReelProvider();

  provider.configure({
    region: 'us-east-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
    s3OutputUri: 's3://my-videos/nova-reel',
  });

  // Start generation
  const response = await provider.generateVideo({
    prompt: 'A cinematic drone shot flying through a dense forest with rays of sunlight',
    duration: 15,
    seed: 123,
  });

  console.log(`Job started: ${response.jobId}`);

  // Poll for completion
  let status = await provider.getJobStatus(response.jobId);

  while (status.status === 'pending' || status.status === 'processing') {
    console.log(`Status: ${status.status}`);
    await new Promise((resolve) => setTimeout(resolve, 20000)); // Wait 20s
    status = await provider.getJobStatus(response.jobId);
  }

  if (status.status === 'completed') {
    console.log(`Video ready: ${status.videoUrl}`);
    // Download from S3 or use the URL
  } else {
    console.error(`Generation failed: ${status.error}`);
  }
}
```

## License

MIT

## Related Packages

- [@anyai/core](https://www.npmjs.com/package/@anyai/core) - Core types and interfaces
- [@anyai/amazon-nova-canvas](https://www.npmjs.com/package/@anyai/amazon-nova-canvas) - Amazon Nova Canvas for image generation
- [@anyai/replicate-video](https://www.npmjs.com/package/@anyai/replicate-video) - Replicate video generation
- [@anyai/runway](https://www.npmjs.com/package/@anyai/runway) - Runway video generation

## Support

For issues and questions:

- GitHub Issues: [https://github.com/anyai/anyai](https://github.com/anyai/anyai)
- Documentation: [https://docs.anyai.dev](https://docs.anyai.dev)
