# @anyai/replicate

Replicate provider for the AnyAI platform. Run AI models in the cloud with support for text, image, video, and audio generation.

## Features

- ✅ **Multi-Modal Support**: Text, image, video, audio models
- ✅ **1000+ Models**: Access to Replicate's model library
- ✅ **Async Predictions**: Long-running model execution
- ✅ **Webhooks**: Get notified when predictions complete
- ✅ **Custom Models**: Deploy your own models
- ✅ **Hardware Selection**: Choose GPU types
- ✅ **Cost-Effective**: Pay only for actual usage
- ✅ **No Infrastructure**: Fully managed service

## Installation

```bash
pnpm add @anyai/replicate @anyai/core
```

## Basic Usage

```typescript
import { ReplicateProvider } from '@anyai/replicate';

// Initialize provider
const provider = new ReplicateProvider();

// Configure
provider.configure({
  apiKey: process.env.REPLICATE_API_KEY,
});

// Run a model
const response = await provider.runModel({
  model: 'stability-ai/sdxl:latest',
  input: {
    prompt: 'A beautiful sunset over mountains',
  },
});

console.log('Output:', response.output);
```

## Running Models

### Text Models

```typescript
const response = await provider.runModel({
  model: 'meta/llama-2-70b-chat',
  input: {
    prompt: 'Explain quantum computing',
    max_length: 500,
  },
});
```

### Image Models

```typescript
const response = await provider.runModel({
  model: 'stability-ai/sdxl',
  input: {
    prompt: 'A futuristic cityscape',
    width: 1024,
    height: 1024,
  },
});

console.log('Image URL:', response.output[0]);
```

### Video Models

```typescript
const response = await provider.runModel({
  model: 'deforum/deforum_stable_diffusion',
  input: {
    prompt: 'Animated landscape morphing',
    frames: 120,
  },
});
```

## Async Predictions

For long-running models:

```typescript
// Start prediction
const prediction = await provider.createPrediction({
  model: 'owner/model:version',
  input: { prompt: 'Generate video' },
});

// Poll for status
let result;
do {
  await sleep(1000);
  result = await provider.getPrediction(prediction.id);
} while (result.status === 'starting' || result.status === 'processing');

if (result.status === 'succeeded') {
  console.log('Output:', result.output);
}
```

## Webhooks

Get notified when predictions complete:

```typescript
const prediction = await provider.createPrediction({
  model: 'owner/model:version',
  input: { prompt: 'Long task' },
  webhook: 'https://your-server.com/webhook',
  webhookEventsFilter: ['completed'],
});
```

## List Available Models

```typescript
const models = await provider.listModels({
  query: 'text generation',
  // owner: 'meta',
});

models.forEach((model) => {
  console.log(`${model.owner}/${model.name}`);
});
```

## Model Information

Get details about a specific model:

```typescript
const model = await provider.getModel('stability-ai/sdxl');

console.log('Latest version:', model.latestVersion);
console.log('Description:', model.description);
console.log('Input schema:', model.latestVersion.openapi_schema.components.schemas.Input);
```

## Configuration

```typescript
provider.configure({
  apiKey: 'your-replicate-api-key',
  baseURL: 'https://api.replicate.com/v1',
  timeout: 120000,
  pollInterval: 1000, // ms between status checks
  maxPollAttempts: 300, // Max polling attempts
});
```

## Error Handling

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.runModel({
    model: 'invalid/model',
    input: {},
  });
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Error:', error.message);
    console.error('Code:', error.code);
  }
}
```

## Pricing

Replicate pricing is based on actual compute usage:

- Billed per second of GPU/CPU time
- Different hardware tiers (T4, A40, A100, etc.)
- Typical costs: $0.0001 - $0.005 per second

Visit https://replicate.com/pricing for details.

## Popular Models

- **SDXL**: `stability-ai/sdxl` - Image generation
- **Llama 2**: `meta/llama-2-70b-chat` - Text generation
- **Whisper**: `openai/whisper` - Speech recognition
- **MusicGen**: `meta/musicgen` - Music generation
- **GFPGAN**: `tencentarc/gfpgan` - Face restoration

## Best Practices

1. **Use Webhooks**: For long-running models, use webhooks instead of polling
2. **Version Pinning**: Pin specific model versions for consistency
3. **Input Validation**: Validate inputs match model's schema
4. **Error Handling**: Handle prediction failures gracefully
5. **Cost Monitoring**: Monitor usage to control costs
6. **Hardware Selection**: Choose appropriate GPU for your needs

## License

MIT

## Links

- [Replicate Platform](https://replicate.com)
- [API Documentation](https://replicate.com/docs)
- [Model Library](https://replicate.com/explore)
- [Pricing](https://replicate.com/pricing)
