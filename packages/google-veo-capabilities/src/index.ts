import { registry } from '@anyai/core';
import { GoogleVeoCapabilities } from './GoogleVeoCapabilities.js';
export { GoogleVeoCapabilities };
if (!registry.has('videogen', 'Google Veo'))
  registry.register('videogen', new GoogleVeoCapabilities());
