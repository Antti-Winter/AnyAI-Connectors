import { registry } from '@anyai/core';
import { CodeLlamaCapabilities } from './CodeLlamaCapabilities.js';

export { CodeLlamaCapabilities };

// AUTO-REGISTRATION
if (!registry.has('codegen', 'Code Llama')) {
  const capabilities = new CodeLlamaCapabilities();
  registry.register('codegen', capabilities);
}
