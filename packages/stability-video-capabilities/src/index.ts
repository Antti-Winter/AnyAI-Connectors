import { registry } from '@anyai/core';
import { StabilityVideoCapabilities } from './StabilityVideoCapabilities.js';

export { StabilityVideoCapabilities };

if (!registry.has('videogen', 'Stability AI Video')) {
  registry.register('videogen', new StabilityVideoCapabilities());
}
