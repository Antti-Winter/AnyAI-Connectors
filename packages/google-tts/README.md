# @anyai/google-tts

Google Cloud Text-to-Speech Provider for AnyAI - Neural text-to-speech with SSML support and 100+ languages.

## Features

- ✅ **Neural2 Voices**: Latest high-quality neural voices with most natural speech
- ✅ **WaveNet Voices**: Premium voices powered by DeepMind's WaveNet technology
- ✅ **SSML Support**: Fine-grained control over speech synthesis
- ✅ **Multilingual**: 100+ languages and locales
- ✅ **Audio Profiles**: Optimize for different playback scenarios
- ✅ **Voice Effects**: Apply transformations and effects
- ✅ **Multiple Formats**: MP3, WAV, OGG, FLAC support

## Installation

```bash
pnpm add @anyai/google-tts
```

## Usage

```typescript
import { GoogleTTSProvider } from '@anyai/google-tts';

const provider = new GoogleTTSProvider();
provider.configure({
  apiKey: process.env.GOOGLE_CLOUD_API_KEY!,
  projectId: 'my-project-id',
  defaultVoice: 'en-US-Neural2-A',
});

const response = await provider.synthesizeSpeech({
  text: 'Hello, world!',
  voice: 'en-US-Neural2-D',
});

console.log(`Audio generated: ${response.audioData.length} bytes`);
```

## Configuration

```typescript
interface GoogleTTSProviderConfig {
  apiKey?: string; // Google Cloud API key
  projectId?: string; // Google Cloud project ID
  credentialsPath?: string; // Path to service account credentials JSON
  defaultVoice?: string; // Default voice name
  defaultLanguage?: string; // Default language code
}
```

You must provide either `apiKey` or `credentialsPath`.

## Supported Features

### Basic Text-to-Speech

```typescript
const response = await provider.synthesizeSpeech({
  text: 'Hello from Google Cloud TTS!',
  voice: 'en-US-Neural2-A',
  format: 'mp3',
  sampleRate: 24000,
});
```

### Prosody Control

```typescript
const response = await provider.synthesizeSpeech({
  text: 'This is faster and higher pitched',
  voice: 'en-US-Neural2-D',
  speed: 1.5, // 0.25 - 4.0
  pitch: 1.2, // Converted to semitones
  volume: 0.8, // Converted to dB gain
});
```

### SSML Support

```typescript
const response = await provider.synthesizeSpeech({
  text: `
    <speak>
      Hello <break time="500ms"/> world!
      <prosody rate="slow" pitch="+10Hz">
        This is spoken slowly and with higher pitch.
      </prosody>
    </speak>
  `,
});
```

### Audio Profiles

```typescript
const response = await provider.synthesizeSpeech({
  text: 'Optimized for headphones',
  audioConfig: {
    effectsProfileId: ['headphone-class-device'],
  },
});
```

## Voice Types

### Neural2 (Premium - $16/1M characters)

- **en-US-Neural2-A, C, D, E, F**: US English voices
- **Latest technology**: Most natural and expressive

### WaveNet (High Quality - $16/1M characters)

- **en-US-Wavenet-A, B, C, D**: US English voices
- **DeepMind technology**: Natural-sounding speech

### Standard (Basic - $4/1M characters)

- **en-US-Standard-A, B, C, D**: US English voices
- **Cost-effective**: Good for high-volume use

### Studio (Long-form - $160/1M characters)

- Optimized for audiobooks and long-form content
- Enhanced consistency and quality

## Supported Voices

The provider supports 100+ voices across multiple languages:

- **English (US)**: Neural2-A through J, Wavenet-A through D, Standard-A through J
- **Finnish**: Wavenet-A, Standard-A
- **Swedish**: Wavenet-A, Standard-A
- **German**: Neural2-A/B, Wavenet-A through F, Standard-A through F
- **French**: Neural2-A through E, Wavenet-A through D, Standard-A through E
- **Spanish**: Neural2-A through F, Wavenet-A through D, Standard-A through C
- **Japanese**: Neural2-A through D, Wavenet-A through D, Standard-A through D
- **Chinese (Mandarin)**: Wavenet-A through D, Standard-A through C

See [Google Cloud documentation](https://cloud.google.com/text-to-speech/docs/voices) for the full list.

## API Reference

### Methods

#### `configure(config: GoogleTTSProviderConfig): void`

Configure the provider with Google Cloud credentials.

#### `synthesizeSpeech(request: TTSRequest): Promise<TTSResponse>`

Synthesize speech from text.

#### `listVoices(language?: SupportedLanguage): Promise<VoiceInfo[]>`

Get list of available voices, optionally filtered by language.

#### `healthCheck(): Promise<boolean>`

Check if provider is properly configured.

#### `validateConfig(config: TTSProviderConfig): boolean`

Validate configuration before use.

### Unsupported Features

#### `synthesizeSpeechStream()`

Streaming is not supported by Google Cloud TTS API. Throws `NOT_SUPPORTED` error.

#### `cloneVoice()`

Voice cloning is not supported by Google Cloud TTS API. Throws `NOT_SUPPORTED` error.

## Testing

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Run integration tests (requires Google Cloud credentials)
GOOGLE_CLOUD_API_KEY=your-key pnpm test
```

## License

MIT

## Links

- [Google Cloud Text-to-Speech Documentation](https://cloud.google.com/text-to-speech/docs)
- [AnyAI Project](https://github.com/anyai/anyai)
- [Voice List](https://cloud.google.com/text-to-speech/docs/voices)
- [SSML Reference](https://cloud.google.com/text-to-speech/docs/ssml)
