# @anyai/microsoft-translator

Microsoft Translator Text API v3.0 provider for AnyAI.

## Installation

```bash
npm install @anyai/microsoft-translator @anyai/core
# or
pnpm add @anyai/microsoft-translator @anyai/core
# or
yarn add @anyai/microsoft-translator @anyai/core
```

## Usage

### Basic Translation

```typescript
import { MicrosoftTranslatorProvider } from '@anyai/microsoft-translator';

// Initialize the provider
const provider = new MicrosoftTranslatorProvider();

// Configure with your API key and region
provider.configure({
  apiKey: 'your-api-key-here',
  region: 'westeurope', // or 'global'
});

// Translate text
const response = await provider.translate({
  text: 'Hello, world!',
  sourceLanguage: 'en',
  targetLanguage: 'de',
});

console.log(response.translatedText); // "Hallo, Welt!"
```

### Auto-Detect Source Language

```typescript
const response = await provider.translate({
  text: 'Bonjour, comment allez-vous?',
  sourceLanguage: 'auto', // Auto-detect
  targetLanguage: 'en',
});

console.log(response.translatedText); // "Hello, how are you?"
console.log(response.detectedSourceLanguage); // "fr"
```

### Language Detection

```typescript
const detectedLanguage = await provider.detectLanguage('Guten Tag');
console.log(detectedLanguage); // "de"
```

### Advanced Features

#### Profanity Filtering

```typescript
const response = await provider.translate({
  text: 'This is a damn test',
  sourceLanguage: 'en',
  targetLanguage: 'de',
  profanityAction: 'Marked', // 'NoAction' | 'Marked' | 'Deleted'
  profanityMarker: 'Asterisk', // 'Asterisk' | 'Tag'
});
```

#### Word Alignment

```typescript
const response = await provider.translate({
  text: 'Hello world',
  sourceLanguage: 'en',
  targetLanguage: 'de',
  includeAlignment: true,
});

console.log(response.alignment?.proj); // "0:4-0:4 6:10-6:10"
```

#### Sentence Boundaries

```typescript
const response = await provider.translate({
  text: 'Hello world. How are you?',
  sourceLanguage: 'en',
  targetLanguage: 'de',
  includeSentenceLength: true,
});

console.log(response.sentenceLength?.srcSentLen); // [12, 13]
console.log(response.sentenceLength?.transSentLen); // [11, 14]
```

#### HTML Text Type

```typescript
const response = await provider.translate({
  text: '<p>Hello <b>world</b></p>',
  sourceLanguage: 'en',
  targetLanguage: 'de',
  textType: 'html', // Preserves HTML tags
});

console.log(response.translatedText); // "<p>Hallo <b>Welt</b></p>"
```

#### Custom Translator

```typescript
const response = await provider.translate({
  text: 'Technical documentation',
  sourceLanguage: 'en',
  targetLanguage: 'de',
  category: 'your-custom-translator-id',
});
```

#### Transliteration

```typescript
const response = await provider.translate({
  text: 'Hello',
  sourceLanguage: 'en',
  targetLanguage: 'ja',
  toScript: 'Latn', // Transliterate to Latin script
});
```

## Configuration

The `TranslationProviderConfig` interface supports the following options:

- `apiKey` (required): Your Microsoft Translator API key
- `region` (optional): Azure region (default: 'global')
- `endpoint` (optional): Custom API endpoint
- `timeout` (optional): Request timeout in milliseconds
- `retryConfig` (optional): Retry configuration for failed requests

## Features

- **135 Languages**: Support for 135+ languages with ~18,000 language pairs
- **Neural Machine Translation**: High-quality translations using NMT
- **Auto Language Detection**: Automatically detect source language
- **Profanity Filtering**: Filter or mark profanity with multiple options
- **Word Alignment**: Get character position mappings between source and target
- **Sentence Boundaries**: Extract sentence length information
- **HTML Support**: Preserve HTML tags during translation
- **Custom Translator**: Use custom-trained translation models
- **Transliteration**: Convert between different scripts
- **Affordable Pricing**: Free tier (2M chars/month), $10/M chars for paid
- **Azure Integration**: Seamless integration with Azure ecosystem

## Supported Languages

135 languages including:

English (en), German (de), French (fr), Spanish (es), Portuguese (pt), Italian (it), Dutch (nl), Polish (pl), Russian (ru), Japanese (ja), Korean (ko), Chinese Simplified (zh-Hans), Chinese Traditional (zh-Hant), Arabic (ar), Finnish (fi), Swedish (sv), Hindi (hi), Vietnamese (vi), and 117 more.

For a complete list, see the [Microsoft Translator Language Support](https://learn.microsoft.com/en-us/azure/ai-services/translator/language-support).

## API

### `configure(config: TranslationProviderConfig): void`

Configure the provider with API credentials and settings.

### `validateConfig(config: TranslationProviderConfig): boolean`

Validate configuration before use.

### `translate(request: TranslationRequest): Promise<TranslationResponse>`

Translate text from source language to target language. Supports advanced features like profanity filtering, word alignment, and transliteration.

**TranslationRequest Parameters:**

- `text` (required): Text to translate
- `sourceLanguage` (required): Source language code or 'auto'
- `targetLanguage` (required): Target language code
- `textType` (optional): 'plain' or 'html'
- `profanityAction` (optional): 'NoAction', 'Marked', or 'Deleted'
- `profanityMarker` (optional): 'Asterisk' or 'Tag'
- `includeAlignment` (optional): Include word alignment information
- `includeSentenceLength` (optional): Include sentence boundary information
- `toScript` (optional): Transliterate to specified script
- `fromScript` (optional): Transliterate from specified script
- `category` (optional): Custom Translator category ID

### `detectLanguage(text: string): Promise<SupportedLanguage>`

Detect the language of the given text.

### `getSupportedLanguagePairs(): Promise<LanguagePair[]>`

Get all supported language pairs (~18,000 pairs).

### `healthCheck(): Promise<boolean>`

Check if the provider is healthy and can accept requests.

## Provider Metadata

- **Name**: Microsoft Translator
- **Version**: 1.0.0
- **API Version**: 3.0
- **Supported Languages**: 135+
- **Free Tier**: 2M characters/month
- **Pricing**: $10/M characters

## Testing

The package includes comprehensive tests covering all features:

```bash
# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage

# Run specific test file
pnpm test MicrosoftTranslatorProvider.test.ts
```

**Note**: Integration tests require a valid `MICROSOFT_TRANSLATOR_API_KEY` environment variable.

## Resources

- [Microsoft Translator Documentation](https://learn.microsoft.com/en-us/azure/ai-services/translator/)
- [API Reference](https://learn.microsoft.com/en-us/azure/ai-services/translator/reference/v3-0-reference)
- [Language Support](https://learn.microsoft.com/en-us/azure/ai-services/translator/language-support)
- [Azure Pricing](https://azure.microsoft.com/en-us/pricing/details/cognitive-services/translator/)

## License

MIT
