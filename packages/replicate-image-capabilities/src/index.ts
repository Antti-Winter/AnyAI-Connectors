import { registry } from '@anyai/core';
import { ReplicateImageCapabilities } from './ReplicateImageCapabilities.js';

export { ReplicateImageCapabilities };

// AUTO-REGISTER
if (!registry.has('imagegen', 'Replicate Image')) {
  const capabilities = new ReplicateImageCapabilities();
  registry.register('imagegen', capabilities);
}
