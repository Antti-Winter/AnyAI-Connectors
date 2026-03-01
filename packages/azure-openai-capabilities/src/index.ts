import { registry } from '@anyai/core';
import { AzureOpenAICapabilities } from './AzureOpenAICapabilities.js';

// Export AzureOpenAICapabilities
export { AzureOpenAICapabilities };

// AUTO-REGISTRATION: When this package is imported, register capabilities automatically
if (!registry.has('llm', 'Azure OpenAI')) {
  const capabilities = new AzureOpenAICapabilities();
  registry.register('llm', capabilities);
}
