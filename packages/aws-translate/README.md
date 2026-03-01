# @anyai/aws-translate

AWS Translate provider for AnyAI.

## Installation

```bash
npm install @anyai/aws-translate @anyai/core
# or
pnpm add @anyai/aws-translate @anyai/core
# or
yarn add @anyai/aws-translate @anyai/core
```

## Features

- **75+ Languages**: Support for 75 languages including all major world languages
- **Auto Language Detection**: Automatic source language detection
- **Translation Settings**: Formality, brevity, and profanity masking
- **Custom Terminology**: Use custom terminology resources for domain-specific translations
- **Scalable**: Pay-as-you-go pricing with AWS's global infrastructure
- **Free Tier**: 2 million characters free per month for 12 months

## Basic Usage

```typescript
import { AWSTranslateProvider } from '@anyai/aws-translate';

const provider = new AWSTranslateProvider();

// Configure with AWS credentials
provider.configure({
  apiKey: process.env.AWS_ACCESS_KEY_ID!,
  apiSecret: process.env.AWS_SECRET_ACCESS_KEY!,
  region: 'us-east-1', // Optional, defaults to 'us-east-1'
});

// Translate text
const response = await provider.translate({
  text: 'Hello, world!',
  sourceLanguage: 'en',
  targetLanguage: 'es',
});

console.log(response.translatedText); // "¡Hola, mundo!"
```

## Auto Language Detection

AWS Translate can automatically detect the source language:

```typescript
const response = await provider.translate({
  text: 'Bonjour le monde',
  sourceLanguage: 'auto', // Auto-detect
  targetLanguage: 'en',
});

console.log(response.translatedText); // "Hello world"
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

Control the formality level of translations:

```typescript
// Formal tone
const formalResponse = await provider.translate({
  text: 'How are you?',
  sourceLanguage: 'en',
  targetLanguage: 'de',
  formality: 'formal',
});

// Informal tone
const informalResponse = await provider.translate({
  text: 'How are you?',
  sourceLanguage: 'en',
  targetLanguage: 'de',
  formality: 'informal',
});
```

### Brevity Mode

Enable brevity to reduce the length of translated output:

```typescript
const response = await provider.translate({
  text: 'I would like to know how you are doing today.',
  sourceLanguage: 'en',
  targetLanguage: 'es',
  brevity: true,
});
```

### Profanity Masking

Mask profane words and phrases in translations:

```typescript
const response = await provider.translate({
  text: 'Some text with potentially offensive content',
  sourceLanguage: 'en',
  targetLanguage: 'es',
  profanity: true,
});
```

### Custom Terminology

Use custom terminology resources for domain-specific translations:

```typescript
const response = await provider.translate({
  text: 'Cloud computing services',
  sourceLanguage: 'en',
  targetLanguage: 'es',
  terminologyNames: ['tech-terminology'],
});
```

**Note**: You must first create custom terminology resources in AWS Translate console or via AWS CLI.

### Combined Settings

You can combine multiple settings:

```typescript
const response = await provider.translate({
  text: 'I would like to know how you are doing.',
  sourceLanguage: 'en',
  targetLanguage: 'de',
  formality: 'formal',
  brevity: true,
  profanity: true,
  terminologyNames: ['business-terminology'],
});

console.log(response.appliedSettings);
// {
//   formality: 'FORMAL',
//   brevity: 'ON',
//   profanity: 'MASK'
// }
```

## Configuration Options

```typescript
interface TranslationProviderConfig {
  apiKey: string; // AWS Access Key ID (required)
  apiSecret: string; // AWS Secret Access Key (required)
  region?: string; // AWS region (default: 'us-east-1')
  defaultSourceLanguage?: SupportedLanguage;
  defaultTargetLanguage?: SupportedLanguage;
}
```

## Supported Languages

AWS Translate supports 75 languages:

| Language              | Code    | Language              | Code    |
| --------------------- | ------- | --------------------- | ------- |
| Afrikaans             | `af`    | Korean                | `ko`    |
| Albanian              | `sq`    | Latvian               | `lv`    |
| Amharic               | `am`    | Lithuanian            | `lt`    |
| Arabic                | `ar`    | Macedonian            | `mk`    |
| Armenian              | `hy`    | Malay                 | `ms`    |
| Azerbaijani           | `az`    | Malayalam             | `ml`    |
| Bengali               | `bn`    | Maltese               | `mt`    |
| Bosnian               | `bs`    | Marathi               | `mr`    |
| Bulgarian             | `bg`    | Mongolian             | `mn`    |
| Catalan               | `ca`    | Norwegian             | `no`    |
| Chinese (Simplified)  | `zh`    | Pashto                | `ps`    |
| Chinese (Traditional) | `zh-TW` | Persian (Farsi)       | `fa`    |
| Croatian              | `hr`    | Polish                | `pl`    |
| Czech                 | `cs`    | Portuguese            | `pt`    |
| Danish                | `da`    | Portuguese (Portugal) | `pt-PT` |
| Dari                  | `fa-AF` | Punjabi               | `pa`    |
| Dutch                 | `nl`    | Romanian              | `ro`    |
| English               | `en`    | Russian               | `ru`    |
| Estonian              | `et`    | Serbian               | `sr`    |
| Filipino (Tagalog)    | `tl`    | Sinhala               | `si`    |
| Finnish               | `fi`    | Slovak                | `sk`    |
| French                | `fr`    | Slovenian             | `sl`    |
| French (Canada)       | `fr-CA` | Somali                | `so`    |
| Georgian              | `ka`    | Spanish               | `es`    |
| German                | `de`    | Spanish (Mexico)      | `es-MX` |
| Greek                 | `el`    | Swahili               | `sw`    |
| Gujarati              | `gu`    | Swedish               | `sv`    |
| Haitian Creole        | `ht`    | Tamil                 | `ta`    |
| Hausa                 | `ha`    | Telugu                | `te`    |
| Hebrew                | `he`    | Thai                  | `th`    |
| Hindi                 | `hi`    | Turkish               | `tr`    |
| Hungarian             | `hu`    | Ukrainian             | `uk`    |
| Icelandic             | `is`    | Urdu                  | `ur`    |
| Indonesian            | `id`    | Uzbek                 | `uz`    |
| Irish                 | `ga`    | Vietnamese            | `vi`    |
| Italian               | `it`    | Welsh                 | `cy`    |
| Japanese              | `ja`    |                       |         |
| Kannada               | `kn`    |                       |         |
| Kazakh                | `kk`    |                       |         |

## API Reference

### `configure(config: TranslationProviderConfig): void`

Configures the AWS Translate provider with credentials and settings.

**Throws**: `AIProviderError` if configuration is invalid

### `translate(request: TranslationRequest): Promise<TranslationResponse>`

Translates text from source language to target language.

**Parameters**:

- `text`: Text to translate (max 10,000 bytes)
- `sourceLanguage`: Source language code or `'auto'` for auto-detection
- `targetLanguage`: Target language code
- `formality?`: `'formal'` or `'informal'`
- `brevity?`: Enable brevity mode (boolean)
- `profanity?`: Enable profanity masking (boolean)
- `terminologyNames?`: Custom terminology resource names (string[])

**Returns**: `TranslationResponse` with translated text and metadata

**Throws**: `AIProviderError` for translation errors

### `detectLanguage(text: string): Promise<SupportedLanguage>`

Detects the language of the provided text.

**Returns**: Language code

**Throws**: `AIProviderError` if detection fails

### `getSupportedLanguagePairs(): Promise<LanguagePair[]>`

Gets all supported language pairs (5,550 pairs).

**Returns**: Array of language pairs

### `validateConfig(config: TranslationProviderConfig): boolean`

Validates provider configuration.

**Returns**: `true` if valid, `false` otherwise

### `healthCheck(): Promise<boolean>`

Checks if AWS Translate service is available.

**Returns**: `true` if available, `false` otherwise

## Error Handling

The provider throws `AIProviderError` with specific error codes:

```typescript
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
  }
}
```

Common error codes:

- `NOT_CONFIGURED`: Provider not configured
- `INVALID_REQUEST`: Invalid translation request
- `UNSUPPORTED_LANGUAGE_PAIR`: Language pair not supported
- `TEXT_SIZE_LIMIT_EXCEEDED`: Text exceeds 10,000 bytes
- `RATE_LIMIT_EXCEEDED`: Too many requests
- `DETECTION_FAILED`: Language detection failed
- `LOW_CONFIDENCE_DETECTION`: Low confidence in language detection
- `RESOURCE_NOT_FOUND`: Custom terminology not found
- `SERVICE_UNAVAILABLE`: AWS service temporarily unavailable
- `INTERNAL_SERVER_ERROR`: AWS internal server error

## Testing

Run tests:

```bash
pnpm test
```

Run tests with coverage:

```bash
pnpm test:coverage
```

**Note**: Integration tests require AWS credentials set in environment variables:

- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `AWS_REGION` (optional, defaults to `us-east-1`)

## Pricing

AWS Translate pricing (as of 2025):

- **Free Tier**: 2 million characters per month for 12 months
- **Standard Translation**: $15.00 per million characters
- **Custom Terminology**: No additional charge

For the most up-to-date pricing, visit: https://aws.amazon.com/translate/pricing/

## AWS Setup

1. **Create AWS Account**: https://aws.amazon.com/
2. **Create IAM User**: Create an IAM user with `TranslateFullAccess` policy
3. **Get Credentials**: Get Access Key ID and Secret Access Key
4. **Set Environment Variables**:
   ```bash
   export AWS_ACCESS_KEY_ID=your_access_key_id
   export AWS_SECRET_ACCESS_KEY=your_secret_access_key
   export AWS_REGION=us-east-1
   ```

## Resources

- [AWS Translate Documentation](https://docs.aws.amazon.com/translate/)
- [AWS Translate Supported Languages](https://docs.aws.amazon.com/translate/latest/dg/what-is-languages.html)
- [AWS Translate API Reference](https://docs.aws.amazon.com/translate/latest/APIReference/)
- [AWS Translate Pricing](https://aws.amazon.com/translate/pricing/)
- [Custom Terminology](https://docs.aws.amazon.com/translate/latest/dg/how-custom-terminology.html)

## License

MIT
