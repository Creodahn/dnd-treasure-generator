import Service, { service } from '@ember/service';
import { currencyFormat } from 'dnd-treasure-generator/helpers/currency-format';
import { textRewardFormat } from 'dnd-treasure-generator/helpers/text-reward-format';
import {
  CHAMBER_3D_ARCHITECTURE_TABLE,
  CHAMBER_CONTENTS_TABLE,
  CHAMBER_SHAPE_TABLE,
  DOOR_TYPE_TABLE,
  DUNGEON_SIZES,
  DUNGEON_THEMES,
  PASSAGE_TABLE,
  PASSAGE_WIDTH_TABLE,
  STAIRS_TABLE,
  STARTING_AREA_TABLE,
  getSizeById,
  getThemeById,
} from 'dnd-treasure-generator/data/dungeon-tables';

export const CELL_VOID = 0;
export const CELL_ROOM = 1;
export const CELL_CORRIDOR = 2;
export const CELL_PILLAR = 3;
export const CELL_CHASM = 4;

export const FLOOR_DEPTH_STEP_FT = 30;

const FLOOR_TIER_NAMES = ['Entry Level', 'Lower Vaults', 'Deep Abyss'];

const DIRECTIONS = [
  { name: 'North', dx: 0, dy: -1, opposite: 'South', orientation: 'horizontal' },
  { name: 'South', dx: 0, dy: 1, opposite: 'North', orientation: 'horizontal' },
  { name: 'East', dx: 1, dy: 0, opposite: 'West', orientation: 'vertical' },
  { name: 'West', dx: -1, dy: 0, opposite: 'East', orientation: 'vertical' },
];

function hashSeed(seedText) {
  const str = String(seedText || 'DUNGEON-1');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seedText) {
  let state = hashSeed(seedText) || 1;
  return function nextRandom() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rollDie(rng, sides) {
  return Math.floor(rng() * sides) + 1;
}

function pickFrom(rng, list) {
  if (!list || !list.length) return null;
  return list[Math.floor(rng() * list.length)];
}

function rollTable(rng, sides, table) {
  const roll = rollDie(rng, sides);
  const entry = table.find((row) => roll >= row.min && roll <= row.max) ?? table[0];
  return { roll, sides, entry };
}

function shuffle(rng, list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isCellCarvedForShape(shape, localX, localY, w, h) {
  if (shape === 'octagon' && w >= 4 && h >= 4) {
    const isCorner =
      (localX === 0 || localX === w - 1) && (localY === 0 || localY === h - 1);
    return !isCorner;
  }

  if (shape === 'circle' && w >= 5 && h >= 5) {
    const cx = (w - 1) / 2;
    const cy = (h - 1) / 2;
    const rx = w / 2;
    const ry = h / 2;
    const nx = (localX - cx) / rx;
    const ny = (localY - cy) / ry;
    return nx * nx + ny * ny <= 0.96;
  }

  return true;
}

function isPillarCell(shape, localX, localY, w, h) {
  if (shape !== 'pillared' || w < 5 || h < 5) return false;
  const nearLeft = localX === 1;
  const nearRight = localX === w - 2;
  const nearTop = localY === 1;
  const nearBottom = localY === h - 2;
  return (nearLeft || nearRight) && (nearTop || nearBottom);
}

function directionFromDelta(dx, dy) {
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 'East' : 'West';
  }
  return dy >= 0 ? 'South' : 'North';
}

function oppositeDirection(dirName) {
  const match = DIRECTIONS.find((d) => d.name === dirName);
  return match ? match.opposite : 'North';
}

function parseCeilingHeightFt(ceilingText) {
  if (!ceilingText) return 10;
  const match = String(ceilingText).match(/(\d+)\s*(?:ft|feet)\b/i);
  if (!match) return 10;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 10;
}

function composeRoomFlavor(room, theme, flavorRng) {
  const purpose = room.isStartingArea
    ? {
        name: `${theme.name} Entrance`,
        detail: pickFrom(flavorRng, theme.purposes)?.detail ?? '',
      }
    : pickFrom(flavorRng, theme.purposes);

  const ceiling = pickFrom(flavorRng, theme.ceilings);
  const ceilingHeightFt = parseCeilingHeightFt(ceiling);
  const lighting = pickFrom(flavorRng, theme.lighting);
  const atmosphere = pickFrom(flavorRng, theme.atmospheres);
  const archDetail1 = pickFrom(flavorRng, theme.architecturalDetails);
  const remainingDetails = theme.architecturalDetails.filter((d) => d !== archDetail1);
  const archDetail2 = pickFrom(flavorRng, remainingDetails) ?? archDetail1;

  const features = [archDetail1];
  if (room.shape === 'pillared') {
    features.push('Four stout stone columns support the overhead stonework and provide tactical cover.');
  } else if (room.shape === 'octagon' || room.shape === 'circle') {
    features.push('Curved and angled stonework creates unusual sightlines and reverberating acoustics.');
  } else if (flavorRng() < 0.55) {
    features.push(archDetail2);
  }

  const contentsMeta = room.contentsBase;
  let contentsTitle = contentsMeta.label;
  let contentsDetail = 'No active threats inhabit this chamber, leaving only dust and quiet clues.';
  let treasureNote = null;

  if (contentsMeta.category === 'encounter') {
    contentsTitle = 'Active Inhabitants';
    contentsDetail = pickFrom(flavorRng, theme.encounters);
  } else if (contentsMeta.category === 'encounter-treasure') {
    contentsTitle = 'Guarded Treasure';
    contentsDetail = pickFrom(flavorRng, theme.encounters);
    treasureNote = `Valuables are ${pickFrom(flavorRng, theme.treasureFlavor)}.`;
  } else if (contentsMeta.category === 'hazard') {
    contentsTitle = 'Trap / Environmental Hazard';
    contentsDetail = pickFrom(flavorRng, theme.hazards);
  } else if (contentsMeta.category === 'trick') {
    contentsTitle = 'Interactive Feature / Trick';
    contentsDetail = pickFrom(flavorRng, theme.tricks);
  } else if (contentsMeta.category === 'treasure') {
    contentsTitle = 'Hidden Cache';
    contentsDetail = `A stash of valuables lies ${pickFrom(flavorRng, theme.treasureFlavor)}.`;
    treasureNote = null;
  }

  const shapeLabelMap = {
    square: 'square chamber',
    rectangle: 'rectangular chamber',
    octagon: 'octagonal chamber',
    circle: 'circular rotunda',
    pillared: 'pillared hall',
  };

  const shapePhrase = shapeLabelMap[room.shape] || 'chamber';
  const archSentence =
    room.architecture3D && room.architecture3D.type !== 'flat'
      ? ` ${room.architecture3D.summary}`
      : '';
  const shaftSentence = room.shaftNote ? ` ${room.shaftNote}` : '';
  const description = room.isStartingArea
    ? `This ${room.widthFt} × ${room.heightFt} ft ${shapePhrase} marks the threshold of the dungeon.${archSentence}${shaftSentence} ${atmosphere} ${purpose.detail}`
    : `A ${room.widthFt} × ${room.heightFt} ft ${shapePhrase} opens before you.${archSentence}${shaftSentence} ${atmosphere} ${purpose.detail}`;

  if (room.architecture3D?.tacticalNote) {
    features.unshift(room.architecture3D.tacticalNote);
  }

  const elevationFt = (room.baseElevation ?? 0) * 5;
  const globalElevationFt = (room.baseDepthFt ?? 0) + elevationFt;
  const elevationLabel =
    globalElevationFt > 0
      ? `▲ +${globalElevationFt} ft`
      : globalElevationFt < 0
        ? `▼ −${Math.abs(globalElevationFt)} ft`
        : '▬ 0 ft (Ground)';

  return {
    ...room,
    name: purpose.name,
    ceiling,
    ceilingHeightFt,
    lighting,
    atmosphere,
    description,
    features,
    elevationFt,
    globalElevationFt,
    elevationLabel,
    contents: {
      category: contentsMeta.category,
      label: contentsMeta.label,
      title: contentsTitle,
      detail: contentsDetail,
      treasureNote,
      badgeVariant: contentsMeta.badgeVariant,
      icon: contentsMeta.icon,
    },
  };
}

/**
 * Sculpts interior 3D elevation geometry for a room while preserving
 * walkable outer thresholds where corridors connect.
 */
function sculptRoom3D(room, grid, roomGrid, elevationGrid, rng) {
  const arch = room.architecture3D;
  if (!arch || arch.type === 'flat') return;

  const base = room.baseElevation ?? 0;
  const { x, y, w, h, id } = room;

  if (arch.type === 'raised-dais') {
    const lift = w >= 6 && h >= 6 && rng() < 0.45 ? 2 : 1;
    for (let ly = 1; ly <= h - 2; ly += 1) {
      for (let lx = 1; lx <= w - 2; lx += 1) {
        const gx = x + lx;
        const gy = y + ly;
        if (roomGrid[gy]?.[gx] === id) {
          elevationGrid[gy][gx] = base + lift;
        }
      }
    }
    return;
  }

  if (arch.type === 'sunken-pit') {
    const drop = w >= 5 && h >= 5 && rng() < 0.5 ? 2 : 1;
    for (let ly = 1; ly <= h - 2; ly += 1) {
      for (let lx = 1; lx <= w - 2; lx += 1) {
        const gx = x + lx;
        const gy = y + ly;
        if (roomGrid[gy]?.[gx] === id) {
          elevationGrid[gy][gx] = base - drop;
        }
      }
    }
    return;
  }

  if (arch.type === 'tiered-gallery') {
    const horizontalAxis = w >= h;
    const span = horizontalAxis ? w : h;
    for (let ly = 0; ly < h; ly += 1) {
      for (let lx = 0; lx < w; lx += 1) {
        const gx = x + lx;
        const gy = y + ly;
        if (roomGrid[gy]?.[gx] !== id) continue;
        const idx = horizontalAxis ? lx : ly;
        const tier = Math.min(2, Math.floor((idx * 3) / span));
        elevationGrid[gy][gx] = base + tier;
      }
    }
    return;
  }

  if (arch.type === 'bridge-chasm') {
    const horizontalCleft = h >= w;
    if (horizontalCleft && h >= 4) {
      const midY = Math.floor(h / 2);
      const bridgeX = Math.floor(w / 2);
      for (let lx = 0; lx < w; lx += 1) {
        if (lx === bridgeX || (w >= 6 && lx === bridgeX - 1)) continue;
        const gx = x + lx;
        const gy = y + midY;
        if (roomGrid[gy]?.[gx] === id && grid[gy][gx] !== CELL_PILLAR) {
          grid[gy][gx] = CELL_CHASM;
          elevationGrid[gy][gx] = base - 2;
        }
      }
    } else if (w >= 4) {
      const midX = Math.floor(w / 2);
      const bridgeY = Math.floor(h / 2);
      for (let ly = 0; ly < h; ly += 1) {
        if (ly === bridgeY || (h >= 6 && ly === bridgeY - 1)) continue;
        const gx = x + midX;
        const gy = y + ly;
        if (roomGrid[gy]?.[gx] === id && grid[gy][gx] !== CELL_PILLAR) {
          grid[gy][gx] = CELL_CHASM;
          elevationGrid[gy][gx] = base - 2;
        }
      }
    }
    return;
  }

  if (arch.type === 'mezzanine') {
    const splitY = Math.max(1, Math.floor(h / 2));
    for (let ly = 0; ly < h; ly += 1) {
      for (let lx = 0; lx < w; lx += 1) {
        const gx = x + lx;
        const gy = y + ly;
        if (roomGrid[gy]?.[gx] !== id) continue;
        if (ly < splitY) {
          elevationGrid[gy][gx] = base + 2;
        } else if (ly === splitY && lx === Math.floor(w / 2)) {
          elevationGrid[gy][gx] = base + 1;
        }
      }
    }
  }
}

function computeElevationBounds(grid, elevationGrid) {
  let minElev = 0;
  let maxElev = 0;
  let found = false;

  for (let y = 0; y < grid.length; y += 1) {
    for (let x = 0; x < grid[y].length; x += 1) {
      if (grid[y][x] === CELL_VOID) continue;
      const e = elevationGrid[y]?.[x] ?? 0;
      if (!found) {
        minElev = e;
        maxElev = e;
        found = true;
      } else {
        if (e < minElev) minElev = e;
        if (e > maxElev) maxElev = e;
      }
    }
  }

  return {
    minElevation: minElev,
    maxElevation: maxElev,
    elevationSpanFt: (maxElev - minElev) * 5,
  };
}

function generateSingleFloor({
  rng,
  gridW,
  gridH,
  targetRooms,
  is3D,
  floorIndex,
  totalFloors,
  anchorCoords,
  counters,
  sizeId,
}) {
  const grid = Array.from({ length: gridH }, () => Array(gridW).fill(CELL_VOID));
  const roomGrid = Array.from({ length: gridH }, () => Array(gridW).fill(null));
  const elevationGrid = Array.from({ length: gridH }, () => Array(gridW).fill(0));

  const rooms = [];
  const corridors = [];
  const doors = [];
  const stairs = [];
  const rollLog = [];

  const floorNumber = floorIndex + 1;
  const floorLabel = `Level ${floorNumber} · ${FLOOR_TIER_NAMES[floorIndex] || `Depth ${floorNumber}`}`;
  const baseDepthFt = -floorIndex * FLOOR_DEPTH_STEP_FT;

  const inBounds = (x, y) => x >= 1 && y >= 1 && x < gridW - 1 && y < gridH - 1;

  const canPlaceRoom = (rx, ry, rw, rh) => {
    if (rx < 2 || ry < 2 || rx + rw > gridW - 2 || ry + rh > gridH - 2) {
      return false;
    }
    for (let y = ry - 1; y <= ry + rh; y += 1) {
      for (let x = rx - 1; x <= rx + rw; x += 1) {
        if (grid[y][x] !== CELL_VOID) {
          return false;
        }
      }
    }
    return true;
  };

  const carveRoom = ({
    x,
    y,
    w,
    h,
    shape,
    isStartingArea,
    rollTrace,
    hasStairs,
    baseElevation = 0,
    architecture3D = null,
  }) => {
    const number = counters.roomNumber;
    counters.roomNumber += 1;
    const id = `room-${number}`;
    let floorTiles = 0;

    for (let ly = 0; ly < h; ly += 1) {
      for (let lx = 0; lx < w; lx += 1) {
        if (!isCellCarvedForShape(shape, lx, ly, w, h)) continue;
        const gx = x + lx;
        const gy = y + ly;
        const pillar = isPillarCell(shape, lx, ly, w, h);
        grid[gy][gx] = pillar ? CELL_PILLAR : CELL_ROOM;
        roomGrid[gy][gx] = id;
        elevationGrid[gy][gx] = baseElevation;
        if (!pillar) floorTiles += 1;
      }
    }

    const contentsRoll = isStartingArea
      ? { roll: 1, sides: 100, entry: CHAMBER_CONTENTS_TABLE[0] }
      : rollTable(rng, 100, CHAMBER_CONTENTS_TABLE);

    const room = {
      id,
      number,
      floorIndex,
      floorNumber,
      floorLabel,
      totalFloors,
      baseDepthFt,
      shape,
      x,
      y,
      w,
      h,
      widthFt: w * 5,
      heightFt: h * 5,
      areaSqFt: floorTiles * 25,
      isStartingArea: Boolean(isStartingArea),
      hasStairs: Boolean(hasStairs),
      stairsInfo: null,
      shaftNote: null,
      baseElevation,
      architecture3D,
      contentsBase: contentsRoll.entry,
      contentsRoll: `d100 (${contentsRoll.roll})`,
      rollTrace,
      exits: [],
    };

    if (is3D && architecture3D && architecture3D.type !== 'flat') {
      sculptRoom3D(room, grid, roomGrid, elevationGrid, rng);
    }

    if (hasStairs) {
      const stairRoll = rollTable(rng, 10, STAIRS_TABLE);
      const sx = x + Math.floor(w / 2);
      const sy = y + Math.floor(h / 2);
      const stairObj = {
        id: `stair-${counters.stairNumber++}`,
        floorIndex,
        x: sx,
        y: sy,
        roomId: id,
        direction: isStartingArea ? 'up' : stairRoll.entry.direction,
        label: isStartingArea
          ? 'Entrance stairs leading up to the surface'
          : stairRoll.entry.label,
      };
      stairs.push(stairObj);
      room.stairsInfo = stairObj;
    }

    rooms.push(room);
    return room;
  };

  // 1. Place anchor/starting chamber
  let anchorRoom;
  if (floorIndex === 0) {
    const startRoll = rollTable(rng, 10, STARTING_AREA_TABLE);
    rollLog.push(`Level 1 Starting Area: d10 (${startRoll.roll}) → ${startRoll.entry.label}`);

    const startW = startRoll.entry.w;
    const startH = startRoll.entry.h;
    const startX = Math.floor((gridW - startW) / 2);
    const startY = Math.floor((gridH - startH) / 2);

    anchorRoom = carveRoom({
      x: startX,
      y: startY,
      w: startW,
      h: startH,
      shape: startRoll.entry.shape,
      isStartingArea: true,
      hasStairs: Boolean(startRoll.entry.hasStairs),
      rollTrace: `Starting Area d10 (${startRoll.roll}): ${startRoll.entry.label}`,
    });

    if (!anchorRoom.hasStairs) {
      anchorRoom.hasStairs = true;
      const entryStair = {
        id: `stair-${counters.stairNumber++}`,
        floorIndex,
        x: startX + Math.floor(startW / 2),
        y: startY + Math.floor(startH / 2),
        roomId: anchorRoom.id,
        direction: 'up',
        label: 'Entrance stairs descending from the surface',
      };
      stairs.push(entryStair);
      anchorRoom.stairsInfo = entryStair;
    }
  } else {
    // Lower floor anchor room centered cleanly around the incoming spiral staircase coordinate
    const chamberRoll = rollTable(rng, 20, CHAMBER_SHAPE_TABLE);
    const w = Math.max(4, Math.min(6, chamberRoll.entry.w));
    const h = Math.max(4, Math.min(6, chamberRoll.entry.h));
    const rawX = anchorCoords
      ? anchorCoords.x - Math.floor(w / 2)
      : Math.floor((gridW - w) / 2);
    const rawY = anchorCoords
      ? anchorCoords.y - Math.floor(h / 2)
      : Math.floor((gridH - h) / 2);
    const clampedX = Math.max(2, Math.min(gridW - w - 2, rawX));
    const clampedY = Math.max(2, Math.min(gridH - h - 2, rawY));

    anchorRoom = carveRoom({
      x: clampedX,
      y: clampedY,
      w,
      h,
      shape: 'rectangle',
      isStartingArea: false,
      hasStairs: false,
      baseElevation: 0,
      architecture3D: CHAMBER_3D_ARCHITECTURE_TABLE[0],
      rollTrace: `Level ${floorNumber} Stairwell Landing (${w * 5} × ${h * 5} ft)`,
    });
  }

  const connectedPairs = new Set();
  const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

  const addConnection = ({
    fromRoom,
    toRoom,
    corridorCells,
    widthTiles,
    doorCell,
    dir,
    doorRoll,
    isLoop,
  }) => {
    const corridorId = `corridor-${counters.corridorNumber++}`;
    const fromElev = fromRoom.baseElevation ?? 0;
    const toElev = toRoom.baseElevation ?? 0;
    const elevationDelta = toElev - fromElev;
    const isStepped = elevationDelta !== 0;

    const stepCount = Math.max(
      1,
      Math.ceil(corridorCells.length / Math.max(1, widthTiles))
    );
    corridorCells.forEach(({ x, y }, idx) => {
      if (grid[y][x] === CELL_VOID) {
        grid[y][x] = CELL_CORRIDOR;
      }
      const stepIdx = Math.floor(idx / Math.max(1, widthTiles));
      const t = stepCount <= 1 ? 0.5 : stepIdx / (stepCount - 1);
      elevationGrid[y][x] = isStepped
        ? Math.round(fromElev + elevationDelta * t)
        : fromElev;
    });

    const doorId = `door-${counters.doorNumber++}`;
    const door = {
      id: doorId,
      floorIndex,
      x: doorCell.x,
      y: doorCell.y,
      orientation: dir.orientation,
      type: doorRoll.entry.type,
      label: doorRoll.entry.label,
      isLocked: doorRoll.entry.isLocked,
      isSecret: doorRoll.entry.isSecret,
      dc: doorRoll.entry.dc,
      roomIds: [fromRoom.id, toRoom.id],
    };
    doors.push(door);

    const corridor = {
      id: corridorId,
      floorIndex,
      fromRoomId: fromRoom.id,
      toRoomId: toRoom.id,
      cells: corridorCells,
      widthFt: widthTiles * 5,
      lengthFt: Math.max(5, Math.round((corridorCells.length / widthTiles) * 5)),
      isLoop: Boolean(isLoop),
      isStepped,
      elevationDeltaFt: elevationDelta * 5,
      doorId,
    };
    corridors.push(corridor);

    connectedPairs.add(pairKey(fromRoom.id, toRoom.id));

    fromRoom.exits.push({
      direction: dir.name,
      toRoomId: toRoom.id,
      toRoomNumber: toRoom.number,
      toFloorNumber: toRoom.floorNumber,
      isVertical: false,
      door,
      corridorLengthFt: corridor.lengthFt,
      corridorWidthFt: corridor.widthFt,
      elevationDeltaFt: elevationDelta * 5,
    });

    toRoom.exits.push({
      direction: dir.opposite,
      toRoomId: fromRoom.id,
      toRoomNumber: fromRoom.number,
      toFloorNumber: fromRoom.floorNumber,
      isVertical: false,
      door,
      corridorLengthFt: corridor.lengthFt,
      corridorWidthFt: corridor.widthFt,
      elevationDeltaFt: -elevationDelta * 5,
    });
  };

  // 2. Frontier Expansion
  const frontier = [anchorRoom];
  let attempts = 0;
  const maxAttempts = targetRooms * 45;

  while (rooms.length < targetRooms && attempts < maxAttempts) {
    attempts += 1;

    const sourceRoom =
      frontier.length > 0
        ? frontier[Math.floor(rng() * frontier.length)]
        : pickFrom(rng, rooms);

    const dirs = shuffle(rng, DIRECTIONS);
    let placed = false;

    for (const dir of dirs) {
      const passageRoll = rollTable(rng, 20, PASSAGE_TABLE);
      const widthRoll = rollTable(rng, 12, PASSAGE_WIDTH_TABLE);
      const chamberRoll = rollTable(rng, 20, CHAMBER_SHAPE_TABLE);
      const doorRoll = rollTable(rng, 20, DOOR_TYPE_TABLE);

      const length = Math.max(2, Math.min(5, passageRoll.entry.lengthTiles));
      const widthTiles = widthRoll.entry.widthTiles;

      let anchorX;
      let anchorY;
      if (dir.dx === 0) {
        const minX = sourceRoom.x + 1;
        const maxX = Math.max(minX, sourceRoom.x + sourceRoom.w - 2);
        anchorX = minX + Math.floor(rng() * (maxX - minX + 1));
        anchorY = dir.dy < 0 ? sourceRoom.y : sourceRoom.y + sourceRoom.h - 1;
      } else {
        const minY = sourceRoom.y + 1;
        const maxY = Math.max(minY, sourceRoom.y + sourceRoom.h - 2);
        anchorY = minY + Math.floor(rng() * (maxY - minY + 1));
        anchorX = dir.dx < 0 ? sourceRoom.x : sourceRoom.x + sourceRoom.w - 1;
      }

      if (roomGrid[anchorY]?.[anchorX] !== sourceRoom.id) continue;

      const candidates = [
        { w: chamberRoll.entry.w, h: chamberRoll.entry.h, shape: chamberRoll.entry.shape },
        { w: 4, h: 4, shape: 'square' },
        { w: 4, h: 3, shape: 'rectangle' },
        { w: 3, h: 4, shape: 'rectangle' },
      ];

      for (const cand of candidates) {
        const corridorCells = [];
        let corridorClear = true;

        for (let step = 1; step <= length; step += 1) {
          const cx = anchorX + dir.dx * step;
          const cy = anchorY + dir.dy * step;

          for (let wIdx = 0; wIdx < widthTiles; wIdx += 1) {
            const px = dir.dx === 0 ? cx + wIdx : cx;
            const py = dir.dy === 0 ? cy + wIdx : cy;
            if (!inBounds(px, py) || grid[py][px] !== CELL_VOID) {
              corridorClear = false;
              break;
            }
            const perp1x = dir.dx === 0 ? px - 1 : px;
            const perp1y = dir.dy === 0 ? py - 1 : py;
            const perp2x = dir.dx === 0 ? px + 1 : px;
            const perp2y = dir.dy === 0 ? py + 1 : py;
            if (
              step > 1 &&
              step < length &&
              ((roomGrid[perp1y]?.[perp1x] && roomGrid[perp1y][perp1x] !== sourceRoom.id) ||
                (roomGrid[perp2y]?.[perp2x] && roomGrid[perp2y][perp2x] !== sourceRoom.id))
            ) {
              corridorClear = false;
              break;
            }
            corridorCells.push({ x: px, y: py });
          }
          if (!corridorClear) break;
        }

        if (!corridorClear || corridorCells.length === 0) continue;

        const endX = anchorX + dir.dx * (length + 1);
        const endY = anchorY + dir.dy * (length + 1);

        let rx;
        let ry;
        if (dir.dx === 1) {
          rx = endX;
          ry = endY - Math.floor(cand.h / 2);
        } else if (dir.dx === -1) {
          rx = endX - cand.w + 1;
          ry = endY - Math.floor(cand.h / 2);
        } else if (dir.dy === 1) {
          rx = endX - Math.floor(cand.w / 2);
          ry = endY;
        } else {
          rx = endX - Math.floor(cand.w / 2);
          ry = endY - cand.h + 1;
        }

        if (!canPlaceRoom(rx, ry, cand.w, cand.h)) continue;

        const entryLocalX = endX - rx;
        const entryLocalY = endY - ry;
        if (!isCellCarvedForShape(cand.shape, entryLocalX, entryLocalY, cand.w, cand.h)) {
          continue;
        }

        let nextBaseElevation = 0;
        let arch3D = null;
        let archTrace = '';

        if (is3D) {
          const parentElev = sourceRoom.baseElevation ?? 0;
          const elevCap = totalFloors > 1 ? 1 : 2;
          const elevRoll = rng();
          if (elevRoll < 0.28 && parentElev < elevCap) {
            nextBaseElevation = parentElev + 1;
          } else if (elevRoll < 0.56 && parentElev > -elevCap) {
            nextBaseElevation = parentElev - 1;
          } else {
            nextBaseElevation = parentElev;
          }

          if (cand.w >= 4 && cand.h >= 4) {
            const archRoll = rollTable(rng, 20, CHAMBER_3D_ARCHITECTURE_TABLE);
            arch3D = archRoll.entry;
            archTrace = ` · 3D d20 (${archRoll.roll}): ${archRoll.entry.label}`;
          } else {
            arch3D = CHAMBER_3D_ARCHITECTURE_TABLE[0];
          }
        }

        const newRoom = carveRoom({
          x: rx,
          y: ry,
          w: cand.w,
          h: cand.h,
          shape: cand.shape,
          isStartingArea: false,
          hasStairs: false,
          baseElevation: nextBaseElevation,
          architecture3D: arch3D,
          rollTrace: `Passage d20 (${passageRoll.roll}) · Door d20 (${doorRoll.roll}) · Chamber d20 (${chamberRoll.roll})${archTrace}`,
        });

        const doorCell = {
          x: anchorX + dir.dx * length,
          y: anchorY + dir.dy * length,
        };

        addConnection({
          fromRoom: sourceRoom,
          toRoom: newRoom,
          corridorCells,
          widthTiles,
          doorCell,
          dir,
          doorRoll,
          isLoop: false,
        });

        rollLog.push(
          `Room ${newRoom.number} (L${floorNumber}): ${passageRoll.entry.label}, ${doorRoll.entry.label} → ${chamberRoll.entry.label}`
        );

        frontier.push(newRoom);
        if (sourceRoom.exits.length >= 3) {
          const idx = frontier.indexOf(sourceRoom);
          if (idx !== -1) frontier.splice(idx, 1);
        }

        placed = true;
        break;
      }

      if (placed) break;
    }
  }

  // 3. Tactical loop corridors / secret doors
  const maxLoops = sizeId === 'small' ? 1 : sizeId === 'medium' ? 2 : 3;
  let loopsAdded = 0;

  for (let i = 0; i < rooms.length && loopsAdded < maxLoops; i += 1) {
    for (let j = i + 2; j < rooms.length && loopsAdded < maxLoops; j += 1) {
      const a = rooms[i];
      const b = rooms[j];
      if (connectedPairs.has(pairKey(a.id, b.id))) continue;

      const overlapYStart = Math.max(a.y + 1, b.y + 1);
      const overlapYEnd = Math.min(a.y + a.h - 2, b.y + b.h - 2);
      if (overlapYStart <= overlapYEnd) {
        const left = a.x < b.x ? a : b;
        const right = a.x < b.x ? b : a;
        const gap = right.x - (left.x + left.w);
        if (gap >= 1 && gap <= 5) {
          const y = Math.floor((overlapYStart + overlapYEnd) / 2);
          let clear = true;
          const cells = [];
          for (let x = left.x + left.w; x < right.x; x += 1) {
            if (grid[y][x] !== CELL_VOID) {
              clear = false;
              break;
            }
            cells.push({ x, y });
          }
          if (
            clear &&
            cells.length > 0 &&
            roomGrid[y]?.[left.x + left.w - 1] === left.id &&
            roomGrid[y]?.[right.x] === right.id
          ) {
            const isSecretLoop = loopsAdded === 0 || rng() < 0.45;
            const doorRoll = isSecretLoop
              ? { roll: 20, sides: 20, entry: DOOR_TYPE_TABLE[DOOR_TYPE_TABLE.length - 1] }
              : rollTable(rng, 20, DOOR_TYPE_TABLE);
            addConnection({
              fromRoom: left,
              toRoom: right,
              corridorCells: cells,
              widthTiles: 1,
              doorCell: cells[Math.floor(cells.length / 2)],
              dir: DIRECTIONS.find((d) => d.name === 'East'),
              doorRoll,
              isLoop: true,
            });
            loopsAdded += 1;
            continue;
          }
        }
      }

      const overlapXStart = Math.max(a.x + 1, b.x + 1);
      const overlapXEnd = Math.min(a.x + a.w - 2, b.x + b.w - 2);
      if (overlapXStart <= overlapXEnd) {
        const top = a.y < b.y ? a : b;
        const bottom = a.y < b.y ? b : a;
        const gap = bottom.y - (top.y + top.h);
        if (gap >= 1 && gap <= 5) {
          const x = Math.floor((overlapXStart + overlapXEnd) / 2);
          let clear = true;
          const cells = [];
          for (let y = top.y + top.h; y < bottom.y; y += 1) {
            if (grid[y][x] !== CELL_VOID) {
              clear = false;
              break;
            }
            cells.push({ x, y });
          }
          if (
            clear &&
            cells.length > 0 &&
            roomGrid[top.y + top.h - 1]?.[x] === top.id &&
            roomGrid[bottom.y]?.[x] === bottom.id
          ) {
            const isSecretLoop = loopsAdded === 0 || rng() < 0.45;
            const doorRoll = isSecretLoop
              ? { roll: 20, sides: 20, entry: DOOR_TYPE_TABLE[DOOR_TYPE_TABLE.length - 1] }
              : rollTable(rng, 20, DOOR_TYPE_TABLE);
            addConnection({
              fromRoom: top,
              toRoom: bottom,
              corridorCells: cells,
              widthTiles: 1,
              doorCell: cells[Math.floor(cells.length / 2)],
              dir: DIRECTIONS.find((d) => d.name === 'South'),
              doorRoll,
              isLoop: true,
            });
            loopsAdded += 1;
          }
        }
      }
    }
  }

  // 4. Deepest floor gets descending stairs marker on farthest room (single-floor or bottom level)
  if (floorIndex === totalFloors - 1 && rooms.length >= 4) {
    const startCx = anchorRoom.x + anchorRoom.w / 2;
    const startCy = anchorRoom.y + anchorRoom.h / 2;
    const farthest = [...rooms]
      .filter((r) => !r.isStartingArea && r.id !== anchorRoom.id)
      .sort((a, b) => {
        const da = Math.hypot(a.x + a.w / 2 - startCx, a.y + a.h / 2 - startCy);
        const db = Math.hypot(b.x + b.w / 2 - startCx, b.y + b.h / 2 - startCy);
        return db - da;
      })[0];

    if (farthest) {
      const stairRoll = rollTable(rng, 10, STAIRS_TABLE);
      const stairObj = {
        id: `stair-${counters.stairNumber++}`,
        floorIndex,
        x: farthest.x + Math.floor(farthest.w / 2),
        y: farthest.y + Math.floor(farthest.h / 2),
        roomId: farthest.id,
        direction: 'down',
        label: stairRoll.entry.label,
      };
      stairs.push(stairObj);
      farthest.hasStairs = true;
      farthest.stairsInfo = stairObj;
    }
  }

  return {
    index: floorIndex,
    number: floorNumber,
    label: floorLabel,
    baseDepthFt,
    grid,
    roomGrid,
    elevationGrid,
    rooms,
    corridors,
    doors,
    stairs,
    rollLog,
  };
}

function pickPrimaryShaftCoord(level) {
  // Prefer a non-starting chamber near the middle of the level so lower floors overlap cleanly
  const candidates = level.rooms.filter((r) => !r.isStartingArea && r.w >= 4 && r.h >= 4);
  const chosen = candidates[Math.floor(candidates.length / 2)] || level.rooms[0];
  const cx = chosen.x + Math.floor(chosen.w / 2);
  const cy = chosen.y + Math.floor(chosen.h / 2);
  return { x: cx, y: cy, roomId: chosen.id };
}

export const DUNGEON_CR_TIERS = [
  { value: 2, label: 'CR 0–4', description: 'Tier 1: Local Heroes' },
  { value: 7, label: 'CR 5–10', description: 'Tier 2: Heroes of the Realm' },
  { value: 13, label: 'CR 11–16', description: 'Tier 3: Masters of the Realm' },
  { value: 18, label: 'CR 17+', description: 'Tier 4: Masters of the World' },
];

export default class DungeonArchitectService extends Service {
  @service treasureRoller;

  themes = DUNGEON_THEMES;
  sizes = DUNGEON_SIZES;
  crTiers = DUNGEON_CR_TIERS;

  createRandomSeed(themeId = 'crypt') {
    const prefix = String(themeId || 'DELVE').toUpperCase().slice(0, 6);
    const num = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${num}`;
  }

  generate({
    themeId = 'crypt',
    sizeId = 'medium',
    seed,
    cr = 2,
    enable3D = false,
    floorCount = 1,
  } = {}) {
    const theme = getThemeById(themeId);
    const size = getSizeById(sizeId);
    const is3D = Boolean(enable3D);
    const resolvedFloors = is3D
      ? Math.max(1, Math.min(3, Number.parseInt(String(floorCount), 10) || 1))
      : 1;
    const resolvedSeed =
      (seed && String(seed).trim()) || this.createRandomSeed(theme.id);
    const rng = createRng(
      `${resolvedSeed}:${size.id}:${is3D ? `3d-f${resolvedFloors}` : '2d'}`
    );

    const gridW = size.gridWidth;
    const gridH = size.gridHeight;

    const counters = {
      roomNumber: 1,
      corridorNumber: 1,
      doorNumber: 1,
      stairNumber: 1,
    };

    const baseTarget =
      size.minRooms + Math.floor(rng() * (size.maxRooms - size.minRooms + 1));
    const perFloorTarget =
      resolvedFloors === 1
        ? baseTarget
        : Math.max(4, Math.min(9, Math.round((baseTarget * 1.15) / resolvedFloors) + 2));

    const rawLevels = [];
    const rawShafts = [];
    let primaryShaftCoord = null;

    for (let f = 0; f < resolvedFloors; f += 1) {
      const level = generateSingleFloor({
        rng,
        gridW,
        gridH,
        targetRooms: perFloorTarget,
        is3D,
        floorIndex: f,
        totalFloors: resolvedFloors,
        anchorCoords: primaryShaftCoord,
        counters,
        sizeId: size.id,
      });

      rawLevels.push(level);

      if (f === 0 && resolvedFloors > 1) {
        primaryShaftCoord = pickPrimaryShaftCoord(level);
      }
    }

    // Connect multi-floor overlapping chambers via Spiral Staircase Shafts
    if (resolvedFloors > 1 && primaryShaftCoord) {
      const primaryRoomIds = {};
      const primaryFloors = [];

      rawLevels.forEach((level) => {
        const rId = level.roomGrid[primaryShaftCoord.y]?.[primaryShaftCoord.x];
        if (rId) {
          primaryFloors.push(level.index);
          primaryRoomIds[level.index] = rId;
          // Ensure landing tile is solid walkable room floor (never pillar/chasm)
          level.grid[primaryShaftCoord.y][primaryShaftCoord.x] = CELL_ROOM;
          const room = level.rooms.find((r) => r.id === rId);
          if (room) {
            level.elevationGrid[primaryShaftCoord.y][primaryShaftCoord.x] =
              room.baseElevation ?? 0;
          }
        }
      });

      if (primaryFloors.length >= 2) {
        rawShafts.push({
          id: 'shaft-1',
          x: primaryShaftCoord.x,
          y: primaryShaftCoord.y,
          kind: 'spiral-staircase',
          label:
            primaryFloors.length === 3
              ? 'Grand Spiral Staircase (Levels 1–3)'
              : 'Spiral Staircase (Level 1 ↔ Level 2)',
          floors: primaryFloors,
          roomIdsByFloor: primaryRoomIds,
        });
      }

      // Add up to 1 secondary overlapping spiral staircase per adjacent floor pair for 3D loops
      for (let f = 0; f < resolvedFloors - 1; f += 1) {
        const upper = rawLevels[f];
        const lower = rawLevels[f + 1];
        const candidates = [];

        for (let y = 2; y < gridH - 2; y += 1) {
          for (let x = 2; x < gridW - 2; x += 1) {
            const uRoomId = upper.roomGrid[y][x];
            const lRoomId = lower.roomGrid[y][x];
            if (!uRoomId || !lRoomId) continue;
            if (upper.grid[y][x] !== CELL_ROOM || lower.grid[y][x] !== CELL_ROOM) {
              continue;
            }
            const farFromExisting = rawShafts.every(
              (s) => Math.hypot(s.x - x, s.y - y) >= 5
            );
            if (!farFromExisting) continue;
            // Avoid duplicating vertical link between already-linked rooms
            const alreadyLinked = rawShafts.some(
              (s) =>
                s.roomIdsByFloor[f] === uRoomId &&
                s.roomIdsByFloor[f + 1] === lRoomId
            );
            if (alreadyLinked) continue;
            candidates.push({ x, y, uRoomId, lRoomId });
          }
        }

        if (candidates.length > 0) {
          const picked = pickFrom(rng, candidates);
          rawShafts.push({
            id: `shaft-${rawShafts.length + 1}`,
            x: picked.x,
            y: picked.y,
            kind: 'spiral-staircase',
            label: `Secondary Spiral Staircase (Level ${f + 1} ↔ Level ${f + 2})`,
            floors: [f, f + 1],
            roomIdsByFloor: {
              [f]: picked.uRoomId,
              [f + 1]: picked.lRoomId,
            },
          });
        }
      }

      // Wire vertical spiral staircase exits onto connected rooms
      const allRawRoomsById = new Map(
        rawLevels.flatMap((lvl) => lvl.rooms.map((r) => [r.id, r]))
      );

      rawShafts.forEach((shaft) => {
        const sortedFloors = [...shaft.floors].sort((a, b) => a - b);
        for (let i = 0; i < sortedFloors.length - 1; i += 1) {
          const upperFloor = sortedFloors[i];
          const lowerFloor = sortedFloors[i + 1];
          const upperRoom = allRawRoomsById.get(shaft.roomIdsByFloor[upperFloor]);
          const lowerRoom = allRawRoomsById.get(shaft.roomIdsByFloor[lowerFloor]);
          if (!upperRoom || !lowerRoom) continue;

          const shaftDoor = {
            id: `shaft-door-${shaft.id}-${upperFloor}-${lowerFloor}`,
            floorIndex: upperFloor,
            x: shaft.x,
            y: shaft.y,
            orientation: 'vertical',
            type: 'spiral-stair',
            label: 'Spiral Staircase',
            isLocked: false,
            isSecret: false,
            dc: null,
            roomIds: [upperRoom.id, lowerRoom.id],
          };

          const deltaFt = (lowerFloor - upperFloor) * FLOOR_DEPTH_STEP_FT;

          upperRoom.exits.push({
            direction: 'Down',
            toRoomId: lowerRoom.id,
            toRoomNumber: lowerRoom.number,
            toFloorNumber: lowerRoom.floorNumber,
            isVertical: true,
            shaftId: shaft.id,
            door: shaftDoor,
            corridorLengthFt: 0,
            corridorWidthFt: 5,
            elevationDeltaFt: -deltaFt,
          });

          lowerRoom.exits.push({
            direction: 'Up',
            toRoomId: upperRoom.id,
            toRoomNumber: upperRoom.number,
            toFloorNumber: upperRoom.floorNumber,
            isVertical: true,
            shaftId: shaft.id,
            door: shaftDoor,
            corridorLengthFt: 0,
            corridorWidthFt: 5,
            elevationDeltaFt: deltaFt,
          });

          const spanText =
            sortedFloors.length === 3
              ? 'A tall stone spiral staircase winds continuously through all three levels of the dungeon.'
              : `A stone spiral staircase connects Level ${upperFloor + 1} directly to Level ${lowerFloor + 1}.`;

          upperRoom.shaftNote = spanText;
          lowerRoom.shaftNote = spanText;
        }
      });
    }

    // Guarantee at least one Hoard-stocked treasure room across the dungeon
    const allRoomsFlat = rawLevels.flatMap((lvl) => lvl.rooms);
    const hasTreasureRoom = allRoomsFlat.some(
      (r) =>
        r.contentsBase.category === 'treasure' ||
        r.contentsBase.category === 'encounter-treasure'
    );
    if (!hasTreasureRoom && allRoomsFlat.length > 1) {
      const targetRoom = allRoomsFlat[allRoomsFlat.length - 1];
      const guardedEntry =
        CHAMBER_CONTENTS_TABLE.find((row) => row.category === 'encounter-treasure') ??
        CHAMBER_CONTENTS_TABLE[2];
      targetRoom.contentsBase = guardedEntry;
      targetRoom.contentsRoll = 'd100 (60)';
    }

    // In 3D mode, guarantee at least 2 signature 3D vertical rooms across the dungeon
    if (is3D) {
      const signature3D = allRoomsFlat.filter(
        (r) => !r.isStartingArea && r.architecture3D && r.architecture3D.type !== 'flat'
      );
      if (signature3D.length < 2) {
        const candidates = allRoomsFlat.filter(
          (r) =>
            !r.isStartingArea &&
            r.w >= 4 &&
            r.h >= 4 &&
            (!r.architecture3D || r.architecture3D.type === 'flat')
        );
        const specialEntries = CHAMBER_3D_ARCHITECTURE_TABLE.filter(
          (entry) => entry.type !== 'flat'
        );
        for (let idx = 0; idx < candidates.length && signature3D.length + idx < 2; idx += 1) {
          const r = candidates[idx];
          const lvl = rawLevels[r.floorIndex];
          r.architecture3D = specialEntries[idx % specialEntries.length];
          sculptRoom3D(r, lvl.grid, lvl.roomGrid, lvl.elevationGrid, rng);
          // Re-protect any shaft tiles inside this room
          rawShafts.forEach((shaft) => {
            if (shaft.roomIdsByFloor[r.floorIndex] === r.id) {
              lvl.grid[shaft.y][shaft.x] = CELL_ROOM;
              lvl.elevationGrid[shaft.y][shaft.x] = r.baseElevation ?? 0;
            }
          });
        }
      }
    }

    // 5. Unified bounding box across ALL floors so overlapping (x, y) coordinates align perfectly
    let minX = gridW;
    let minY = gridH;
    let maxX = 0;
    let maxY = 0;
    rawLevels.forEach((lvl) => {
      for (let y = 0; y < gridH; y += 1) {
        for (let x = 0; x < gridW; x += 1) {
          if (lvl.grid[y][x] !== CELL_VOID) {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }
    });

    const pad = 2;
    const offsetX = Math.max(0, minX - pad);
    const offsetY = Math.max(0, minY - pad);
    const trimmedW = Math.min(gridW, maxX + pad + 1) - offsetX;
    const trimmedH = Math.min(gridH, maxY + pad + 1) - offsetY;

    const shiftedShafts = rawShafts.map((shaft) => ({
      ...shaft,
      x: shaft.x - offsetX,
      y: shaft.y - offsetY,
    }));

    const trimmedLevels = rawLevels.map((lvl) => {
      const trimmedGrid = Array.from({ length: trimmedH }, (_, y) =>
        lvl.grid[y + offsetY].slice(offsetX, offsetX + trimmedW)
      );
      const trimmedRoomGrid = Array.from({ length: trimmedH }, (_, y) =>
        lvl.roomGrid[y + offsetY].slice(offsetX, offsetX + trimmedW)
      );
      const trimmedElevationGrid = Array.from({ length: trimmedH }, (_, y) =>
        lvl.elevationGrid[y + offsetY].slice(offsetX, offsetX + trimmedW)
      );

      const shiftedDoors = lvl.doors.map((door) => ({
        ...door,
        x: door.x - offsetX,
        y: door.y - offsetY,
      }));
      const doorMap = new Map(shiftedDoors.map((d) => [d.id, d]));

      const shiftedRooms = lvl.rooms.map((room) => ({
        ...room,
        x: room.x - offsetX,
        y: room.y - offsetY,
        stairsInfo: room.stairsInfo
          ? {
              ...room.stairsInfo,
              x: room.stairsInfo.x - offsetX,
              y: room.stairsInfo.y - offsetY,
            }
          : null,
        exits: room.exits.map((exit) => ({
          ...exit,
          door: exit.isVertical
            ? {
                ...exit.door,
                x: exit.door.x - offsetX,
                y: exit.door.y - offsetY,
              }
            : (doorMap.get(exit.door.id) ?? exit.door),
        })),
      }));

      const shiftedCorridors = lvl.corridors.map((c) => ({
        ...c,
        cells: c.cells.map((cell) => ({
          x: cell.x - offsetX,
          y: cell.y - offsetY,
        })),
      }));

      const shiftedStairs = lvl.stairs.map((s) => ({
        ...s,
        x: s.x - offsetX,
        y: s.y - offsetY,
      }));

      const bounds = computeElevationBounds(trimmedGrid, trimmedElevationGrid);

      return {
        index: lvl.index,
        number: lvl.number,
        label: lvl.label,
        baseDepthFt: lvl.baseDepthFt,
        grid: trimmedGrid,
        roomGrid: trimmedRoomGrid,
        elevationGrid: trimmedElevationGrid,
        ...bounds,
        rooms: shiftedRooms,
        corridors: shiftedCorridors,
        doors: shiftedDoors,
        stairs: shiftedStairs,
      };
    });

    const primaryLevel = trimmedLevels[0];
    const combinedRooms = trimmedLevels.flatMap((l) => l.rooms);
    const combinedCorridors = trimmedLevels.flatMap((l) => l.corridors);
    const combinedDoors = trimmedLevels.flatMap((l) => l.doors);
    const combinedStairs = trimmedLevels.flatMap((l) => l.stairs);
    const combinedRollLog = rawLevels.flatMap((l) => l.rollLog);

    const minGlobalFt = Math.min(
      ...trimmedLevels.map((l) => l.baseDepthFt + l.minElevation * 5)
    );
    const maxGlobalFt = Math.max(
      ...trimmedLevels.map((l) => l.baseDepthFt + l.maxElevation * 5)
    );
    const totalElevationSpanFt = maxGlobalFt - minGlobalFt;

    const baseDungeon = {
      seed: resolvedSeed,
      cr: Number(cr) || 2,
      is3D,
      floorCount: trimmedLevels.length,
      size,
      width: trimmedW,
      height: trimmedH,
      levels: trimmedLevels,
      shafts: shiftedShafts,
      // Top-level Level 1 grids kept for backward compatibility
      grid: primaryLevel.grid,
      roomGrid: primaryLevel.roomGrid,
      elevationGrid: primaryLevel.elevationGrid,
      minElevation: primaryLevel.minElevation,
      maxElevation: primaryLevel.maxElevation,
      elevationSpanFt: totalElevationSpanFt,
      rooms: combinedRooms,
      corridors: combinedCorridors,
      doors: combinedDoors,
      stairs: combinedStairs,
      rollLog: combinedRollLog,
    };

    const themedDungeon = this.applyTheme(baseDungeon, theme.id);
    return this.stockTreasure(themedDungeon, baseDungeon.cr);
  }

  _rollTreasureForRoom(room, cr, forcedType = null) {
    if (!this.treasureRoller?.isReady) return null;
    const category = room.contents?.category || room.contentsBase?.category;

    if (forcedType === 'hoard') {
      return this.treasureRoller.rollHoard(cr);
    }
    if (forcedType === 'individual') {
      return this.treasureRoller.rollIndividual(cr);
    }

    if (category === 'encounter-treasure' || category === 'treasure') {
      return this.treasureRoller.rollHoard(cr);
    }
    if (category === 'encounter') {
      return this.treasureRoller.rollIndividual(cr);
    }
    return null;
  }

  stockTreasure(dungeon, cr = 2) {
    if (!dungeon) return null;
    const resolvedCr = Number.parseInt(String(cr), 10);
    const safeCr = Number.isNaN(resolvedCr) ? 2 : resolvedCr;

    const stockedRooms = dungeon.rooms.map((room) => ({
      ...room,
      treasure: this._rollTreasureForRoom(room, safeCr),
    }));

    const roomById = new Map(stockedRooms.map((r) => [r.id, r]));
    const updatedLevels = (dungeon.levels || []).map((lvl) => ({
      ...lvl,
      rooms: lvl.rooms.map((r) => roomById.get(r.id) ?? r),
    }));

    return {
      ...dungeon,
      cr: safeCr,
      rooms: stockedRooms,
      levels: updatedLevels,
    };
  }

  rerollRoomTreasure(dungeon, roomId, type = null, cr = null) {
    if (!dungeon || !roomId) return dungeon;
    const resolvedCr = cr ?? dungeon.cr ?? 2;

    const updatedRooms = dungeon.rooms.map((room) => {
      if (room.id !== roomId) return room;
      const effectiveType =
        type ||
        room.treasure?.type ||
        (room.contents?.category === 'encounter' ? 'individual' : 'hoard');
      return {
        ...room,
        treasure: this._rollTreasureForRoom(room, resolvedCr, effectiveType),
      };
    });

    const roomById = new Map(updatedRooms.map((r) => [r.id, r]));
    const updatedLevels = (dungeon.levels || []).map((lvl) => ({
      ...lvl,
      rooms: lvl.rooms.map((r) => roomById.get(r.id) ?? r),
    }));

    return {
      ...dungeon,
      rooms: updatedRooms,
      levels: updatedLevels,
    };
  }

  applyTheme(dungeon, themeId) {
    if (!dungeon) return null;
    const theme = getThemeById(themeId);
    const flavorRng = createRng(`${dungeon.seed}:theme:${theme.id}`);

    const prefix = pickFrom(flavorRng, theme.titlePrefixes);
    const noun = pickFrom(flavorRng, theme.titleNouns);
    const title = `The ${prefix} ${noun}`;

    const flavoredRooms = dungeon.rooms.map((room) =>
      composeRoomFlavor(room, theme, flavorRng)
    );

    const roomById = new Map(flavoredRooms.map((r) => [r.id, r]));

    const enrichedRooms = flavoredRooms.map((room) => ({
      ...room,
      exits: room.exits.map((exit) => {
        const target = roomById.get(exit.toRoomId);
        const dirName =
          exit.direction ||
          (target
            ? directionFromDelta(
                target.x + target.w / 2 - (room.x + room.w / 2),
                target.y + target.h / 2 - (room.y + room.h / 2)
              )
            : oppositeDirection('North'));
        return {
          ...exit,
          direction: dirName,
          toRoomName: target?.name ?? `Room ${exit.toRoomNumber}`,
        };
      }),
    }));

    const enrichedById = new Map(enrichedRooms.map((r) => [r.id, r]));
    const enrichedLevels = (dungeon.levels || []).map((lvl) => ({
      ...lvl,
      rooms: lvl.rooms.map((r) => enrichedById.get(r.id) ?? r),
    }));

    const totalAreaSqFt = enrichedRooms.reduce((sum, r) => sum + r.areaSqFt, 0);
    const encounterCount = enrichedRooms.filter(
      (r) =>
        r.contents.category === 'encounter' ||
        r.contents.category === 'encounter-treasure'
    ).length;
    const hazardCount = enrichedRooms.filter(
      (r) => r.contents.category === 'hazard'
    ).length;
    const trickCount = enrichedRooms.filter(
      (r) => r.contents.category === 'trick'
    ).length;
    const treasureCount = enrichedRooms.filter(
      (r) =>
        r.contents.category === 'treasure' ||
        r.contents.category === 'encounter-treasure'
    ).length;
    const secretDoorCount = dungeon.doors.filter((d) => d.isSecret).length;
    const verticalRoomsCount = enrichedRooms.filter(
      (r) => r.architecture3D && r.architecture3D.type !== 'flat'
    ).length;

    const floorNote =
      dungeon.floorCount > 1
        ? ` across ${dungeon.floorCount} stacked levels linked by ${dungeon.shafts.length} spiral ${dungeon.shafts.length === 1 ? 'staircase' : 'staircases'}`
        : '';
    const elevNote =
      dungeon.is3D && dungeon.elevationSpanFt > 0
        ? ` (${dungeon.elevationSpanFt} ft vertical span)`
        : '';

    return {
      ...dungeon,
      theme,
      title,
      overview: `${theme.summary} Spans ${enrichedRooms.length} interconnected chambers${floorNote} covering ${totalAreaSqFt.toLocaleString()} sq ft${elevNote}.`,
      rooms: enrichedRooms,
      levels: enrichedLevels,
      stats: {
        chambers: enrichedRooms.length,
        corridors: dungeon.corridors.length,
        doors: dungeon.doors.length,
        secretDoors: secretDoorCount,
        encounters: encounterCount,
        hazards: hazardCount,
        tricks: trickCount,
        treasures: treasureCount,
        verticalRooms: verticalRoomsCount,
        floors: dungeon.floorCount ?? 1,
        shafts: (dungeon.shafts || []).length,
        elevationSpanFt: dungeon.elevationSpanFt ?? 0,
        totalAreaSqFt,
      },
    };
  }

  /**
   * Computes a Player View projection across all levels that hides any room
   * (and any lower floor / spiral staircase) only reachable behind a secret door.
   */
  getPlayerVisibleDungeon(dungeon) {
    if (!dungeon || !dungeon.rooms?.length) return dungeon;

    const roomById = new Map(dungeon.rooms.map((r) => [r.id, r]));
    const startRoom = dungeon.rooms[0];
    const visibleRoomIds = new Set([startRoom.id]);
    const queue = [startRoom];

    while (queue.length > 0) {
      const current = queue.shift();
      for (const exit of current.exits || []) {
        if (exit.door?.isSecret) continue;
        if (!visibleRoomIds.has(exit.toRoomId)) {
          const nextRoom = roomById.get(exit.toRoomId);
          if (nextRoom) {
            visibleRoomIds.add(nextRoom.id);
            queue.push(nextRoom);
          }
        }
      }
    }

    const doorById = new Map((dungeon.doors || []).map((d) => [d.id, d]));

    const sourceLevels = dungeon.levels?.length
      ? dungeon.levels
      : [
          {
            index: 0,
            number: 1,
            label: 'Level 1 · Entry Level',
            baseDepthFt: 0,
            grid: dungeon.grid,
            roomGrid: dungeon.roomGrid,
            elevationGrid: dungeon.elevationGrid,
            rooms: dungeon.rooms,
            corridors: dungeon.corridors,
            doors: dungeon.doors,
            stairs: dungeon.stairs,
          },
        ];

    const visibleLevels = sourceLevels.map((lvl) => {
      const lvlVisibleCorridors = (lvl.corridors || []).filter((corridor) => {
        const door = doorById.get(corridor.doorId);
        if (door?.isSecret) return false;
        return (
          visibleRoomIds.has(corridor.fromRoomId) &&
          visibleRoomIds.has(corridor.toRoomId)
        );
      });

      const lvlVisibleDoors = (lvl.doors || []).filter((door) => {
        if (door.isSecret) return false;
        const ends = door.roomIds || [];
        return ends.length > 0 && ends.every((id) => visibleRoomIds.has(id));
      });

      const lvlVisibleStairs = (lvl.stairs || []).filter((stair) =>
        visibleRoomIds.has(stair.roomId)
      );

      const lvlVisibleRooms = (lvl.rooms || [])
        .filter((room) => visibleRoomIds.has(room.id))
        .map((room) => ({
          ...room,
          exits: (room.exits || []).filter(
            (exit) => !exit.door?.isSecret && visibleRoomIds.has(exit.toRoomId)
          ),
        }));

      const visibleGrid = Array.from({ length: dungeon.height }, (_, y) =>
        Array.from({ length: dungeon.width }, (_, x) => {
          const rId = lvl.roomGrid[y]?.[x];
          if (rId && visibleRoomIds.has(rId)) {
            return lvl.grid[y][x];
          }
          return CELL_VOID;
        })
      );

      const visibleRoomGrid = Array.from({ length: dungeon.height }, (_, y) =>
        Array.from({ length: dungeon.width }, (_, x) => {
          const rId = lvl.roomGrid[y]?.[x];
          return rId && visibleRoomIds.has(rId) ? rId : null;
        })
      );

      const visibleElevationGrid = Array.from({ length: dungeon.height }, (_, y) =>
        Array.from({ length: dungeon.width }, (_, x) => {
          const rId = lvl.roomGrid[y]?.[x];
          if (rId && visibleRoomIds.has(rId)) {
            return lvl.elevationGrid?.[y]?.[x] ?? 0;
          }
          return 0;
        })
      );

      lvlVisibleCorridors.forEach((corridor) => {
        (corridor.cells || []).forEach(({ x, y }) => {
          if (visibleGrid[y]?.[x] === CELL_VOID) {
            visibleGrid[y][x] = CELL_CORRIDOR;
            visibleElevationGrid[y][x] = lvl.elevationGrid?.[y]?.[x] ?? 0;
          }
        });
      });

      const bounds = computeElevationBounds(visibleGrid, visibleElevationGrid);

      return {
        ...lvl,
        grid: visibleGrid,
        roomGrid: visibleRoomGrid,
        elevationGrid: visibleElevationGrid,
        ...bounds,
        rooms: lvlVisibleRooms,
        corridors: lvlVisibleCorridors,
        doors: lvlVisibleDoors,
        stairs: lvlVisibleStairs,
      };
    });

    const activeLevels = visibleLevels.filter((lvl) => lvl.rooms.length > 0);
    const finalLevels = activeLevels.length ? activeLevels : [visibleLevels[0]];

    const visibleShafts = (dungeon.shafts || [])
      .map((shaft) => {
        const visibleFloors = shaft.floors.filter((fIdx) =>
          visibleRoomIds.has(shaft.roomIdsByFloor[fIdx])
        );
        if (visibleFloors.length < 2) return null;
        const filteredRoomMap = {};
        visibleFloors.forEach((fIdx) => {
          filteredRoomMap[fIdx] = shaft.roomIdsByFloor[fIdx];
        });
        return {
          ...shaft,
          floors: visibleFloors,
          roomIdsByFloor: filteredRoomMap,
        };
      })
      .filter(Boolean);

    const visibleRooms = finalLevels.flatMap((l) => l.rooms);
    const visibleCorridors = finalLevels.flatMap((l) => l.corridors);
    const visibleDoors = finalLevels.flatMap((l) => l.doors);
    const visibleStairs = finalLevels.flatMap((l) => l.stairs);

    const totalAreaSqFt = visibleRooms.reduce((sum, r) => sum + r.areaSqFt, 0);
    const minGlobalFt = Math.min(
      ...finalLevels.map((l) => l.baseDepthFt + l.minElevation * 5)
    );
    const maxGlobalFt = Math.max(
      ...finalLevels.map((l) => l.baseDepthFt + l.maxElevation * 5)
    );
    const visibleElevSpanFt = maxGlobalFt - minGlobalFt;
    const visibleVerticalRooms = visibleRooms.filter(
      (r) => r.architecture3D && r.architecture3D.type !== 'flat'
    ).length;

    const primaryVisible = finalLevels[0];

    return {
      ...dungeon,
      floorCount: finalLevels.length,
      levels: finalLevels,
      shafts: visibleShafts,
      grid: primaryVisible.grid,
      roomGrid: primaryVisible.roomGrid,
      elevationGrid: primaryVisible.elevationGrid,
      minElevation: primaryVisible.minElevation,
      maxElevation: primaryVisible.maxElevation,
      elevationSpanFt: visibleElevSpanFt,
      rooms: visibleRooms,
      corridors: visibleCorridors,
      doors: visibleDoors,
      stairs: visibleStairs,
      overview: `${dungeon.theme.summary} Spans ${visibleRooms.length} accessible chambers${finalLevels.length > 1 ? ` across ${finalLevels.length} levels` : ''} covering ${totalAreaSqFt.toLocaleString()} sq ft${dungeon.is3D && visibleElevSpanFt > 0 ? ` (${visibleElevSpanFt} ft elevation span)` : ''}.`,
      stats: {
        ...dungeon.stats,
        chambers: visibleRooms.length,
        corridors: visibleCorridors.length,
        doors: visibleDoors.length,
        secretDoors: 0,
        verticalRooms: visibleVerticalRooms,
        floors: finalLevels.length,
        shafts: visibleShafts.length,
        elevationSpanFt: visibleElevSpanFt,
        totalAreaSqFt,
      },
    };
  }

  formatMarkdown(dungeon, { includeSecrets = true } = {}) {
    if (!dungeon) return '';

    const source = includeSecrets
      ? dungeon
      : this.getPlayerVisibleDungeon(dungeon);

    const lines = [
      `# ${source.title}`,
      `**Theme:** ${source.theme.name} · **Size:** ${source.size.label}${source.floorCount > 1 ? ` · **Levels:** ${source.floorCount}` : ''} · **Seed:** \`${source.seed}\``,
      '',
      source.overview,
      '',
      '---',
      '',
    ];

    source.rooms.forEach((room) => {
      const startTag = room.isStartingArea ? ' (Starting Area)' : '';
      const floorTag = source.floorCount > 1 ? ` [Level ${room.floorNumber}]` : '';
      lines.push(`## Room ${room.number}: ${room.name}${floorTag}${startTag}`);
      lines.push(
        `*${room.widthFt} × ${room.heightFt} ft (${room.areaSqFt.toLocaleString()} sq ft) · ${room.ceiling}*`
      );
      lines.push('');
      lines.push(`> ${room.description}`);
      lines.push('');
      lines.push(`- **Lighting:** ${room.lighting}`);
      if (room.features.length) {
        lines.push(`- **Notable Features:** ${room.features.join(' ')}`);
      }
      if (includeSecrets) {
        lines.push(`- **Contents (${room.contents.label}):** ${room.contents.detail}`);
        if (room.contents.treasureNote) {
          lines.push(`  - *Stash Location:* ${room.contents.treasureNote}`);
        }
        if (room.treasure) {
          const coinParts = (room.treasure.coinRewards || []).map((c) =>
            currencyFormat(c.total, c.coinType)
          );
          const itemParts = (room.treasure.itemRewards || []).flatMap((group) =>
            (group.items || []).map(
              (item) => `${item.count} × ${textRewardFormat(item.count, item.name)}`
            )
          );
          const allLoot = [...coinParts, ...itemParts];
          if (allLoot.length) {
            lines.push(
              `  - **Rolled ${room.treasure.label} (CR ${room.treasure.cr}, d100 ${room.treasure.percentileRoll}):** ${allLoot.join(', ')}`
            );
          }
        }
      }
      if (room.stairsInfo) {
        lines.push(`- **Stairs:** ${room.stairsInfo.label}`);
      }
      const visibleExits = room.exits.filter(
        (exit) => includeSecrets || !exit.door.isSecret
      );
      if (visibleExits.length) {
        const exitSummary = visibleExits
          .map((exit) => {
            const dcPart = exit.door.dc ? ` (DC ${exit.door.dc})` : '';
            const floorPart =
              exit.isVertical && exit.toFloorNumber
                ? ` [Level ${exit.toFloorNumber}]`
                : '';
            return `${exit.direction}: ${exit.door.label}${dcPart} → Room ${exit.toRoomNumber} (${exit.toRoomName})${floorPart}`;
          })
          .join('; ');
        lines.push(`- **Exits:** ${exitSummary}`);
      }
      lines.push('');
    });

    return lines.join('\n');
  }
}
