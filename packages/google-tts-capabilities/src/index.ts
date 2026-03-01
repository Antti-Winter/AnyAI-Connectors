/**
 * @file index.ts
 * @description Auto-registration and exports for @anyai/google-tts-capabilities
 */

import { registry } from '@anyai/core';
import { GoogleTTSCapabilities } from './GoogleTTSCapabilities.js';

export { GoogleTTSCapabilities };

// AUTO-REGISTRATION
// Register capabilities to global registry on module import
if (!registry.has('tts', 'Google Cloud Text-to-Speech')) {
  const capabilities = new GoogleTTSCapabilities();
  registry.register('tts', capabilities);
}
