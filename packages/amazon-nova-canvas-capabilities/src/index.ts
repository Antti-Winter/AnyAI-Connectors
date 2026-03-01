import { registry } from '@anyai/core';
import { AmazonNovaCanvasCapabilities } from './AmazonNovaCanvasCapabilities.js';

export { AmazonNovaCanvasCapabilities };

// AUTO-REGISTER
if (!registry.has('imagegen', 'Amazon Nova Canvas')) {
  const capabilities = new AmazonNovaCanvasCapabilities();
  registry.register('imagegen', capabilities);
}
