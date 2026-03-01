import { registry } from '@anyai/core';
import { StableCodeCapabilities } from './StableCodeCapabilities.js';

export { StableCodeCapabilities };

if (!registry.has('codegen', 'StableCode')) {
  const capabilities = new StableCodeCapabilities();
  registry.register('codegen', capabilities);
}
