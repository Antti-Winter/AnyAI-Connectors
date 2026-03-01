/**
 * @anyai/runway-capabilities
 *
 * Capabilities metadata for Runway ML video generation provider
 *
 * @packageDocumentation
 */

import { registry } from '@anyai/core';
import { RunwayCapabilities } from './RunwayCapabilities.js';

export { RunwayCapabilities };

// AUTO-REGISTRATION
// Register capabilities to global registry on module import
if (!registry.has('videogen', 'Runway ML')) {
  const capabilities = new RunwayCapabilities();
  registry.register('videogen', capabilities);
}
