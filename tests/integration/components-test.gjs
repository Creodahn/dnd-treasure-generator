import { module, test } from 'qunit';
import { click, fillIn, render } from '@ember/test-helpers';
import { setupRenderingTest, setupMirage } from 'dnd-treasure-generator/tests/helpers';
import CrInput from 'dnd-treasure-generator/components/cr-input';

module('Integration | Components', function (hooks) {
  setupRenderingTest(hooks);
  setupMirage(hooks);

  test('CrInput validates empty submit, submits entered CR, and supports tier presets', async function (assert) {
    const selected = [];
    const onSelect = (val) => selected.push(val);

    await render(<template>
      <CrInput @selectCR={{onSelect}} />
    </template>);

    await click('[data-test-cr-trigger]');
    assert.dom('[data-ui="field-error"]').hasText('Enter a Challenge Rating (0–30)');
    assert.strictEqual(selected.length, 0);

    await fillIn('[data-test-cr-field]', '9');
    await click('[data-test-cr-trigger]');
    assert.deepEqual(selected, ['9']);

    await click('[data-test-cr-preset="18"]');
    assert.deepEqual(selected, ['9', '18']);
  });
});
