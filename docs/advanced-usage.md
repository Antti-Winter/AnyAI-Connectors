# AnyAI Advanced Usage Guide

## Multi-Provider Setup

Use multiple providers in the same application:

```typescript
import { ClaudeProvider } from '@anyai/claude';
import { OpenAIProvider } from '@anyai/openai';
import { GeminiProvider } from '@anyai/gemini';

const claude = new ClaudeProvider();
claude.configure({
  apiKey: process.env.ANTHROPIC_API_KEY!,
  model: 'claude-3-5-sonnet-20250219',
});

const openai = new OpenAIProvider();
openai.configure({
  apiKey: process.env.OPENAI_API_KEY!,
  model: 'gpt-4o',
});

const gemini = new GeminiProvider();
gemini.configure({
  apiKey: process.env.GEMINI_API_KEY!,
  model: 'gemini-2.0-flash',
});
```

## Provider Fallback Pattern

Implement manual fallback when a provider fails:

```typescript
import { AIProviderError } from '@anyai/core';

async function sendWithFallback(
  providers: Array<{ sendMessage: (req: MessageRequest) => Promise<MessageResponse> }>,
  request: MessageRequest
): Promise<MessageResponse> {
  for (let i = 0; i < providers.length; i++) {
    try {
      return await providers[i].sendMessage(request);
    } catch (error) {
      if (i === providers.length - 1) {
        throw error;
      }
      console.log('Provider ' + i + ' failed, trying next...');
    }
  }
  throw new Error('All providers failed');
}

const response = await sendWithFallback([claude, openai, gemini], {
  messages: [{ role: 'user', content: 'Hello' }],
});
```

## Using the Orchestrator

The orchestrator automates provider selection:

```typescript
import { ProviderSelector } from '@anyai/orchestrator';

const selector = new ProviderSelector();

// Register providers with priorities
selector.registerProvider('claude', claude, { priority: 1 });
selector.registerProvider('openai', openai, { priority: 2 });
selector.registerProvider('gemini', gemini, { priority: 3 });

// Select best provider based on criteria
const selected = selector.selectProvider({
  modality: 'llm',
  maxCost: 0.01,
  minContextWindow: 128000,
});
```

## Streaming Responses

All LLM providers support streaming:

```typescript
const stream = await claude.streamMessage({
  messages: [{ role: 'user', content: 'Write a long essay' }],
});

let fullContent = '';
for await (const chunk of stream) {
  fullContent = fullContent + chunk.content;
  process.stdout.write(chunk.content);
}
```

## Multi-Modal Messages

Send images and text together:

```typescript
const response = await openai.sendMessage({
  messages: [
    {
      role: 'user',
      content: 'What is in this image?',
      files: [
        {
          name: 'photo.jpg',
          content: imageBuffer,
          mimeType: 'image/jpeg',
        },
      ],
    },
  ],
});
```

## Batch Embeddings

Process large volumes of text efficiently:

```typescript
import { OpenAIEmbeddingsProvider } from '@anyai/embeddings';

const embeddings = new OpenAIEmbeddingsProvider();
embeddings.configure({
  apiKey: process.env.OPENAI_API_KEY!,
});

// Process in batches
const texts = ['text 1', 'text 2' /* ... hundreds of texts */];
const batchSize = 100;

const allEmbeddings: number[][] = [];
for (let i = 0; i < texts.length; i += batchSize) {
  const batch = texts.slice(i, i + batchSize);
  const result = await embeddings.createEmbeddings({
    texts: batch,
    model: 'text-embedding-3-small',
  });
  for (const emb of result.embeddings) {
    allEmbeddings.push(emb.embedding);
  }
}
```

## Semantic Search with Embeddings

```typescript
import { OpenAIEmbeddingsProvider } from '@anyai/embeddings';

const embeddings = new OpenAIEmbeddingsProvider();
embeddings.configure({ apiKey: process.env.OPENAI_API_KEY! });

// Index documents
const documents = [
  'TypeScript is a typed superset of JavaScript',
  'Python is known for its simplicity',
  'Rust provides memory safety without garbage collection',
];

const indexed = await embeddings.createEmbeddings({
  texts: documents,
  model: 'text-embedding-3-small',
});

// Search
const query = await embeddings.createEmbeddings({
  texts: ['Which language has the best type system?'],
  model: 'text-embedding-3-small',
});

// Find most similar document
let bestMatch = 0;
let bestScore = -1;
for (let i = 0; i < indexed.embeddings.length; i++) {
  const score = embeddings.cosineSimilarity(
    query.embeddings[0].embedding,
    indexed.embeddings[i].embedding
  );
  if (score > bestScore) {
    bestScore = score;
    bestMatch = i;
  }
}

console.log('Best match: ' + documents[bestMatch]);
console.log('Score: ' + bestScore);
```

## Performance Benchmarking

```typescript
import { LatencyBenchmark, BenchmarkSuite } from '@anyai/benchmarks';

const latency = new LatencyBenchmark({
  warmupRuns: 3,
  measuredRuns: 10,
});

const result = await latency.run(async () => {
  return await provider.sendMessage({
    messages: [{ role: 'user', content: 'Hello' }],
  });
});

console.log('Avg latency: ' + result.average + 'ms');
console.log('P95 latency: ' + result.p95 + 'ms');
console.log('P99 latency: ' + result.p99 + 'ms');
```

## Code Review with Code Generation

```typescript
import { DeepSeekCoderProvider } from '@anyai/deepseek-coder';

const coder = new DeepSeekCoderProvider();
coder.configure({
  apiKey: process.env.DEEPSEEK_API_KEY!,
  model: 'deepseek-chat',
});

const review = await coder.reviewCode('function add(a, b) { return a + b; }', 'javascript');

console.log('Score: ' + review.overallScore + '/10');
for (const issue of review.issues) {
  console.log('[' + issue.severity + '] ' + issue.message);
}
```

## Custom Timeout Configuration

All providers support custom timeouts:

```typescript
provider.configure({
  apiKey: process.env.API_KEY!,
  timeout: 60000, // 60 seconds (default: 30000)
});
```

## Language Support

AnyAI supports 15+ languages in all capabilities:

```typescript
import { CapabilitiesRegistry } from '@anyai/core';

// Get capabilities in Finnish
const caps = await CapabilitiesRegistry.get('anthropic', 'fi');
console.log(caps.getHumanReadableDescription('fi'));

// Get capabilities in Swedish
const capsSv = await CapabilitiesRegistry.get('anthropic', 'sv');
console.log(capsSv.getHumanReadableDescription('sv'));
```

## Health Monitoring

Monitor provider health across your application:

```typescript
async function checkAllProviders(
  providers: Array<{ name: string; healthCheck: () => Promise<boolean> }>
): Promise<void> {
  for (const provider of providers) {
    const healthy = await provider.healthCheck();
    console.log(provider.name + ': ' + (healthy ? 'OK' : 'DOWN'));
  }
}
```
