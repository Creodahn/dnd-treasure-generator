import { module, test } from 'qunit';
import { click, currentRouteName, fillIn, triggerEvent, visit, waitUntil } from '@ember/test-helpers';
import { setupApplicationTest, setupMirage } from 'dnd-treasure-generator/tests/helpers';
import {
  getCanvasDimensions,
  getIsometricMetrics,
  projectIso,
} from 'dnd-treasure-generator/utils/dungeon-canvas-renderer';

module('Acceptance | Random Dungeon Generator', function (hooks) {
  setupApplicationTest(hooks);
  setupMirage(hooks);

  test('navigates to dungeon generator, renders canvas map with quick-ref panel and themed room cards, and live-rethemes', async function (assert) {
    await visit('/');
    assert.dom('[data-test-home-link="dungeon"]').exists();

    await click('[data-test-app-nav-link="dungeon"]');
    assert.strictEqual(currentRouteName(), 'main.dungeon');
    assert.dom('[data-test-dungeon-page]').exists();
    assert.dom('[data-test-dungeon-canvas]').exists('canvas map is rendered');
    assert.dom('[data-test-map-inspector-card]').exists('quick-reference card sits next to map');
    assert
      .dom('[data-test-all-chambers-accordion] [data-ui="accordion-trigger"]')
      .hasAttribute('aria-expanded', 'false', 'All Chambers accordion starts collapsed');
    assert.dom('[data-test-dungeon-room-cards]').doesNotExist('room cards list starts collapsed');

    // Expand the All Chambers accordion
    await click('[data-test-all-chambers-accordion] [data-ui="accordion-trigger"]');
    assert.dom('[data-test-room-card="1"]').exists('full list of room cards renders when expanded');

    const canvas = document.querySelector('[data-test-dungeon-canvas]');
    assert.ok(canvas.width > 0 && canvas.height > 0, 'canvas has non-zero pixel dimensions');

    // Capture Room 1 description under default Sunken Crypt theme
    const cryptDescription = document
      .querySelector('[data-test-room-card="1"] [data-test-room-description="1"]')
      .textContent.trim();
    const initialRoomCount = document.querySelectorAll('[data-test-room-card]').length;
    assert.ok(initialRoomCount >= 10, 'medium dungeon renders at least 10 room cards');

    // Switch theme to High Citadel Ruins — live-rethemes descriptions while keeping geometry
    await click('[data-test-dungeon-theme-picker] [data-value="citadel"]');
    const citadelDescription = document
      .querySelector('[data-test-room-card="1"] [data-test-room-description="1"]')
      .textContent.trim();
    const afterRethemeRoomCount = document.querySelectorAll('[data-test-room-card]').length;

    assert.strictEqual(
      afterRethemeRoomCount,
      initialRoomCount,
      'switching theme preserves current dungeon room count'
    );
    assert.notStrictEqual(
      citadelDescription,
      cryptDescription,
      'switching theme updates room flavor descriptions'
    );
    assert.dom('[data-test-dungeon-overview]').containsText('vaulted galleries');

    // Switch to Overgrown Sanctuary theme
    await click('[data-test-dungeon-theme-picker] [data-value="overgrown"]');
    assert.dom('[data-test-dungeon-overview]').containsText('Wild vines');

    // Apply a deterministic seed and change size to small
    await click('[data-test-dungeon-size-picker] [data-value="small"]');
    await fillIn('[data-test-dungeon-seed-input]', 'GROVE-5511');
    await click('[data-test-apply-seed]');

    const smallCount = document.querySelectorAll('[data-test-room-card]').length;
    assert.ok(smallCount >= 6 && smallCount <= 9, `small delve has 6–9 rooms (got ${smallCount})`);
  });

  test('stocks rooms with DMG treasure, supports CR tier changes, and syncs quick-reference card next to map', async function (assert) {
    await visit('/dungeon');
    await click('[data-test-all-chambers-accordion] [data-ui="accordion-trigger"]');

    // Stocked treasure exists automatically on generated treasure/encounter rooms
    const stockedBoxes = document.querySelectorAll('[data-test-room-cards-grid] [data-test-room-treasure]');
    assert.ok(
      stockedBoxes.length >= 1,
      'dungeon automatically stocks treasure rooms using DMG tables'
    );

    // Quick-reference card beside map starts on Room 1 and updates when clicking Room 2 or Next
    assert.dom('[data-test-map-inspector-card]').containsText('#1');
    await click('[data-test-room-card="2"]');
    assert.dom('[data-test-room-card="2"]').hasAttribute('data-selected', 'true');
    assert.dom('[data-test-map-inspector-card]').containsText('#2');
    assert.dom('[data-test-map-status]').containsText('Room 2:');

    await click('[data-test-quick-ref-next]');
    assert.dom('[data-test-map-inspector-card]').containsText('#3');
    assert.dom('[data-test-room-card="3"]').hasAttribute('data-selected', 'true');

    await click('[data-test-quick-ref-prev]');
    assert.dom('[data-test-map-inspector-card]').containsText('#2');

    // Switch CR tier to CR 17+ (value 18) and verify treasure re-stocks at CR 18
    await click('[data-test-dungeon-cr-picker] [data-value="18"]');
    const firstTreasureBox = document.querySelector('[data-test-room-cards-grid] [data-test-room-treasure]');
    assert.ok(firstTreasureBox.textContent.includes('CR 18'), 'stocked treasure updates to CR 18');

    // Stock Room 1 (empty starting room) on demand with a Hoard roll from the quick-ref card
    await click('[data-test-room-card="1"]');
    assert.dom('[data-test-map-inspector-card] [data-test-stock-room-hoard="1"]').exists();
    await click('[data-test-map-inspector-card] [data-test-stock-room-hoard="1"]');
    assert.dom('[data-test-map-inspector-card] [data-test-room-treasure="1"]').containsText('Treasure Hoard');
    assert.dom('[data-test-map-inspector-card] [data-test-room-treasure-coins="1"]').exists();

    // Toggle DM Secrets off (Player View) hides contents & stocked treasure
    await click('[data-test-map-toggle-dm]');
    assert.dom('[data-test-map-toggle-dm]').containsText('Player View');
    assert.dom('[data-test-room-contents="1"]').doesNotExist('DM contents hidden in player view');
    assert.dom('[data-test-room-treasure="1"]').doesNotExist('DM treasure hidden in player view');

    // Toggle DM Secrets back on
    await click('[data-test-map-toggle-dm]');
    assert.dom('[data-test-map-inspector-card] [data-test-room-contents="1"]').exists();

    // Switch to Map Focus view (map + quick-ref remain, full grid hidden)
    await click('[data-tab-id="map"]');
    assert.dom('[data-test-dungeon-canvas]').exists();
    assert.dom('[data-test-map-inspector-card]').exists();
    assert.dom('[data-test-dungeon-room-cards]').doesNotExist();

    // Switch to Room Cards Only view
    await click('[data-tab-id="cards"]');
    assert.dom('[data-test-dungeon-canvas]').doesNotExist();
    assert.dom('[data-test-dungeon-room-cards]').exists();

    // Filter to Treasure rooms
    await click('[data-test-room-filter="treasure"]');
    assert.dom('[data-test-room-card="1"]').exists('newly stocked Room 1 appears in Treasure filter');

    // Switch back to Map & Room Key and test zoom controls
    await click('[data-tab-id="both"]');
    await click('[data-test-map-zoom-in]');
    assert.dom('[data-test-map-zoom-reset]').containsText('115%');
    await click('[data-test-map-zoom-reset]');
    assert.dom('[data-test-map-zoom-reset]').containsText('100%');
  });

  test('Player View hides rooms only reachable behind secret doors and resets selection if needed', async function (assert) {
    await visit('/dungeon');
    const architect = this.owner.lookup('service:dungeon-architect');

    // Find a deterministic seed that has at least one room gated behind a secret door
    let seedWithSecretBranch = null;
    let hiddenRoom = null;
    for (let i = 1; i <= 60; i += 1) {
      const candidateSeed = `SECRET-TEST-${i}`;
      const d = architect.generate({
        themeId: 'crypt',
        sizeId: 'medium',
        seed: candidateSeed,
      });
      const pv = architect.getPlayerVisibleDungeon(d);
      if (pv.rooms.length < d.rooms.length) {
        const pvIds = new Set(pv.rooms.map((r) => r.id));
        hiddenRoom = d.rooms.find((r) => !pvIds.has(r.id));
        seedWithSecretBranch = candidateSeed;
        break;
      }
    }

    assert.ok(seedWithSecretBranch && hiddenRoom, 'located deterministic seed with a secret-gated room');

    await fillIn('[data-test-dungeon-seed-input]', seedWithSecretBranch);
    await click('[data-test-apply-seed]');
    await click('[data-test-all-chambers-accordion] [data-ui="accordion-trigger"]');

    // In DM view, the secret-gated room is visible and selectable
    assert
      .dom(`[data-test-room-card="${hiddenRoom.number}"]`)
      .exists('secret-gated room is visible in DM view');
    await click(`[data-test-room-card="${hiddenRoom.number}"]`);
    assert
      .dom('[data-test-map-inspector-card]')
      .containsText(`#${hiddenRoom.number}`);

    const dmRoomCount = document.querySelectorAll('[data-test-room-card]').length;

    // Toggle to Player View: secret-gated room disappears & quick-ref resets to Room 1
    await click('[data-test-map-toggle-dm]');
    assert
      .dom(`[data-test-room-card="${hiddenRoom.number}"]`)
      .doesNotExist('secret-gated room is hidden in Player View');
    const playerRoomCount = document.querySelectorAll('[data-test-room-card]').length;
    assert.ok(
      playerRoomCount < dmRoomCount,
      `Player View shows fewer rooms (${playerRoomCount}) than DM view (${dmRoomCount})`
    );
    assert
      .dom('[data-test-map-inspector-card]')
      .containsText('#1', 'quick-reference card falls back to Room 1 instead of leaking hidden room');

    // Toggling back to DM Secrets restores all rooms
    await click('[data-test-map-toggle-dm]');
    assert
      .dom(`[data-test-room-card="${hiddenRoom.number}"]`)
      .exists('secret-gated room reappears when returning to DM view');
  });

  test('supports click-and-drag panning on the dungeon canvas viewport', async function (assert) {
    await visit('/dungeon');

    // Use a large dungeon and zoom in so the canvas exceeds the scroll container
    await click('[data-test-dungeon-size-picker] [data-value="large"]');
    await click('[data-test-map-zoom-in]');
    await click('[data-test-map-zoom-in]');

    const stage = document.querySelector('[data-test-dungeon-canvas-stage]');
    const canvas = document.querySelector('[data-test-dungeon-canvas]');

    stage.scrollLeft = 0;
    stage.scrollTop = 0;

    await triggerEvent(canvas, 'pointerdown', {
      button: 0,
      clientX: 300,
      clientY: 300,
    });
    await triggerEvent(window, 'pointermove', {
      clientX: 200,
      clientY: 220,
    });

    assert
      .dom('[data-test-dungeon-canvas-stage]')
      .hasAttribute('data-dragging', 'true', 'stage enters dragging state past threshold');
    assert.ok(
      stage.scrollLeft > 0 || stage.scrollTop > 0,
      `dragging pans the scroll viewport (scrollLeft=${stage.scrollLeft}, scrollTop=${stage.scrollTop})`
    );

    await triggerEvent(window, 'pointerup', {
      clientX: 200,
      clientY: 220,
    });

    assert
      .dom('[data-test-dungeon-canvas-stage]')
      .doesNotHaveAttribute('data-dragging', 'dragging state clears on pointerup');
  });

  test('switches between 2D Top-Down and Isometric projections and selects rooms on isometric canvas click', async function (assert) {
    await visit('/dungeon');

    await click('[data-test-dungeon-size-picker] [data-value="small"]');
    await fillIn('[data-test-dungeon-seed-input]', 'ISO-TEST-101');
    await click('[data-test-apply-seed]');

    assert
      .dom('[data-test-dungeon-canvas]')
      .hasAttribute('data-projection', 'top-down');

    const topDownWidth = document.querySelector('[data-test-dungeon-canvas]').width;

    // Toggle to Isometric projection
    await click('[data-test-map-projection-toggle] [data-value="isometric"]');
    assert
      .dom('[data-test-dungeon-canvas]')
      .hasAttribute('data-projection', 'isometric');

    const canvas = document.querySelector('[data-test-dungeon-canvas]');
    assert.ok(canvas.width > 0 && canvas.height > 0, 'isometric canvas renders with non-zero dimensions');
    assert.notStrictEqual(canvas.width, topDownWidth, 'isometric canvas recalculates projection bounds');

    // Compute exact screen click position for Room 2 in isometric space and click it
    const architect = this.owner.lookup('service:dungeon-architect');
    const generated = architect.generate({
      themeId: 'crypt',
      sizeId: 'small',
      seed: 'ISO-TEST-101',
    });
    const room2 = generated.rooms[1];
    const metrics = getIsometricMetrics(generated, 24);
    const { logicalW, logicalH } = getCanvasDimensions(generated, 24, 'isometric');
    const pt = projectIso(room2.x + room2.w / 2, room2.y + room2.h / 2, 0, metrics);
    const rect = canvas.getBoundingClientRect();

    await triggerEvent(canvas, 'click', {
      clientX: rect.left + (pt.x / logicalW) * rect.width,
      clientY: rect.top + (pt.y / logicalH) * rect.height,
    });

    assert
      .dom('[data-test-map-inspector-card]')
      .containsText('#2', 'clicking Room 2 on isometric canvas updates quick-reference card');

    // Toggle back to 2D Top-Down
    await click('[data-test-map-projection-toggle] [data-value="top-down"]');
    assert
      .dom('[data-test-dungeon-canvas]')
      .hasAttribute('data-projection', 'top-down');
  });

  test('All Chambers accordion starts collapsed in Map & Room Key and toggles cleanly', async function (assert) {
    await visit('/dungeon');

    const trigger = '[data-test-all-chambers-accordion] [data-ui="accordion-trigger"]';
    assert.dom('[data-test-all-chambers-accordion]').hasAttribute('data-ui', 'accordion');
    assert.dom(trigger).hasAttribute('aria-expanded', 'false');
    assert.dom('[data-test-dungeon-room-cards]').doesNotExist('All Chambers starts collapsed');
    assert.dom('[data-test-map-inspector-card]').exists('quick-reference card beside map stays visible');

    await click(trigger);
    assert.dom(trigger).hasAttribute('aria-expanded', 'true');
    assert.dom('[data-test-dungeon-room-cards]').exists('All Chambers expands on click');

    await click(trigger);
    assert.dom(trigger).hasAttribute('aria-expanded', 'false');
    assert.dom('[data-test-dungeon-room-cards]').doesNotExist('All Chambers collapses back cleanly');
  });

  test('3D Multi-Elevation toggle locks map to Isometric view and renders 3D chamber badges', async function (assert) {
    await visit('/dungeon');

    // Starts in Flat (2D) with Top-Down enabled
    assert.dom('[data-test-dungeon-canvas]').hasAttribute('data-projection', 'top-down');
    assert
      .dom('[data-test-map-projection-toggle] [data-value="top-down"]')
      .isNotDisabled();

    // Enable 3D Multi-Elevation layout
    await click('[data-test-dungeon-3d-toggle] [data-value="3d"]');

    assert
      .dom('[data-test-dungeon-canvas]')
      .hasAttribute('data-projection', 'isometric', '3D mode forces isometric projection');
    assert
      .dom('[data-test-map-projection-toggle] [data-value="top-down"]')
      .isDisabled('2D Top-Down is disabled while 3D mode is active');
    assert.dom('[data-test-map-3d-badge]').exists('3D Elevation badge appears in legend');

    // Expand All Chambers and verify 3D chamber badges render
    await click('[data-test-all-chambers-accordion] [data-ui="accordion-trigger"]');
    const badges3D = document.querySelectorAll('[data-test-room-cards-grid] [data-test-room-3d-badge]');
    assert.ok(
      badges3D.length >= 2,
      `renders 3D architectural badges on vertical chambers (got ${badges3D.length})`
    );

    // Switch back to Flat (2D) — Top-Down unlocks cleanly
    await click('[data-test-dungeon-3d-toggle] [data-value="2d"]');
    assert
      .dom('[data-test-map-projection-toggle] [data-value="top-down"]')
      .isNotDisabled('2D Top-Down unlocks when switching back to Flat (2D)');
    assert.dom('[data-test-map-3d-badge]').doesNotExist();
  });

  test('supports multi-level stacked floors with spiral staircases, floor isolation, and vertical exits', async function (assert) {
    await visit('/dungeon');

    // Enable 3D Multi-Level (defaults to 2 overlapping floors)
    await click('[data-test-dungeon-3d-toggle] [data-value="3d"]');
    assert.dom('[data-test-dungeon-floor-count]').exists('floor count selector appears in 3D mode');
    assert.dom('[data-test-map-floor-toggle]').exists('map toolbar shows floor focus controls');
    assert.dom('[data-test-map-shafts-badge]').exists('legend displays spiral staircase count');

    // Switch to 3 stacked floors
    await click('[data-test-dungeon-floor-count] [data-value="3"]');
    assert
      .dom('[data-test-map-floor-toggle] [data-value="2"]')
      .exists('Level 3 focus button appears for 3-floor dungeon');

    // Isolate Level 2 — quick-reference automatically focuses a Level 2 room
    await click('[data-test-map-floor-toggle] [data-value="1"]');
    assert
      .dom('[data-test-map-inspector-card]')
      .containsText('Level 2', 'focusing Level 2 selects a Level 2 chamber');

    // Expand All Chambers and follow a vertical spiral staircase exit to another floor
    await click('[data-test-all-chambers-accordion] [data-ui="accordion-trigger"]');
    const verticalExit = document.querySelector(
      '[data-test-room-cards-grid] [data-vertical-exit="true"]'
    );
    assert.ok(verticalExit, 'room cards expose clickable vertical spiral staircase exits');

    const targetRoomNum = verticalExit.getAttribute('data-test-room-exit-link');
    await click(verticalExit);
    assert
      .dom('[data-test-map-inspector-card]')
      .containsText(`#${targetRoomNum}`, 'clicking spiral staircase exit jumps quick-ref to linked floor room');
  });

  test('rotates the map in 90-degree steps across both 2D Top-Down and Isometric views', async function (assert) {
    await visit('/dungeon');

    assert.dom('[data-test-dungeon-canvas]').hasAttribute('data-rotation', '0');
    assert.dom('[data-test-map-rotate-reset]').containsText('0°');

    const canvas = document.querySelector('[data-test-dungeon-canvas]');
    const initialW = canvas.width;
    const initialH = canvas.height;

    // Rotate 90° clockwise in 2D Top-Down and wait for smooth animation to settle
    await click('[data-test-map-rotate-cw]');
    assert.dom('[data-test-dungeon-canvas]').hasAttribute('data-rotation', '90');
    assert.dom('[data-test-map-rotate-reset]').containsText('90°');
    await waitUntil(() => !canvas.hasAttribute('data-animating-rotation'), { timeout: 2000 });
    assert.strictEqual(canvas.width, initialH, '2D canvas width equals original height at 90°');
    assert.strictEqual(canvas.height, initialW, '2D canvas height equals original width at 90°');

    // Rotate 90° clockwise again -> 180°
    await click('[data-test-map-rotate-cw]');
    assert.dom('[data-test-dungeon-canvas]').hasAttribute('data-rotation', '180');
    await waitUntil(() => !canvas.hasAttribute('data-animating-rotation'), { timeout: 2000 });

    // Switch to Isometric view while rotated — rotation persists and smoothly animates CCW / reset
    await click('[data-test-map-projection-toggle] [data-value="isometric"]');
    assert.dom('[data-test-dungeon-canvas]').hasAttribute('data-projection', 'isometric');
    assert.dom('[data-test-dungeon-canvas]').hasAttribute('data-rotation', '180');

    await click('[data-test-map-rotate-ccw]');
    assert.dom('[data-test-dungeon-canvas]').hasAttribute('data-rotation', '90');
    await waitUntil(() => !canvas.hasAttribute('data-animating-rotation'), { timeout: 2000 });

    await click('[data-test-map-rotate-reset]');
    assert.dom('[data-test-dungeon-canvas]').hasAttribute('data-rotation', '0');
    assert.dom('[data-test-map-rotate-reset]').containsText('0°');
    await waitUntil(() => !canvas.hasAttribute('data-animating-rotation'), { timeout: 2000 });
  });
});
