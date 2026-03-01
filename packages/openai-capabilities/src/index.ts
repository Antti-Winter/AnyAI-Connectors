import { registry } from '@anyai/core';
import { OpenAICapabilities } from './OpenAICapabilities.js';

export { OpenAICapabilities };

// AUTO-REKISTERÖINTI
if (!registry.has('llm', 'OpenAI')) {
  const capabilities = new OpenAICapabilities();
  registry.register('llm', capabilities);
}
