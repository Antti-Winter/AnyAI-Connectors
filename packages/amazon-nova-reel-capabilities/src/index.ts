import { registry } from '@anyai/core';
import { AmazonNovaReelCapabilities } from './AmazonNovaReelCapabilities.js';
export { AmazonNovaReelCapabilities };
if (!registry.has('videogen', 'Amazon Nova Reel'))
  registry.register('videogen', new AmazonNovaReelCapabilities());
