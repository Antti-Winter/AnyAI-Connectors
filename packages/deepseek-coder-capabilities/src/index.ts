import { registry } from '@anyai/core';
import { DeepSeekCoderCapabilities } from './DeepSeekCoderCapabilities.js';

export { DeepSeekCoderCapabilities };

// AUTO-REGISTRATION: Register capabilities when package is imported
if (!registry.has('codegen', 'DeepSeek Coder')) {
  const capabilities = new DeepSeekCoderCapabilities();
  registry.register('codegen', capabilities);
}
