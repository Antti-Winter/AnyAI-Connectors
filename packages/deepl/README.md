# @anyai/deepl

DeepL Translation provider for AnyAI.

## Installation

```bash
npm install @anyai/deepl @anyai/core
# or
pnpm add @anyai/deepl @anyai/core
# or
yarn add @anyai/deepl @anyai/core
```

## Features

- **31 Languages**: High-quality neural translation for 31 languages
- **Auto Language Detection**: Automatic source language detection
- **Formality Control**: Formal/informal tone selection
- **Context-Aware Translation**: Provide context for better translations
- **Glossary Support**: Custom terminology for domain-specific translations
- **High Quality**: DeepL's next-generation LLM-powered translation
- **Free Tier**: 500,000 characters free per month
- **Affordable Pricing**: $25 per million characters for Pro

## Supported Languages

Arabic (ar), Bulgarian (bg), Czech (cs), Danish (da), German (de), Greek (el), English (en), Spanish (es), Estonian (et), Finnish (fi), French (fr), Hungarian (hu), Indonesian (id), Italian (it), Japanese (ja), Korean (ko), Lithuanian (lt), Latvian (lv), Dutch (nl), Polish (pl), Portuguese (pt), Romanian (ro), Russian (ru), Slovak (sk), Slovenian (sl), Swedish (sv), Turkish (tr), Ukrainian (uk), Chinese (zh)

## Basic Usage

```typescript
import { DeepLProvider } from '@anyai/deepl';

const provider = new DeepLProvider();

// Configure with DeepL API key
provider.configure({
  apiKey: process.env.DEEPL_API_KEY!,
});

// Translate text
const response = await provider.translate({
  text: 'Hello, world!',
  sourceLanguage: 'en',
  targetLanguage: 'de',
});

console.log(response.translatedText); // "Hallo, Welt!"
```

## Auto Language Detection

DeepL can automatically detect the source language:

```typescript
const response = await provider.translate({
  text: 'Bonjour le monde',
  sourceLanguage: 'auto', // Auto-detect
  targetLanguage: 'en',
});

console.log(response.translatedText); // "Hello, world"
console.log(response.detectedSourceLanguage); // "fr"
```

## Language Detection

Detect the language of a text:

```typescript
const language = await provider.detectLanguage('¿Cómo estás?');
console.log(language); // "es"
```

## Advanced Features

### Formality Control

Control the formality level of translations (supported for select languages):

```typescript
// Formal tone (Sie in German)
const formalResponse = await provider.translate({
  text: 'How are you?',
  sourceLanguage: 'en',
  targetLanguage: 'de',
  formality: 'formal',
});

console.log(formalResponse.translatedText); // "Wie geht es Ihnen?"

// Informal tone (du in German)
const informalResponse = await provider.translate({
  text: 'How are you?',
  sourceLanguage: 'en',
  targetLanguage: 'de',
  formality: 'informal',
});

console.log(informalResponse.translatedText); // "Wie geht es dir?"
```

### Context-Aware Translation

Provide context to improve translation accuracy:

```typescript
const response = await provider.translate({
  text: 'bank',
  sourceLanguage: 'en',
  targetLanguage: 'de',
  context: 'financial institution', // Helps disambiguate meaning
});

console.log(response.translatedText); // "Bank" (financial) vs "Ufer" (riverbank)
```

### Glossary Support

Use custom glossaries for consistent domain-specific translations:

```typescript
// First, create a glossary via DeepL API or dashboard
// Then use it in translations
const response = await provider.translate({
  text: 'Our API uses REST architecture',
  sourceLanguage: 'en',
  targetLanguage: 'de',
  glossaryId: 'your-glossary-id', // Custom terminology
});
```

## Configuration Options

```typescript
provider.configure({
  apiKey: 'your-deepl-api-key',
  baseURL: 'https://api-free.deepl.com', // Optional: Use free API endpoint
  // baseURL: 'https://api.deepl.com', // Pro API endpoint (default)
});
```

## API Reference

### `translate(request: TranslationRequest): Promise<TranslationResponse>`

Translate text from source language to target language.

**Parameters:**

- `text`: Text to translate
- `sourceLanguage`: Source language code or 'auto' for auto-detection
- `targetLanguage`: Target language code
- `formality`: (Optional) 'formal' or 'informal'
- `context`: (Optional) Additional context for translation
- `glossaryId`: (Optional) ID of a custom glossary

**Returns:**

- `translatedText`: The translated text
- `detectedSourceLanguage`: Detected source language (if auto-detect used)

### `detectLanguage(text: string): Promise<SupportedLanguage>`

Detect the language of the given text.

**Parameters:**

- `text`: Text to analyze

**Returns:**

- Language code (e.g., 'en', 'de', 'fr')

### `getSupportedLanguagePairs(): Promise<LanguagePair[]>`

Get all supported language pairs for translation.

**Returns:**

- Array of language pairs (source → target)

### `healthCheck(): Promise<boolean>`

Check if the DeepL API is accessible and working.

**Returns:**

- `true` if healthy, `false` otherwise

## Error Handling

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.translate({
    text: 'Hello',
    sourceLanguage: 'en',
    targetLanguage: 'xx', // Invalid language
  });
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Error code:', error.code);
    console.error('Error message:', error.message);
    console.error('Provider:', error.provider); // 'DeepL'
  }
}
```

## Common Error Codes

- `INVALID_CONFIG`: Invalid API key or configuration
- `INVALID_INPUT`: Empty or invalid text
- `INVALID_TARGET_LANGUAGE`: Invalid target language code
- `UNSUPPORTED_LANGUAGE_PAIR`: Language pair not supported
- `API_ERROR`: DeepL API error (rate limits, quota exceeded, etc.)

## Pricing

- **Free Tier**: 500,000 characters per month
- **DeepL Pro**: $25 per million characters
- **No Setup Fees**: Pay only for what you use

For detailed pricing, visit: https://www.deepl.com/pro-api

## Getting an API Key

1. Visit https://www.deepl.com/pro-api
2. Sign up for a DeepL account
3. Choose Free or Pro plan
4. Get your API key from the account dashboard

## Comparison with Other Providers

| Feature     | DeepL         | Google Translate | AWS Translate |
| ----------- | ------------- | ---------------- | ------------- |
| Languages   | 31            | 130+             | 75+           |
| Quality     | Highest       | High             | High          |
| Free Tier   | 500K chars/mo | 500K chars/mo    | 2M chars/mo   |
| Formality   | ✅ Yes        | ❌ No            | ✅ Yes        |
| Context     | ✅ Yes        | ❌ No            | ❌ No         |
| Glossaries  | ✅ Yes        | ❌ No            | ✅ Yes        |
| Price (Pro) | $25/M chars   | $20/M chars      | $15/M chars   |

DeepL is recommended for:

- European languages (especially German, French, Spanish)
- High-quality literary or business translations
- Scenarios requiring formality control
- Context-aware translations

## License

MIT

## Links

- [DeepL API Documentation](https://www.deepl.com/docs-api)
- [DeepL Pro](https://www.deepl.com/pro-api)
- [Supported Languages](https://www.deepl.com/docs-api/translating-text/)
- [DeepL Glossary Feature](https://www.deepl.com/docs-api/managing-glossaries/)
