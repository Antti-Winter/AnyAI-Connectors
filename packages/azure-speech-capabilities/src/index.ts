/**
 * @anyai/azure-speech-capabilities
 *
 * Capabilities metadata for Azure Speech Services (TTS + STT) provider
 *
 * @packageDocumentation
 */

import { registry } from '@anyai/core';
import { AzureSpeechCapabilities } from './AzureSpeechCapabilities.js';

export { AzureSpeechCapabilities };

// AUTO-REGISTRATION
// Register capabilities to global registry on module import
if (!registry.has('tts', 'Azure Speech Services')) {
  const capabilities = new AzureSpeechCapabilities();
  registry.register('tts', capabilities);
}
