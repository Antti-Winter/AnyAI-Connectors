import { registry } from '@anyai/core';
import { ClaudeCapabilities } from './ClaudeCapabilities.js';

export { ClaudeCapabilities };

// AUTO-REKISTERÖINTI
if (!registry.has('llm', 'Anthropic Claude')) {
  const capabilities = new ClaudeCapabilities();
  registry.register('llm', capabilities);
}
