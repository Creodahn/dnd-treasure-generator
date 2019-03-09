import { module, test } from 'qunit';
import { click, currentRouteName, select, visit } from '@ember/test-helpers';
import {
  setupApplicationTest,
  setupMirage,
} from 'dnd-treasure-generator/tests/helpers';

module('Acceptance | NPC Generator', function (hooks) {
  setupApplicationTest(hooks);
  setupMirage(hooks);

  test('navigates to NPC Generator, lists seeded races, and displays selected race details', async function (assert) {
    await visit('/');
    await click('[data-test-app-nav-link="npc-generator"]');
    assert.strictEqual(currentRouteName(), 'main.npc-generator');
    assert.dom('[data-test-npc-generator-page]').exists();
    assert.dom('[data-test-race-empty]').exists();
    assert.dom('[data-test-race-select] option').exists({ count: 10 });

    const elfOption = Array.from(
      document.querySelectorAll('[data-test-race-select] option')
    ).find((opt) => opt.textContent.trim() === 'Elf');
    assert.ok(elfOption, 'Elf option is rendered with capitalized label');

    await select('[data-test-race-select]', elfOption.value);
    assert.dom('[data-test-race-empty]').doesNotExist();
    assert.dom('[data-test-race-details]').containsText('Elf');
    assert.dom('[data-test-race-bonuses]').containsText('DEX +2');
    assert.dom('[data-test-race-traits]').containsText('Fey Ancestry');
    assert.dom('[data-test-race-names]').exists();
  });
});
