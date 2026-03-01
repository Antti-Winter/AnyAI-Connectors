# @anyai/transcription

Unified transcription (STT) provider for AnyAI - supports OpenAI Whisper, Google Gemini, Mistral Voxtral, and Azure Speech through a consistent interface.

## Features

- **Multi-provider support**: OpenAI Whisper, Gemini, Voxtral, and Azure Speech in one package
- **Unified interface**: Consistent `ITranscriptionProvider` API across all providers
- **Word-level timestamps**: Get precise word timing from Whisper and Azure Speech
- **Segment-level timestamps**: Get segment timing from Whisper and Gemini
- **Multiple audio formats**: MP3, WAV, OGG, FLAC, WebM, M4A, MP4, and more
- **50+ languages**: Comprehensive language support across providers
- **Multiple output formats**: Verbose JSON, plain text, SRT, VTT (Whisper)
- **Language detection**: Automatic language detection capabilities
- **Temperature control**: Adjust output variation for transcription accuracy
- **Prompt-guided transcription**: Provide context for improved accuracy (Whisper)
- **Health checks**: Verify API connectivity before processing
- **No SDK dependencies**: All providers use direct HTTP/fetch API calls

## Installation

```bash
pnpm add @anyai/transcription
# or
npm install @anyai/transcription
```

## Quick Start

```typescript
import { WhisperTranscriptionProvider } from '@anyai/transcription';
import { readFileSync } from 'fs';

const provider = new WhisperTranscriptionProvider();

provider.configure({
  apiKey: process.env.OPENAI_API_KEY!,
});

const audioBuffer = readFileSync('recording.mp3');

const result = await provider.transcribe({
  audio: {
    name: 'recording.mp3',
    content: audioBuffer,
    mimeType: 'audio/mpeg',
  },
});

console.log('Text: ' + result.text);
console.log('Language: ' + result.language);
console.log('Duration: ' + result.duration + 's');
```

## Supported Providers

### OpenAI Whisper

| Model                  | Description                              | Max Duration | Timestamps     |
| ---------------------- | ---------------------------------------- | ------------ | -------------- |
| whisper-1              | Whisper large-v2 general-purpose model   | 7200s        | Word + Segment |
| gpt-4o-transcribe      | GPT-4o based with improved accuracy      | 7200s        | Word + Segment |
| gpt-4o-mini-transcribe | Faster, more cost-effective GPT-4o model | 7200s        | Word + Segment |

**Supported formats:** mp3, mp4, mpeg, mpga, wav, webm, ogg, flac, m4a

### Google Gemini

| Model            | Description                              | Max Duration | Timestamps |
| ---------------- | ---------------------------------------- | ------------ | ---------- |
| gemini-2.0-flash | Fast multimodal with audio understanding | 3600s        | Segment    |

**Supported formats:** mp3, wav, ogg, flac, m4a, webm

### Mistral Voxtral

| Model                | Description                            | Max Duration | Timestamps |
| -------------------- | -------------------------------------- | ------------ | ---------- |
| mistral-large-latest | Mistral Large with audio transcription | 3600s        | No         |
| pixtral-large-latest | Pixtral Large with multimodal audio    | 3600s        | No         |

**Supported formats:** mp3, wav, flac, ogg, webm

### Azure Speech

| Model                | Description                  | Max Duration | Timestamps |
| -------------------- | ---------------------------- | ------------ | ---------- |
| azure-speech-default | Azure Cognitive Services STT | 60s          | Word       |

**Supported formats:** wav, ogg, mp3, flac

## API Reference

### `configure(config: TranscriptionProviderConfig): void`

Configure the provider with credentials and options.

**Config options (Whisper / Voxtral):**

- `apiKey` (required): API key
- `model` (optional): Default model to use
- `baseURL` (optional): Custom API base URL
- `timeout` (optional): Request timeout in milliseconds (default: 60000)
- `defaultLanguage` (optional): Default language for transcription

**Config options (Gemini):**

- `apiKey` (required): Google API key
- `model` (optional): Default model (default: `'gemini-2.0-flash'`)
- `baseURL` (optional): Custom API base URL
- `timeout` (optional): Request timeout in milliseconds (default: 60000)
- `defaultLanguage` (optional): Default language for transcription

**Config options (Azure Speech):**

- `apiKey` (required): Azure subscription key
- `region` (optional): Azure region (default: `'eastus'`)
- `timeout` (optional): Request timeout in milliseconds (default: 60000)
- `defaultLanguage` (optional): Default language for transcription

### `validateConfig(config: TranscriptionProviderConfig): boolean`

Validate whether a configuration object is valid.

**Returns:**

- `true` if the configuration contains all required fields

### `transcribe(request: TranscriptionRequest): Promise<TranscriptionResponse>`

Transcribe an audio file.

**Request:**

- `audio` (required): Audio file object with:
  - `name`: Filename (e.g., `'recording.mp3'`)
  - `content`: Audio data as `string` (base64), `Buffer`, or `Blob`
  - `mimeType`: MIME type (e.g., `'audio/mpeg'`)
- `model` (optional): Model to use (overrides configured default)
- `language` (optional): Language code for transcription (e.g., `'en'`, `'fi'`)
- `timestamps` (optional): Request word/segment timestamps
- `prompt` (optional): Guide the transcription with context (Whisper only)
- `temperature` (optional): Sampling temperature (0-1)
- `responseFormat` (optional): Output format: `'verbose_json'`, `'text'`, `'srt'`, `'vtt'` (Whisper only)

**Response:**

- `text`: Transcribed text
- `language`: Detected or specified language
- `duration`: Audio duration in seconds
- `model`: Model used
- `words` (optional): Array of word-level timestamps with `word`, `start`, `end`, and optionally `confidence`
- `segments` (optional): Array of segment-level timestamps with `id`, `start`, `end`, `text`

### `listModels(): Promise<TranscriptionModelInfo[]>`

List available transcription models.

**Returns:**

- Array of model info objects with `id`, `name`, `description`, `supportedFormats`, `maxDuration`, and `supportedLanguages`

### `healthCheck(): Promise<boolean>`

Check if the provider is configured and the API is accessible.

**Returns:**

- `true` if the provider is healthy and responsive

## Advanced Usage

### Word-Level Timestamps (Whisper)

```typescript
import { WhisperTranscriptionProvider } from '@anyai/transcription';
import { readFileSync } from 'fs';

const provider = new WhisperTranscriptionProvider();
provider.configure({ apiKey: process.env.OPENAI_API_KEY! });

const result = await provider.transcribe({
  audio: {
    name: 'speech.mp3',
    content: readFileSync('speech.mp3'),
    mimeType: 'audio/mpeg',
  },
  timestamps: true,
});

if (result.words) {
  for (const word of result.words) {
    console.log(word.word + ' [' + word.start + 's - ' + word.end + 's]');
  }
}

if (result.segments) {
  for (const segment of result.segments) {
    console.log('[' + segment.start + 's] ' + segment.text);
  }
}
```

### Using GPT-4o Transcribe

```typescript
import { WhisperTranscriptionProvider } from '@anyai/transcription';
import { readFileSync } from 'fs';

const provider = new WhisperTranscriptionProvider();
provider.configure({
  apiKey: process.env.OPENAI_API_KEY!,
  model: 'gpt-4o-transcribe',
});

const result = await provider.transcribe({
  audio: {
    name: 'meeting.wav',
    content: readFileSync('meeting.wav'),
    mimeType: 'audio/wav',
  },
  language: 'en',
  prompt: 'This is a technical meeting about software architecture.',
});

console.log(result.text);
```

### Gemini Transcription with Timestamps

```typescript
import { GeminiTranscriptionProvider } from '@anyai/transcription';
import { readFileSync } from 'fs';

const provider = new GeminiTranscriptionProvider();
provider.configure({ apiKey: process.env.GOOGLE_API_KEY! });

const result = await provider.transcribe({
  audio: {
    name: 'podcast.mp3',
    content: readFileSync('podcast.mp3'),
    mimeType: 'audio/mpeg',
  },
  timestamps: true,
  language: 'en',
});

console.log('Text: ' + result.text);
if (result.segments) {
  for (const segment of result.segments) {
    console.log('[' + segment.start + '-' + segment.end + '] ' + segment.text);
  }
}
```

### Azure Speech with Word Timestamps

```typescript
import { AzureSpeechTranscriptionProvider } from '@anyai/transcription';
import { readFileSync } from 'fs';

const provider = new AzureSpeechTranscriptionProvider();
provider.configure({
  apiKey: process.env.AZURE_SPEECH_KEY!,
  region: 'westeurope',
});

const result = await provider.transcribe({
  audio: {
    name: 'clip.wav',
    content: readFileSync('clip.wav'),
    mimeType: 'audio/wav',
  },
  language: 'fi',
  timestamps: true,
});

console.log('Text: ' + result.text);
console.log('Duration: ' + result.duration + 's');
if (result.words) {
  for (const word of result.words) {
    console.log(word.word + ' (confidence: ' + (word.confidence || 'N/A') + ')');
  }
}
```

### Voxtral Transcription

```typescript
import { VoxtralTranscriptionProvider } from '@anyai/transcription';
import { readFileSync } from 'fs';

const provider = new VoxtralTranscriptionProvider();
provider.configure({ apiKey: process.env.MISTRAL_API_KEY! });

const result = await provider.transcribe({
  audio: {
    name: 'voice-note.mp3',
    content: readFileSync('voice-note.mp3'),
    mimeType: 'audio/mpeg',
  },
  language: 'en',
  temperature: 0.0,
});

console.log(result.text);
```

### SRT/VTT Output (Whisper)

```typescript
import { WhisperTranscriptionProvider } from '@anyai/transcription';
import { readFileSync } from 'fs';

const provider = new WhisperTranscriptionProvider();
provider.configure({ apiKey: process.env.OPENAI_API_KEY! });

// Get SRT subtitle format
const srtResult = await provider.transcribe({
  audio: {
    name: 'video.mp3',
    content: readFileSync('video.mp3'),
    mimeType: 'audio/mpeg',
  },
  responseFormat: 'srt',
});

console.log(srtResult.text); // SRT formatted output
```

## Error Handling

All methods throw `AIProviderError` on failure:

```typescript
import { WhisperTranscriptionProvider } from '@anyai/transcription';
import { AIProviderError } from '@anyai/core';

const provider = new WhisperTranscriptionProvider();
provider.configure({ apiKey: 'invalid-key' });

try {
  await provider.transcribe({
    audio: {
      name: 'test.mp3',
      content: Buffer.from(''),
      mimeType: 'audio/mpeg',
    },
  });
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Provider: ' + error.provider);
    console.error('Code: ' + error.code);
    console.error('Message: ' + error.message);
    console.error('HTTP Status: ' + error.statusCode);
  }
}
```

Common error codes:

- `INVALID_CONFIG` - Missing or invalid configuration
- `NOT_CONFIGURED` - Provider not configured (call `configure()` first)
- `API_ERROR` - API returned an error response
- `NETWORK_ERROR` - Network connectivity issue
- `EMPTY_RESPONSE` - API returned no transcription result
- `RECOGNITION_FAILED` - Azure Speech recognition failure

## License

MIT

## Links

- [OpenAI Whisper API](https://platform.openai.com/docs/guides/speech-to-text)
- [Google Gemini API](https://ai.google.dev/gemini-api/docs)
- [Mistral API](https://docs.mistral.ai)
- [Azure Speech-to-Text](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/rest-speech-to-text)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/core` - Core interfaces and types
- `@anyai/openai` - OpenAI LLM provider
- `@anyai/gemini` - Gemini LLM provider
- `@anyai/azure-speech` - Azure Speech TTS provider
- `@anyai/mistral` - Mistral LLM provider
