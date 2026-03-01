# @anyai/soundverse

Soundverse AI Music Generation Provider for AnyAI.

## Installation

```bash
npm install @anyai/soundverse @anyai/core
# or
pnpm add @anyai/soundverse @anyai/core
# or
yarn add @anyai/soundverse @anyai/core
```

## Usage

```typescript
import { SoundverseProvider } from '@anyai/soundverse';

// Initialize the provider
const provider = new SoundverseProvider();

// Configure with your API key
provider.configure({
  apiKey: 'your-api-key-here',
  defaultFormat: 'mp3',
  licenseType: 'royalty-free',
});

// Generate music
const response = await provider.generateMusic({
  prompt: 'A calm piano melody with ambient atmosphere',
  genre: 'Classical',
  mood: 'peaceful',
  duration: 120, // seconds
  tempo: 80, // BPM
  format: 'mp3',
});

// Response contains base64-encoded audio data
console.log('Audio data:', response.audioData);
console.log('Format:', response.format);
console.log('Duration:', response.duration);
```

## Configuration

The `SoundverseProviderConfig` interface supports the following options:

- `apiKey` (required): Your Soundverse AI API key
- `baseURL` (optional): Custom API base URL
- `defaultFormat` (optional): Default audio format ('mp3', 'wav', 'ogg')
- `licenseType` (optional): License type ('royalty-free', 'sample', 'distribution', 'sync', 'full-ownership')

## Features

- **Text-to-Music Generation**: Generate music from text descriptions
- **Tempo Control**: Specify BPM (beats per minute)
- **Duration Control**: Set exact track duration
- **Genre Selection**: Choose from 20+ music genres
- **Mood Control**: Control emotional tone
- **Multiple Formats**: MP3, WAV, OGG output formats
- **Flexible Licensing**: Multiple license types available
- **Synchronous Generation**: Direct audio return without polling

## Supported Genres

Pop, Rock, Hip-Hop, Electronic, Classical, Jazz, Country, R&B, Metal, Folk, Blues, Reggae, Funk, Soul, Disco, House, Techno, Trance, Ambient, Indie, Lo-Fi, Orchestral

## API

### `configure(config: SoundverseProviderConfig): void`

Configure the provider with API credentials and settings.

### `validateConfig(config: MusicGenProviderConfig): boolean`

Validate configuration before use.

### `generateMusic(request: MusicGenRequest): Promise<MusicGenResponse>`

Generate music from a request. Returns a promise that resolves with the music response containing base64-encoded audio data.

### `healthCheck(): Promise<boolean>`

Check if the provider is healthy and can accept requests.

## Provider Metadata

- **Name**: Soundverse AI
- **Version**: 1.0.0
- **Supported Formats**: mp3, wav, ogg
- **Async Support**: No (returns audio directly)
- **Supported Genres**: 20+ genres

## License

MIT
