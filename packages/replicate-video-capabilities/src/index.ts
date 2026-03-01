import { registry } from '@anyai/core';
import { ReplicateVideoCapabilities } from './ReplicateVideoCapabilities.js';
export { ReplicateVideoCapabilities };
if (!registry.has('videogen', 'Replicate Video'))
  registry.register('videogen', new ReplicateVideoCapabilities());
