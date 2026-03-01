# @anyai/aws-polly

AWS Polly Text-to-Speech Provider for AnyAI - Neural text-to-speech with SSML support and 100+ voices.

## Features

- ✅ **Neural Voices**: 60 high-quality neural TTS voices
- ✅ **Generative AI Voices**: 26 advanced generative voices for most natural speech
- ✅ **Long-Form Synthesis**: 6 voices optimized for audiobooks and long-form content
- ✅ **SSML Support**: Fine-grained control over speech synthesis
- ✅ **Speech Marks**: Word-level timing information for synchronized playback
- ✅ **Multilingual**: 100+ voices in 40+ languages
- ✅ **Custom Lexicons**: Custom pronunciation for specialized terminology (full CRUD API)
- ✅ **Async Synthesis**: Batch processing for large documents with S3 output
- ✅ **Speaking Styles**: Neural voice styles (news, conversational) for specialized use cases
- ✅ **Multiple Formats**: MP3, OGG Vorbis, PCM support

## Installation

```bash
pnpm add @anyai/aws-polly
```

## Usage

```typescript
import { AWSPollyProvider } from '@anyai/aws-polly';

const provider = new AWSPollyProvider();
provider.configure({
  region: 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
  defaultVoice: 'Joanna',
  defaultEngine: 'neural',
});

const response = await provider.synthesizeSpeech({
  text: 'Hello, world!',
  voice: 'Joanna',
  language: 'en',
});

console.log(`Audio generated: ${response.audioData.length} characters (base64)`);
```

## Configuration

```typescript
interface AWSPollyProviderConfig {
  region: string; // AWS region (e.g., 'us-east-1')
  credentials?: {
    // AWS credentials (optional if using IAM roles)
    accessKeyId: string;
    secretAccessKey: string;
    sessionToken?: string;
  };
  defaultVoice?: string; // Default voice name
  defaultLanguage?: string; // Default language code
  defaultEngine?: 'neural' | 'standard' | 'long-form' | 'generative';
}
```

`region` is required. If `credentials` is not provided, AWS SDK will use the default credential provider chain (environment variables, IAM roles, etc.).

## Supported Features

### Basic Text-to-Speech

```typescript
const response = await provider.synthesizeSpeech({
  text: 'Hello from AWS Polly!',
  voice: 'Joanna',
  format: 'mp3',
  sampleRate: 24000,
});
```

### Prosody Control

```typescript
const response = await provider.synthesizeSpeech({
  text: 'This is faster and higher pitched',
  voice: 'Matthew',
  speed: 1.5, // Speaking rate
  pitch: 1.2, // Pitch adjustment
  volume: 0.8, // Volume adjustment
});
```

### SSML Support

```typescript
const response = await provider.synthesizeSpeech({
  text: `
    <speak>
      Hello! <break time="500ms"/>
      This is <emphasis level="strong">very important</emphasis>.
      <prosody rate="slow">Slow speech here.</prosody>
    </speak>
  `,
  voice: 'Joanna',
});
```

### Speech Marks (Word-Level Timing)

```typescript
const response = await provider.synthesizeSpeech({
  text: 'Hello world',
  voice: 'Joanna',
  enableTimePointing: true,
});

console.log(response.timepoints);
// [
//   { markName: 'Hello', timeSeconds: 0.1 },
//   { markName: 'world', timeSeconds: 0.3 }
// ]
```

### List Available Voices

```typescript
// List all voices
const allVoices = await provider.listVoices();

// Filter by language
const englishVoices = await provider.listVoices('en');
const finnishVoices = await provider.listVoices('fi');

console.log(englishVoices[0]);
// {
//   id: 'Joanna',
//   name: 'Joanna',
//   language: 'en',
//   gender: 'female',
//   description: '...'
// }
```

### Health Check

```typescript
const isHealthy = await provider.healthCheck();
console.log(`Provider is ${isHealthy ? 'healthy' : 'unhealthy'}`);
```

### Lexicon Management (Custom Pronunciation)

```typescript
// Upload a custom pronunciation lexicon
const lexiconContent = `<?xml version="1.0" encoding="UTF-8"?>
<lexicon version="1.0"
      xmlns="http://www.w3.org/2005/01/pronunciation-lexicon"
      xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
      xsi:schemaLocation="http://www.w3.org/2005/01/pronunciation-lexicon
        http://www.w3.org/TR/2007/CR-pronunciation-lexicon-20071212/pls.xsd"
      alphabet="ipa" xml:lang="en-US">
  <lexeme>
    <grapheme>AWS</grapheme>
    <phoneme>eɪ dʌbəl ju: ɛs</phoneme>
  </lexeme>
</lexicon>`;

await provider.putLexicon('MyLexicon', lexiconContent);

// Use lexicon in synthesis
const response = await provider.synthesizeSpeech({
  text: 'Welcome to AWS Polly',
  voice: 'Joanna',
  lexiconNames: ['MyLexicon'],
});

// List all lexicons
const lexicons = await provider.listLexicons();

// Get specific lexicon
const lexicon = await provider.getLexicon('MyLexicon');

// Delete lexicon
await provider.deleteLexicon('MyLexicon');
```

### Asynchronous Synthesis (Large Documents)

For documents larger than 3000 characters, use async synthesis with S3 output:

```typescript
// Start async synthesis task
const task = await provider.startSynthesisTask({
  text: 'Your very long document text here...',
  voice: 'Matthew',
  outputS3BucketName: 'my-polly-output-bucket',
  outputS3KeyPrefix: 'audiobooks/',
  snsTopicArn: 'arn:aws:sns:us-east-1:123456789:polly-notifications', // optional
  lexiconNames: ['MyLexicon'], // optional
  outputFormat: 'mp3',
  sampleRate: 24000,
});

console.log(`Task started: ${task.taskId}, Status: ${task.taskStatus}`);

// Check task status
const status = await provider.getSynthesisTask(task.taskId);
console.log(`Status: ${status.taskStatus}, Output: ${status.outputUri}`);

// List all tasks
const tasks = await provider.listSynthesisTasks();
```

### Speaking Styles (Neural Voices)

Use specialized speaking styles for neural voices:

```typescript
// News anchor style
const newsResponse = await provider.synthesizeSpeech({
  text: 'Breaking news: Major breakthrough in AI research',
  voice: 'Joanna',
  speakingStyle: 'news',
});

// Conversational style
const chatResponse = await provider.synthesizeSpeech({
  text: 'Hey, let me tell you about this amazing feature',
  voice: 'Matthew',
  speakingStyle: 'conversational',
});
```

**Supported styles**: `news`, `conversational`
**Supported voices**: Joanna, Matthew (neural engine)

## Voice Engines

AWS Polly provides four voice engines:

### Neural Voices (60 voices)

High-quality neural TTS with natural intonation. Best for general-purpose use.

**Pricing**: $16 per 1M characters

```typescript
provider.configure({
  region: 'us-east-1',
  defaultEngine: 'neural',
});
```

### Standard Voices (60 voices)

Classic concatenative TTS for cost-effective synthesis.

**Pricing**: $4 per 1M characters

```typescript
provider.configure({
  region: 'us-east-1',
  defaultEngine: 'standard',
});
```

### Long-Form Voices (6 voices)

Optimized for audiobooks and long-form content.

**Voices**: Danielle, Gregory, Ruth, Patryk, Alba, Raúl
**Pricing**: $100 per 1M characters

```typescript
provider.configure({
  region: 'us-east-1',
  defaultEngine: 'long-form',
});
```

### Generative Voices (26 voices)

Advanced generative AI for the most natural and human-like speech.

**Pricing**: $30 per 1M characters

```typescript
provider.configure({
  region: 'us-east-1',
  defaultEngine: 'generative',
});
```

## Supported Languages

English (US, UK, Australian, Indian), Finnish, Swedish, German, French, Spanish (European, Mexican), Italian, Portuguese (Brazilian), Dutch, Polish, Russian, Japanese, Korean, Chinese (Mandarin), and more.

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
- [@anyai/aws-polly-capabilities](../aws-polly-capabilities) - Capabilities metadata
