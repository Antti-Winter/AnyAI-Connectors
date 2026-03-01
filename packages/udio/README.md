# @anyai/udio

Udio AI music generation provider for the AnyAI platform. Generate high-quality music from text prompts with support for genres, lyrics, and customizable duration.

## Purpose

Provides integration with Udio AI's music generation capabilities through the UdioAPI.pro third-party service. Udio specializes in creating professional-quality music across multiple genres with advanced prompt understanding and lyric generation.

## Features

- **Text-to-Music Generation**: Create music from natural language descriptions
- **Genre Support**: 20+ music genres including Pop, Rock, Hip Hop, Electronic, Jazz, Classical, and more
- **Lyric Generation**: Generate songs with custom or AI-generated lyrics
- **Customizable Duration**: Control the length of generated music
- **Multiple Audio Formats**: Support for MP3, WAV, and OGG output formats
- **Async Generation**: Task-based generation with status polling
- **Multiple Models**: Support for udio-v1.5 and udio-v1.5-allegro models

## Installation

```bash
pnpm add @anyai/udio @anyai/core
```

## Quick Start

```typescript
import { UdioProvider } from '@anyai/udio';

// Initialize the provider
const provider = new UdioProvider();

// Configure with API key
provider.configure({
  apiKey: 'your-udioapi-pro-key',
  model: 'udio-v1.5', // optional, default is 'udio-v1.5'
});

// Generate music
const response = await provider.generateMusic({
  prompt: 'An upbeat electronic dance track with energetic beats',
});

console.log('Task ID:', response.taskId);

// Poll for completion
let status = await provider.getMusicStatus(response.taskId);
while (status.status === 'pending' || status.status === 'processing') {
  await new Promise((resolve) => setTimeout(resolve, 5000)); // Wait 5 seconds
  status = await provider.getMusicStatus(response.taskId);
}

if (status.status === 'completed') {
  console.log('Music URL:', status.audioUrl);
  console.log('Duration:', status.duration, 'seconds');
}
```

## Advanced Usage

### Generate Music with Genre and Lyrics

```typescript
const response = await provider.generateMusic({
  prompt: 'A powerful rock anthem',
  genre: 'Rock',
  lyrics: `
    We are the champions of the night
    Rising up to fight for what is right
    Standing strong together hand in hand
    United we will make our final stand
  `,
  duration: 180, // 3 minutes
});
```

### Genre-Specific Generation

```typescript
// Jazz composition
const jazzResponse = await provider.generateMusic({
  prompt: 'Smooth jazz with saxophone solos and walking bass',
  genre: 'Jazz',
  duration: 240,
});

// Classical piece
const classicalResponse = await provider.generateMusic({
  prompt: 'Romantic piano sonata in the style of Chopin',
  genre: 'Classical',
  duration: 300,
});

// Hip Hop track
const hipHopResponse = await provider.generateMusic({
  prompt: '90s boom bap hip hop with vinyl scratches',
  genre: 'Hip Hop',
  lyrics: 'Your custom rap lyrics here...',
});
```

### Using Different Models

```typescript
// Standard model (default)
provider.configure({
  apiKey: 'your-api-key',
  model: 'udio-v1.5',
});

// Allegro model for faster generation
provider.configure({
  apiKey: 'your-api-key',
  model: 'udio-v1.5-allegro',
});
```

### Error Handling

```typescript
try {
  const response = await provider.generateMusic({
    prompt: 'A calm piano melody',
  });

  const status = await provider.getMusicStatus(response.taskId);

  if (status.status === 'failed') {
    console.error('Generation failed:', status.error);
  }
} catch (error) {
  console.error('API error:', error.message);
}
```

### Health Check

```typescript
const isHealthy = await provider.healthCheck();
if (!isHealthy) {
  console.log('Provider is not configured properly');
}
```

## API Reference

### `configure(config: MusicGenProviderConfig): void`

Configure the provider with API credentials.

**Parameters:**

- `config.apiKey` (string, required): Your UdioAPI.pro API key
- `config.model` (string, optional): Model to use (default: 'udio-v1.5')
- `config.baseURL` (string, optional): Custom API base URL
- `config.defaultDuration` (number, optional): Default duration in seconds
- `config.defaultFormat` (MusicFormat, optional): Default audio format

**Throws:** Error if apiKey is missing or empty

### `validateConfig(config: MusicGenProviderConfig): boolean`

Validate configuration without applying it.

**Returns:** `true` if configuration is valid

### `generateMusic(request: MusicGenRequest): Promise<MusicGenResponse>`

Generate music from a prompt.

**Parameters:**

- `request.prompt` (string, required): Text description of the music to generate
- `request.genre` (string, optional): Music genre (see supported genres below)
- `request.lyrics` (string, optional): Custom lyrics for the song
- `request.duration` (number, optional): Desired duration in seconds

**Returns:** Object with `taskId` and `status: 'pending'`

### `getMusicStatus(taskId: string): Promise<MusicGenStatus>`

Check the status of a music generation task.

**Returns:** Object with:

- `taskId` (string): The task identifier
- `status` ('pending' | 'processing' | 'completed' | 'failed'): Current status
- `audioUrl` (string, optional): URL to download the generated audio (when completed)
- `duration` (number, optional): Duration of the generated audio in seconds
- `error` (string, optional): Error message if generation failed

### `healthCheck(): Promise<boolean>`

Check if the provider is properly configured.

**Returns:** `true` if provider is configured

## Supported Genres

- Pop
- Rock
- Hip Hop
- Electronic
- Jazz
- Classical
- Country
- R&B
- Metal
- Folk
- Blues
- Reggae
- Latin
- Indie
- Alternative
- Punk
- Soul
- Funk
- Dance
- Ambient

## Supported Audio Formats

- MP3 (default)
- WAV
- OGG

## Pricing

Pricing is determined by UdioAPI.pro and may vary. Please refer to their official pricing page for current rates:

- https://udioapi.pro/pricing

Typical pricing structure:

- Pay-per-generation model
- Pricing varies by model (v1.5 vs v1.5-allegro)
- Costs depend on generation duration and quality settings

## Rate Limits

Rate limits are enforced by UdioAPI.pro and depend on your subscription tier. Recommended practices:

- Poll status endpoint every 5-10 seconds
- Implement exponential backoff for rate limit errors
- Monitor your API usage through the UdioAPI.pro dashboard

## API Documentation

This provider uses the UdioAPI.pro third-party service:

- API Documentation: https://udioapi.pro/docs
- API Dashboard: https://udioapi.pro/dashboard

## Best Practices

1. **Prompt Engineering**: Be specific and descriptive in your prompts

   ```typescript
   // Good
   prompt: 'Upbeat synth-pop track with 808 drums, catchy melody, and retro vibes';

   // Less effective
   prompt: 'Make me some music';
   ```

2. **Polling Strategy**: Use appropriate intervals to avoid rate limits

   ```typescript
   async function waitForCompletion(taskId: string) {
     let attempt = 0;
     const maxAttempts = 60; // 5 minutes with 5s intervals

     while (attempt < maxAttempts) {
       const status = await provider.getMusicStatus(taskId);

       if (status.status === 'completed') {
         return status.audioUrl;
       }

       if (status.status === 'failed') {
         throw new Error(status.error || 'Generation failed');
       }

       await new Promise((resolve) => setTimeout(resolve, 5000));
       attempt++;
     }

     throw new Error('Timeout waiting for music generation');
   }
   ```

3. **Genre Selection**: Choose appropriate genres for your prompt

   ```typescript
   // Match genre to prompt
   await provider.generateMusic({
     prompt: 'Heavy metal guitar riffs with double bass drums',
     genre: 'Metal', // Matches the prompt
   });
   ```

4. **Duration Control**: Consider generation time vs. desired length
   ```typescript
   // Shorter durations generate faster
   duration: 30,  // 30 seconds - quick generation
   duration: 180, // 3 minutes - longer wait time
   ```

## Error Handling

Common errors and solutions:

- **"Provider not configured"**: Call `configure()` before using the provider
- **"API key is required"**: Provide a valid API key in configuration
- **"Udio API error"**: Check API key validity and UdioAPI.pro service status
- **Generation timeout**: Increase polling timeout or retry the generation

## Testing

Run tests with coverage:

```bash
pnpm test              # Run tests
pnpm test:coverage     # Run tests with coverage report
```

## License

MIT

## Support

- For AnyAI platform issues: GitHub Issues
- For UdioAPI.pro service issues: https://udioapi.pro/support
- API Documentation: https://udioapi.pro/docs

## Related Packages

- `@anyai/core` - Core interfaces and types
- `@anyai/suno` - Alternative AI music generation provider
- `@anyai/replicate` - Multi-modal AI platform with music capabilities
