import { defineConfig } from 'vite';
import { extensions, classicEmberSupport, ember } from '@embroider/vite';
import { babel } from '@rollup/plugin-babel';

export default defineConfig({
  clearScreen: false,
  server: {
    port: 4200,
    headers: {
      'Cache-Control': 'no-store',
    },
    watch: {
      ignored: ['!**/node_modules/@creodahn/**'],
    },
  },
  optimizeDeps: {
    exclude: ['@creodahn/core-ui-tokens'],
  },
  resolve: {
    dedupe: [
      'ember-source',
      '@glimmer/component',
      'ember-modifier',
      'ember-element-helper',
    ],
  },
  plugins: [
    classicEmberSupport(),
    ember(),
    babel({
      babelHelpers: 'runtime',
      extensions,
    }),
  ],
});
