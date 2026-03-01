import { registry } from '@anyai/core';
import { HuggingFaceCapabilities } from './HuggingFaceCapabilities.js';

export { HuggingFaceCapabilities };

// AUTO-REKISTERÖINTI
if (!registry.has('llm', 'HuggingFace')) {
  const capabilities = new HuggingFaceCapabilities();
  registry.register('llm', capabilities);
}
