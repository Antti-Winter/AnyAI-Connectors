# @anyai/azure-speech

Azure Speech Services TTS Provider for AnyAI - Neural text-to-speech with SSML support and multilingual voices.

## Features

- ✅ **Neural TTS**: High-quality neural text-to-speech voices
- ✅ **SSML Support**: Fine-grained control over speech synthesis
- ✅ **Multilingual**: 100+ languages and locales
- ✅ **Voice Styles**: Emotions and speaking styles
- ✅ **Multiple Formats**: MP3, WAV, OGG support
- ✅ **Custom Voices**: Support for custom neural voices

## Installation

```bash
pnpm add @anyai/azure-speech
```

## Usage

```typescript
import { AzureSpeechProvider } from '@anyai/azure-speech';

const provider = new AzureSpeechProvider();
provider.configure({
  apiKey: process.env.AZURE_SPEECH_KEY!,
  region: 'westeurope', // Your Azure region
  defaultVoice: 'en-US-AriaNeural',
});

const response = await provider.synthesizeSpeech({
  text: 'Hello, world!',
  voice: 'en-US-JennyNeural',
});

console.log(`Audio generated: ${response.audioData.length} bytes`);
```

## Configuration

```typescript
interface AzureSpeechProviderConfig {
  apiKey: string; // Azure Speech subscription key (required)
  region: string; // Azure region (required)
  defaultVoice?: string; // Default voice name
  defaultLanguage?: string; // Default language code
}
```

## Supported Features

### Basic Text-to-Speech

```typescript
const response = await provider.synthesizeSpeech({
  text: 'Hello from Azure Speech!',
  voice: 'en-US-AriaNeural',
  format: 'mp3',
  sampleRate: 24000,
});
```

### Prosody Control

```typescript
const response = await provider.synthesizeSpeech({
  text: 'This is faster and higher pitched',
  voice: 'en-US-JennyNeural',
  speed: 1.5, // 0.5 - 2.0
  pitch: 1.2, // 0.5 - 2.0
  volume: 0.8, // 0.0 - 1.0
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

### Neural Voice Styles

```typescript
const response = await provider.synthesizeSpeech({
  text: `
    <speak>
      <voice name="en-US-AriaNeural">
        <mstts:express-as style="cheerful">
          I'm so happy to help you today!
        </mstts:express-as>
      </voice>
    </speak>
  `,
});
```

## Supported Voices

The provider supports 100+ Azure neural voices including:

- **English (US)**: AriaNeural, JennyNeural, GuyNeural, AmberNeural, and more
- **Finnish**: NooraNeural, HarriNeural, SelmaNeural
- **Swedish**: SofieNeural, MattiasNeural, HilleviNeural
- **German**: KatjaNeural, ConradNeural, AmalaNeural
- **French**: DeniseNeural, HenriNeural, EloiseNeural
- **Spanish**: ElviraNeural, AlvaroNeural, AbrilNeural
- **Japanese**: NanamiNeural, KeitaNeural, AoiNeural
- **Chinese**: XiaoxiaoNeural, YunxiNeural, YunjianNeural

See [Azure documentation](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=tts) for the full list.

## API Reference

### Methods

#### `configure(config: AzureSpeechProviderConfig): void`

Configure the provider with Azure credentials.

#### `synthesizeSpeech(request: TTSRequest): Promise<TTSResponse>`

Synthesize speech from text.

#### `listVoices(): Promise<VoiceInfo[]>`

Get list of available voices.

#### `healthCheck(): Promise<boolean>`

Check if provider is properly configured.

#### `validateConfig(config: TTSProviderConfig): boolean`

Validate configuration before use.

## Testing

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Run integration tests (requires Azure credentials)
AZURE_SPEECH_KEY=your-key AZURE_SPEECH_REGION=westeurope pnpm test
```

## License

MIT

## Links

- [Azure Speech Documentation](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/)
- [AnyAI Project](https://github.com/anyai/anyai)
