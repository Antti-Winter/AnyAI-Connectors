import { registry } from '@anyai/core';
import { PerplexityCapabilities } from './PerplexityCapabilities.js';

export { PerplexityCapabilities };

// AUTO-REKISTERÖINTI
if (!registry.has('llm', 'Perplexity')) {
  const capabilities = new PerplexityCapabilities();
  registry.register('llm', capabilities);
}
