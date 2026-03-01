import { registry } from '@anyai/core';
import { OllamaCapabilities } from './OllamaCapabilities.js';

export { OllamaCapabilities };

// AUTO-REKISTERÖINTI: Kun tämä paketti importataan, rekisteröi capabilities automaattisesti
if (!registry.has('llm', 'Ollama')) {
  const capabilities = new OllamaCapabilities();
  registry.register('llm', capabilities);
}
