# @anyai/openai-tts

OpenAI Text-to-Speech provider for the AnyAI platform. Generate natural-sounding speech using advanced voice models including gpt-4o-mini-tts with emotion control.

## Features

- ✅ **gpt-4o-mini-tts**: Latest TTS model with emotion control
- ✅ **Multiple Voices**: 6+ high-quality voices (alloy, echo, fable, onyx, nova, shimmer)
- ✅ **Emotion Control**: Expressive voices with emotional states
- ✅ **HD Quality**: High-definition audio output
- ✅ **Multiple Formats**: MP3, Opus, AAC, FLAC, WAV, PCM
- ✅ **Streaming**: Real-time audio streaming
- ✅ **Speed Control**: Adjust playback speed (0.25x - 4.0x)

## Installation

```bash
pnpm add @anyai/openai-tts @anyai/core
```

## Basic Usage

```typescript
import { OpenAITTSProvider } from '@anyai/openai-tts';
import { writeFileSync } from 'fs';

// Initialize provider
const provider = new OpenAITTSProvider();

// Configure
provider.configure({
  apiKey: process.env.OPENAI_API_KEY,
  model: 'gpt-4o-mini-tts',
  voice: 'nova',
  format: 'mp3',
});

// Generate speech
const response = await provider.synthesizeSpeech({
  text: 'Hello! Welcome to OpenAI Text-to-Speech.',
  voice: 'nova',
});

// Save to file
writeFileSync('output.mp3', response.audioContent);
```

## Available Voices

- **alloy**: Neutral, balanced voice
- **echo**: Clear, professional voice
- **fable**: Warm, storytelling voice
- **onyx**: Deep, authoritative voice
- **nova**: Friendly, energetic voice
- **shimmer**: Bright, cheerful voice

## Emotion Control

Express different emotional states:

```typescript
const response = await provider.synthesizeSpeech({
  text: 'This is incredible news!',
  voice: 'nova',
  emotion: 'excited', // excited, sad, angry, neutral, etc.
});
```

## Audio Formats

Supported output formats:

- `mp3`: MP3 audio (default)
- `opus`: Opus audio (low latency)
- `aac`: AAC audio
- `flac`: FLAC lossless
- `wav`: WAV uncompressed
- `pcm`: Raw PCM audio

```typescript
const response = await provider.synthesizeSpeech({
  text: 'High quality audio output',
  format: 'flac', // Lossless quality
});
```

## Speed Control

Adjust playback speed:

```typescript
const response = await provider.synthesizeSpeech({
  text: 'This will be spoken faster',
  speed: 1.5, // 0.25 - 4.0
});
```

## Streaming

Stream audio in real-time:

```typescript
const stream = await provider.synthesizeSpeechStream({
  text: 'This is being streamed in real-time',
  voice: 'nova',
});

// Process stream chunks
for await (const chunk of stream) {
  // Handle audio chunk
  processAudioChunk(chunk);
}
```

## Configuration

```typescript
provider.configure({
  apiKey: 'your-openai-api-key',
  model: 'gpt-4o-mini-tts', // or 'tts-1', 'tts-1-hd'
  voice: 'nova', // Default voice
  format: 'mp3', // Default format
  speed: 1.0, // Default speed
  timeout: 30000,
});
```

## Pricing

- **Standard Quality**: $0.015 per 1,000 characters
- **HD Quality**: $0.030 per 1,000 characters

Visit https://openai.com/pricing for current pricing.

## License

MIT

## Links

- [OpenAI Platform](https://platform.openai.com)
- [TTS Documentation](https://platform.openai.com/docs/guides/text-to-speech)
