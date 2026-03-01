# @anyai/google-translate

Google Cloud Translation API v2 provider for AnyAI.

## Installation

```bash
npm install @anyai/google-translate @anyai/core
# or
pnpm add @anyai/google-translate @anyai/core
# or
yarn add @anyai/google-translate @anyai/core
```

## Features

- **130+ Languages**: Support for over 130 languages including rare and regional languages
- **Auto Language Detection**: Automatic source language detection
- **Neural Machine Translation**: Google's advanced NMT technology
- **High Accuracy**: State-of-the-art translation quality
- **Scalable**: Google Cloud's global infrastructure
- **Free Tier**: 500,000 characters free per month
- **Affordable Pricing**: $20 per million characters

## Supported Languages

Arabic (ar), Afrikaans (af), Albanian (sq), Amharic (am), Armenian (hy), Assamese (as), Aymara (ay), Azerbaijani (az), Bambara (bm), Basque (eu), Belarusian (be), Bengali (bn), Bhojpuri (bho), Bosnian (bs), Bulgarian (bg), Catalan (ca), Cebuano (ceb), Chichewa (ny), Chinese (zh), Corsican (co), Croatian (hr), Czech (cs), Danish (da), Dhivehi (dv), Dutch (nl), English (en), Esperanto (eo), Estonian (et), Ewe (ee), Filipino (tl), Finnish (fi), French (fr), Frisian (fy), Galician (gl), Georgian (ka), German (de), Greek (el), Guarani (gn), Gujarati (gu), Haitian Creole (ht), Hausa (ha), Hawaiian (haw), Hebrew (iw), Hindi (hi), Hmong (hmn), Hungarian (hu), Icelandic (is), Igbo (ig), Ilocano (ilo), Indonesian (id), Irish (ga), Italian (it), Japanese (ja), Javanese (jw), Kannada (kn), Kazakh (kk), Khmer (km), Kinyarwanda (rw), Korean (ko), Kurdish (ku), Kyrgyz (ky), Lao (lo), Latin (la), Latvian (lv), Lithuanian (lt), Luganda (lg), Luxembourgish (lb), Macedonian (mk), Malagasy (mg), Malay (ms), Malayalam (ml), Maltese (mt), Maori (mi), Marathi (mr), Mongolian (mn), Myanmar (my), Nepali (ne), Norwegian (no), Odia (or), Oromo (om), Pashto (ps), Persian (fa), Polish (pl), Portuguese (pt), Punjabi (pa), Quechua (qu), Romanian (ro), Russian (ru), Samoan (sm), Sanskrit (sa), Scots Gaelic (gd), Serbian (sr), Sesotho (st), Shona (sn), Sindhi (sd), Sinhala (si), Slovak (sk), Slovenian (sl), Somali (so), Spanish (es), Sundanese (su), Swahili (sw), Swedish (sv), Tajik (tg), Tamil (ta), Tatar (tt), Telugu (te), Thai (th), Tigrinya (ti), Tsonga (ts), Turkish (tr), Turkmen (tk), Ukrainian (uk), Urdu (ur), Uyghur (ug), Uzbek (uz), Vietnamese (vi), Welsh (cy), Xhosa (xh), Yiddish (yi), Yoruba (yo), Zulu (zu), and many more...

## Basic Usage

```typescript
import { GoogleTranslateProvider } from '@anyai/google-translate';

const provider = new GoogleTranslateProvider();

// Configure with Google Cloud API key
provider.configure({
  apiKey: process.env.GOOGLE_TRANSLATE_API_KEY!,
});

// Translate text
const response = await provider.translate({
  text: 'Hello, world!',
  sourceLanguage: 'en',
  targetLanguage: 'ja',
});

console.log(response.translatedText); // "こんにちは、世界！"
```

## Auto Language Detection

Google Translate can automatically detect the source language:

```typescript
const response = await provider.translate({
  text: 'Hola mundo',
  sourceLanguage: 'auto', // Auto-detect
  targetLanguage: 'en',
});

console.log(response.translatedText); // "Hello world"
console.log(response.detectedSourceLanguage); // "es"
```

## Language Detection

Detect the language of a text:

```typescript
const language = await provider.detectLanguage('Bonjour');
console.log(language); // "fr"
```

## Batch Translation

Translate multiple texts efficiently:

```typescript
const texts = ['Good morning', 'Good afternoon', 'Good evening'];

const response = await provider.translate({
  text: texts.join('\n'),
  sourceLanguage: 'en',
  targetLanguage: 'es',
});

console.log(response.translatedText);
// "Buenos días
// Buenas tardes
// Buenas noches"
```

## Advanced Features

### HTML Translation

Google Translate preserves HTML formatting:

```typescript
const response = await provider.translate({
  text: '<p>Hello <strong>world</strong>!</p>',
  sourceLanguage: 'en',
  targetLanguage: 'fr',
  format: 'html', // Preserve HTML tags
});

console.log(response.translatedText);
// "<p>Bonjour <strong>monde</strong>!</p>"
```

### Model Selection

Choose between Neural Machine Translation (NMT) and Base models:

```typescript
const response = await provider.translate({
  text: 'Hello, world!',
  sourceLanguage: 'en',
  targetLanguage: 'de',
  model: 'nmt', // 'nmt' (default) or 'base'
});
```

### Language Pair Support

Get all supported language pairs:

```typescript
const pairs = await provider.getSupportedLanguagePairs();
console.log(pairs.length); // 17,000+ language pairs
```

## Configuration Options

```typescript
provider.configure({
  apiKey: 'your-google-cloud-api-key',
  projectId: 'your-project-id', // Optional: Google Cloud project ID
});
```

## API Reference

### `translate(request: TranslationRequest): Promise<TranslationResponse>`

Translate text from source language to target language.

**Parameters:**

- `text`: Text to translate (or array of texts)
- `sourceLanguage`: Source language code or 'auto' for auto-detection
- `targetLanguage`: Target language code
- `format`: (Optional) 'text' or 'html' (default: 'text')
- `model`: (Optional) 'nmt' or 'base' (default: 'nmt')

**Returns:**

- `translatedText`: The translated text
- `detectedSourceLanguage`: Detected source language (if auto-detect used)

### `detectLanguage(text: string): Promise<SupportedLanguage>`

Detect the language of the given text.

**Parameters:**

- `text`: Text to analyze

**Returns:**

- Language code (e.g., 'en', 'ja', 'fr')

### `getSupportedLanguagePairs(): Promise<LanguagePair[]>`

Get all supported language pairs for translation.

**Returns:**

- Array of language pairs (source → target)

### `healthCheck(): Promise<boolean>`

Check if the Google Translate API is accessible and working.

**Returns:**

- `true` if healthy, `false` otherwise

## Error Handling

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.translate({
    text: 'Hello',
    sourceLanguage: 'en',
    targetLanguage: 'invalid', // Invalid language
  });
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Error code:', error.code);
    console.error('Error message:', error.message);
    console.error('Provider:', error.provider); // 'Google Translate'
  }
}
```

## Common Error Codes

- `INVALID_CONFIG`: Invalid API key or configuration
- `INVALID_INPUT`: Empty or invalid text
- `INVALID_TARGET_LANGUAGE`: Invalid target language code
- `UNSUPPORTED_LANGUAGE_PAIR`: Language pair not supported
- `API_ERROR`: Google Translate API error (rate limits, quota exceeded, etc.)
- `QUOTA_EXCEEDED`: Monthly quota exceeded
- `RATE_LIMIT_EXCEEDED`: Too many requests per second

## Pricing

- **Free Tier**: 500,000 characters per month
- **Standard Pricing**: $20 per million characters
- **No Setup Fees**: Pay only for what you use

For detailed pricing, visit: https://cloud.google.com/translate/pricing

## Getting an API Key

1. Visit https://console.cloud.google.com
2. Create a new project or select existing one
3. Enable the Cloud Translation API
4. Create credentials (API key)
5. Use the API key in your configuration

## Comparison with Other Providers

| Feature        | Google Translate | DeepL         | AWS Translate |
| -------------- | ---------------- | ------------- | ------------- |
| Languages      | 130+             | 31            | 75+           |
| Quality        | High             | Highest       | High          |
| Free Tier      | 500K chars/mo    | 500K chars/mo | 2M chars/mo   |
| Formality      | ❌ No            | ✅ Yes        | ✅ Yes        |
| HTML Support   | ✅ Yes           | ❌ No         | ❌ No         |
| Rare Languages | ✅ Yes           | ❌ No         | ❌ Limited    |
| Price          | $20/M chars      | $25/M chars   | $15/M chars   |

Google Translate is recommended for:

- Wide language coverage (130+ languages)
- Rare and regional languages
- HTML content translation
- High-volume applications with global reach
- Integration with Google Cloud ecosystem

## Use Cases

### Website Localization

```typescript
// Translate website content while preserving HTML
const localized = await provider.translate({
  text: '<h1>Welcome</h1><p>Get started today!</p>',
  sourceLanguage: 'en',
  targetLanguage: 'es',
  format: 'html',
});
```

### User-Generated Content

```typescript
// Auto-detect and translate user comments
const translated = await provider.translate({
  text: userComment,
  sourceLanguage: 'auto',
  targetLanguage: 'en',
});
```

### Multilingual Support

```typescript
// Translate to multiple languages
const targetLanguages = ['es', 'fr', 'de', 'ja'];
const translations = await Promise.all(
  targetLanguages.map((lang) =>
    provider.translate({
      text: 'Welcome to our service',
      sourceLanguage: 'en',
      targetLanguage: lang,
    })
  )
);
```

## Best Practices

1. **Use Auto-Detection Wisely**: Auto-detection works best with longer texts (50+ characters)
2. **Batch Translations**: Combine multiple short texts to reduce API calls
3. **Cache Results**: Cache translations to reduce costs and improve performance
4. **HTML Format**: Use HTML format when translating web content to preserve formatting
5. **Error Handling**: Always implement proper error handling for API failures
6. **Rate Limiting**: Implement rate limiting to avoid exceeding quotas

## License

MIT

## Links

- [Google Cloud Translation API Documentation](https://cloud.google.com/translate/docs)
- [Supported Languages](https://cloud.google.com/translate/docs/languages)
- [Pricing](https://cloud.google.com/translate/pricing)
- [API Reference](https://cloud.google.com/translate/docs/reference/rest)
