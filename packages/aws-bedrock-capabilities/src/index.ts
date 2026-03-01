import { registry } from '@anyai/core';
import { BedrockCapabilities } from './BedrockCapabilities.js';

// Export BedrockCapabilities
export { BedrockCapabilities };

// AUTO-REGISTRATION: When this package is imported, register capabilities automatically
if (!registry.has('llm', 'AWS Bedrock')) {
  const capabilities = new BedrockCapabilities();
  registry.register('llm', capabilities);
}
