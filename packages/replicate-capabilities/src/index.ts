import { registry } from '@anyai/core';
import { ReplicateCapabilities } from './ReplicateCapabilities.js';

export { ReplicateCapabilities };

// AUTO-REKISTERÖINTI
if (!registry.has('llm', 'Replicate')) {
  const capabilities = new ReplicateCapabilities();
  registry.register('llm', capabilities);
}
