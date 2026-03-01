# @anyai/play-ht

PlayHT Text-to-Speech provider for the AnyAI platform. Access 900+ voices in 142 languages with advanced voice cloning capabilities.

## Features

- ✅ **900+ Voices**: Massive library of high-quality voices
- ✅ **142 Languages**: Comprehensive language support
- ✅ **Voice Cloning**: Zero-shot (30s) and high-fidelity (2-3h) cloning
- ✅ **HTTP/WebSocket Streaming**: Real-time audio streaming
- ✅ **Emotion & Style Control**: Expressive voice characteristics
- ✅ **Multiple Formats**: MP3, WAV, OGG, FLAC, Mu-law
- ✅ **SSML Support**: Advanced text markup
- ✅ **Custom Pronunciations**: Fine-tune word pronunciations

## Installation

```bash
pnpm add @anyai/play-ht @anyai/core
```

## Basic Usage

```typescript
import { PlayHTProvider } from '@anyai/play-ht';
import { writeFileSync } from 'fs';

// Initialize provider
const provider = new PlayHTProvider();

// Configure
provider.configure({
  apiKey: process.env.PLAYHT_API_KEY,
  userId: process.env.PLAYHT_USER_ID,
  voice: 'en-US-JennyNeural',
  format: 'mp3',
});

// Generate speech
const response = await provider.synthesizeSpeech({
  text: 'Welcome to PlayHT! We support over 900 voices.',
  voice: 'en-US-JennyNeural',
});

// Save to file
writeFileSync('output.mp3', response.audioContent);
```

## Voice Selection

Browse 900+ voices:

```typescript
const voices = await provider.listVoices({
  language: 'en-US',
  gender: 'female',
});

voices.forEach((voice) => {
  console.log(`${voice.name} - ${voice.description}`);
});
```

## Voice Cloning

### Zero-Shot Cloning (30 seconds)

```typescript
const clonedVoice = await provider.cloneVoice({
  name: 'My Custom Voice',
  audioSample: audioBuffer, // 30 seconds minimum
  type: 'instant',
});

const response = await provider.synthesizeSpeech({
  text: 'This uses my cloned voice',
  voice: clonedVoice.id,
});
```

### High-Fidelity Cloning (2-3 hours)

```typescript
const professionalClone = await provider.cloneVoice({
  name: 'Professional Voice Clone',
  audioSamples: [sample1, sample2, sample3], // 2-3 hours total
  type: 'professional',
});
```

## Emotion & Style Control

```typescript
const response = await provider.synthesizeSpeech({
  text: 'This is exciting news!',
  voice: 'en-US-AriaNeural',
  emotion: 'excited',
  style: 'newscast',
  speed: 1.1,
  pitch: 1.05,
});
```

## Streaming

Real-time HTTP or WebSocket streaming:

```typescript
const stream = await provider.synthesizeSpeechStream({
  text: 'This streams in real-time for low latency',
  voice: 'en-US-JennyNeural',
});

for await (const chunk of stream) {
  playAudioChunk(chunk);
}
```

## SSML Support

Advanced text markup:

```typescript
const response = await provider.synthesizeSpeech({
  text: `
    <speak>
      <prosody rate="slow" pitch="high">
        This text is spoken slowly with high pitch.
      </prosody>
      <break time="500ms"/>
      <emphasis level="strong">This is emphasized!</emphasis>
    </speak>
  `,
  format: 'ssml',
});
```

## Configuration

```typescript
provider.configure({
  apiKey: 'your-playht-api-key',
  userId: 'your-user-id',
  voice: 'en-US-JennyNeural',
  format: 'mp3',
  sampleRate: 24000,
  speed: 1.0,
  quality: 'high',
  timeout: 30000,
});
```

## Pricing

- **Standard Voices**: $0.60 per 1,000 characters
- **Premium Voices**: $1.20 per 1,000 characters
- **Voice Cloning**: $24/month (includes clones)
- **Ultra Plan**: $99/month (unlimited)

Visit https://play.ht/pricing for details.

## License

MIT

## Links

- [PlayHT Platform](https://play.ht)
- [API Documentation](https://docs.play.ht)
- [Voice Library](https://play.ht/voices)
