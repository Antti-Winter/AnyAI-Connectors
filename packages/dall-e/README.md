# @anyai/dall-e

OpenAI DALL-E and GPT-Image-1 provider for the AnyAI platform. Generate high-quality images from text prompts with advanced features including HD quality, text rendering, and inpainting capabilities.

## Features

- ✅ **DALL-E 3**: State-of-the-art image generation with HD quality
- ✅ **GPT-Image-1**: Advanced text rendering and inpainting capabilities
- ✅ **Multiple Sizes**: 1024x1024, 1024x1792 (portrait), 1792x1024 (landscape)
- ✅ **Quality Options**: Standard and HD quality
- ✅ **Style Control**: Vivid or natural image styles (DALL-E 3)
- ✅ **Image Editing**: Inpainting with mask support (GPT-Image-1)
- ✅ **Text in Images**: Accurate text rendering in generated images (GPT-Image-1)

## Installation

```bash
pnpm add @anyai/dall-e @anyai/core
```

## Basic Usage

```typescript
import { DallEProvider } from '@anyai/dall-e';

// Initialize provider
const provider = new DallEProvider();

// Configure with OpenAI API key
provider.configure({
  apiKey: process.env.OPENAI_API_KEY,
  model: 'dall-e-3', // or 'gpt-image-1'
  defaultSize: '1024x1024',
  defaultQuality: 'standard', // or 'hd'
});

// Generate an image
const response = await provider.generateImage({
  prompt: 'A serene mountain landscape at sunset, oil painting style',
  size: '1792x1024',
  quality: 'hd',
  style: 'vivid',
});

console.log('Generated image URL:', response.images[0].url);
```

## Available Models

### DALL-E 3 (Default)

```typescript
provider.configure({
  model: 'dall-e-3', // Default
});
```

- **Best for**: High-quality artistic images, creative content
- **Sizes**: 1024x1024, 1024x1792, 1792x1024
- **Quality**: Standard or HD
- **Styles**: Vivid (hyper-real), Natural (realistic)
- **Limitations**: 1 image per request

### GPT-Image-1

```typescript
provider.configure({
  model: 'gpt-image-1',
});
```

- **Best for**: Text rendering in images, inpainting, image editing
- **Features**: Accurate text rendering, mask-based editing
- **Sizes**: 256x256, 512x512, 1024x1024
- **Use Cases**: Signs, posters, UI mockups, photo editing

## Image Generation

### Basic Generation

```typescript
const response = await provider.generateImage({
  prompt: 'A futuristic city with flying cars at night',
});

// Response includes:
console.log(response.images[0].url); // Image URL
console.log(response.images[0].revisedPrompt); // OpenAI's safety-improved prompt
```

### High-Quality Generation

```typescript
const response = await provider.generateImage({
  prompt: 'Professional headshot photo of a business executive',
  quality: 'hd', // Higher quality, more detailed
  size: '1024x1024',
  style: 'natural', // More realistic
});
```

### Landscape/Portrait Formats

```typescript
// Landscape (wide)
const landscape = await provider.generateImage({
  prompt: 'Panoramic view of a beach',
  size: '1792x1024',
});

// Portrait (tall)
const portrait = await provider.generateImage({
  prompt: 'Full-body portrait of a warrior',
  size: '1024x1792',
});
```

### Style Control (DALL-E 3 only)

```typescript
// Vivid style: Hyper-real and dramatic
const vivid = await provider.generateImage({
  prompt: 'A dragon breathing fire',
  style: 'vivid',
});

// Natural style: More realistic and subtle
const natural = await provider.generateImage({
  prompt: 'A portrait photograph',
  style: 'natural',
});
```

## Text Rendering (GPT-Image-1)

GPT-Image-1 excels at rendering text within images:

```typescript
provider.configure({
  model: 'gpt-image-1',
});

const response = await provider.generateImage({
  prompt: 'A neon sign that says "OPEN 24/7" in bright blue letters',
});

// The generated image will have accurate, readable text
```

## Image Editing / Inpainting (GPT-Image-1)

Edit existing images with mask-based inpainting:

```typescript
provider.configure({
  model: 'gpt-image-1',
});

// Edit an image
const response = await provider.editImage({
  image: originalImageBuffer, // Buffer or File
  mask: maskBuffer, // White = areas to replace, Black = keep
  prompt: 'Replace the background with a beach sunset',
  size: '1024x1024',
});

console.log('Edited image URL:', response.images[0].url);
```

### Inpainting without Mask

If no mask is provided, the entire image is edited:

```typescript
const response = await provider.editImage({
  image: originalImageBuffer,
  prompt: 'Make it look like a watercolor painting',
});
```

## Configuration Options

```typescript
provider.configure({
  apiKey: 'your-openai-api-key',
  model: 'dall-e-3', // 'dall-e-3' or 'gpt-image-1'
  defaultSize: '1024x1024', // Default image size
  defaultQuality: 'standard', // 'standard' or 'hd'
  baseURL: 'https://api.openai.com/v1', // Optional: Custom endpoint
  timeout: 120000, // Request timeout (ms), default 120s
});
```

## API Reference

### `generateImage(request: ImageGenRequest): Promise<ImageGenResponse>`

Generate image(s) from a text prompt.

**Parameters:**

- `prompt`: Text description of the image
- `size`: (Optional) '1024x1024', '1024x1792', or '1792x1024'
- `quality`: (Optional) 'standard' or 'hd'
- `style`: (Optional) 'vivid' or 'natural' (DALL-E 3 only)

**Returns:**

- `images`: Array of generated images
  - `url`: URL to the generated image (valid for 1 hour)
  - `revisedPrompt`: OpenAI's safety-improved version of your prompt

### `editImage(request: ImageEditRequest): Promise<ImageEditResponse>`

Edit/inpaint an image using GPT-Image-1.

**Parameters:**

- `image`: Original image (Buffer or File)
- `prompt`: Description of the desired edits
- `mask`: (Optional) Mask image (white = replace, black = keep)
- `size`: (Optional) Output size (256x256, 512x512, or 1024x1024)
- `count`: (Optional) Number of variations (default: 1)

**Returns:**

- `images`: Array of edited images
  - `url`: URL to the edited image

### `healthCheck(): Promise<boolean>`

Check if the provider is configured and accessible.

**Returns:**

- `true` if healthy, `false` otherwise

## Error Handling

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.generateImage({
    prompt: 'A beautiful sunset',
  });
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Error code:', error.code);
    console.error('Error message:', error.message);
    console.error('Provider:', error.provider); // 'DALL-E'
    console.error('Status:', error.statusCode);
  }
}
```

## Common Error Codes

- `INVALID_CONFIG`: Invalid API key or configuration
- `NOT_CONFIGURED`: Provider not configured (call `configure()` first)
- `INVALID_REQUEST`: Invalid request parameters
- `CONTENT_POLICY_VIOLATION`: Prompt violates OpenAI's content policy
- `RATE_LIMIT_EXCEEDED`: Too many requests
- `QUOTA_EXCEEDED`: Monthly quota exceeded
- `NOT_SUPPORTED`: Feature not supported by current model

## Pricing

DALL-E 3 Pricing (as of January 2025):

- **Standard Quality**: $0.040 per image (1024×1024)
- **Standard Quality**: $0.080 per image (1024×1792 or 1792×1024)
- **HD Quality**: $0.080 per image (1024×1024)
- **HD Quality**: $0.120 per image (1024×1792 or 1792×1024)

GPT-Image-1 Pricing:

- Competitive pricing for text rendering and editing features

Visit https://openai.com/pricing for current pricing details.

## Getting an API Key

1. Visit https://platform.openai.com
2. Sign up or log in
3. Navigate to API keys section
4. Create a new API key
5. Use the API key in your configuration

## Content Policy

OpenAI has content policy restrictions:

- No violent, hateful, or adult content
- No copyrighted characters/brands without permission
- No public figures without proper context
- Prompts may be automatically revised for safety

The API returns a `revisedPrompt` showing how OpenAI modified your prompt.

## Comparison with Other Image Providers

| Feature        | DALL-E 3          | Stable Diffusion XL | Midjourney | FLUX Pro    |
| -------------- | ----------------- | ------------------- | ---------- | ----------- |
| Quality        | Excellent         | Excellent           | Excellent  | Excellent   |
| Text Rendering | ✅ GPT-Image-1    | ❌ Limited          | ❌ Limited | ✅ Good     |
| Inpainting     | ✅ GPT-Image-1    | ✅ Yes              | ✅ Yes     | ✅ Yes      |
| Styles         | 2 (vivid/natural) | Many                | Many       | Many        |
| Max Size       | 1792x1024         | 1024x1024           | Variable   | Variable    |
| Content Filter | ✅ Strict         | ⚠️ Moderate         | ✅ Strict  | ⚠️ Moderate |
| Price (1024px) | $0.04-0.08        | $0.02-0.04          | $0.04-0.08 | $0.05-0.10  |

DALL-E is recommended for:

- Professional/commercial use (strict content policy)
- Text in images (GPT-Image-1)
- Quick, high-quality results
- Consistent, predictable output
- Integration with OpenAI ecosystem

## Use Cases

### Marketing Materials

```typescript
const response = await provider.generateImage({
  prompt: 'Professional product photo of a smartwatch on a marble surface, studio lighting',
  quality: 'hd',
  size: '1792x1024',
  style: 'natural',
});
```

### Social Media Content

```typescript
const response = await provider.generateImage({
  prompt: 'Eye-catching Instagram post: Summer sale announcement with bright colors',
  size: '1024x1024',
  style: 'vivid',
});
```

### UI Mockups with Text (GPT-Image-1)

```typescript
provider.configure({ model: 'gpt-image-1' });

const response = await provider.generateImage({
  prompt: 'Mobile app login screen with "Welcome Back" heading and blue gradient background',
});
```

### Photo Editing

```typescript
provider.configure({ model: 'gpt-image-1' });

const response = await provider.editImage({
  image: portraitPhoto,
  mask: backgroundMask,
  prompt: 'Professional office background with bookshelf',
});
```

## Best Practices

1. **Detailed Prompts**: More detailed prompts yield better results
2. **Quality vs. Cost**: Use HD only when necessary (2x cost)
3. **Size Selection**: Choose size based on use case (landscape/portrait/square)
4. **Style Matching**: Use 'natural' for realistic photos, 'vivid' for creative art
5. **Text Rendering**: Use GPT-Image-1 when text accuracy is critical
6. **Content Policy**: Review OpenAI's content policy before generating
7. **Revised Prompts**: Check `revisedPrompt` to understand safety modifications
8. **Caching**: Download and cache images as URLs expire after 1 hour

## Tips for Better Results

- Be specific about style, lighting, composition, and mood
- Specify camera angles (aerial, close-up, wide shot)
- Include artistic references (oil painting, photograph, digital art)
- Describe colors, textures, and atmospheric effects
- For text, put exact text in quotes in your prompt
- Iterate on prompts based on results

## License

MIT

## Links

- [OpenAI Platform](https://platform.openai.com)
- [DALL-E Documentation](https://platform.openai.com/docs/guides/images)
- [Pricing](https://openai.com/pricing)
- [Content Policy](https://openai.com/policies/usage-policies)
- [API Reference](https://platform.openai.com/docs/api-reference/images)
