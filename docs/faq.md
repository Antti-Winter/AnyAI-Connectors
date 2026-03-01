# AnyAI FAQ

## General

### What is AnyAI?

AnyAI is a TypeScript monorepo providing unified interfaces for 57+ AI service providers, including LLM, image generation, video, TTS, music, translation, moderation, document AI, semantic search, code generation, embeddings, and transcription.

### What makes AnyAI different?

1. **AI-to-AI Self-Describing**: Providers describe their capabilities in machine-readable JSON
2. **No SDK Dependencies**: Uses native `fetch()` instead of provider SDKs, keeping bundles small
3. **Modality-Specific Interfaces**: Each AI modality has its own optimized interface
4. **Automatic Deprecation Detection**: Know when your models are outdated
5. **15+ Language Support**: All capabilities support multiple languages

### Which Node.js version is required?

Node.js >= 18.0.0 is required for native `fetch()` and `AbortSignal.timeout()` support.

### Can I use AnyAI with JavaScript?

Yes. AnyAI is written in TypeScript but compiles to JavaScript. All packages include type definitions for TypeScript users.

## Installation

### Why use pnpm?

AnyAI is built as a pnpm monorepo. For production use, you can install individual packages with npm, yarn, or pnpm:

```bash
npm install @anyai/core @anyai/claude
# or
yarn add @anyai/core @anyai/claude
# or
pnpm add @anyai/core @anyai/claude
```

### Do I need to install @anyai/core separately?

It is listed as a dependency in every provider package, so it is installed automatically. However, you may want to install it explicitly to use `AIProviderError` and `CapabilitiesRegistry`.

### Why are capabilities in separate packages?

Capabilities packages (`@anyai/[provider]-capabilities`) contain only JSON metadata and are separate so you can query provider information without installing the provider itself.

## Providers

### How do I get API keys?

Each provider requires its own API key. Sign up at the respective provider's website:

| Provider           | Sign Up URL                   |
| ------------------ | ----------------------------- |
| Anthropic (Claude) | https://console.anthropic.com |
| OpenAI             | https://platform.openai.com   |
| Google (Gemini)    | https://aistudio.google.com   |
| xAI (Grok)         | https://console.x.ai          |
| DeepSeek           | https://platform.deepseek.com |
| Cohere             | https://dashboard.cohere.com  |
| Mistral            | https://console.mistral.ai    |
| ElevenLabs         | https://elevenlabs.io         |
| DeepL              | https://www.deepl.com/pro-api |
| Stability AI       | https://platform.stability.ai |

### Can I use local models?

Yes. Use `@anyai/ollama` for local models. Ollama supports hundreds of open-source models including Llama, Mistral, Phi, and more.

```typescript
import { OllamaProvider } from '@anyai/ollama';

const ollama = new OllamaProvider();
ollama.configure({
  baseURL: 'http://localhost:11434',
  model: 'llama3',
});
```

### How do I switch between providers?

All LLM providers implement the same `ILLMProvider` interface, so switching is straightforward - just change the import and configuration:

```typescript
// Before: Using Claude
import { ClaudeProvider } from '@anyai/claude';
const provider = new ClaudeProvider();
provider.configure({ apiKey: process.env.ANTHROPIC_API_KEY!, model: 'claude-3-5-sonnet-20250219' });

// After: Using OpenAI
import { OpenAIProvider } from '@anyai/openai';
const provider = new OpenAIProvider();
provider.configure({ apiKey: process.env.OPENAI_API_KEY!, model: 'gpt-4o' });

// Same API call works with both
const response = await provider.sendMessage({
  messages: [{ role: 'user', content: 'Hello' }],
});
```

## Errors

### What is AIProviderError?

`AIProviderError` is the standard error class for all AnyAI providers. It includes:

- `code`: Error type (e.g., `RATE_LIMIT_EXCEEDED`, `API_ERROR`)
- `message`: Human-readable error description
- `statusCode`: HTTP status code (if applicable)
- `provider`: Name of the provider that threw the error

See [Error Codes](./error-codes.md) for the complete reference.

### How do I handle rate limits?

Implement exponential backoff:

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.sendMessage(request);
} catch (error) {
  if (error instanceof AIProviderError && error.code === 'RATE_LIMIT_EXCEEDED') {
    // Wait and retry with exponential backoff
  }
}
```

### Why do I get timeout errors?

All fetch calls use `AbortSignal.timeout()` with a default of 30 seconds. For large requests (image generation, long completions), increase the timeout:

```typescript
provider.configure({
  apiKey: process.env.API_KEY!,
  timeout: 120000, // 2 minutes
});
```

## Performance

### How can I benchmark providers?

Use the `@anyai/benchmarks` package:

```typescript
import { LatencyBenchmark } from '@anyai/benchmarks';

const benchmark = new LatencyBenchmark({ warmupRuns: 3, measuredRuns: 10 });
const result = await benchmark.run(async () => provider.sendMessage(request));
console.log('Average: ' + result.average + 'ms');
```

### Which provider is fastest?

Latency varies by model and region. Generally:

- **Fastest**: Gemini Flash, GPT-3.5-turbo, Claude Haiku
- **Medium**: GPT-4o, DeepSeek Chat, Mistral Small
- **Slowest**: Claude Opus, GPT-4, Gemini Pro (higher quality)

Use `@anyai/benchmarks` to measure in your specific environment.

## Security

### How are API keys handled?

- API keys are passed via `configure()` and stored in memory only
- Keys are never logged or included in error messages
- Use environment variables to avoid hardcoding keys
- See [SECURITY.md](../SECURITY.md) for full security policy

### Are requests encrypted?

All providers use HTTPS by default. AnyAI does not downgrade to HTTP.

## Contributing

### How do I add a new provider?

See [CONTRIBUTING.md](../CONTRIBUTING.md) for detailed instructions on adding new providers, including the required package structure, interface implementation, capabilities metadata, and testing requirements.

### What is the minimum test coverage?

80% code coverage is required for all packages. Tests should be integration tests with real API calls, not mocks.
