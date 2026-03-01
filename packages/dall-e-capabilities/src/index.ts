import { registry } from '@anyai/core';
import { DallECapabilities } from './DallECapabilities.js';

export { DallECapabilities };

// AUTO-REGISTER
if (!registry.has('imagegen', 'DALL-E')) {
  const capabilities = new DallECapabilities();
  registry.register('imagegen', capabilities);
}
