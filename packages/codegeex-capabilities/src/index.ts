import { registry } from '@anyai/core';
import { CodeGeeXCapabilities } from './CodeGeeXCapabilities.js';

export { CodeGeeXCapabilities };

// AUTO-REGISTRATION
if (!registry.has('codegen', 'CodeGeeX')) {
  const capabilities = new CodeGeeXCapabilities();
  registry.register('codegen', capabilities);
}
