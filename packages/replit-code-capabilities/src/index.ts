import { registry } from '@anyai/core';
import { ReplitCodeCapabilities } from './ReplitCodeCapabilities.js';

export { ReplitCodeCapabilities };

// AUTO-REGISTRATION
if (!registry.has('codegen', 'ReplitCode')) {
  const capabilities = new ReplitCodeCapabilities();
  registry.register('codegen', capabilities);
}
