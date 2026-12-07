import {
  setupApplicationTest,
  setupRenderingTest,
  setupTest,
} from 'ember-qunit';
import { makeServer } from 'dnd-treasure-generator/mirage/server';

export function setupMirage(hooks) {
  hooks.beforeEach(function () {
    this.server = makeServer({ environment: 'test' });
  });

  hooks.afterEach(function () {
    this.server?.shutdown();
    this.server = null;
    try {
      window.localStorage.removeItem('dnd-treasure-session');
      window.localStorage.removeItem('dnd-treasure-theme');
    } catch {
      // Ignore storage errors in restricted contexts
    }
  });
}

export { setupApplicationTest, setupRenderingTest, setupTest };
