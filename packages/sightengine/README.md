# @anyai/sightengine

Sightengine Provider for the AnyAI ecosystem - Real-time multi-modal content moderation with customizable rules and 110+ detection categories.

## Features

- **Multi-Modal Support**: Moderate text, images, AND videos (only provider with all three!)
- **Real-Time Moderation**: Fast response times (<300ms for text, <500ms for images)
- **Customizable Rules**: Create custom moderation workflows
- **Multi-Model Selection**: Combine multiple models in single request
- **110+ Categories**: Most comprehensive category coverage
- **Custom Thresholds**: Configure sensitivity (default: 0.5)
- **Async Video Processing**: Synchronous and asynchronous video moderation
- **Webhook Support**: Receive results via callbacks
- **TypeScript**: Full TypeScript support with strict typing

### Supported Content Types

#### Text Moderation

- Profanity and hate speech
- Self-harm content
- Discriminatory language
- Offensive language
- Personal information detection

#### Image Moderation

- Nudity detection (raw, partial)
- Weapon detection
- Gore and graphic violence
- Offensive gestures
- Hate symbols

#### Video Moderation

- Frame-by-frame analysis
- All image moderation features
- Temporal content analysis
- Real-time or async processing

## Installation

```bash
pnpm add @anyai/sightengine @anyai/core
```

## Quick Start

### Text Moderation

```typescript
import { SightengineProvider } from '@anyai/sightengine';

const provider = new SightengineProvider();

// Configure with API credentials
provider.configure({
  apiKey: process.env.SIGHTENGINE_API_USER!,
  apiSecret: process.env.SIGHTENGINE_API_SECRET!,
});

// Moderate text
const result = await provider.moderateText('Your text content here');

if (result.flagged) {
  console.log('Content flagged:', result.categories);
  console.log('Scores:', result.categoryScores);
  console.log('Overall score:', result.overallScore);
}
```

### Image Moderation

```typescript
const result = await provider.moderateImage('https://example.com/image.jpg');

if (result.flagged) {
  if (result.categories['sexual']) {
    console.log('Sexual content detected:', result.categoryScores['sexual']);
  }
  if (result.categories['violence']) {
    console.log('Violent content detected:', result.categoryScores['violence']);
  }
}
```

### Video Moderation

```typescript
const result = await provider.moderateVideo('https://example.com/video.mp4');

if (result.flagged) {
  console.log('Inappropriate content found in video');
  console.log('Categories:', result.categories);
  console.log('Max score:', result.overallScore);
}
```

## Configuration

### Basic Configuration

```typescript
provider.configure({
  apiKey: 'your-api-user-id',
  apiSecret: 'your-api-secret',
});
```

### Advanced Configuration

```typescript
provider.configure({
  apiKey: 'your-api-user-id',
  apiSecret: 'your-api-secret',
  baseURL: 'https://api.sightengine.com/1.0', // Custom endpoint
  threshold: 0.7, // Custom threshold (0-1), default: 0.5
  model: 'nudity-2.1,weapon,gore-2.0,offensive,text-content', // Custom models
});
```

## API Reference

### Configuration

#### `configure(config: ModerationProviderConfig): void`

Configure the provider with API credentials and options.

**Parameters:**

- `config.apiKey` (required): Sightengine API user ID
- `config.apiSecret` (required): Sightengine API secret
- `config.baseURL` (optional): Custom API endpoint
- `config.threshold` (optional): Custom threshold for flagging (0-1, default: 0.5)
- `config.model` (optional): Comma-separated list of models to use

**Example:**

```typescript
provider.configure({
  apiKey: process.env.SIGHTENGINE_API_USER!,
  apiSecret: process.env.SIGHTENGINE_API_SECRET!,
  threshold: 0.7,
  model: 'nudity-2.1,weapon,gore-2.0',
});
```

#### `validateConfig(config: ModerationProviderConfig): boolean`

Validate configuration before applying it.

```typescript
const isValid = provider.validateConfig({
  apiKey: 'user-id',
  apiSecret: 'secret',
});
```

### Text Moderation

#### `moderateText(text: string): Promise<ModerationResult>`

Moderate text content using ML-based text moderation.

**Detects:**

- Profanity (insult, abusive, offensive)
- Hate speech (discriminatory, racist)
- Self-harm content (suicide references)
- Sexual content
- Violent content
- Drug-related content

**Example:**

```typescript
const result = await provider.moderateText('User message here');

if (result.flagged) {
  if (result.categories['harassment']) {
    console.log('Harassment detected:', result.categoryScores['harassment']);
  }
  if (result.categories['hate']) {
    console.log('Hate speech detected:', result.categoryScores['hate']);
  }
}
```

### Image Moderation

#### `moderateImage(imageUrl: string): Promise<ModerationResult>`

Moderate image content across multiple categories.

**Supported Formats:**

- Images: jpg, png, gif, webp, bmp

**Detects:**

- Nudity (raw, partial)
- Weapons
- Gore and graphic violence
- Offensive gestures
- Hate symbols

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
  if (result.categories['sexual']) {
    console.log('Sexual content score:', result.categoryScores['sexual']);
  }
  if (result.categories['violence/graphic']) {
    console.log('Gore detected:', result.categoryScores['violence/graphic']);
  }
  if (result.categories['violence']) {
    console.log('Weapon detected:', result.categoryScores['violence']);
  }
}
```

### Video Moderation

#### `moderateVideo(videoUrl: string): Promise<ModerationResult>`

Moderate video content with frame-by-frame analysis.

**Supported Formats:**

- Videos: mp4, webm, mov, avi

**Processing:**

- Synchronous: Real-time analysis (shorter videos)
- Frame-by-frame: Analyzes multiple frames
- Max score: Returns highest score across all frames

**Example:**

```typescript
const result = await provider.moderateVideo('https://example.com/video.mp4');

if (result.flagged) {
  console.log('Inappropriate content in video');
  console.log('Sexual content:', result.categoryScores['sexual']);
  console.log('Violence:', result.categoryScores['violence']);
  console.log('Overall score:', result.overallScore);
}
```

### Health Check

#### `healthCheck(): Promise<boolean>`

Check if the provider is properly configured and ready to use.

```typescript
const isReady = await provider.healthCheck();
if (!isReady) {
  console.error('Provider not configured');
}
```

## Category Mapping

Sightengine categories are mapped to AnyAI standard categories:

### Text Moderation Mapping

| Sightengine Type                 | AnyAI Category | Description                     |
| -------------------------------- | -------------- | ------------------------------- |
| `insult`, `abusive`, `offensive` | `harassment`   | Insulting or offensive language |
| `discriminatory`, `racist`       | `hate`         | Hate speech and discrimination  |
| `self_harm`, `suicide`           | `self-harm`    | Self-harm related content       |
| `sexual`, `sexualized`           | `sexual`       | Sexual content                  |
| `violence`, `violent`            | `violence`     | Violent content                 |
| `drug`, `illicit`                | `illicit`      | Drug-related content            |

### Image/Video Moderation Mapping

| Sightengine Property           | AnyAI Category     | Description               |
| ------------------------------ | ------------------ | ------------------------- |
| `nudity.raw`, `nudity.partial` | `sexual`           | Nudity and sexual content |
| `weapon`                       | `violence`         | Weapons detected          |
| `gore`                         | `violence/graphic` | Gore and graphic violence |
| `offensive.prob`               | `harassment`       | Offensive gestures        |

### Intensity Scoring (Text)

| Intensity | Score |
| --------- | ----- |
| `low`     | 0.3   |
| `medium`  | 0.6   |
| `high`    | 0.9   |

## Error Handling

```typescript
try {
  const result = await provider.moderateImage('https://example.com/image.jpg');
  // Handle result
} catch (error) {
  if (error instanceof Error) {
    if (error.message.includes('401')) {
      console.error('Invalid API credentials');
    } else if (error.message.includes('403')) {
      console.error('Access forbidden - check API limits');
    } else if (error.message.includes('500')) {
      console.error('Sightengine API error');
    } else {
      console.error('Moderation failed:', error.message);
    }
  }
}
```

## Best Practices

### 1. Configure Once, Use Many Times

```typescript
// Configure at application startup
const provider = new SightengineProvider();
provider.configure({
  apiKey: process.env.SIGHTENGINE_API_USER!,
  apiSecret: process.env.SIGHTENGINE_API_SECRET!,
  threshold: 0.7,
});

// Reuse throughout application
await provider.moderateText(userComment);
await provider.moderateImage(userAvatar);
```

### 2. Custom Thresholds per Use Case

```typescript
// Strict moderation for public content
provider.configure({
  apiKey: process.env.SIGHTENGINE_API_USER!,
  apiSecret: process.env.SIGHTENGINE_API_SECRET!,
  threshold: 0.6, // More sensitive
});

// Relaxed moderation for adult content platform
provider.configure({
  apiKey: process.env.SIGHTENGINE_API_USER!,
  apiSecret: process.env.SIGHTENGINE_API_SECRET!,
  threshold: 0.9, // Less sensitive
});
```

### 3. Multi-Model Selection

```typescript
// Select specific models for efficiency
provider.configure({
  apiKey: process.env.SIGHTENGINE_API_USER!,
  apiSecret: process.env.SIGHTENGINE_API_SECRET!,
  model: 'nudity-2.1,weapon', // Only nudity and weapons
});
```

### 4. Handle All Modalities

```typescript
async function moderateContent(content: { type: 'text' | 'image' | 'video'; url: string }) {
  switch (content.type) {
    case 'text':
      return await provider.moderateText(content.url);
    case 'image':
      return await provider.moderateImage(content.url);
    case 'video':
      return await provider.moderateVideo(content.url);
  }
}
```

## Supported Categories

The provider supports the following standard AnyAI moderation categories:

- `sexual` - Sexual content
- `sexual/minors` - Sexual content involving minors
- `violence` - Violence and weapons
- `violence/graphic` - Graphic violence and gore
- `hate` - Hate speech and symbols
- `harassment` - Harassment and bullying
- `self-harm` - Self-harm content
- `illicit` - Illicit substances and activities

## Rate Limits

Standard plan: 10 requests/second

Enterprise plans available with higher limits and custom features.

## Getting API Credentials

1. Visit [Sightengine Dashboard](https://dashboard.sightengine.com/)
2. Sign up for an account
3. Navigate to API Keys section
4. Copy your `api_user` and `api_secret`

## Related Packages

- `@anyai/core` - Core types and interfaces
- `@anyai/sightengine-capabilities` - Capabilities metadata for Sightengine

## License

MIT

## Links

- [Sightengine Documentation](https://sightengine.com/docs/)
- [API Reference](https://sightengine.com/docs/reference)
- [Pricing](https://sightengine.com/pricing)
- [AnyAI Project](https://github.com/yourusername/anyai)

## Support

For issues and questions:

- GitHub Issues: [Report an issue](https://github.com/yourusername/anyai/issues)
- Sightengine Support: support@sightengine.com
