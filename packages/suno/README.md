# @anyai/suno

Suno AI Music Generation Provider for AnyAI - Create original music with AI using text prompts, lyrics, and advanced customization options.

## Features

- ✅ **Multiple Models**: 5 Chirp models (v3.5, v4, v4.5, v4.5+, v5) with varying quality and speed
- ✅ **Text-to-Music**: Generate music from text descriptions
- ✅ **Lyric Support**: Include custom lyrics in your generated songs
- ✅ **Vocal Control**: Choose male or female vocals
- ✅ **Style Customization**: Genre, mood, tempo, and key control
- ✅ **Custom Mode**: Advanced music generation with full control
- ✅ **Asynchronous Generation**: Task-based polling for long-running generations
- ✅ **Video Generation**: Optional music video creation
- ✅ **Stem Export**: Multi-track audio export (Chirp v5 only)
- ✅ **Multiple Formats**: MP3, WAV, OGG support

## Installation

```bash
pnpm add @anyai/suno
```

## Usage

```typescript
import { SunoProvider } from '@anyai/suno';

const provider = new SunoProvider();
provider.configure({
  apiKey: process.env.SUNO_API_KEY!,
  model: 'chirp-v5',
  defaultFormat: 'mp3',
});

// Start music generation
const response = await provider.generateMusic({
  prompt: 'A calm piano melody with soft strings',
});

console.log(`Task ID: ${response.taskId}`);

// Poll for completion
const status = await provider.getMusicStatus(response.taskId!);
if (status.status === 'completed') {
  console.log(`Audio URL: ${status.audioUrl}`);
  console.log(`Video URL: ${status.videoUrl}`);
}
```

## Configuration

```typescript
interface SunoProviderConfig {
  apiKey: string; // API key from sunoapi.org (required)
  model?: string; // Default model (chirp-v3-5, chirp-v4, chirp-v4-5, chirp-v4-5-plus, chirp-v5)
  defaultFormat?: MusicFormat; // Default audio format (mp3, wav, ogg)
  callbackUrl?: string; // Optional webhook URL for completion notifications
  timeout?: number; // Request timeout in milliseconds
  retryConfig?: RetryConfig; // Retry configuration for failed requests
}
```

`apiKey` is required. Get your API key from [sunoapi.org](https://sunoapi.org).

## Supported Features

### Basic Music Generation

```typescript
const response = await provider.generateMusic({
  prompt: 'Upbeat electronic dance music with synth melodies',
  duration: 180, // 3 minutes
  format: 'mp3',
});
```

### With Custom Lyrics

```typescript
const response = await provider.generateMusic({
  prompt: 'Pop ballad with emotional vocals',
  lyrics: `Verse 1:
Walking down the street
Feeling the rhythm in my feet
Life is sweet, can't be beat

Chorus:
This is our time to shine
Everything will be just fine
Together we'll define
The meaning of divine`,
  title: 'Our Time',
  vocalGender: 'female',
});
```

### Genre and Mood Control

```typescript
const response = await provider.generateMusic({
  prompt: 'A melancholic piano piece',
  genre: 'Classical',
  mood: 'Sad',
  tempo: 60, // BPM
  key: 'C minor',
});
```

### Instrumental Music

```typescript
const response = await provider.generateMusic({
  prompt: 'Epic orchestral soundtrack',
  instrumental: true,
  genre: 'Orchestral',
  duration: 240,
});
```

### Custom Mode (Advanced)

```typescript
const response = await provider.generateMusic({
  prompt: 'Jazz fusion with complex harmonies',
  customMode: true,
  styleWeight: 0.8, // 0.0-1.0, higher = stronger adherence to style
  seed: 12345, // For reproducible results
});
```

### Poll for Completion

Music generation is asynchronous and typically takes 2-3 minutes:

```typescript
const response = await provider.generateMusic({
  prompt: 'Relaxing ambient soundscape',
});

// Wait 2 seconds before first poll
await new Promise((resolve) => setTimeout(resolve, 2000));

let status = await provider.getMusicStatus(response.taskId!);

while (status.status === 'pending' || status.status === 'processing') {
  console.log(`Status: ${status.status}, Progress: ${status.progress}%`);

  // Poll every 3 seconds
  await new Promise((resolve) => setTimeout(resolve, 3000));
  status = await provider.getMusicStatus(response.taskId!);
}

if (status.status === 'completed') {
  console.log(`Audio URL: ${status.audioUrl}`);
  console.log(`Video URL: ${status.videoUrl}`);
  console.log(`Image URL: ${status.imageUrl}`);
} else {
  console.error(`Failed: ${status.error}`);
}
```

### Health Check

```typescript
const isHealthy = await provider.healthCheck();
console.log(`Provider is ${isHealthy ? 'healthy' : 'unhealthy'}`);
```

## Models

Suno AI provides 5 Chirp models with different capabilities:

### Chirp v5 (Latest)

Best overall quality with enhanced tonal variation and creative approaches.

**Features**: Vocals, Instrumental, Video, Stem Export
**Pricing**: $0.02 per generation
**ELO Score**: 1293 (highest quality)
**Max Duration**: 8 minutes

```typescript
provider.configure({ model: 'chirp-v5' });
```

### Chirp v4.5 Plus

Excellent quality with fast generation and great for complex prompts.

**Features**: Vocals, Instrumental, Video
**Pricing**: $0.015 per generation
**ELO Score**: 1267
**Max Duration**: 8 minutes

```typescript
provider.configure({ model: 'chirp-v4-5-plus' });
```

### Chirp v4.5

Fastest generation with excellent prompt adherence.

**Features**: Vocals, Instrumental, Video
**Pricing**: $0.015 per generation
**ELO Score**: 1242
**Max Duration**: 8 minutes

```typescript
provider.configure({ model: 'chirp-v4-5' });
```

### Chirp v4

Balanced quality and cost.

**Features**: Vocals, Instrumental
**Pricing**: $0.01 per generation
**ELO Score**: 1186
**Max Duration**: 4 minutes

```typescript
provider.configure({ model: 'chirp-v4' });
```

### Chirp v3.5

Most cost-effective option.

**Features**: Vocals, Instrumental
**Pricing**: $0.01 per generation
**ELO Score**: 1142
**Max Duration**: 4 minutes

```typescript
provider.configure({ model: 'chirp-v3-5' });
```

## Supported Genres

Pop, Rock, Hip-Hop, Electronic, Classical, Jazz, Blues, Country, R&B, Reggae, Metal, Indie, Folk, Soul, Funk, Disco, House, Techno, Ambient, Orchestral, and more.

## API Rate Limits

- **Requests per second**: 10
- **Requests per minute**: 100
- **Polling interval**: 2-5 seconds recommended

## Error Handling

```typescript
try {
  const response = await provider.generateMusic({
    prompt: 'Beautiful symphony',
  });
} catch (error) {
  if (error.code === 'AUTHENTICATION_FAILED') {
    console.error('Invalid API key');
  } else if (error.code === 'RATE_LIMIT_EXCEEDED') {
    console.error('Rate limit exceeded');
  } else if (error.code === 'INSUFFICIENT_CREDITS') {
    console.error('Insufficient credits');
  } else {
    console.error(`Error: ${error.message}`);
  }
}
```

## Testing

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Run linter
pnpm lint
```

## License

MIT

## Related Packages

- [@anyai/core](../core) - Core types and interfaces
- [@anyai/suno-capabilities](../suno-capabilities) - Capabilities metadata
