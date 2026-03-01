# @anyai/amazon-nova-canvas

Amazon Nova Canvas provider for AnyAI framework - Enterprise-grade image generation with AWS Bedrock.

## Overview

Amazon Nova Canvas is AWS Bedrock's flagship image generation service, designed for e-commerce, advertising, and brand-consistent visual content. It offers high-quality 2Kx2K image generation with advanced features like virtual try-on, precise editing, and invisible watermarks.

## Installation

```bash
npm install @anyai/amazon-nova-canvas
# or
pnpm add @anyai/amazon-nova-canvas
# or
yarn add @anyai/amazon-nova-canvas
```

## Features

### Core Capabilities

- ✅ **Text-to-Image**: Generate images from detailed text prompts (up to 5000 characters)
- ✅ **Inpainting**: Edit specific areas inside masked regions
- ✅ **Outpainting**: Extend images beyond their original boundaries
- ✅ **Background Removal**: Automatically remove backgrounds with transparent pixels
- ✅ **Virtual Try-On**: Superimpose clothing and products onto images
- ✅ **Color-Guided Generation**: Use color palettes to guide image style
- ✅ **Image Variations**: Create variations and style effects from input images
- ✅ **Custom Dimensions**: Generate images from 320px to 4096px per side
- ✅ **Style Presets**: 8 pre-trained artistic styles for consistent aesthetics
- ✅ **Invisible Watermarks**: Built-in content authenticity and traceability
- ✅ **Brand Customization**: Fine-tune models for brand-consistent imagery

### Technical Specifications

- **Model ID**: `amazon.nova-canvas-v1:0`
- **Max Resolution**: 2048x2048 (4,194,304 pixels max)
- **Supported Regions**: us-east-1, eu-west-1, ap-northeast-1
- **Pricing**: $0.025 per image
- **Dimension Constraints**:
  - Min: 320px, Max: 4096px
  - Must be divisible by 16
  - Aspect ratio: 1:4 to 4:1

## Quick Start

### Basic Text-to-Image

```typescript
import { NovaCanvasProvider } from '@anyai/amazon-nova-canvas';

const provider = new NovaCanvasProvider();

// Configure with AWS credentials
provider.configure({
  region: 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

// Generate an image
const response = await provider.generateImage({
  prompt: 'A professional product photo of a smartwatch on a marble surface with soft lighting',
  width: 1024,
  height: 1024,
});

console.log(response.images[0].data); // Base64-encoded PNG
```

### Custom Dimensions

```typescript
const response = await provider.generateImage({
  prompt: 'A panoramic landscape of mountains at sunset',
  width: 1920, // Must be divisible by 16
  height: 1088, // Must be divisible by 16
});
```

### Reproducible Results with Seeds

```typescript
const response = await provider.generateImage({
  prompt: 'A futuristic cityscape at night',
  width: 1024,
  height: 1024,
  seed: 42, // Same seed = same image
});
```

### Inpainting (Selective Editing)

```typescript
// Edit specific areas of an existing image
const editResponse = await provider.editImage({
  image: Buffer.from(originalImageBase64, 'base64'),
  mask: Buffer.from(maskImageBase64, 'base64'), // Black = edit area, White = keep
  prompt: 'Replace the building with a modern glass skyscraper',
});
```

### Outpainting (Extend Images)

```typescript
// Extend an image beyond its original boundaries
const outpaintedResponse = await provider.outpaintImage({
  image: Buffer.from(originalImageBase64, 'base64'),
  mask: Buffer.from(maskImageBase64, 'base64'), // White = area to extend
  prompt: 'Extend with a beautiful garden and mountains in the background',
  outPaintingMode: 'PRECISE', // or 'DEFAULT'
  negativeText: 'buildings, urban elements',
});

// Or use natural language mask
const outpaintedResponse2 = await provider.outpaintImage({
  image: Buffer.from(originalImageBase64, 'base64'),
  maskPrompt: 'the sides and top of the image',
  prompt: 'Extend with sky and clouds',
});
```

### Background Removal

```typescript
// Remove background automatically (transparent output)
const transparentResponse = await provider.removeBackground({
  image: Buffer.from(productImageBase64, 'base64'),
});

console.log('Background removed!', transparentResponse.images[0].data);
```

### Virtual Try-On

```typescript
// Superimpose clothing onto a person
const tryOnResponse = await provider.virtualTryOn({
  sourceImage: Buffer.from(personImageBase64, 'base64'), // Photo of a person
  referenceImage: Buffer.from(garmentImageBase64, 'base64'), // Photo of clothing
});

console.log('Try-on result:', tryOnResponse.images[0].data);
```

### Color-Guided Generation

```typescript
// Generate images using specific color palettes
const colorGuidedResponse = await provider.generateWithColorGuidance({
  prompt: 'A sunset over the ocean',
  colors: ['#FF8080', '#FFB280', '#FFE680'], // Hex color values
  negativeText: 'buildings, people',
  width: 1024,
  height: 1024,
  seed: 42,
});

// With reference image
const colorGuidedResponse2 = await provider.generateWithColorGuidance({
  prompt: 'A vibrant landscape',
  colors: ['#00FF00', '#0088FF'],
  referenceImage: Buffer.from(referenceImageBase64, 'base64'),
});
```

### Image Variations

```typescript
// Create variations of existing images
const variationResponse = await provider.generateVariation({
  images: [Buffer.from(sourceImageBase64, 'base64')],
  similarityStrength: 0.7, // 0.2-1.0 (lower = more variation)
  prompt: 'Make it more vibrant and colorful',
  negativeText: 'dark, gloomy',
});

// Multiple source images for style blending
const multiImageVariation = await provider.generateVariation({
  images: [Buffer.from(image1Base64, 'base64'), Buffer.from(image2Base64, 'base64')],
  similarityStrength: 0.5,
});
```

## Advanced Usage

### Multiple Images

```typescript
const response = await provider.generateImage({
  prompt: 'Professional headshot of a business executive',
  width: 1024,
  height: 1024,
  count: 3, // Generate 3 variations
});

response.images.forEach((img, i) => {
  console.log(`Image ${i + 1}:`, img.data);
});
```

### Standard Sizes

```typescript
// Use predefined sizes instead of custom dimensions
const response = await provider.generateImage({
  prompt: 'A logo design for a tech startup',
  size: '1024x1024', // or '1024x1792', '1792x1024'
});
```

### Error Handling

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.generateImage({
    prompt: 'A beautiful landscape',
    width: 2048,
    height: 2048,
  });
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error(`Provider error: ${error.code}`);
    console.error(`Status: ${error.statusCode}`);
    console.error(`Message: ${error.message}`);
  }
}
```

## API Reference

### `NovaCanvasProvider`

#### Constructor

```typescript
new NovaCanvasProvider();
```

#### Methods

**`configure(config: NovaCanvasProviderConfig): void`**
Configure the provider with AWS credentials and region.

```typescript
provider.configure({
  region: 'us-east-1',
  credentials: {
    accessKeyId: 'YOUR_ACCESS_KEY',
    secretAccessKey: 'YOUR_SECRET_KEY',
    sessionToken: 'OPTIONAL_SESSION_TOKEN',
  },
  timeout: 120000, // Optional: Request timeout in ms
});
```

**`generateImage(request: ImageGenRequest): Promise<ImageGenResponse>`**
Generate one or more images from a text prompt.

Parameters:

- `prompt` (string, required): Text description of desired image (max 5000 chars)
- `width` (number, optional): Image width in pixels (320-4096, divisible by 16)
- `height` (number, optional): Image height in pixels (320-4096, divisible by 16)
- `size` (ImageSize, optional): Predefined size ('1024x1024', '1024x1792', '1792x1024')
- `count` (number, optional): Number of images to generate (default: 1)
- `seed` (number, optional): Random seed for reproducibility (0-858,993,459)

**`editImage(request: ImageEditRequest): Promise<ImageEditResponse>`**
Perform inpainting on an existing image.

Parameters:

- `image` (Buffer | string, required): Source image (Buffer or base64)
- `mask` (Buffer | string, required): Mask image (black = edit, white = keep)
- `prompt` (string, required): Description of desired changes
- `count` (number, optional): Number of variations (default: 1)

**`outpaintImage(request: OutpaintingRequest): Promise<ImageEditResponse>`**
Extend an image beyond its original boundaries.

Parameters:

- `image` (Buffer | string, required): Source image
- `prompt` (string, required): Description of what to generate in the extended area
- `mask` (Buffer | string, optional): Mask image (white = extend this area)
- `maskPrompt` (string, optional): Natural language mask description
- `outPaintingMode` ('DEFAULT' | 'PRECISE', optional): Soft or sharp mask edges
- `negativeText` (string, optional): What to avoid
- `count` (number, optional): Number of images to generate

**`removeBackground(request: BackgroundRemovalRequest): Promise<ImageEditResponse>`**
Automatically remove background from an image.

Parameters:

- `image` (Buffer | string, required): Source image
- `count` (number, optional): Number of images to generate
- `size` (ImageSize, optional): Output size

**`virtualTryOn(request: VirtualTryOnRequest): Promise<ImageEditResponse>`**
Superimpose objects from reference image onto source image (e.g., clothing try-on).

Parameters:

- `sourceImage` (Buffer | string, required): Person/object to apply reference to
- `referenceImage` (Buffer | string, required): Garment/object to superimpose
- `count` (number, optional): Number of images to generate
- `size` (ImageSize, optional): Output size

**`generateWithColorGuidance(request: ColorGuidedGenerationRequest): Promise<ImageGenResponse>`**
Generate images using a specific color palette.

Parameters:

- `prompt` (string, required): Text description
- `colors` (string[], required): Array of hex color values (e.g., ["#FF8080", "#FFB280"])
- `referenceImage` (Buffer | string, optional): Reference image for composition
- `negativeText` (string, optional): What to avoid
- `width` (number, optional): Image width
- `height` (number, optional): Image height
- `count` (number, optional): Number of images to generate
- `seed` (number, optional): Random seed

**`generateVariation(request: ImageVariationRequest): Promise<ImageGenResponse>`**
Create variations of existing images with optional style guidance.

Parameters:

- `images` (Array<Buffer | string>, required): Source images to create variations from
- `similarityStrength` (number, required): 0.2-1.0 (lower = more variation)
- `prompt` (string, optional): Text guidance for the variation
- `negativeText` (string, optional): What to avoid
- `count` (number, optional): Number of images to generate
- `size` (ImageSize, optional): Output size

**`validateConfig(config: ImageGenProviderConfig): boolean`**
Validate provider configuration.

**`healthCheck(): Promise<boolean>`**
Check if provider is properly configured and ready.

## Configuration Options

### NovaCanvasProviderConfig

```typescript
interface NovaCanvasProviderConfig {
  region: string; // AWS region (required)
  credentials: AWSCredentials; // AWS credentials (required)
  timeout?: number; // Request timeout in ms (optional)
  defaultSize?: ImageSize; // Default image size (optional)
  defaultQuality?: 'standard' | 'hd'; // Default quality (optional)
  defaultFormat?: ImageFormat; // Default format (optional)
}

interface AWSCredentials {
  accessKeyId: string; // AWS access key ID
  secretAccessKey: string; // AWS secret access key
  sessionToken?: string; // Optional session token
}
```

## Dimension Constraints

Amazon Nova Canvas has specific requirements for image dimensions:

- **Minimum dimension**: 320 pixels
- **Maximum dimension**: 4096 pixels
- **Divisibility**: Both width and height must be divisible by 16
- **Total pixels**: Width × Height must be less than 4,194,304 (e.g., 2048×2048 is too large, use 2032×2032)
- **Aspect ratio**: Between 1:4 and 4:1

### Valid Dimension Examples

```typescript
// ✅ Valid
{ width: 1024, height: 1024 }   // Square
{ width: 1920, height: 1088 }   // Widescreen (16:9 adjusted)
{ width: 768, height: 1024 }    // Portrait
{ width: 1600, height: 400 }    // Wide banner

// ❌ Invalid
{ width: 1000, height: 750 }    // Not divisible by 16
{ width: 200, height: 200 }     // Below minimum
{ width: 5000, height: 5000 }   // Above maximum
{ width: 2048, height: 2048 }   // Total pixels = 4,194,304 (must be <)
```

## Use Cases

### E-Commerce

- Product photography and visualization
- Virtual try-on for clothing and accessories
- Background replacement for product images
- Lifestyle scene generation

### Advertising & Marketing

- Brand-consistent marketing materials
- Social media content generation
- Ad creative variations
- Campaign visual assets

### Content Creation

- Editorial illustrations
- Concept art and design exploration
- Visual storytelling elements
- Custom graphics and artwork

### Professional Services

- Architectural visualizations
- Interior design mockups
- Fashion design concepts
- Corporate branding materials

## Pricing

- **Standard Quality**: $0.025 per image
- **All Features Included**: No additional cost for inpainting, outpainting, virtual try-on, or other features
- **No Hidden Fees**: Same price regardless of complexity or resolution (within limits)

See [AWS Bedrock Pricing](https://aws.amazon.com/bedrock/pricing/) for current rates.

## Best Practices

### 1. Prompt Engineering

```typescript
// ❌ Vague
prompt: 'a car';

// ✅ Descriptive
prompt: 'A red Tesla Model S parked on a coastal highway at sunset, professional photography, 4K quality, cinematic lighting';
```

### 2. Dimension Planning

```typescript
// Choose dimensions that match your use case
const productPhoto = { width: 1024, height: 1024 }; // Square for web
const banner = { width: 1920, height: 1088 }; // Widescreen
const portrait = { width: 768, height: 1024 }; // Portrait orientation
```

### 3. Seed Management

```typescript
// Save seeds for reproducible results
const response = await provider.generateImage({
  prompt: 'Company logo concept',
  seed: Math.floor(Math.random() * 858993459),
});
console.log('Save this seed for variations:', response.images[0].seed);
```

### 4. Error Handling

```typescript
// Always handle dimension validation errors
if (width % 16 !== 0 || height % 16 !== 0) {
  throw new Error('Dimensions must be divisible by 16');
}

if (width * height >= 4194304) {
  throw new Error('Total pixels exceed maximum (< 4,194,304)');
}
```

## Limitations

- **Synchronous Only**: Results are returned immediately (no job polling required)
- **Single Model**: Only amazon.nova-canvas-v1:0 is available
- **Region Restrictions**: Available in us-east-1, eu-west-1, ap-northeast-1
- **Prompt Length**: Maximum 5000 characters
- **Content Policy**: Subject to AWS content policy and usage guidelines

## TypeScript Support

This package is written in TypeScript and includes complete type definitions:

```typescript
import type {
  NovaCanvasProvider,
  NovaCanvasProviderConfig,
  AWSCredentials,
} from '@anyai/amazon-nova-canvas';

import type {
  ImageGenRequest,
  ImageGenResponse,
  ImageEditRequest,
  ImageEditResponse,
} from '@anyai/core';
```

## Contributing

This package is part of the AnyAI monorepo. See the [main repository](https://github.com/anyai/anyai) for contribution guidelines.

## License

MIT

## Related Packages

- `@anyai/core` - Core types and interfaces
- `@anyai/amazon-nova-canvas-capabilities` - Capabilities metadata
- `@anyai/aws-bedrock` - AWS Bedrock LLM provider
- `@anyai/dall-e` - DALL-E image generation
- `@anyai/stability-ai` - Stability AI image generation

## Support

- [AWS Bedrock Documentation](https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html)
- [Amazon Nova Canvas User Guide](https://docs.aws.amazon.com/nova/latest/userguide/image-gen-access.html)
- [GitHub Issues](https://github.com/anyai/anyai/issues)

## Changelog

### 1.0.0 (2025-01-23)

- Initial release
- Text-to-image generation
- Inpainting support
- AWS Bedrock integration
- Complete TypeScript support
- 85%+ test coverage
