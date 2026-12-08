import loadConfigFromMeta from '@embroider/config-meta-loader';
import { assert } from '@ember/debug';

const config = loadConfigFromMeta('dnd-treasure-generator');

assert(
  'config is not an object',
  typeof config === 'object' && config !== null
);

export default config;
