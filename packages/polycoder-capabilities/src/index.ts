import { registry } from '@anyai/core';
import { PolyCoderCapabilities } from './PolyCoderCapabilities.js';

export { PolyCoderCapabilities };

// AUTO-REGISTRATION
if (!registry.has('codegen', 'PolyCoder')) {
  const capabilities = new PolyCoderCapabilities();
  registry.register('codegen', capabilities);
}
