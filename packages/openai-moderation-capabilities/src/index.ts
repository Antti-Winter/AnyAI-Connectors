/**
 * OpenAI Moderation Provider Capabilities
 * @packageDocumentation
 */

import { registry } from '@anyai/core';
import { OpenAIModerationCapabilities } from './OpenAIModerationCapabilities.js';

// Export OpenAIModerationCapabilities
export { OpenAIModerationCapabilities };

// AUTO-REGISTRATION: When this package is imported, register capabilities automatically
if (!registry.has('moderation', 'OpenAI Moderation')) {
  const capabilities = new OpenAIModerationCapabilities();
  registry.register('moderation', capabilities);
}
