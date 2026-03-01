/**
 * @anyai/play-ht-capabilities
 *
 * Capabilities metadata for Play.ht TTS provider
 *
 * @packageDocumentation
 */

import { registry } from '@anyai/core';
import { PlayHTCapabilities } from './PlayHTCapabilities.js';

export { PlayHTCapabilities };

// AUTO-REGISTRATION
// Register capabilities to global registry on module import
if (!registry.has('tts', 'Play.ht')) {
  const capabilities = new PlayHTCapabilities();
  registry.register('tts', capabilities);
}
