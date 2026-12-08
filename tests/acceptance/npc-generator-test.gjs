import { module, test } from 'qunit';
import {
  click,
  currentRouteName,
  select,
  visit,
} from '@ember/test-helpers';
import {
  setupApplicationTest,
  setupMirage,
} from 'dnd-treasure-generator/tests/helpers';

module('Acceptance | NPC Generator', function (hooks) {
  setupApplicationTest(hooks);
  setupMirage(hooks);

  test('browses races, rolls gender-specific names by race, and generates a customized NPC', async function (assert) {
    await visit('/');
    await click('[data-test-app-nav-link="npc-generator"]');
    assert.strictEqual(currentRouteName(), 'main.npc-generator');
    assert.dom('[data-test-npc-generator-page]').exists();
    assert.dom('[data-test-race-empty]').exists();
    assert.dom('[data-test-race-select] option').exists({ count: 10 });

    // Select Elf and inspect preview + Female names
    const elfOption = Array.from(
      document.querySelectorAll('[data-test-race-select] option')
    ).find((opt) => opt.textContent.trim() === 'Elf');
    assert.ok(elfOption, 'Elf option is rendered with capitalized label');

    await select('[data-test-race-select]', elfOption.value);
    assert.dom('[data-test-race-details]').containsText('Elf');
    assert.dom('[data-test-race-bonuses]').containsText('DEX +2');
    assert.dom('[data-test-race-traits]').containsText('Fey Ancestry');
    assert.dom('[data-test-race-names]').containsText('Althaea');

    // Switch gender to Male and verify sample names update to Male Elf pool
    await click('[data-test-gender-picker] [data-value="male"]');
    assert.dom('[data-test-race-names]').containsText('Adran');

    // Roll a randomized name based on Elf + Male
    await click('[data-test-roll-name]');
    const rolledName = document.querySelector('[data-test-npc-name-input]').value;
    assert.ok(rolledName.includes(' '), `rolled full name "${rolledName}" includes given + surname`);

    // Pick occupation & alignment, then generate NPC
    await select('[data-test-occupation-select]', 'herbalist');
    await select('[data-test-alignment-select]', 'Neutral Good');
    await click('[data-test-generate-npc]');

    assert.dom('[data-test-npc-sheet]').exists();
    assert.dom('[data-test-npc-sheet-name]').hasText(rolledName);
    assert.dom('[data-test-npc-sheet-tagline]').containsText('Male');
    assert.dom('[data-test-npc-sheet-tagline]').containsText('Elf');
    assert.dom('[data-test-npc-sheet-tagline]').containsText('Herbalist');
    assert.dom('[data-test-npc-sheet-tagline]').containsText('Neutral Good');
    assert.dom('[data-test-npc-abilities] [data-test-ability]').exists({ count: 6 });

    // Re-roll name directly from the character sheet
    await click('[data-test-reroll-name]');
    const nextName = document
      .querySelector('[data-test-npc-sheet-name]')
      .textContent.trim();
    assert.notStrictEqual(nextName, rolledName, 're-rolling name updates the NPC sheet');
  });

  test('Quick Create builds a fully randomized NPC in one click and supports saving to the session roster', async function (assert) {
    await visit('/npc-generator');
    assert.dom('[data-test-npc-sheet]').doesNotExist();

    await click('[data-test-npc-quick-create]');
    assert.dom('[data-test-npc-sheet]').exists();
    assert.dom('[data-test-npc-combat-stats]').exists();
    assert.dom('[data-test-npc-abilities] [data-test-ability]').exists({ count: 6 });
    assert.dom('[data-test-npc-appearance]').hasAnyText();
    assert.dom('[data-test-npc-ideal]').hasAnyText();
    assert.dom('[data-test-npc-bond]').hasAnyText();
    assert.dom('[data-test-npc-flaw]').hasAnyText();
    assert.dom('[data-test-npc-hook]').hasAnyText();

    const firstName = document
      .querySelector('[data-test-npc-sheet-name]')
      .textContent.trim();
    assert.ok(firstName.length > 0, 'Quick Create populates a randomized name');
    assert.dom('[data-test-npc-name-input]').hasValue(firstName);

    // Save to session roster
    await click('[data-test-save-npc]');
    assert.dom('[data-test-npc-roster]').exists();
    assert.dom('[data-test-roster-item]').exists({ count: 1 });
    assert.dom('[data-test-roster-item]').containsText(firstName);

    // Quick Create a second NPC and switch back via roster
    await click('[data-test-npc-quick-create]');
    await click('[data-test-roster-item]');
    assert.dom('[data-test-npc-sheet-name]').hasText(firstName);

    // Remove from roster
    await click('[data-test-roster-remove]');
    assert.dom('[data-test-npc-roster]').doesNotExist();
  });
});
