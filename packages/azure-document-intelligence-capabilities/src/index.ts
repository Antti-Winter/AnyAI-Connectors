/**
 * Azure Document Intelligence Capabilities
 * @packageDocumentation
 */

import { registry } from '@anyai/core';
import { AzureDocumentIntelligenceCapabilities } from './AzureDocumentIntelligenceCapabilities.js';

export { AzureDocumentIntelligenceCapabilities };

// AUTO-REGISTRATION
if (!registry.has('documentintelligence', 'Azure Document Intelligence')) {
  const capabilities = new AzureDocumentIntelligenceCapabilities();
  registry.register('documentintelligence', capabilities);
}
