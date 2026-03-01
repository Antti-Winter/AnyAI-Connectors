import { registry } from '@anyai/core';
import { StarCoderCapabilities } from './StarCoderCapabilities.js';

export { StarCoderCapabilities };

if (!registry.has('codegen', 'StarCoder')) {
  const capabilities = new StarCoderCapabilities();
  registry.register('codegen', capabilities);
}
