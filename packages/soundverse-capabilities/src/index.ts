/**
 * Soundverse AI Provider Capabilities
 * @packageDocumentation
 */

import { registry } from '@anyai/core';
import { SoundverseCapabilities } from './SoundverseCapabilities.js';

// Export SoundverseCapabilities
export { SoundverseCapabilities };

// AUTO-REGISTRATION: When this package is imported, register capabilities automatically
if (!registry.has('musicgen', 'Soundverse AI')) {
  const capabilities = new SoundverseCapabilities();
  registry.register('musicgen', capabilities);
}
