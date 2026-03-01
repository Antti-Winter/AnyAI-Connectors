import { registry } from '@anyai/core';
import { WizardCoderCapabilities } from './WizardCoderCapabilities.js';

export { WizardCoderCapabilities };

// AUTO-REGISTRATION
if (!registry.has('codegen', 'WizardCoder')) {
  const capabilities = new WizardCoderCapabilities();
  registry.register('codegen', capabilities);
}
