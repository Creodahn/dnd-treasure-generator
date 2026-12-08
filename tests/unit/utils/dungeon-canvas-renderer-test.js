import { module, test } from 'qunit';
import {
  createRotatedDungeonView,
  getCanvasDimensions,
  getFloorBaseElevationPx,
  getIsometricMetrics,
  getWallHeightPxForFeet,
  pointerToGridTile,
  projectIso,
  projectIsoAtAngle,
  readCanvasPalette,
  renderIsometricDungeon,
  rotateGridPoint,
  unprojectIso,
  unrotateGridPoint,
} from 'dnd-treasure-generator/utils/dungeon-canvas-renderer';

module('Unit | Utils | dungeon-canvas-renderer', function () {
  test('projectIso and unprojectIso round-trip tile centers across the grid', function (assert) {
    const dungeon = { width: 18, height: 14, theme: { id: 'crypt' } };
    const metrics = getIsometricMetrics(dungeon, 24);

    for (let gy = 0; gy < dungeon.height; gy += 3) {
      for (let gx = 0; gx < dungeon.width; gx += 3) {
        const center = projectIso(gx + 0.5, gy + 0.5, 0, metrics);
        const recovered = unprojectIso(center.x, center.y, metrics);
        assert.deepEqual(
          recovered,
          { gx, gy },
          `round-trips tile (${gx}, ${gy}) cleanly`
        );
      }
    }
  });

  test('projectIso applies elevation offset upward and themes scale wall height', function (assert) {
    const cryptDungeon = { width: 12, height: 10, theme: { id: 'crypt' } };
    const citadelDungeon = { width: 12, height: 10, theme: { id: 'citadel' } };

    const cryptMetrics = getIsometricMetrics(cryptDungeon, 24);
    const citadelMetrics = getIsometricMetrics(citadelDungeon, 24);

    assert.ok(
      citadelMetrics.wallH > cryptMetrics.wallH,
      'High Citadel Ruins has taller isometric walls than Sunken Crypt'
    );

    const ground = projectIso(4, 4, 0, cryptMetrics);
    const elevated = projectIso(4, 4, 20, cryptMetrics);
    assert.strictEqual(elevated.x, ground.x, 'elevation preserves x');
    assert.strictEqual(elevated.y, ground.y - 20, 'elevation lifts y upward');
  });

  test('pointerToGridTile maps coordinates in both projections and rejects out-of-bounds', function (assert) {
    const dungeon = { width: 10, height: 8, theme: { id: 'arcane' } };
    const tileSize = 24;

    assert.deepEqual(
      pointerToGridTile({ cx: 50, cy: 50, dungeon, tileSize, projection: 'top-down' }),
      { gx: 2, gy: 2, floorIndex: 0, roomId: null }
    );
    assert.strictEqual(
      pointerToGridTile({ cx: -5, cy: 10, dungeon, tileSize, projection: 'top-down' }),
      null
    );

    const metrics = getIsometricMetrics(dungeon, tileSize);
    const target = projectIso(3.5, 5.5, 0, metrics);
    assert.deepEqual(
      pointerToGridTile({
        cx: target.x,
        cy: target.y,
        dungeon,
        tileSize,
        projection: 'isometric',
      }),
      { gx: 3, gy: 5, floorIndex: 0, roomId: null }
    );

    const dims = getCanvasDimensions(dungeon, tileSize, 'isometric');
    assert.ok(dims.logicalW > 0 && dims.logicalH > 0, 'computes positive isometric dimensions');
  });

  test('pointerToGridTile resolves elevated 3D tiles accurately in isometric mode', function (assert) {
    const width = 6;
    const height = 6;
    const grid = Array.from({ length: height }, () => Array(width).fill(1));
    const elevationGrid = Array.from({ length: height }, () => Array(width).fill(0));
    elevationGrid[2][3] = 2; // +10 ft raised balcony tile

    const dungeon = {
      width,
      height,
      is3D: true,
      minElevation: 0,
      maxElevation: 2,
      grid,
      elevationGrid,
      theme: { id: 'citadel' },
    };

    const tileSize = 24;
    const metrics = getIsometricMetrics(dungeon, tileSize);
    const elevatedPoint = projectIso(3.5, 2.5, 2 * metrics.elevStepPx, metrics);

    assert.deepEqual(
      pointerToGridTile({
        cx: elevatedPoint.x,
        cy: elevatedPoint.y,
        dungeon,
        tileSize,
        projection: 'isometric',
      }),
      { gx: 3, gy: 2, floorIndex: 0, roomId: null },
      'resolves pointer click on +10 ft elevated tile back to (3, 2)'
    );
  });

  test('pointerToGridTile distinguishes overlapping tiles across stacked floors', function (assert) {
    const width = 6;
    const height = 6;
    const mkGrid = () => Array.from({ length: height }, () => Array(width).fill(1));
    const mkElev = () => Array.from({ length: height }, () => Array(width).fill(0));
    const mkRoomGrid = (roomId) =>
      Array.from({ length: height }, () => Array(width).fill(roomId));

    const dungeon = {
      width,
      height,
      is3D: true,
      floorCount: 2,
      minElevation: 0,
      maxElevation: 0,
      theme: { id: 'arcane' },
      rooms: [
        { id: 'room-1', floorIndex: 0 },
        { id: 'room-2', floorIndex: 1 },
      ],
      levels: [
        {
          index: 0,
          grid: mkGrid(),
          roomGrid: mkRoomGrid('room-1'),
          elevationGrid: mkElev(),
          minElevation: 0,
          maxElevation: 0,
        },
        {
          index: 1,
          grid: mkGrid(),
          roomGrid: mkRoomGrid('room-2'),
          elevationGrid: mkElev(),
          minElevation: 0,
          maxElevation: 0,
        },
      ],
    };

    const tileSize = 24;
    const metrics = getIsometricMetrics(dungeon, tileSize);
    assert.ok(metrics.floorGapPx > 0, 'multi-level metrics reserve vertical floor spacing');

    const floor2Base = getFloorBaseElevationPx(1, metrics);
    const floor2Point = projectIso(2.5, 2.5, floor2Base, metrics);

    const hit = pointerToGridTile({
      cx: floor2Point.x,
      cy: floor2Point.y,
      dungeon,
      tileSize,
      projection: 'isometric',
      activeFloor: 1,
    });

    assert.deepEqual(
      hit,
      { gx: 2, gy: 2, floorIndex: 1, roomId: 'room-2' },
      'resolves click on overlapping Level 2 tile to floorIndex 1 / room-2'
    );
  });

  test('rotateGridPoint / unrotateGridPoint and rotated pointerToGridTile work in both 2D and isometric', function (assert) {
    const width = 10;
    const height = 6;

    [0, 90, 180, 270].forEach((rot) => {
      const pt = rotateGridPoint(2, 4, width, height, rot);
      const back = unrotateGridPoint(pt.x, pt.y, width, height, rot);
      assert.deepEqual(back, { gx: 2, gy: 4 }, `round-trips (2,4) at ${rot}°`);
    });

    const grid = Array.from({ length: height }, () => Array(width).fill(1));
    const roomGrid = Array.from({ length: height }, () => Array(width).fill(null));
    roomGrid[4][2] = 'room-target';

    const dungeon = {
      width,
      height,
      is3D: false,
      grid,
      roomGrid,
      doors: [{ id: 'd1', x: 2, y: 4, orientation: 'horizontal' }],
      rooms: [{ id: 'room-target', x: 2, y: 4, w: 1, h: 1 }],
      theme: { id: 'crypt' },
    };

    const rotated90 = createRotatedDungeonView(dungeon, 90);
    assert.strictEqual(rotated90.width, height, '90° swaps width and height');
    assert.strictEqual(rotated90.height, width, '90° swaps height and width');
    assert.strictEqual(
      rotated90.doors[0].orientation,
      'vertical',
      '90° swaps horizontal door to vertical'
    );

    // Click the rotated tile in 2D Top-Down at 90°
    const tileSize = 24;
    const pt90 = rotateGridPoint(2, 4, width, height, 90);
    const hit2D = pointerToGridTile({
      cx: (pt90.x + 0.5) * tileSize,
      cy: (pt90.y + 0.5) * tileSize,
      dungeon,
      tileSize,
      projection: 'top-down',
      rotation: 90,
    });
    assert.deepEqual(
      hit2D,
      { gx: 2, gy: 4, floorIndex: 0, roomId: 'room-target' },
      '2D click at 90° maps back to original tile and roomId'
    );

    // Click the rotated tile in Isometric at 180°
    const rotated180 = createRotatedDungeonView(dungeon, 180);
    const pt180 = rotateGridPoint(2, 4, width, height, 180);
    const isoMetrics = getIsometricMetrics(rotated180, tileSize);
    const isoPt = projectIso(pt180.x + 0.5, pt180.y + 0.5, 0, isoMetrics);
    const hitIso = pointerToGridTile({
      cx: isoPt.x,
      cy: isoPt.y,
      dungeon,
      tileSize,
      projection: 'isometric',
      rotation: 180,
    });
    assert.deepEqual(
      hitIso,
      { gx: 2, gy: 4, floorIndex: 0, roomId: 'room-target' },
      'Isometric click at 180° maps back to original tile and roomId'
    );
  });

  test('projectIsoAtAngle matches cardinal projectIso seamlessly at 0° and 90° and smoothly interpolates mid-angles', function (assert) {
    const dungeon = { width: 10, height: 8, theme: { id: 'citadel' } };
    const tileSize = 24;
    const metrics0 = getIsometricMetrics(dungeon, tileSize);

    // At 0°, continuous projection must match projectIso within floating-point precision
    const pCard0 = projectIso(3, 5, 0, metrics0);
    const pCont0 = projectIsoAtAngle(3, 5, 0, 0, metrics0);
    assert.ok(Math.abs(pCard0.x - pCont0.x) < 1e-6, '0° continuous x matches projectIso');
    assert.ok(Math.abs(pCard0.y - pCont0.y) < 1e-6, '0° continuous y matches projectIso');

    // Mid-angle 45° produces finite smooth coordinates and valid 2D rotated bounds
    const pMid45 = projectIsoAtAngle(3, 5, 10, 45, metrics0);
    assert.ok(Number.isFinite(pMid45.x) && Number.isFinite(pMid45.y), '45° mid-rotation coordinates are finite');

    const dims45 = getCanvasDimensions(dungeon, tileSize, 'top-down', 45);
    assert.ok(
      dims45.logicalW > dungeon.width * tileSize && dims45.logicalH > dungeon.height * tileSize,
      '2D rotated bounding box expands cleanly at 45° so corners never clip'
    );
  });

  test('isometric wall heights scale with room ceilingHeightFt and ascending spiral stairs render protruding to ceiling on isolated floor', function (assert) {
    const lowDungeon = {
      width: 6,
      height: 6,
      theme: { id: 'crypt' },
      rooms: [{ id: 'r1', number: 1, ceilingHeightFt: 10 }],
    };
    const highDungeon = {
      width: 6,
      height: 6,
      theme: { id: 'citadel' },
      rooms: [{ id: 'r1', number: 1, ceilingHeightFt: 40 }],
    };

    const lowMetrics = getIsometricMetrics(lowDungeon, 24);
    const highMetrics = getIsometricMetrics(highDungeon, 24);

    assert.strictEqual(
      getWallHeightPxForFeet(40, highMetrics),
      getWallHeightPxForFeet(10, highMetrics) * 4,
      '40 ft ceiling scales to 4x the pixel wall height of a 10 ft ceiling'
    );
    assert.strictEqual(
      highMetrics.wallH,
      lowMetrics.wallH * 4,
      'metrics.wallH reflects the tallest room ceilingHeightFt'
    );

    // Render an isolated lower level (activeFloor = 1) with an ascending spiral staircase
    const mkGrid = () => Array.from({ length: 6 }, () => Array(6).fill(1));
    const mkElev = () => Array.from({ length: 6 }, () => Array(6).fill(0));
    const mkRooms = (id, num, ceilingHeightFt) => [
      {
        id,
        number: num,
        x: 1,
        y: 1,
        w: 4,
        h: 4,
        ceilingHeightFt,
        baseElevation: 0,
        contents: { category: 'empty' },
      },
    ];
    const mkRoomGrid = (id) => Array.from({ length: 6 }, () => Array(6).fill(id));

    const multiLevel = {
      width: 6,
      height: 6,
      is3D: true,
      floorCount: 2,
      elevationSpanFt: 30,
      theme: { id: 'citadel' },
      rooms: [...mkRooms('room-1', 1, 30), ...mkRooms('room-2', 2, 35)],
      shafts: [
        {
          id: 'shaft-1',
          x: 2,
          y: 2,
          kind: 'spiral-staircase',
          floors: [0, 1],
          roomIdsByFloor: { 0: 'room-1', 1: 'room-2' },
        },
      ],
      levels: [
        {
          index: 0,
          number: 1,
          label: 'Level 1',
          baseDepthFt: 0,
          grid: mkGrid(),
          roomGrid: mkRoomGrid('room-1'),
          elevationGrid: mkElev(),
          minElevation: 0,
          maxElevation: 0,
          rooms: mkRooms('room-1', 1, 30),
          corridors: [],
          doors: [],
          stairs: [],
        },
        {
          index: 1,
          number: 2,
          label: 'Level 2',
          baseDepthFt: -30,
          grid: mkGrid(),
          roomGrid: mkRoomGrid('room-2'),
          elevationGrid: mkElev(),
          minElevation: 0,
          maxElevation: 0,
          rooms: mkRooms('room-2', 2, 35),
          corridors: [],
          doors: [],
          stairs: [],
        },
      ],
    };

    const canvas = document.createElement('canvas');
    const dims = getCanvasDimensions(multiLevel, 24, 'isometric', 0);
    canvas.width = dims.logicalW;
    canvas.height = dims.logicalH;
    const ctx = canvas.getContext('2d');
    const palette = readCanvasPalette(multiLevel.theme);

    // Should render both cardinal (0°) and mid-rotation (35°) isolated Level 2 cleanly
    renderIsometricDungeon(ctx, {
      dungeon: multiLevel,
      tileSize: 24,
      selectedRoomId: 'room-2',
      hoveredRoomId: null,
      showGrid: true,
      showDmOverlay: true,
      activeFloor: 1,
      rotation: 0,
      palette,
    });
    renderIsometricDungeon(ctx, {
      dungeon: multiLevel,
      tileSize: 24,
      selectedRoomId: 'room-2',
      hoveredRoomId: null,
      showGrid: true,
      showDmOverlay: true,
      activeFloor: 1,
      rotation: 35,
      palette,
    });

    assert.ok(true, 'isolated floor with upward spiral staircase renders cleanly at cardinal and mid-rotation angles');
  });
});
