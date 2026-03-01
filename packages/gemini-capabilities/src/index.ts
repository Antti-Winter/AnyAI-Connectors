import { registry } from '@anyai/core';
import { GeminiCapabilities } from './GeminiCapabilities.js';

export { GeminiCapabilities };

// AUTO-REKISTERÖINTI
if (!registry.has('llm', 'Google Gemini')) {
  const capabilities = new GeminiCapabilities();
  registry.register('llm', capabilities);
}
