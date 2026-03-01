/**
 * Udio AI Provider Capabilities
 * @packageDocumentation
 */

import { registry } from '@anyai/core';
import { UdioCapabilities } from './UdioCapabilities.js';

// Export UdioCapabilities
export { UdioCapabilities };

// AUTO-REGISTRATION: When this package is imported, register capabilities automatically
if (!registry.has('musicgen', 'Udio AI')) {
  const capabilities = new UdioCapabilities();
  registry.register('musicgen', capabilities);
}
