# AnyAI - Unified AI Provider Library for TypeScript

> The first **AI-native API library** designed for both humans and AI agents.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18.0.0-green.svg)](https://nodejs.org/)

---

## Overview

AnyAI is a TypeScript monorepo providing unified interfaces for **57+ AI service providers** across text, image, video, audio, music, translation, moderation, document intelligence, semantic search, code generation, embeddings, and transcription. Each provider is an independent npm package (`@anyai/*`) implementing a modality-specific interface.

### Key Features

- **AI-to-AI Self-Describing** - Providers describe their capabilities in machine-readable JSON
- **Automatic Deprecation Detection** - Outdated models report themselves automatically
- **15+ Language Support** - All interfaces support multilingual operation
- **Intelligent Orchestrator** - Automatic provider selection with fallback
- **Modality-Specific Interfaces** - Optimized interfaces for each AI modality
- **Capabilities Registry** - Dynamic JSON-based capability discovery system
- **No SDK Dependencies** - All providers use native `fetch()` for minimal bundle size
- **Type-Safe** - TypeScript strict mode with zero `any` types

---

## Installation

Install only the packages you need:

```bash
# Core (required)
pnpm add @anyai/core

# LLM
pnpm add @anyai/claude @anyai/openai @anyai/gemini

# Image generation
pnpm add @anyai/dall-e @anyai/stability-ai

# Code generation
pnpm add @anyai/deepseek-coder

# Embeddings & Transcription
pnpm add @anyai/embeddings @anyai/transcription
```

---

## Quick Start

### LLM

```typescript
import { ClaudeProvider } from '@anyai/claude';

const claude = new ClaudeProvider();
claude.configure({
  apiKey: process.env.ANTHROPIC_API_KEY!,
  model: 'claude-3-5-sonnet-20250219',
});

const response = await claude.sendMessage({
  messages: [{ role: 'user', content: 'Explain quantum computing' }],
});

console.log(response.content);
```

### Image Generation

```typescript
import { DallEProvider } from '@anyai/dall-e';

const dalle = new DallEProvider();
dalle.configure({ apiKey: process.env.OPENAI_API_KEY!, model: 'dall-e-3' });

const image = await dalle.generateImage({
  prompt: 'A sunset over mountains, digital art',
  size: '1024x1024',
});
```

### Capabilities Registry

```typescript
import { CapabilitiesRegistry } from '@anyai/core';

const caps = await CapabilitiesRegistry.get('anthropic', 'en');
console.log(caps.getAIReadableDescription('en'));
console.log(caps.listModels());
console.log(caps.estimateCost('claude-3-5-sonnet', 1000, 500));
```

### Error Handling

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.sendMessage(request);
} catch (error) {
  if (error instanceof AIProviderError) {
    console.log('Code: ' + error.code); // e.g. 'RATE_LIMIT_EXCEEDED'
    console.log('Provider: ' + error.provider); // e.g. 'Anthropic Claude'
    console.log('Status: ' + error.statusCode); // e.g. 429
  }
}
```

---

## Packages (114)

### LLM (14)

`@anyai/core` | `@anyai/claude` | `@anyai/openai` | `@anyai/gemini` | `@anyai/grok` | `@anyai/deepseek` | `@anyai/azure-openai` | `@anyai/aws-bedrock` | `@anyai/cohere` | `@anyai/mistral` | `@anyai/perplexity` | `@anyai/ollama` | `@anyai/huggingface` | `@anyai/replicate`

### Image Generation (6)

`@anyai/dall-e` | `@anyai/stability-ai` | `@anyai/replicate-image` | `@anyai/amazon-nova-canvas`

### Video Generation (6)

`@anyai/runway` | `@anyai/pika` | `@anyai/stability-video` | `@anyai/google-veo` | `@anyai/replicate-video` | `@anyai/amazon-nova-reel`

### TTS / Audio (6)

`@anyai/elevenlabs` | `@anyai/openai-tts` | `@anyai/play-ht` | `@anyai/azure-speech` | `@anyai/google-tts` | `@anyai/aws-polly`

### Music (3)

`@anyai/suno` | `@anyai/udio` | `@anyai/soundverse`

### Translation (4)

`@anyai/deepl` | `@anyai/google-translate` | `@anyai/microsoft-translator` | `@anyai/aws-translate`

### Content Moderation (3)

`@anyai/openai-moderation` | `@anyai/hive-moderation` | `@anyai/sightengine`

### Document Intelligence (3)

`@anyai/azure-document-intelligence` | `@anyai/aws-textract` | `@anyai/google-document-ai`

### Semantic Search (3)

`@anyai/pinecone` | `@anyai/weaviate` | `@anyai/algolia`

### Code Generation (10)

`@anyai/deepseek-coder` | `@anyai/code-llama` | `@anyai/wizardcoder` | `@anyai/stable-code-instruct` | `@anyai/replit-code` | `@anyai/stable-code` | `@anyai/codegeex` | `@anyai/polycoder` | `@anyai/starcoder` | `@anyai/deepseek-r1-distill-qwen-coder`

### Utilities (4)

`@anyai/orchestrator` | `@anyai/embeddings` | `@anyai/transcription` | `@anyai/benchmarks`

> Each provider also has a corresponding `-capabilities` package containing JSON metadata (models, pricing, features, i18n).

---

## Architecture

```
packages/
  core/                    # Interfaces, types, CapabilitiesRegistry
  [provider]/              # Provider implementation (fetch-based)
  [provider]-capabilities/ # JSON metadata (models, pricing, i18n)
  orchestrator/            # Intelligent provider selection & fallback
  embeddings/              # Unified embeddings (OpenAI, Cohere, Gemini, Bedrock)
  transcription/           # Unified transcription (Whisper, Gemini, Voxtral, Azure)
  benchmarks/              # Performance benchmarking suite
```

Each provider follows a consistent pattern:

```typescript
const provider = new XxxProvider();
provider.configure({ apiKey, model, timeout });
const result = await provider.doSomething(request);
const healthy = await provider.healthCheck();
```

---

## Documentation

### Guides

- **[Quick Start](docs/quick-start.md)** - Get up and running in minutes
- **[Advanced Usage](docs/advanced-usage.md)** - Multi-provider setups, fallback, streaming, batch processing
- **[FAQ](docs/faq.md)** - Frequently asked questions

### Reference

- **[Architecture](docs/architecture.md)** - System diagrams (Mermaid)
- **[Error Codes](docs/error-codes.md)** - Complete error code reference
- **[Rate Limits](docs/rate-limits.md)** - Provider rate limits and quotas

### Project

- **[CHANGELOG](CHANGELOG.md)** - Version history
- **[CONTRIBUTING](CONTRIBUTING.md)** - How to contribute
- **[CODE_OF_CONDUCT](CODE_OF_CONDUCT.md)** - Community guidelines
- **[SECURITY](SECURITY.md)** - Security policy and vulnerability reporting

---

## Tech Stack

| Component       | Technology                             |
| --------------- | -------------------------------------- |
| Language        | TypeScript 5.x (strict mode)           |
| Runtime         | Node.js >= 18.0.0                      |
| Package Manager | pnpm >= 8.0.0                          |
| Testing         | Vitest                                 |
| Linting         | ESLint + Prettier                      |
| HTTP            | Native fetch() + AbortSignal.timeout() |

---

## Contributing

We welcome contributions! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

```bash
git clone https://github.com/anyai/anyai.git
cd anyai
pnpm install
pnpm build
pnpm test
```

---

## License

[MIT](LICENSE)

**AnyAI** - AI-native API Library | Maintained by AnyAI Team
