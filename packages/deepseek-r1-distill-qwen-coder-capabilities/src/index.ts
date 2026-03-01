import { registry } from '@anyai/core';
import { DeepSeekR1DistillQwenCoderCapabilities } from './DeepSeekR1DistillQwenCoderCapabilities.js';

export { DeepSeekR1DistillQwenCoderCapabilities };

if (!registry.has('codegen', 'DeepSeekR1DistillQwenCoder')) {
  const capabilities = new DeepSeekR1DistillQwenCoderCapabilities();
  registry.register('codegen', capabilities);
}
