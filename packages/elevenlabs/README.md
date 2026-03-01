# @anyai/elevenlabs

High-quality text-to-speech provider for AnyAI using ElevenLabs API. Supports 70+ languages, voice cloning, and ultra-low latency (<75ms with Turbo v2.5).

## Features

- **High-Quality TTS**: Premium neural text-to-speech with natural-sounding voices
- **70+ Languages**: Multilingual support including English, Finnish, Swedish, German, French, Spanish, Italian, Portuguese, Dutch, Polish, Russian, Japanese, Korean, Chinese, Arabic, and more
- **Voice Cloning**: Instant (30s audio) and professional (2-3h audio) voice cloning
- **Low Latency**: <75ms latency with Turbo v2.5 model
- **Multiple Audio Formats**: MP3, WAV, OGG support
- **Emotion Control**: Fine-tune voice emotion and SSML support
- **Stream & Batch**: Real-time streaming and batch processing capabilities

## Installation

```bash
pnpm add @anyai/elevenlabs @anyai/core
```

## Prerequisites

### ElevenLabs API Key

1. Sign up at [ElevenLabs](https://elevenlabs.io/)
2. Navigate to your [API Keys page](https://elevenlabs.io/app/settings/api-keys)
3. Create a new API key or copy an existing one

## Basic Usage

```typescript
import { ElevenLabsProvider } from '@anyai/elevenlabs';

// Initialize provider
const provider = new ElevenLabsProvider();

// Configure with API key
provider.configure({
  apiKey: process.env.ELEVENLABS_API_KEY!,
});

// Synthesize speech
const response = await provider.synthesizeSpeech({
  text: 'Hello, this is a test of ElevenLabs text-to-speech.',
});

// Access audio data (base64 encoded)
console.log('Audio data:', response.audioData);
console.log('Duration:', response.duration, 'seconds');
console.log('Voice:', response.voice);
console.log('Language:', response.language);
```

## Configuration Options

```typescript
interface ElevenLabsProviderConfig {
  /**
   * ElevenLabs API key (required)
   */
  apiKey: string;

  /**
   * Base URL for ElevenLabs API (optional)
   * @default "https://api.elevenlabs.io"
   */
  baseURL?: string;

  /**
   * Request timeout in milliseconds (optional)
   * @default 60000
   */
  timeout?: number;

  /**
   * Default voice ID to use (optional)
   * @default "21m00Tcm4TlvDq8ikWAM" (Rachel voice)
   */
  defaultVoice?: string;

  /**
   * Default language for synthesis (optional)
   * @default "en"
   */
  defaultLanguage?: SupportedLanguage;
}
```

## Streaming Audio

Stream audio in real-time for lower latency:

```typescript
// Stream audio instead of waiting for complete generation
const audioStream = await provider.synthesizeSpeechStream({
  text: 'This will be streamed in real-time.',
});

// Process stream chunks as they arrive
audioStream.on('data', (chunk) => {
  // Handle audio chunk
  console.log('Received audio chunk:', chunk.length);
});

audioStream.on('end', () => {
  console.log('Stream complete');
});
```

## Voice Cloning

Clone voices using instant or professional modes:

```typescript
// Instant voice cloning (requires 30 seconds of audio)
const instantClone = await provider.cloneVoice({
  name: 'My Custom Voice',
  audioData: audioBase64Data, // Base64 encoded audio
  type: 'instant',
  description: 'A custom voice clone',
  labels: {
    language: 'en',
    accent: 'american',
  },
});

console.log('Voice cloned with ID:', instantClone.voiceId);

// Professional voice cloning (requires 2-3 hours of audio)
const professionalClone = await provider.cloneVoice({
  name: 'Professional Voice',
  audioData: longAudioBase64Data,
  type: 'professional',
  description: 'High-quality professional clone',
});

// Use the cloned voice for synthesis
const response = await provider.synthesizeSpeech({
  text: 'Hello from my cloned voice!',
  voice: instantClone.voiceId,
});
```

## Emotion Control

Fine-tune voice emotion with advanced parameters:

```typescript
import type { ElevenLabsTTSRequest } from '@anyai/elevenlabs';

const emotionalSpeech = await provider.synthesizeSpeech({
  text: 'This is a dramatic announcement!',
  stability: 0.5, // 0.0-1.0: Lower values = more variable/expressive
  similarity_boost: 0.75, // 0.0-1.0: Higher values = closer to original voice
  style: 0.3, // 0.0-1.0: Exaggeration of the speaking style
  use_speaker_boost: true, // Boost clarity and similarity
} as ElevenLabsTTSRequest);
```

### Emotion Control Parameters

- **stability** (0.0-1.0): Controls variability. Lower = more expressive, higher = more stable
- **similarity_boost** (0.0-1.0): How closely to match the original voice
- **style** (0.0-1.0): Exaggeration of the speaking style
- **use_speaker_boost** (boolean): Enhances voice clarity and similarity

## SSML Support

Use Speech Synthesis Markup Language for advanced control:

```typescript
// Control speech rate
const slowSpeech = await provider.synthesizeSpeech({
  text: '<speak><prosody rate="slow">This will be spoken slowly</prosody></speak>',
});

// Add pauses
const withPauses = await provider.synthesizeSpeech({
  text: '<speak>Hello<break time="500ms"/>world</speak>',
});

// Add emphasis
const emphasized = await provider.synthesizeSpeech({
  text: '<speak><emphasis level="strong">Important</emphasis> message</speak>',
});

// Combine multiple SSML tags
const complex = await provider.synthesizeSpeech({
  text: `<speak>
    <prosody rate="medium" pitch="+5%">
      Welcome to our service.
      <break time="300ms"/>
      <emphasis level="strong">This is very important!</emphasis>
    </prosody>
  </speak>`,
});
```

## Model Selection

Choose from different ElevenLabs models for various use cases:

```typescript
// Turbo v2.5 - Ultra-low latency (<75ms)
provider.configure({
  apiKey: process.env.ELEVENLABS_API_KEY!,
  model: 'eleven_turbo_v2_5',
});

// Flash v2.5 - Balanced speed and quality
provider.configure({
  apiKey: process.env.ELEVENLABS_API_KEY!,
  model: 'eleven_flash_v2_5',
});

// Multilingual v2 - Best quality, 70+ languages
provider.configure({
  apiKey: process.env.ELEVENLABS_API_KEY!,
  model: 'eleven_multilingual_v2', // Default
});
```

### Available Models

- **eleven_turbo_v2_5**: Ultra-low latency (<75ms), optimized for real-time applications
- **eleven_flash_v2_5**: Balanced speed and quality
- **eleven_multilingual_v2**: Highest quality, supports 70+ languages (default)

## Advanced Usage

### Language Filtering

Filter voices by language:

```typescript
// Get only English voices
const englishVoices = await provider.listVoices('en');

// Get only Finnish voices
const finnishVoices = await provider.listVoices('fi');

// Get all voices
const allVoices = await provider.listVoices();
```

### Using Specific Voice

```typescript
// List available voices
const voices = await provider.listVoices();
console.log('Available voices:', voices);

// Use specific voice
const response = await provider.synthesizeSpeech({
  text: 'This uses the Adam voice.',
  voice: 'pNInz6obpgDQGcFmaJgB', // Adam voice ID
});
```

### Multilingual Support

```typescript
// Finnish
const finnishResponse = await provider.synthesizeSpeech({
  text: 'Hei, tämä on testi suomeksi.',
  language: 'fi',
});

// Spanish
const spanishResponse = await provider.synthesizeSpeech({
  text: 'Hola, esta es una prueba en español.',
  language: 'es',
});

// Japanese
const japaneseResponse = await provider.synthesizeSpeech({
  text: 'こんにちは、これは日本語のテストです。',
  language: 'ja',
});
```

### Audio Format Options

```typescript
// MP3 (default)
const mp3Response = await provider.synthesizeSpeech({
  text: 'MP3 format audio',
  format: 'mp3',
});

// WAV format
const wavResponse = await provider.synthesizeSpeech({
  text: 'WAV format audio',
  format: 'wav',
});

// OGG format
const oggResponse = await provider.synthesizeSpeech({
  text: 'OGG format audio',
  format: 'ogg',
});
```

### Custom Sample Rate

```typescript
const response = await provider.synthesizeSpeech({
  text: 'High quality audio',
  sampleRate: 48000, // 48kHz
  format: 'wav',
});
```

### Default Configuration

```typescript
provider.configure({
  apiKey: process.env.ELEVENLABS_API_KEY!,
  defaultVoice: 'pNInz6obpgDQGcFmaJgB', // Adam
  defaultLanguage: 'en',
  timeout: 30000,
});

// Uses default voice and language
const response = await provider.synthesizeSpeech({
  text: 'This uses the default voice.',
});
```

## API Reference

### `configure(config: ElevenLabsProviderConfig): void`

Configure the ElevenLabs provider with API credentials and options.

**Throws**: `AIProviderError` if configuration is invalid

### `validateConfig(config: TTSProviderConfig): boolean`

Validate provider configuration.

**Returns**: `true` if configuration is valid, `false` otherwise

### `synthesizeSpeech(request: TTSRequest | ElevenLabsTTSRequest): Promise<TTSResponse>`

Synthesize speech from text.

**Parameters**:

- `text` (required): Text to synthesize (max 5000 characters), supports SSML
- `voice` (optional): Voice ID to use
- `language` (optional): Language code (e.g., 'en', 'fi', 'es')
- `format` (optional): Audio format ('mp3', 'wav', 'ogg')
- `sampleRate` (optional): Sample rate in Hz (e.g., 44100, 48000)
- `speed` (optional): Speech speed multiplier (0.25 - 4.0)
- `pitch` (optional): Pitch adjustment
- `volume` (optional): Volume level (0.0 - 1.0)
- `stability` (optional): Emotion stability (0.0 - 1.0)
- `similarity_boost` (optional): Voice similarity (0.0 - 1.0)
- `style` (optional): Speaking style exaggeration (0.0 - 1.0)
- `use_speaker_boost` (optional): Enable speaker boost for clarity

**Returns**: `TTSResponse` with audio data (base64), format, duration, voice, and language

**Throws**: `AIProviderError` on API errors or validation failures

### `synthesizeSpeechStream(request: TTSRequest | ElevenLabsTTSRequest): Promise<NodeJS.ReadableStream>`

Synthesize speech from text with streaming.

**Parameters**: Same as `synthesizeSpeech`

**Returns**: `NodeJS.ReadableStream` of audio data

**Throws**: `AIProviderError` on API errors or validation failures

### `cloneVoice(request: VoiceCloneRequest): Promise<VoiceCloneResponse>`

Clone a voice using instant or professional mode.

**Parameters**:

- `name` (required): Name for the cloned voice
- `audioData` (required): Base64 encoded audio data (30s for instant, 2-3h for professional)
- `type` (required): Clone type ('instant' or 'professional')
- `description` (optional): Voice description
- `labels` (optional): Voice labels (e.g., language, accent)

**Returns**: `VoiceCloneResponse` with voice ID and name

**Throws**: `AIProviderError` on API errors or validation failures

### `listVoices(languageFilter?: SupportedLanguage): Promise<VoiceInfo[]>`

List all available voices, optionally filtered by language.

**Parameters**:

- `languageFilter` (optional): Filter voices by language code (e.g., 'en', 'fi', 'es')

**Returns**: Array of voice information including ID, name, language, gender, description, and preview URL

**Throws**: `AIProviderError` on API errors

### `healthCheck(): Promise<boolean>`

Check provider health and API connectivity.

**Returns**: `true` if provider is healthy, `false` otherwise

## Supported Languages

The provider supports 70+ languages including:

- **English** (`en`)
- **Finnish** (`fi`)
- **Swedish** (`sv`)
- **German** (`de`)
- **French** (`fr`)
- **Spanish** (`es`)
- **Italian** (`it`)
- **Portuguese** (`pt`)
- **Dutch** (`nl`)
- **Polish** (`pl`)
- **Russian** (`ru`)
- **Japanese** (`ja`)
- **Korean** (`ko`)
- **Chinese** (`zh`)
- **Arabic** (`ar`)
- **Auto-detect** (`auto`)

And many more! See the [ElevenLabs documentation](https://elevenlabs.io/docs) for the complete list.

## Audio Formats

- **MP3** - Compressed, suitable for web and mobile (default)
- **WAV** - Uncompressed, high quality
- **OGG** - Open format, good compression

## Error Handling

```typescript
try {
  const response = await provider.synthesizeSpeech({
    text: 'Test error handling',
  });
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Provider error:', error.message);
    console.error('Error code:', error.code);
    console.error('Status code:', error.statusCode);
    console.error('Provider:', error.provider);
  }
}
```

### Error Codes

- `INVALID_CONFIG` - Invalid provider configuration
- `NOT_CONFIGURED` - Provider not configured (call `configure()` first)
- `INVALID_REQUEST` - Invalid request parameters
- `NOT_FOUND` - Voice or resource not found
- `AUTHENTICATION_ERROR` - Invalid API key or authentication failure
- `RATE_LIMIT` - Rate limit exceeded
- `TIMEOUT` - Request timeout
- `API_ERROR` - General API error

## Pricing

ElevenLabs offers tiered pricing:

- **Free**: 10,000 characters/month
- **Starter**: 30,000 characters/month ($5/month)
- **Creator**: 100,000 characters/month ($22/month)
- **Pro**: 500,000 characters/month ($99/month)
- **Scale**: 2,000,000 characters/month ($330/month)
- **Business**: Custom pricing for enterprise

Voice cloning:

- **Instant**: 30 seconds of audio (included in all plans)
- **Professional**: 2-3 hours of audio (Pro plan and above)

See [ElevenLabs Pricing](https://elevenlabs.io/pricing) for current rates.

## Performance

- **Latency**: <75ms with Turbo v2.5 model
- **Throughput**: Concurrent requests supported
- **Character Limit**: 5000 characters per request
- **Streaming**: Real-time audio streaming available

## Best Practices

1. **Use appropriate voices**: Different voices work better for different content types
2. **Optimize text length**: Keep requests under 5000 characters
3. **Cache audio**: Store generated audio to avoid regenerating the same content
4. **Handle rate limits**: Implement retry logic with exponential backoff
5. **Monitor usage**: Track character usage to stay within plan limits
6. **Use streaming**: For real-time applications, use streaming API (when available)
7. **Test voices**: Preview voices before production use
8. **Multilingual content**: Use language-specific voices for better quality

## Troubleshooting

### "Provider not configured" error

Make sure to call `configure()` before using the provider:

```typescript
provider.configure({
  apiKey: process.env.ELEVENLABS_API_KEY!,
});
```

### "Text cannot be empty" error

Ensure your text is not empty or whitespace-only:

```typescript
const response = await provider.synthesizeSpeech({
  text: 'Valid non-empty text',
});
```

### "Text exceeds maximum length" error

Split long text into chunks of 5000 characters or less:

```typescript
const longText = '...'; // Very long text
const chunks = longText.match(/.{1,4000}/g) || [];

for (const chunk of chunks) {
  const response = await provider.synthesizeSpeech({
    text: chunk,
  });
  // Process audio...
}
```

### "Authentication error" error

Verify your API key is correct and has not expired:

1. Check your [API Keys page](https://elevenlabs.io/app/settings/api-keys)
2. Ensure the key is properly set in your environment variables
3. Verify you have sufficient credits/quota

## Related Packages

- `@anyai/core` - Core types and interfaces
- `@anyai/openai-tts` - OpenAI TTS provider
- `@anyai/play-ht` - Play.ht TTS provider
- `@anyai/azure-speech` - Azure Speech TTS provider
- `@anyai/google-tts` - Google Cloud TTS provider
- `@anyai/aws-polly` - AWS Polly TTS provider

## License

MIT

## Support

- [ElevenLabs Documentation](https://elevenlabs.io/docs)
- [ElevenLabs API Reference](https://elevenlabs.io/docs/api-reference)
- [ElevenLabs Community](https://discord.gg/elevenlabs)
- [GitHub Issues](https://github.com/anyai/anyai/issues)

## Contributing

Contributions are welcome! Please read the contributing guidelines before submitting pull requests.

---

**Note**: This package requires an active ElevenLabs API key. Audio generation is billed based on character count. See [ElevenLabs Pricing](https://elevenlabs.io/pricing) for details.
