# @anyai/mistral

Mistral AI provider for the AnyAI platform. This package implements the `ILLMProvider` interface and provides access to all Mistral AI capabilities including chat, streaming, Agents API (Web Search, Image Generation, Code Execution), OCR, Voxtral audio transcription, and Codestral code completion.

## Features

### Core ILLMProvider Features

- **Chat Completion**: Send messages and receive responses
- **Streaming**: Stream responses in real-time
- **Tool Use**: Function calling support
- **Model Listing**: List available Mistral models
- **Health Check**: Verify provider status
- **Token Counting**: Approximate token counting

### Mistral-Specific Features

- **Agents API - Web Search**: Search the web using `web_search` or `web_search_premium` connectors
- **Agents API - Image Generation**: Generate images using FLUX via `image_generation` connector
- **Agents API - Code Execution**: Execute code using `code_interpreter` connector (MCP)
- **Mistral OCR**: Extract text from PDF documents and images using `mistral-ocr-latest`
- **Voxtral**: Transcribe audio files using `voxtral-mini-latest`
- **Codestral**: Fill-in-the-Middle code completion using `codestral-latest`

## Installation

```bash
pnpm add @anyai/mistral @anyai/core
```

## Configuration

```typescript
import { MistralProvider } from '@anyai/mistral';

const provider = new MistralProvider();

provider.configure({
  apiKey: 'your-mistral-api-key',
  model: 'mistral-large-latest', // Optional, defaults to mistral-large-latest
  maxTokens: 4096, // Optional
  temperature: 0.7, // Optional
  topP: 1.0, // Optional
  stopSequences: [], // Optional
  baseURL: 'https://api.mistral.ai', // Optional
  timeout: 60000, // Optional
});
```

## Usage

### Basic Chat

```typescript
import type { LLMRequest } from '@anyai/core';

const request: LLMRequest = {
  messages: [
    { role: 'system', content: 'You are a helpful assistant.' },
    { role: 'user', content: 'Hello, how are you?' },
  ],
};

const response = await provider.sendMessage(request);
console.log(response.content); // Assistant's response
console.log(response.usage); // Token usage information
```

### Streaming

```typescript
const request: LLMRequest = {
  messages: [{ role: 'user', content: 'Count to 10' }],
};

for await (const chunk of provider.sendMessageStream(request)) {
  if (chunk.type === 'content') {
    process.stdout.write(chunk.content || '');
  } else if (chunk.type === 'done') {
    console.log('\nUsage:', chunk.usage);
  }
}
```

### Multimodal (Vision)

```typescript
const request: LLMRequest = {
  messages: [
    {
      role: 'user',
      content: [
        { type: 'text', text: 'What is in this image?' },
        {
          type: 'image',
          source: {
            type: 'base64',
            mimeType: 'image/jpeg',
            data: 'base64-encoded-image-data',
          },
        },
      ],
    },
  ],
};

const response = await provider.sendMessage(request);
console.log(response.content);
```

### Tool Use

```typescript
const request: LLMRequest = {
  messages: [{ role: 'user', content: 'What is the weather in Paris?' }],
  tools: [
    {
      name: 'get_weather',
      description: 'Get weather information for a location',
      inputSchema: {
        type: 'object',
        properties: {
          location: { type: 'string', description: 'City name' },
        },
        required: ['location'],
      },
    },
  ],
};

const response = await provider.sendMessage(request);

if (response.toolCalls) {
  for (const toolCall of response.toolCalls) {
    console.log(`Tool: ${toolCall.name}`);
    console.log(`Arguments:`, toolCall.input);
  }
}
```

### Web Search (Agents API)

```typescript
// Basic web search
const results = await provider.searchWeb('latest AI news', {
  connector: 'web_search', // or 'web_search_premium'
  maxResults: 10,
});

for (const result of results) {
  console.log(`${result.title}: ${result.url}`);
  console.log(result.snippet);
}
```

### Image Generation (Agents API)

```typescript
const imageResult = await provider.generateImage('A beautiful sunset over mountains', {
  width: 1024,
  height: 768,
});

console.log(`Image ID: ${imageResult.fileId}`);
console.log(`File Name: ${imageResult.fileName}`);
console.log(`URL: ${imageResult.url}`);
```

### Code Execution (Agents API)

```typescript
const code = `
def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n-1) + fibonacci(n-2)

print(fibonacci(10))
`;

const result = await provider.executeCode(code, 'python');
console.log('Output:', result.output);
console.log('Execution Time:', result.executionTime, 'ms');

if (result.error) {
  console.error('Error:', result.error);
}
```

### OCR (Text Extraction)

```typescript
import fs from 'fs';

// From file
const fileBuffer = fs.readFileSync('document.pdf');
const ocrResult = await provider.extractText({
  content: fileBuffer,
  mimeType: 'application/pdf',
});

console.log('Extracted Text:', ocrResult.text);

// From base64
const ocrResultBase64 = await provider.extractText({
  content: 'base64-encoded-image',
  mimeType: 'image/jpeg',
});

console.log('Extracted Text:', ocrResultBase64.text);
```

### Audio Transcription (Voxtral)

```typescript
import fs from 'fs';

const audioBuffer = fs.readFileSync('audio.mp3');

const transcription = await provider.transcribeAudio(
  {
    content: audioBuffer,
    mimeType: 'audio/mpeg',
  },
  {
    language: 'en', // Optional
    timestampGranularities: ['segment'], // Optional
  }
);

console.log('Transcription:', transcription.text);
console.log('Language:', transcription.language);

if (transcription.segments) {
  for (const segment of transcription.segments) {
    console.log(`[${segment.start}s - ${segment.end}s]: ${segment.text}`);
  }
}
```

### Code Completion (Codestral)

```typescript
const completion = await provider.completeCode({
  prompt: 'def calculate_fibonacci(n):\n    """Calculate fibonacci number"""\n    ',
  suffix: '\n\nprint(calculate_fibonacci(10))',
  language: 'python',
  maxTokens: 256,
  temperature: 0.2,
});

console.log('Completion:', completion.completion);
console.log('Model:', completion.model);
```

## Model Support

The provider supports all Mistral models:

- **mistral-large-latest**: Top-tier reasoning for high-complexity tasks (128K context)
- **mistral-small-latest**: Cost-efficient reasoning for lightweight tasks (32K context)
- **codestral-latest**: Cutting-edge generative model for code (32K context)
- **pixtral-large-latest**: Frontier-class multimodal model (128K context)
- **pixtral-12b-2409**: Multimodal model for vision tasks (128K context)
- **ministral-3b-latest**: Edge model for on-device inference (128K context)
- **ministral-8b-latest**: Edge model for low-latency workloads (128K context)
- **mistral-ocr-latest**: OCR model for text extraction
- **voxtral-mini-latest**: Audio transcription model
- **codestral-latest**: Fill-in-the-Middle code completion model

## API Key

Get your Mistral API key from [Mistral AI Console](https://console.mistral.ai/).

Set it as an environment variable:

```bash
export MISTRAL_API_KEY=your-api-key
```

Or pass it directly in configuration:

```typescript
provider.configure({
  apiKey: process.env.MISTRAL_API_KEY,
});
```

## Testing

```bash
# Run unit tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Run integration tests (requires MISTRAL_API_KEY)
MISTRAL_API_KEY=your-key pnpm test

# Run linting
pnpm lint

# Build
pnpm build
```

## Error Handling

All methods throw `AIProviderError` with the following properties:

```typescript
try {
  const response = await provider.sendMessage(request);
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Error:', error.message);
    console.error('Code:', error.code); // 'API_ERROR', 'INVALID_CONFIG', 'NOT_CONFIGURED', etc.
    console.error('Status Code:', error.statusCode); // HTTP status code if applicable
    console.error('Provider:', error.provider); // 'Mistral AI'
  }
}
```

## License

MIT

## Documentation

For more information about Mistral AI capabilities:

- [Mistral AI Documentation](https://docs.mistral.ai/)
- [Agents API](https://docs.mistral.ai/capabilities/agents/)
- [OCR Documentation](https://docs.mistral.ai/capabilities/ocr/)
- [Audio Transcription](https://docs.mistral.ai/capabilities/voxtral/)
- [Codestral](https://docs.mistral.ai/capabilities/codestral/)
