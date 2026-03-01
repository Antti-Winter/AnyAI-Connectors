# @anyai/core

Core types, interfaces, and utilities for the AnyAI unified AI provider framework.

## Overview

`@anyai/core` provides the foundational TypeScript types and interfaces for building AI provider integrations. It enables you to work with multiple AI services through a consistent, strongly-typed API.

## Installation

```bash
npm install @anyai/core
# or
pnpm add @anyai/core
# or
yarn add @anyai/core
```

## Features

- **Unified Interfaces**: Consistent TypeScript interfaces for all AI provider capabilities
- **Provider Capabilities Registry**: Discover and compare AI provider features programmatically
- **AI-Readable Metadata**: Machine-readable descriptions for AI-to-AI provider selection
- **Utility Functions**: Common helpers for file I/O, token counting, validation, logging, and retry logic
- **Type Safety**: Full TypeScript support with strict type checking
- **Comprehensive Testing**: 495+ tests with 80%+ code coverage

## Provider Types

### Language Models (LLM)

```typescript
import { ILLMProvider, LLMRequest, LLMResponse } from '@anyai/core';

const request: LLMRequest = {
  messages: [{ role: 'user', content: 'Hello, AI!' }],
  model: 'gpt-4',
  temperature: 0.7,
};
```

### Image Generation

```typescript
import { IImageGenProvider, ImageGenRequest } from '@anyai/core';

const request: ImageGenRequest = {
  prompt: 'A serene landscape at sunset',
  size: { width: 1024, height: 1024 },
  model: 'dall-e-3',
};
```

### Video Generation

```typescript
import { IVideoGenProvider, VideoGenRequest } from '@anyai/core';

const request: VideoGenRequest = {
  prompt: 'A time-lapse of a flower blooming',
  duration: 5,
  resolution: { width: 1920, height: 1080 },
};
```

### Text-to-Speech (TTS)

```typescript
import { ITTSProvider, TTSRequest } from '@anyai/core';

const request: TTSRequest = {
  text: 'Hello, world!',
  voice: 'en-US-Neural2-A',
  language: 'en',
};
```

### Music Generation

```typescript
import { IMusicGenProvider, MusicGenRequest } from '@anyai/core';

const request: MusicGenRequest = {
  prompt: 'Upbeat jazz piano melody',
  duration: 30,
  genre: 'jazz',
};
```

### Translation

```typescript
import { ITranslationProvider, TranslationRequest } from '@anyai/core';

const request: TranslationRequest = {
  text: 'Hello, world!',
  sourceLanguage: 'en',
  targetLanguage: 'fi',
};
```

### Content Moderation

```typescript
import { IContentModerationProvider, ModerationResult } from '@anyai/core';

const result: ModerationResult = await provider.moderate({
  content: 'Text to moderate',
});
```

### Document Intelligence

```typescript
import { IDocumentIntelligenceProvider, DocumentAnalysisResult } from '@anyai/core';

const result: DocumentAnalysisResult = await provider.analyzeDocument({
  document: fileBuffer,
  documentType: 'invoice',
});
```

### Semantic Search

```typescript
import { ISemanticSearchProvider, SearchRequest } from '@anyai/core';

const results = await provider.search({
  query: 'machine learning',
  topK: 10,
  indexName: 'documents',
});
```

### Code Generation

```typescript
import { ICodeGenProvider, CodeCompletionRequest } from '@anyai/core';

const completion = await provider.completeCode({
  code: 'function isPrime(n) {',
  language: 'typescript',
  maxTokens: 100,
});
```

## Provider Capabilities Registry

The capabilities registry enables runtime discovery of provider features:

```typescript
import { registry, CapabilitiesRegistry } from '@anyai/core';

// Register a provider's capabilities
await registry.registerProvider('openai', capabilities);

// Check if a provider supports a capability
const hasStreaming = await registry.hasCapability('openai', 'llm', 'streaming');

// Get all providers supporting a capability
const streamingProviders = await registry.getProvidersWithCapability('llm', 'streaming');

// Get provider metadata
const metadata = await registry.getProviderInfo('openai');
```

## AI Provider Selector

AI-assisted provider selection based on task requirements:

```typescript
import { AIProviderSelector } from '@anyai/core';

const selector = new AIProviderSelector(registry, deprecationChecker);

const recommendation = await selector.recommendProvider({
  type: 'llm',
  requirements: {
    contextWindow: 32000,
    streaming: true,
    functionCalling: true,
  },
  constraints: {
    maxCostPerRequest: 0.05,
    preferredRegions: ['us-east-1'],
  },
});

console.log(`Recommended: ${recommendation.providerId}`);
console.log(`Confidence: ${recommendation.confidence}`);
console.log(`Reason: ${recommendation.reason}`);
```

## Utility Functions

### File I/O

```typescript
import { readFile, writeFile, readJsonFile, writeJsonFile } from '@anyai/core';

// Text files
await writeFile('/path/to/file.txt', 'content');
const content = await readFile('/path/to/file.txt');

// JSON files
await writeJsonFile('/path/to/data.json', { key: 'value' });
const data = await readJsonFile<MyType>('/path/to/data.json');
```

### Token Counting

```typescript
import { estimateTokenCount, countTokensInMessage, countTokensInMessages } from '@anyai/core';

// Estimate tokens in text
const tokens = estimateTokenCount('Hello, world!'); // ~3 tokens

// Count tokens in a message
const messageTokens = countTokensInMessage({
  role: 'user',
  content: 'What is AI?',
}); // Includes role overhead

// Count tokens in conversation
const totalTokens = countTokensInMessages([
  { role: 'system', content: 'You are a helpful assistant.' },
  { role: 'user', content: 'What is AI?' },
  { role: 'assistant', content: 'AI stands for Artificial Intelligence...' },
]);
```

### Configuration Validation

```typescript
import { validateProviderConfig, validateApiKey, validateTimeout } from '@anyai/core';

const config = {
  apiKey: 'sk-...',
  baseURL: 'https://api.example.com',
  timeout: 30000,
  retryConfig: {
    maxRetries: 3,
    initialDelay: 1000,
    maxDelay: 10000,
    backoffMultiplier: 2,
  },
};

const result = validateProviderConfig(config);
if (!result.valid) {
  console.error('Configuration errors:', result.errors);
}
```

### Logging

```typescript
import { createLogger, setLogLevel } from '@anyai/core';

// Set global log level
setLogLevel('info'); // 'debug' | 'info' | 'warn' | 'error' | 'silent'

// Create a namespaced logger
const logger = createLogger('MyProvider');

logger.debug('Detailed debug information');
logger.info('Provider initialized successfully');
logger.warn('Rate limit approaching');
logger.error('API request failed', error);
```

### Retry Logic

```typescript
import { retry } from '@anyai/core';

// Simple retry
const result = await retry(async () => {
  return await fetchData();
});

// Advanced retry with custom options
const result = await retry(
  async () => {
    return await apiCall();
  },
  {
    maxRetries: 5,
    initialDelay: 1000,
    maxDelay: 10000,
    backoffMultiplier: 2,
    shouldRetry: (error: any) => {
      // Only retry on specific errors
      return error.statusCode === 429 || error.code === 'ETIMEDOUT';
    },
    onRetry: (error, attempt) => {
      console.log(`Retry attempt ${attempt} after error:`, error.message);
    },
  }
);
```

## Error Handling

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.sendMessage(request);
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error(`Provider error: ${error.code}`);
    console.error(`Status: ${error.statusCode}`);
    console.error(`Provider: ${error.provider}`);
  }
}
```

## Deprecation Checking

```typescript
import { ProviderDeprecationChecker } from '@anyai/core';

const checker = new ProviderDeprecationChecker();

const status = await checker.checkProviderStatus('openai', {
  capabilities: ['llm', 'image-generation'],
  models: ['gpt-3.5-turbo', 'dall-e-2'],
});

if (status.isProviderDeprecated) {
  console.warn('Provider is deprecated!');
  status.warnings.forEach((warning) => console.warn(warning));
}

if (status.deprecatedCapabilities.length > 0) {
  console.warn('Deprecated capabilities:', status.deprecatedCapabilities);
}
```

## TypeScript Configuration

For optimal type checking, use these compiler options in your `tsconfig.json`:

```json
{
  "compilerOptions": {
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "node",
    "target": "ES2020"
  }
}
```

## Contributing

This package is part of the AnyAI monorepo. See the main repository for contribution guidelines.

## License

MIT

## Related Packages

- `@anyai/anthropic` - Anthropic Claude provider implementation
- `@anyai/openai` - OpenAI provider implementation
- `@anyai/azure` - Azure AI provider implementation

## Support

- Documentation: https://github.com/anyai/anyai
- Issues: https://github.com/anyai/anyai/issues
