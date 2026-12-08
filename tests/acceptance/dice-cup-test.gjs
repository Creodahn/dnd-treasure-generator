import { module, test } from 'qunit';
import {
  click,
  currentRouteName,
  fillIn,
  triggerKeyEvent,
  visit,
} from '@ember/test-helpers';
import {
  setupApplicationTest,
  setupMirage,
} from 'dnd-treasure-generator/tests/helpers';

module('Acceptance | Dice Cup Overlay Widget', function (hooks) {
  setupApplicationTest(hooks);
  setupMirage(hooks);

  test('opens over any route from the top nav, keeps cup state across navigation, and closes on Escape', async function (assert) {
    await visit('/dungeon');
    assert.strictEqual(currentRouteName(), 'main.dungeon');
    assert.dom('[data-test-dice-cup-widget]').doesNotExist();

    // Open Dice Cup over the Dungeon Map
    await click('[data-test-dice-cup-toggle]');
    assert.strictEqual(
      currentRouteName(),
      'main.dungeon',
      'opening Dice Cup does not change the active route'
    );
    assert.dom('[data-test-dice-cup-widget]').exists();
    assert.dom('[data-test-dice-bag] [data-test-add-die]').exists({ count: 9 });

    // Pick dice from the Dice Bag into the Dice Cup
    await click('[data-test-add-die="d20"]');
    await click('[data-test-add-die="d8"]');
    await click('[data-test-add-die="d8"]');
    assert.dom('[data-test-cup-die]').exists({ count: 3 });
    assert.dom('[data-test-cup-notation]').hasText('1d20 + 2d8');
    assert.dom('[data-test-dice-cup-toggle]').containsText('(3)');

    // Remove one die from the cup by clicking it
    await click('[data-test-cup-die="d8"]');
    assert.dom('[data-test-cup-die]').exists({ count: 2 });
    assert.dom('[data-test-cup-notation]').hasText('1d20 + 1d8');

    // Adjust modifier and roll
    await click('[data-test-modifier-inc]');
    await click('[data-test-modifier-inc]');
    assert.dom('[data-test-modifier-value]').hasText('+2');
    assert.dom('[data-test-cup-notation]').hasText('1d20 + 1d8 + 2');

    await click('[data-test-roll-dice]');
    assert.dom('[data-test-history-item]').exists({ count: 1 });
    assert.dom('[data-test-roll-total="latest"]').exists();

    // Close via Escape key
    await triggerKeyEvent(document, 'keydown', 'Escape');
    assert.dom('[data-test-dice-cup-widget]').doesNotExist();

    // Navigate to Login and reopen Dice Cup — dice & roll history persist
    await visit('/login');
    assert.strictEqual(currentRouteName(), 'login');
    await click('[data-test-dice-cup-toggle]');
    assert.dom('[data-test-dice-cup-widget]').exists();
    assert.dom('[data-test-cup-die]').exists({ count: 2 });
    assert.dom('[data-test-history-item]').exists({ count: 1 });
  });

  test('supports custom dice notation, error feedback, history clearing, and Home quick-launch', async function (assert) {
    await visit('/');
    assert.strictEqual(currentRouteName(), 'main.home');

    // Launch Dice Cup directly from the Home Quick Launch card
    await click('[data-test-home-link="dice"]');
    assert.strictEqual(currentRouteName(), 'main.home');
    assert.dom('[data-test-dice-cup-widget]').exists();

    // Invalid custom notation displays validation error
    await fillIn('[data-test-notation-input]', 'not-dice');
    await click('[data-test-notation-submit]');
    assert.dom('[data-test-notation-error]').containsText('Invalid dice notation');
    assert.dom('[data-test-history-empty]').exists();

    // Valid custom notation rolls immediately into history
    await fillIn('[data-test-notation-input]', '2d6+3');
    await click('[data-test-notation-submit]');
    assert.dom('[data-test-notation-error]').doesNotExist();
    assert.dom('[data-test-notation-input]').hasValue('');
    assert.dom('[data-test-history-item]').exists({ count: 1 });

    const totalText = document
      .querySelector('[data-test-roll-total="latest"]')
      .textContent.trim();
    const totalNum = Number.parseInt(totalText, 10);
    assert.ok(
      totalNum >= 5 && totalNum <= 15,
      `2d6+3 total (${totalNum}) is between 5 and 15`
    );

    // Clear history
    await click('[data-test-clear-history]');
    assert.dom('[data-test-history-empty]').exists();
  });
});
