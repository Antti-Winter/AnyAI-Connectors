import { registry } from '@anyai/core';
import { MistralCapabilities } from './MistralCapabilities.js';

export { MistralCapabilities };

// AUTO-REKISTERÖINTI
if (!registry.has('llm', 'Mistral AI')) {
  const capabilities = new MistralCapabilities();
  registry.register('llm', capabilities);
}
