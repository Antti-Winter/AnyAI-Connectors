import { registry } from '@anyai/core';
import { DeepSeekCapabilities } from './DeepSeekCapabilities.js';

export { DeepSeekCapabilities };

// AUTO-REKISTERÖINTI
if (!registry.has('llm', 'DeepSeek')) {
  const capabilities = new DeepSeekCapabilities();
  registry.register('llm', capabilities);
}
