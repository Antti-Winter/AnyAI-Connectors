import { registry } from '@anyai/core';
import { GrokCapabilities } from './GrokCapabilities.js';

export { GrokCapabilities };

// AUTO-REKISTERÖINTI
if (!registry.has('llm', 'xAI Grok')) {
  const capabilities = new GrokCapabilities();
  registry.register('llm', capabilities);
}
