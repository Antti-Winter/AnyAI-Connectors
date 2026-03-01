import { registry } from '@anyai/core';
import { StableCodeInstructCapabilities } from './StableCodeInstructCapabilities.js';

export { StableCodeInstructCapabilities };

// AUTO-REGISTRATION
if (!registry.has('codegen', 'StableCodeInstruct')) {
  const capabilities = new StableCodeInstructCapabilities();
  registry.register('codegen', capabilities);
}
