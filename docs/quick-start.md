# AnyAI Quick Start Guide

Get up and running with AnyAI in minutes.

## Prerequisites

- Node.js >= 18.0.0
- pnpm >= 8.0.0 (or npm/yarn)

## Installation

Install only the providers you need:

```bash
# Core (required)
pnpm add @anyai/core

# LLM providers (pick one or more)
pnpm add @anyai/claude
pnpm add @anyai/openai
pnpm add @anyai/gemini

# Image generation
pnpm add @anyai/dall-e

# TTS/Audio
pnpm add @anyai/elevenlabs

# Translation
pnpm add @anyai/deepl

# Code generation
pnpm add @anyai/deepseek-coder

# Embeddings (multi-provider)
pnpm add @anyai/embeddings

# Transcription (multi-provider)
pnpm add @anyai/transcription
```

## Basic Usage

### 1. LLM - Send a Message

```typescript
import { ClaudeProvider } from '@anyai/claude';

const claude = new ClaudeProvider();
claude.configure({
  apiKey: process.env.ANTHROPIC_API_KEY!,
  model: 'claude-3-5-sonnet-20250219',
});

const response = await claude.sendMessage({
  messages: [{ role: 'user', content: 'Hello, Claude!' }],
});

console.log(response.content);
```

### 2. LLM - Streaming

```typescript
import { OpenAIProvider } from '@anyai/openai';

const openai = new OpenAIProvider();
openai.configure({
  apiKey: process.env.OPENAI_API_KEY!,
  model: 'gpt-4o',
});

const stream = await openai.streamMessage({
  messages: [{ role: 'user', content: 'Write a story' }],
});

for await (const chunk of stream) {
  process.stdout.write(chunk.content);
}
```

### 3. Image Generation

```typescript
import { DallEProvider } from '@anyai/dall-e';

const dalle = new DallEProvider();
dalle.configure({
  apiKey: process.env.OPENAI_API_KEY!,
  model: 'dall-e-3',
});

const image = await dalle.generateImage({
  prompt: 'A sunset over mountains, digital art',
  size: '1024x1024',
});

console.log('Image URL: ' + image.url);
```

### 4. Text-to-Speech

```typescript
import { ElevenLabsProvider } from '@anyai/elevenlabs';

const tts = new ElevenLabsProvider();
tts.configure({
  apiKey: process.env.ELEVENLABS_API_KEY!,
});

const audio = await tts.synthesize({
  text: 'Hello, world!',
  voiceId: 'Rachel',
});

// audio.data contains the audio buffer
```

### 5. Translation

```typescript
import { DeepLProvider } from '@anyai/deepl';

const deepl = new DeepLProvider();
deepl.configure({
  apiKey: process.env.DEEPL_API_KEY!,
});

const result = await deepl.translate({
  text: 'Hello, world!',
  targetLanguage: 'FI',
});

console.log(result.translatedText); // "Hei maailma!"
```

### 6. Code Generation

```typescript
import { DeepSeekCoderProvider } from '@anyai/deepseek-coder';

const coder = new DeepSeekCoderProvider();
coder.configure({
  apiKey: process.env.DEEPSEEK_API_KEY!,
  model: 'deepseek-chat',
});

const completion = await coder.completeCode({
  code: 'function fibonacci(n: number) {',
  language: 'typescript',
});

console.log(completion.completions[0].text);
```

### 7. Embeddings

```typescript
import { OpenAIEmbeddingsProvider } from '@anyai/embeddings';

const embeddings = new OpenAIEmbeddingsProvider();
embeddings.configure({
  apiKey: process.env.OPENAI_API_KEY!,
});

const result = await embeddings.createEmbeddings({
  texts: ['Hello world', 'Goodbye world'],
  model: 'text-embedding-3-small',
});

// Calculate similarity
const similarity = embeddings.cosineSimilarity(
  result.embeddings[0].embedding,
  result.embeddings[1].embedding
);
console.log('Similarity: ' + similarity);
```

### 8. Transcription

```typescript
import { WhisperTranscriptionProvider } from '@anyai/transcription';
import { readFileSync } from 'fs';

const whisper = new WhisperTranscriptionProvider();
whisper.configure({
  apiKey: process.env.OPENAI_API_KEY!,
});

const result = await whisper.transcribe({
  audio: readFileSync('audio.mp3'),
  format: 'mp3',
  model: 'whisper-1',
});

console.log(result.text);
```

## Capabilities Registry

Query provider capabilities without creating a provider instance:

```typescript
import { CapabilitiesRegistry } from '@anyai/core';

// Get capabilities in Finnish
const caps = await CapabilitiesRegistry.get('anthropic', 'fi');

// AI-readable description (for AI-to-AI communication)
console.log(caps.getAIReadableDescription('fi'));

// List models
const models = caps.listModels();

// Check for deprecated models
const deprecation = caps.checkDeprecation();

// Estimate cost
const cost = caps.estimateCost('claude-3-5-sonnet', 1000, 500);
```

## Error Handling

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.sendMessage(request);
} catch (error) {
  if (error instanceof AIProviderError) {
    switch (error.code) {
      case 'RATE_LIMIT_EXCEEDED':
        console.log('Rate limited, retrying...');
        break;
      case 'INVALID_API_KEY':
        console.log('Check your API key');
        break;
      case 'NOT_CONFIGURED':
        console.log('Call configure() first');
        break;
      default:
        console.log('Error: ' + error.message);
    }
  }
}
```

## Health Check

All providers support health checks:

```typescript
const isHealthy = await provider.healthCheck();
if (!isHealthy) {
  console.log('Provider is not available');
}
```

## Next Steps

- [Architecture Overview](./architecture.md) - Understanding the system design
- [Error Codes](./error-codes.md) - Complete error reference
- [Rate Limits](./rate-limits.md) - Provider rate limits
- [Advanced Usage](./advanced-usage.md) - Advanced patterns and techniques
- [FAQ](./faq.md) - Frequently asked questions
