import { registry } from '@anyai/core';
import { OpenAITTSCapabilities } from './OpenAITTSCapabilities.js';

export { OpenAITTSCapabilities };

// AUTO-REKISTERÖINTI
if (!registry.has('tts', 'OpenAI TTS')) {
  const capabilities = new OpenAITTSCapabilities();
  registry.register('tts', capabilities);
}
