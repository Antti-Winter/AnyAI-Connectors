/**
 * @anyai/elevenlabs-capabilities
 *
 * Capabilities metadata for ElevenLabs TTS provider
 *
 * @packageDocumentation
 */

import { registry } from '@anyai/core';
import { ElevenLabsCapabilities } from './ElevenLabsCapabilities.js';

export { ElevenLabsCapabilities };

// AUTO-REGISTRATION
// Register capabilities to global registry on module import
if (!registry.has('tts', 'ElevenLabs')) {
  const capabilities = new ElevenLabsCapabilities();
  registry.register('tts', capabilities);
}
