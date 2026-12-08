import { module, test } from 'qunit';
import { setupTest } from 'dnd-treasure-generator/tests/helpers';
import {
  CELL_ROOM,
  CELL_VOID,
} from 'dnd-treasure-generator/services/dungeon-architect';

module('Unit | Service | dungeon-architect', function (hooks) {
  setupTest(hooks);

  test('generates a deterministic dungeon layout for a given seed and size', function (assert) {
    const service = this.owner.lookup('service:dungeon-architect');

    const first = service.generate({
      themeId: 'crypt',
      sizeId: 'small',
      seed: 'CRYPT-1042',
    });
    const second = service.generate({
      themeId: 'crypt',
      sizeId: 'small',
      seed: 'CRYPT-1042',
    });

    assert.strictEqual(first.seed, 'CRYPT-1042');
    assert.strictEqual(first.rooms.length, second.rooms.length, 'same room count');
    assert.strictEqual(first.width, second.width, 'same trimmed width');
    assert.strictEqual(first.height, second.height, 'same trimmed height');
    assert.deepEqual(
      first.rooms.map((r) => ({ id: r.id, x: r.x, y: r.y, w: r.w, h: r.h, name: r.name })),
      second.rooms.map((r) => ({ id: r.id, x: r.x, y: r.y, w: r.w, h: r.h, name: r.name })),
      'identical room geometry and names for same seed'
    );
    assert.ok(first.rooms.length >= 6, 'meets small minimum room count');
    assert.ok(first.doors.length >= first.rooms.length - 1, 'rooms are connected by doors');
    assert.ok(first.rooms[0].isStartingArea, 'room 1 is marked as starting area');
  });

  test('carves valid rooms and keeps all rooms reachable from room 1', function (assert) {
    const service = this.owner.lookup('service:dungeon-architect');
    const dungeon = service.generate({
      themeId: 'citadel',
      sizeId: 'medium',
      seed: 'KEEP-7777',
    });

    // Verify grid contains carved floor tiles for every room
    dungeon.rooms.forEach((room) => {
      let carvedCount = 0;
      for (let y = room.y; y < room.y + room.h; y += 1) {
        for (let x = room.x; x < room.x + room.w; x += 1) {
          if (dungeon.roomGrid[y]?.[x] === room.id && dungeon.grid[y]?.[x] !== CELL_VOID) {
            carvedCount += 1;
          }
        }
      }
      assert.ok(carvedCount > 0, `room ${room.number} has carved tiles on the grid`);
    });

    // BFS reachability from Room 1 via exits
    const visited = new Set([dungeon.rooms[0].id]);
    const queue = [dungeon.rooms[0]];
    const byId = new Map(dungeon.rooms.map((r) => [r.id, r]));

    while (queue.length > 0) {
      const curr = queue.shift();
      for (const exit of curr.exits) {
        if (!visited.has(exit.toRoomId)) {
          visited.add(exit.toRoomId);
          const next = byId.get(exit.toRoomId);
          if (next) queue.push(next);
        }
      }
    }

    assert.strictEqual(
      visited.size,
      dungeon.rooms.length,
      'every generated room is reachable from the starting area'
    );
    assert.ok(
      dungeon.grid.some((row) => row.includes(CELL_ROOM)),
      'grid contains room cells'
    );
  });

  test('applyTheme re-flavors descriptions and titles without altering geometry', function (assert) {
    const service = this.owner.lookup('service:dungeon-architect');
    const crypt = service.generate({
      themeId: 'crypt',
      sizeId: 'small',
      seed: 'RETHEME-99',
    });

    const overgrown = service.applyTheme(crypt, 'overgrown');

    assert.strictEqual(overgrown.theme.id, 'overgrown');
    assert.strictEqual(overgrown.rooms.length, crypt.rooms.length);
    assert.deepEqual(
      overgrown.rooms.map((r) => ({ x: r.x, y: r.y, w: r.w, h: r.h })),
      crypt.rooms.map((r) => ({ x: r.x, y: r.y, w: r.w, h: r.h })),
      'geometry stays identical when re-theming'
    );
    assert.notStrictEqual(
      overgrown.title,
      crypt.title,
      'dungeon title reflects new theme'
    );
    assert.notStrictEqual(
      overgrown.rooms[1].description,
      crypt.rooms[1].description,
      'room descriptions reflect new theme flavor'
    );
  });

  test('formatMarkdown exports player-safe or DM-complete dungeon keys', function (assert) {
    const service = this.owner.lookup('service:dungeon-architect');
    const dungeon = service.generate({
      themeId: 'arcane',
      sizeId: 'small',
      seed: 'ARCANE-2026',
    });

    const dmMarkdown = service.formatMarkdown(dungeon, { includeSecrets: true });
    const playerMarkdown = service.formatMarkdown(dungeon, { includeSecrets: false });

    assert.ok(dmMarkdown.includes(`# ${dungeon.title}`), 'includes title heading');
    assert.ok(dmMarkdown.includes('## Room 1:'), 'includes numbered rooms');
    assert.ok(dmMarkdown.includes('**Contents ('), 'DM export includes stocked contents');
    assert.notOk(
      playerMarkdown.includes('**Contents ('),
      'Player export omits DM contents spoilers'
    );
  });

  test('getPlayerVisibleDungeon hides rooms, corridors, and markdown entries only reachable behind secret doors', function (assert) {
    const service = this.owner.lookup('service:dungeon-architect');
    const dungeon = service.generate({
      themeId: 'crypt',
      sizeId: 'small',
      seed: 'SECRET-WING-42',
    });

    // Find a leaf room (1 exit) that isn't Room 1 and make its sole door secret
    const leafRoom = dungeon.rooms.find(
      (r) => !r.isStartingArea && r.exits.length === 1
    );
    assert.ok(leafRoom, 'found a leaf room for secret-door test');

    const soleDoor = leafRoom.exits[0].door;
    soleDoor.isSecret = true;
    soleDoor.type = 'secret';
    soleDoor.label = 'Secret Door';

    const playerView = service.getPlayerVisibleDungeon(dungeon);

    assert.notOk(
      playerView.rooms.some((r) => r.id === leafRoom.id),
      'room only reachable through a secret door is hidden in Player View'
    );
    assert.strictEqual(
      playerView.stats.chambers,
      playerView.rooms.length,
      'stats.chambers matches visible player rooms'
    );
    assert.notOk(
      playerView.doors.some((d) => d.id === soleDoor.id),
      'secret door is omitted in Player View'
    );

    // Every tile of the hidden room is sealed to CELL_VOID / null in Player View
    for (let y = leafRoom.y; y < leafRoom.y + leafRoom.h; y += 1) {
      for (let x = leafRoom.x; x < leafRoom.x + leafRoom.w; x += 1) {
        if (dungeon.roomGrid[y]?.[x] === leafRoom.id) {
          assert.strictEqual(
            playerView.grid[y][x],
            CELL_VOID,
            'hidden room tile is sealed as solid rock'
          );
          assert.strictEqual(
            playerView.roomGrid[y][x],
            null,
            'hidden room tile is not clickable in roomGrid'
          );
        }
      }
    }

    // Secret corridor cells are also sealed to CELL_VOID
    const secretCorridor = dungeon.corridors.find((c) => c.doorId === soleDoor.id);
    if (secretCorridor) {
      secretCorridor.cells.forEach(({ x, y }) => {
        assert.strictEqual(
          playerView.grid[y][x],
          CELL_VOID,
          'corridor behind secret door is sealed as solid rock'
        );
      });
    }

    // Player markdown omits hidden room
    const playerMarkdown = service.formatMarkdown(dungeon, {
      includeSecrets: false,
    });
    assert.notOk(
      playerMarkdown.includes(`## Room ${leafRoom.number}:`),
      'player Markdown export omits hidden secret room'
    );
    assert.ok(
      playerMarkdown.includes('## Room 1:'),
      'player Markdown keeps reachable starting room'
    );
  });

  test('generate with enable3D sculpts multi-elevation rooms and elevationGrid cleanly', function (assert) {
    const service = this.owner.lookup('service:dungeon-architect');
    const dungeon3D = service.generate({
      themeId: 'citadel',
      sizeId: 'medium',
      seed: 'VERTICAL-300',
      enable3D: true,
    });

    assert.strictEqual(dungeon3D.is3D, true, 'marks dungeon as 3D');
    assert.ok(Array.isArray(dungeon3D.elevationGrid), 'provides parallel elevationGrid');
    assert.strictEqual(dungeon3D.elevationGrid.length, dungeon3D.height);
    assert.ok(dungeon3D.elevationSpanFt > 0, `has vertical elevation span (${dungeon3D.elevationSpanFt} ft)`);

    const special3DRooms = dungeon3D.rooms.filter(
      (r) => r.architecture3D && r.architecture3D.type !== 'flat'
    );
    assert.ok(
      special3DRooms.length >= 2,
      `includes at least 2 signature 3D vertical rooms (got ${special3DRooms.length})`
    );

    const playerView = service.getPlayerVisibleDungeon(dungeon3D);
    assert.strictEqual(playerView.is3D, true, 'Player View preserves 3D flag');
    assert.strictEqual(
      playerView.elevationGrid.length,
      dungeon3D.height,
      'Player View preserves elevationGrid dimensions'
    );
  });

  test('generates 3 overlapping floors linked by multi-floor spiral staircases with full cross-floor reachability', function (assert) {
    const service = this.owner.lookup('service:dungeon-architect');
    const tower = service.generate({
      themeId: 'arcane',
      sizeId: 'medium',
      seed: 'SPIRAL-TOWER-3',
      enable3D: true,
      floorCount: 3,
    });

    assert.strictEqual(tower.floorCount, 3, 'generates 3 stacked floors');
    assert.strictEqual(tower.levels.length, 3, 'levels array has 3 floors');
    assert.ok(tower.shafts.length >= 1, 'creates at least one spiral staircase shaft');

    const primaryShaft = tower.shafts[0];
    assert.deepEqual(
      primaryShaft.floors,
      [0, 1, 2],
      'grand spiral staircase spans continuously through Levels 1, 2, and 3'
    );

    // Verify floors physically overlap in (x, y) at the spiral staircase coordinate
    tower.levels.forEach((lvl) => {
      assert.strictEqual(
        lvl.grid[primaryShaft.y][primaryShaft.x],
        CELL_ROOM,
        `Level ${lvl.number} has a carved room tile at shared shaft (${primaryShaft.x}, ${primaryShaft.y})`
      );
      assert.ok(
        lvl.roomGrid[primaryShaft.y][primaryShaft.x],
        `Level ${lvl.number} maps a room at shaft coordinate`
      );
    });

    // Full BFS reachability from Room 1 across all 3 levels via horizontal + vertical spiral exits
    const byId = new Map(tower.rooms.map((r) => [r.id, r]));
    const visited = new Set([tower.rooms[0].id]);
    const queue = [tower.rooms[0]];
    while (queue.length > 0) {
      const curr = queue.shift();
      for (const exit of curr.exits) {
        if (!visited.has(exit.toRoomId)) {
          visited.add(exit.toRoomId);
          const next = byId.get(exit.toRoomId);
          if (next) queue.push(next);
        }
      }
    }

    assert.strictEqual(
      visited.size,
      tower.rooms.length,
      'all rooms across all 3 stacked floors are reachable from Room 1'
    );
    assert.ok(
      tower.elevationSpanFt >= 60,
      `3 stacked levels span at least 60 ft vertically (got ${tower.elevationSpanFt} ft)`
    );

    const md = service.formatMarkdown(tower, { includeSecrets: true });
    assert.ok(md.includes('**Levels:** 3'), 'Markdown includes level count');
    assert.ok(md.includes('[Level 2]'), 'Markdown tags Level 2 rooms');
    assert.ok(md.includes('[Level 3]'), 'Markdown tags Level 3 rooms');
  });

  test('parses ceilingHeightFt onto every room to match its themed ceiling description', function (assert) {
    const service = this.owner.lookup('service:dungeon-architect');
    const crypt = service.generate({
      themeId: 'crypt',
      sizeId: 'small',
      seed: 'CEIL-TEST-1',
    });
    const citadel = service.applyTheme(crypt, 'citadel');

    crypt.rooms.forEach((room) => {
      assert.ok(
        room.ceilingHeightFt >= 9 && room.ceilingHeightFt <= 12,
        `crypt room ${room.number} ceilingHeightFt (${room.ceilingHeightFt} ft) matches crypt range`
      );
    });

    citadel.rooms.forEach((room) => {
      assert.ok(
        room.ceilingHeightFt >= 30 && room.ceilingHeightFt <= 45,
        `citadel room ${room.number} ceilingHeightFt (${room.ceilingHeightFt} ft) matches high soaring vaults`
      );
    });
  });
});
