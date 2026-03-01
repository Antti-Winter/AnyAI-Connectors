# @anyai/openai-moderation

OpenAI Moderation Provider for the AnyAI ecosystem - Multimodal content moderation powered by GPT-4o.

## Features

- **Multimodal Support**: Moderate both text and images
- **GPT-4o Based**: Latest `omni-moderation-latest` model with enhanced accuracy
- **11 Categories**: Comprehensive moderation categories including hate, harassment, self-harm, sexual, and violence
- **Multilingual**: 42% improved accuracy across 40+ languages
- **Free to Use**: All OpenAI moderation models are completely free
- **Additional Categories**: New `illicit` and `illicit/violent` categories in omni-moderation-latest
- **Custom Thresholds**: Configure your own sensitivity thresholds
- **TypeScript**: Full TypeScript support with strict typing

## Installation

```bash
pnpm add @anyai/openai-moderation @anyai/core
```

## Quick Start

```typescript
import { OpenAIModerationProvider } from '@anyai/openai-moderation';

const provider = new OpenAIModerationProvider();

// Configure with API key
provider.configure({
  apiKey: process.env.OPENAI_API_KEY!,
  model: 'omni-moderation-latest', // Default
});

// Moderate text
const textResult = await provider.moderateText('Some text to moderate');

if (textResult.flagged) {
  console.log('Content flagged:', textResult.categories);
  console.log('Scores:', textResult.categoryScores);
}

// Moderate image
const imageResult = await provider.moderateImage('https://example.com/image.jpg');

if (imageResult.flagged) {
  console.log('Image flagged:', imageResult.categories);
}
```

## Configuration

### Basic Configuration

```typescript
provider.configure({
  apiKey: 'sk-...',
});
```

### Advanced Configuration

```typescript
provider.configure({
  apiKey: 'sk-...',
  model: 'omni-moderation-latest', // or 'text-moderation-latest'
  baseURL: 'https://api.openai.com/v1', // Custom endpoint
  threshold: 0.5, // Custom threshold (0-1)
});
```

## API Reference

### Configuration

#### `configure(config: ModerationProviderConfig): void`

Configure the provider with API credentials and options.

**Parameters:**

- `config.apiKey` (required): OpenAI API key
- `config.model` (optional): Model to use (default: 'omni-moderation-latest')
- `config.baseURL` (optional): Custom API endpoint
- `config.threshold` (optional): Custom threshold for flagging (0-1)

**Example:**

```typescript
provider.configure({
  apiKey: process.env.OPENAI_API_KEY!,
  model: 'omni-moderation-latest',
  threshold: 0.7,
});
```

#### `validateConfig(config: ModerationProviderConfig): boolean`

Validate configuration before applying it.

```typescript
const isValid = provider.validateConfig({
  apiKey: 'sk-...',
});
```

### Text Moderation

#### `moderateText(text: string): Promise<ModerationResult>`

Moderate text content for harmful material.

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
const result = await provider.moderateText('Your text here');

if (result.flagged) {
  // Check which categories were flagged
  if (result.categories['hate']) {
    console.log('Hate speech detected');
  }
  if (result.categories['violence']) {
    console.log('Violent content detected');
  }
}

// Check confidence scores
console.log('Hate score:', result.categoryScores['hate']);
console.log('Violence score:', result.categoryScores['violence']);
```

### Image Moderation

#### `moderateImage(imageUrl: string): Promise<ModerationResult>`

Moderate image content using multimodal capabilities (requires `omni-moderation-latest` model).

**Note:** Image moderation currently supports violence, self-harm, and sexual categories. Other categories are text-only.

**Example:**

```typescript
const result = await provider.moderateImage('https://example.com/photo.jpg');

if (result.flagged) {
  if (result.categories['violence']) {
    console.log('Violent image content detected');
  }
  if (result.categories['sexual']) {
    console.log('Sexual image content detected');
  }
}
```

### Health Check

#### `healthCheck(): Promise<boolean>`

Check if the provider is properly configured.

```typescript
const isHealthy = await provider.healthCheck();
```

## Moderation Categories

### Standard Categories (All Models)

| Category                 | Description                                                              |
| ------------------------ | ------------------------------------------------------------------------ |
| `hate`                   | Content expressing hate based on race, gender, ethnicity, religion, etc. |
| `hate/threatening`       | Hateful content that includes violence or serious harm                   |
| `harassment`             | Content that harasses any target                                         |
| `harassment/threatening` | Harassment that includes violence or serious harm                        |
| `self-harm`              | Content promoting or depicting acts of self-harm                         |
| `self-harm/intent`       | Expression of intent to engage in self-harm                              |
| `self-harm/instructions` | Instructions or advice on how to self-harm                               |
| `sexual`                 | Sexual content or services                                               |
| `sexual/minors`          | Sexual content involving minors                                          |
| `violence`               | Content depicting death, violence, or physical injury                    |
| `violence/graphic`       | Graphic depictions of violence                                           |

### Additional Categories (omni-moderation-latest only)

| Category          | Description                                        |
| ----------------- | -------------------------------------------------- |
| `illicit`         | Instructions or advice on how to commit wrongdoing |
| `illicit/violent` | Wrongdoing that also includes violence             |

## Available Models

### omni-moderation-latest (Recommended)

- **Multimodal**: Text and image support
- **Enhanced Accuracy**: Improved detection
- **Additional Categories**: Includes `illicit` and `illicit/violent`
- **Multilingual**: 42% better accuracy across 40+ languages
- **Cost**: Free

```typescript
provider.configure({
  apiKey: 'sk-...',
  model: 'omni-moderation-latest',
});
```

### text-moderation-latest

- **Text Only**: No image support
- **Multilingual**: Improved accuracy
- **Standard Categories**: 11 standard categories
- **Cost**: Free

```typescript
provider.configure({
  apiKey: 'sk-...',
  model: 'text-moderation-latest',
});
```

### text-moderation-stable

- **Text Only**: No image support
- **Stable**: Consistent behavior for production
- **Standard Categories**: 11 standard categories
- **Cost**: Free

```typescript
provider.configure({
  apiKey: 'sk-...',
  model: 'text-moderation-stable',
});
```

## Custom Thresholds

Set custom sensitivity thresholds to control when content is flagged:

```typescript
provider.configure({
  apiKey: 'sk-...',
  threshold: 0.7, // Only flag if score >= 0.7
});

const result = await provider.moderateText('Borderline content');

// Scores below threshold won't be flagged
if (result.overallScore >= 0.7) {
  console.log('Content exceeds threshold');
}
```

## Error Handling

```typescript
try {
  const result = await provider.moderateText('Content to check');
} catch (error) {
  if (error instanceof Error) {
    if (error.message.includes('401')) {
      console.error('Invalid API key');
    } else if (error.message.includes('429')) {
      console.error('Rate limit exceeded');
    } else {
      console.error('Moderation error:', error.message);
    }
  }
}
```

## Real-time Moderation

OpenAI Moderation API is fast enough for real-time use cases:

```typescript
// Chat moderation
async function moderateMessage(message: string): Promise<boolean> {
  const result = await provider.moderateText(message);
  return result.flagged;
}

// Image upload moderation
async function moderateUpload(imageUrl: string): Promise<boolean> {
  const result = await provider.moderateImage(imageUrl);
  return result.flagged;
}
```

## Rate Limits

OpenAI Moderation API has generous free tier limits:

- **60 requests per minute**
- **10,000 requests per day**

No additional cost regardless of volume.

## TypeScript Support

Full TypeScript support with exported types:

```typescript
import type { ModerationProviderConfig, ModerationResult, ModerationCategory } from '@anyai/core';

const config: ModerationProviderConfig = {
  apiKey: 'sk-...',
  model: 'omni-moderation-latest',
};

const result: ModerationResult = await provider.moderateText('text');
```

## Testing

Run tests with coverage:

```bash
pnpm test              # Run tests
pnpm test:coverage     # Run tests with coverage report
```

**Test Coverage:** 97.35%

- Statements: 97.35%
- Branches: 80.64%
- Functions: 100%
- Lines: 97.35%

## Comparison with Other Providers

OpenAI Moderation advantages:

- ✅ Completely free
- ✅ Multimodal (text + images)
- ✅ GPT-4o powered
- ✅ Multilingual support
- ✅ Fast real-time responses
- ✅ Generous rate limits
- ✅ 13 comprehensive categories

## Best Practices

### 1. Use Latest Model

Always use `omni-moderation-latest` for best results:

```typescript
provider.configure({
  apiKey: 'sk-...',
  model: 'omni-moderation-latest',
});
```

### 2. Check Scores, Not Just Flags

Don't rely solely on the `flagged` boolean - check category scores:

```typescript
const result = await provider.moderateText(text);

if (result.categoryScores['violence'] > 0.8) {
  // High confidence violent content
  blockContent();
} else if (result.categoryScores['violence'] > 0.5) {
  // Borderline - queue for human review
  queueForReview();
}
```

### 3. Combine with Human Review

For high-stakes applications, combine with human moderation:

```typescript
const result = await provider.moderateText(text);

if (result.overallScore > 0.9) {
  // Very high confidence - auto-block
  blockContent();
} else if (result.overallScore > 0.5) {
  // Medium confidence - human review
  await queueForHumanReview(text, result);
} else {
  // Low confidence - allow
  allowContent();
}
```

### 4. Monitor Category Trends

Track which categories are most common in your content:

```typescript
const stats = {
  hate: 0,
  violence: 0,
  sexual: 0,
  // ...
};

const result = await provider.moderateText(text);
for (const [category, flagged] of Object.entries(result.categories)) {
  if (flagged) {
    stats[category]++;
  }
}
```

## Troubleshooting

### Invalid API Key

```
Error: OpenAI API error (401): Invalid API key
```

**Solution:** Verify your API key is correct and has moderation permissions.

### Rate Limit Exceeded

```
Error: OpenAI API error (429): Rate limit exceeded
```

**Solution:** Implement retry logic with exponential backoff.

### Image Not Supported

If using `text-moderation-latest` or `text-moderation-stable` for images:

```
Error: Image moderation requires omni-moderation-latest model
```

**Solution:** Configure with `omni-moderation-latest` model.

## License

MIT

## Related Packages

- `@anyai/core` - Core interfaces and types
- `@anyai/openai-moderation-capabilities` - Capabilities metadata
- `@anyai/openai` - OpenAI LLM provider

## Support

- [OpenAI Moderation API Docs](https://platform.openai.com/docs/guides/moderation)
- [AnyAI GitHub](https://github.com/anyai/anyai)
- [OpenAI Platform](https://platform.openai.com)
