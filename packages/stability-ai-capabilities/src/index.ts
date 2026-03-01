import { registry } from '@anyai/core';
import { StabilityAICapabilities } from './StabilityAICapabilities.js';

export { StabilityAICapabilities };

// AUTO-REKISTERÖINTI
if (!registry.has('imagegen', 'Stability AI')) {
  const capabilities = new StabilityAICapabilities();
  registry.register('imagegen', capabilities);
}
