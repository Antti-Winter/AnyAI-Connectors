# @anyai/hive-moderation

Hive Moderation Provider for the AnyAI ecosystem - Visual content moderation with <200ms response time and 100M+ training annotations.

## Features

- **Visual Moderation**: Moderate images and videos
- **Ultra-Fast Response**: <200ms for image moderation, ~10s for 30-second videos
- **100M+ Training Data**: Trained on over 100 million annotations
- **25+ Subclasses**: Comprehensive detection across 5 major classes
- **Sexual Content**: Nudity, NSFW, sexual activity, and sexually suggestive material
- **Violence Detection**: Weapons, gore, blood, and graphic violence
- **Hate Symbols**: Extremist imagery and hate symbols
- **Drugs & Illicit**: Drugs, smoking, pills, and illicit substances
- **Child Safety**: Specialized child safety detection
- **Custom Thresholds**: Configure sensitivity (default: 0.9)
- **Free Tier**: V3 Playground with 100 requests/day
- **TypeScript**: Full TypeScript support with strict typing

## Installation

```bash
pnpm add @anyai/hive-moderation @anyai/core
```

## Quick Start

```typescript
import { HiveModerationProvider } from '@anyai/hive-moderation';

const provider = new HiveModerationProvider();

// Configure with API token
provider.configure({
  apiKey: process.env.HIVE_API_TOKEN!,
});

// Moderate image
const result = await provider.moderateImage('https://example.com/image.jpg');

if (result.flagged) {
  console.log('Content flagged:', result.categories);
  console.log('Scores:', result.categoryScores);
  console.log('Overall score:', result.overallScore);
}
```

## Configuration

### Basic Configuration

```typescript
provider.configure({
  apiKey: 'your-hive-api-token',
});
```

### Advanced Configuration

```typescript
provider.configure({
  apiKey: 'your-hive-api-token',
  baseURL: 'https://api.thehive.ai/api/v2/task/sync', // Custom endpoint
  threshold: 0.9, // Custom threshold (0-1), default: 0.9
});
```

## API Reference

### Configuration

#### `configure(config: ModerationProviderConfig): void`

Configure the provider with API credentials and options.

**Parameters:**

- `config.apiKey` (required): Hive API token
- `config.baseURL` (optional): Custom API endpoint
- `config.threshold` (optional): Custom threshold for flagging (0-1, default: 0.9)

**Example:**

```typescript
provider.configure({
  apiKey: process.env.HIVE_API_TOKEN!,
  threshold: 0.9,
});
```

#### `validateConfig(config: ModerationProviderConfig): boolean`

Validate configuration before applying it.

```typescript
const isValid = provider.validateConfig({
  apiKey: 'your-token',
});
```

### Text Moderation

#### `moderateText(text: string): Promise<ModerationResult>`

**Note:** Text moderation is **not supported** by Hive V3 API. Use `moderateImage()` instead.

```typescript
// This will throw an error
await provider.moderateText('text'); // Error: Text moderation is not supported by Hive
```

### Image/Video Moderation

#### `moderateImage(imageUrl: string): Promise<ModerationResult>`

Moderate visual content (images or videos).

**Supported Formats:**

- Images: jpg, png, gif, webp
- Videos: mp4, webm

**Returns:**

```typescript
interface ModerationResult {
  flagged: boolean; // Overall flag
  categories: Record<ModerationCategory, boolean>; // Category flags
  categoryScores: Record<ModerationCategory, number>; // Confidence scores (0-1)
  overallScore: number; // Maximum score across categories
}
```

**Example:**

```typescript
const result = await provider.moderateImage('https://example.com/photo.jpg');

if (result.flagged) {
  // Check which categories were flagged
  if (result.categories['sexual']) {
    console.log('Sexual content detected');
  }
  if (result.categories['violence']) {
    console.log('Violent content detected');
  }
  if (result.categories['illicit']) {
    console.log('Drug content detected');
  }
}

// Check confidence scores
console.log('Sexual score:', result.categoryScores['sexual']);
console.log('Violence score:', result.categoryScores['violence']);
```

### Health Check

#### `healthCheck(): Promise<boolean>`

Check if the provider is properly configured.

```typescript
const isHealthy = await provider.healthCheck();
```

## Moderation Categories

Hive maps its internal classes to standard AnyAI moderation categories:

| Category           | Description                               | Hive Detection Classes          |
| ------------------ | ----------------------------------------- | ------------------------------- |
| `sexual`           | Nudity, sexual content, NSFW              | yes_sexual_content, yes_nsfw    |
| `sexual/minors`    | Child safety detection                    | yes_child + sexual              |
| `violence`         | Violence, weapons, physical harm          | yes_violence, yes_weapon        |
| `violence/graphic` | Gore, blood, graphic violence             | yes_violence_gore, yes_blood    |
| `hate`             | Hate symbols, extremist imagery           | yes_hate_symbol                 |
| `harassment`       | Bullying, harassment                      | yes_bully, yes_harass           |
| `self-harm`        | Self-harm, suicide-related content        | yes_self_harm, yes_hanging      |
| `illicit`          | Drugs, smoking, pills, illicit substances | yes_drug, yes_smoking, yes_pill |

## Custom Thresholds

Hive recommends a threshold of 0.9 for optimal performance. You can customize this:

```typescript
provider.configure({
  apiKey: 'your-token',
  threshold: 0.9, // Default: 0.9
});

const result = await provider.moderateImage('https://example.com/borderline.jpg');

// Only scores >= 0.9 will flag content
if (result.flagged) {
  console.log('Content exceeds threshold 0.9');
}
```

## Response Times

Hive Moderation API is optimized for real-time use:

- **Images**: <200ms response time
- **Videos**: ~10 seconds for 30-second video

```typescript
// Real-time image moderation
async function moderateUpload(imageUrl: string): Promise<boolean> {
  const start = Date.now();
  const result = await provider.moderateImage(imageUrl);
  const duration = Date.now() - start;

  console.log(`Moderation completed in ${duration}ms`);
  return result.flagged;
}
```

## Error Handling

```typescript
try {
  const result = await provider.moderateImage('https://example.com/image.jpg');
} catch (error) {
  if (error instanceof Error) {
    if (error.message.includes('401')) {
      console.error('Invalid API token');
    } else if (error.message.includes('400')) {
      console.error('Invalid image URL or format');
    } else if (error.message.includes('Text moderation is not supported')) {
      console.error('Use moderateImage() instead of moderateText()');
    } else {
      console.error('Moderation error:', error.message);
    }
  }
}
```

## Rate Limits

V3 Playground (Free Tier):

- **100 requests per day**

For higher volume, contact Hive for V2 Enterprise pricing.

## Best Practices

### 1. Use Recommended Threshold

Hive recommends 0.9 for optimal balance between false positives and false negatives:

```typescript
provider.configure({
  apiKey: 'your-token',
  threshold: 0.9, // Recommended
});
```

### 2. Check Confidence Scores

Don't rely solely on the `flagged` boolean:

```typescript
const result = await provider.moderateImage(imageUrl);

if (result.categoryScores['sexual'] > 0.95) {
  // Very high confidence - auto-block
  blockContent();
} else if (result.categoryScores['sexual'] > 0.8) {
  // Medium confidence - queue for review
  queueForReview();
}
```

### 3. Handle Multiple Categories

Content can be flagged for multiple reasons:

```typescript
const result = await provider.moderateImage(imageUrl);

const flaggedCategories = Object.entries(result.categories)
  .filter(([_, flagged]) => flagged)
  .map(([category]) => category);

console.log('Flagged for:', flaggedCategories.join(', '));
```

### 4. Monitor Performance

Track response times and scores:

```typescript
const stats = {
  totalRequests: 0,
  flaggedRequests: 0,
  avgResponseTime: 0,
};

async function moderateWithStats(imageUrl: string) {
  const start = Date.now();
  const result = await provider.moderateImage(imageUrl);
  const duration = Date.now() - start;

  stats.totalRequests++;
  if (result.flagged) stats.flaggedRequests++;
  stats.avgResponseTime =
    (stats.avgResponseTime * (stats.totalRequests - 1) + duration) / stats.totalRequests;

  return result;
}
```

## TypeScript Support

Full TypeScript support with exported types:

```typescript
import type { ModerationProviderConfig, ModerationResult, ModerationCategory } from '@anyai/core';
import { HiveModerationProvider } from '@anyai/hive-moderation';

const config: ModerationProviderConfig = {
  apiKey: 'your-token',
  threshold: 0.9,
};

const provider = new HiveModerationProvider();
provider.configure(config);

const result: ModerationResult = await provider.moderateImage('https://example.com/image.jpg');
```

## Testing

Run tests with coverage:

```bash
pnpm test              # Run tests
pnpm test:coverage     # Run tests with coverage report
```

**Test Coverage:** 96.24%

- Statements: 96.24%
- Branches: 85.96%
- Functions: 100%
- Lines: 96.24%

## Comparison with Other Providers

Hive Moderation advantages:

- ✅ Ultra-fast response (<200ms)
- ✅ 100M+ training annotations
- ✅ 25+ subclasses
- ✅ Video support
- ✅ Frame-by-frame video analysis
- ✅ Specialized visual moderation
- ✅ Free tier (100 req/day)

Limitations:

- ❌ No text moderation
- ❌ Limited free tier (100/day vs OpenAI's 10,000/day)

## Troubleshooting

### Invalid API Token

```
Error: Hive API error (401): Invalid API token
```

**Solution:** Verify your Hive API token from https://docs.thehive.ai

### Unsupported File Format

```
Error: Hive API error (400): Unsupported file format
```

**Solution:** Use supported formats: jpg, png, gif, webp (images), mp4, webm (videos)

### Text Moderation Not Supported

```
Error: Text moderation is not supported by Hive. Use moderateImage() instead.
```

**Solution:** Hive V3 only supports visual moderation. For text, use `@anyai/openai-moderation`.

## License

MIT

## Related Packages

- `@anyai/core` - Core interfaces and types
- `@anyai/hive-moderation-capabilities` - Capabilities metadata
- `@anyai/openai-moderation` - Text moderation alternative

## Support

- [Hive Moderation API Docs](https://docs.thehive.ai/docs/visual-moderation-api)
- [Hive Platform](https://thehive.ai/)
- [AnyAI GitHub](https://github.com/anyai/anyai)
