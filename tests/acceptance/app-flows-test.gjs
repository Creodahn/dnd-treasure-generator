import { module, test } from 'qunit';
import { click, currentRouteName, fillIn, visit } from '@ember/test-helpers';
import { setupApplicationTest, setupMirage } from 'dnd-treasure-generator/tests/helpers';

module('Acceptance | D&D Treasure Ledger', function (hooks) {
  setupApplicationTest(hooks);
  setupMirage(hooks);

  test('boots with Pen & Paper theme, cycles themes, and navigates core generator routes', async function (assert) {
    await visit('/');
    assert.strictEqual(currentRouteName(), 'main.home');
    assert.strictEqual(
      document.documentElement.getAttribute('data-theme'),
      'pen-and-paper',
      'defaults to pen-and-paper theme'
    );
    assert.dom('[data-test-app-nav]').hasAttribute('data-ui', 'navbar');
    assert.dom('[data-test-theme-cycle]').containsText('Pen & Paper');

    await click('[data-test-theme-cycle]');
    assert.notStrictEqual(
      document.documentElement.getAttribute('data-theme'),
      'pen-and-paper',
      'theme switcher cycles to another theme'
    );

    // Individual Treasure
    await click('[data-test-app-nav-link="treasure"]');
    assert.strictEqual(currentRouteName(), 'main.treasure.individual');
    assert.dom('[data-test-individual-no-rewards-msg]').exists();
    await click('[data-test-cr-preset="2"]');
    assert.dom('[data-test-individual-rewards-list] li').exists();

    // Hoard Treasure via Tabs
    await click('[data-tab-id="main.treasure.hoard"]');
    assert.strictEqual(currentRouteName(), 'main.treasure.hoard');
    assert.dom('[data-test-hoard-no-rewards-msg]').exists();
    await click('[data-test-cr-preset="7"]');
    assert.dom('[data-test-hoard-rewards-list] li').exists();

    // Dice Cup Overlay Widget (opens right over current route without navigating away)
    assert.dom('[data-test-dice-cup-widget]').doesNotExist();
    await click('[data-test-dice-cup-toggle]');
    assert.strictEqual(currentRouteName(), 'main.treasure.hoard');
    assert.dom('[data-test-dice-cup-widget]').exists();
    assert.dom('[data-test-empty-dice]').exists();
    await click('[data-test-add-die="d20"]');
    await click('[data-test-add-die="d6"]');
    await click('[data-test-roll-dice]');
    assert.dom('[data-test-roll-total="latest"]').exists();
    await click('[data-test-reset-dice]');
    assert.dom('[data-test-empty-dice]').exists();
    await click('[data-test-dice-cup-close]');
    assert.dom('[data-test-dice-cup-widget]').doesNotExist();

    // Reference / Coin Conversions
    await click('[data-test-app-nav-link="reference"]');
    assert.strictEqual(currentRouteName(), 'main.reference.coin-conversions');
    assert.dom('[data-test-coin-conversions] table tbody tr').exists({ count: 5 });
    assert.dom('[data-test-coin-prose-list] li').exists();
  });

  test('supports login, recording dice rolls, inspecting profile roll history, and logout', async function (assert) {
    await visit('/login');
    await fillIn('[data-test-login-username-input]', 'adventurer@dnd.local');
    await fillIn('[data-test-login-password-input]', 'wrong');
    await click('[data-test-login-submit]');
    assert.dom('[data-test-login-error]').containsText('Could not validate');

    await fillIn('[data-test-login-password-input]', 'dungeon');
    await click('[data-test-login-submit]');
    assert.strictEqual(currentRouteName(), 'main.home');
    assert.dom('[data-test-app-nav-link="profile"]').exists();

    // Roll dice via the Dice Cup widget while signed in so Mirage records a new roll event
    await click('[data-test-dice-cup-toggle]');
    await click('[data-test-add-die="d20"]');
    await click('[data-test-roll-dice]');
    await click('[data-test-dice-cup-close]');

    // Visit Profile & Roll History
    await click('[data-test-app-nav-link="profile"]');
    assert.strictEqual(currentRouteName(), 'profile.index');
    assert.dom('[data-test-profile-name]').hasValue('Mordenkainen the Archmage');

    await click('[data-test-profile-nav="roll-history"]');
    assert.strictEqual(currentRouteName(), 'profile.roll-history.index');
    assert.dom('[data-test-roll-history-list] li').exists({ count: 2 });

    await click('[data-test-roll-history-list] a');
    assert.strictEqual(currentRouteName(), 'profile.roll-history.event');
    assert.dom('[data-test-roll-event-detail]').exists();

    // Logout
    await click('[data-test-app-nav-link="logout"]');
    assert.strictEqual(currentRouteName(), 'main.home');
    assert.dom('[data-test-app-nav-link="login"]').exists();
  });

  test('supports signup validation and new adventurer registration', async function (assert) {
    await visit('/signup');
    await fillIn('[data-test-signup-name-input]', 'Elminster');
    await fillIn('[data-test-signup-email-input]', 'elminster@shadowdale.dnd');
    await fillIn('[data-test-signup-password-input]', 'secret123');
    await fillIn('[data-test-signup-password-confirm-input]', 'mismatch');
    await click('[data-test-signup-submit]');
    assert.dom('[data-test-signup-error]').containsText('do not match');

    await fillIn('[data-test-signup-password-confirm-input]', 'secret123');
    await click('[data-test-signup-submit]');
    assert.strictEqual(currentRouteName(), 'main.home');
    assert.dom('[data-test-app-nav-link="profile"]').exists();
  });
});
