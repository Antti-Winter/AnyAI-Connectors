import { registry } from '@anyai/core';
import { PikaCapabilities } from './PikaCapabilities.js';

export { PikaCapabilities };

if (!registry.has('videogen', 'Pika Labs')) {
  const capabilities = new PikaCapabilities();
  registry.register('videogen', capabilities);
}
