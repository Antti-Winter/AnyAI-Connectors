/**
 * Suno AI Provider Capabilities
 * @packageDocumentation
 */

import { registry } from '@anyai/core';
import { SunoCapabilities } from './SunoCapabilities.js';

// Export SunoCapabilities
export { SunoCapabilities };

// AUTO-REGISTRATION: When this package is imported, register capabilities automatically
if (!registry.has('musicgen', 'Suno AI')) {
  const capabilities = new SunoCapabilities();
  registry.register('musicgen', capabilities);
}
