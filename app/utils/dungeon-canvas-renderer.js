import {
  CELL_CHASM,
  CELL_CORRIDOR,
  CELL_PILLAR,
  CELL_ROOM,
  CELL_VOID,
} from 'dnd-treasure-generator/services/dungeon-architect';

const THEME_WALL_HEIGHT_RATIO = {
  citadel: 1.08,
  arcane: 0.96,
  overgrown: 0.88,
  cavern: 0.86,
  flooded: 0.8,
  crypt: 0.74,
};

const DM_PIP_COLORS = {
  encounter: '#c63d3d',
  'encounter-treasure': '#d97706',
  hazard: '#ca8a04',
  trick: '#6d5d8a',
  treasure: '#2e8b57',
};

export function isCarved(cell) {
  return (
    cell === CELL_ROOM ||
    cell === CELL_CORRIDOR ||
    cell === CELL_PILLAR ||
    cell === CELL_CHASM
  );
}

export function normalizeRotation(rotation = 0) {
  const snapped = Math.round((Number(rotation) || 0) / 90) * 90;
  return ((snapped % 360) + 360) % 360;
}

export function isCardinalAngle(angleDeg = 0) {
  const mod = (((Number(angleDeg) || 0) % 90) + 90) % 90;
  return mod < 0.05 || Math.abs(mod - 90) < 0.05;
}

export function getRotatedDimensions(width, height, rotation = 0) {
  const rot = normalizeRotation(rotation);
  if (rot === 90 || rot === 270) {
    return { width: height, height: width };
  }
  return { width, height };
}

/**
 * Forward-transforms an original grid tile `(gx, gy)` clockwise by `rotation`
 * degrees into view-space tile coordinates `{ x, y }`.
 */
export function rotateGridPoint(gx, gy, width, height, rotation = 0) {
  const rot = normalizeRotation(rotation);
  if (rot === 90) return { x: height - 1 - gy, y: gx };
  if (rot === 180) return { x: width - 1 - gx, y: height - 1 - gy };
  if (rot === 270) return { x: gy, y: width - 1 - gx };
  return { x: gx, y: gy };
}

/**
 * Inverse-transforms view-space tile `(vx, vy)` back to original dungeon grid
 * coordinates `{ gx, gy }`.
 */
export function unrotateGridPoint(vx, vy, width, height, rotation = 0) {
  const rot = normalizeRotation(rotation);
  if (rot === 90) return { gx: vy, gy: height - 1 - vx };
  if (rot === 180) return { gx: width - 1 - vx, gy: height - 1 - vy };
  if (rot === 270) return { gx: width - 1 - vy, gy: vx };
  return { gx: vx, gy: vy };
}

function rotate2DMatrix(matrix, width, height, rotation, fallbackValue) {
  if (!matrix) return matrix;
  const rot = normalizeRotation(rotation);
  if (rot === 0) return matrix;
  const { width: rotW, height: rotH } = getRotatedDimensions(width, height, rot);
  const out = Array.from({ length: rotH }, () => Array(rotW).fill(fallbackValue));
  for (let gy = 0; gy < height; gy += 1) {
    for (let gx = 0; gx < width; gx += 1) {
      const { x, y } = rotateGridPoint(gx, gy, width, height, rot);
      out[y][x] = matrix[gy]?.[gx] ?? fallbackValue;
    }
  }
  return out;
}

function rotateRoomBox(room, width, height, rotation) {
  const rot = normalizeRotation(rotation);
  if (rot === 0) return room;
  if (rot === 90) {
    return { ...room, x: height - (room.y + room.h), y: room.x, w: room.h, h: room.w };
  }
  if (rot === 180) {
    return {
      ...room,
      x: width - (room.x + room.w),
      y: height - (room.y + room.h),
    };
  }
  return { ...room, x: room.y, y: width - (room.x + room.w), w: room.h, h: room.w };
}

function rotateDoorObj(door, width, height, rotation) {
  const rot = normalizeRotation(rotation);
  if (rot === 0) return door;
  const pt = rotateGridPoint(door.x, door.y, width, height, rot);
  const swapOrientation = rot === 90 || rot === 270;
  const orientation = swapOrientation
    ? door.orientation === 'horizontal'
      ? 'vertical'
      : 'horizontal'
    : door.orientation;
  return { ...door, x: pt.x, y: pt.y, orientation };
}

function rotatePointObj(obj, width, height, rotation) {
  const rot = normalizeRotation(rotation);
  if (rot === 0) return obj;
  const pt = rotateGridPoint(obj.x, obj.y, width, height, rot);
  return { ...obj, x: pt.x, y: pt.y };
}

/**
 * Produces a rotated projection of a dungeon (including all stacked levels,
 * elevation grids, rooms, doors, stairs, and multi-floor shafts) so both 2D
 * Top-Down and 2.5D/3D Isometric renderers draw with exact depth sorting from
 * all four 90-degree camera angles.
 */
export function createRotatedDungeonView(dungeon, rotation = 0) {
  const rot = normalizeRotation(rotation);
  if (!dungeon || rot === 0) return dungeon;

  const { width, height } = dungeon;
  const { width: rotW, height: rotH } = getRotatedDimensions(width, height, rot);

  const rotateLevel = (lvl) => ({
    ...lvl,
    grid: rotate2DMatrix(lvl.grid, width, height, rot, CELL_VOID),
    roomGrid: rotate2DMatrix(lvl.roomGrid, width, height, rot, null),
    elevationGrid: rotate2DMatrix(lvl.elevationGrid, width, height, rot, 0),
    rooms: (lvl.rooms || []).map((r) => rotateRoomBox(r, width, height, rot)),
    doors: (lvl.doors || []).map((d) => rotateDoorObj(d, width, height, rot)),
    stairs: (lvl.stairs || []).map((s) => rotatePointObj(s, width, height, rot)),
  });

  const rotatedLevels = dungeon.levels?.length
    ? dungeon.levels.map(rotateLevel)
    : null;

  return {
    ...dungeon,
    width: rotW,
    height: rotH,
    grid: rotatedLevels
      ? rotatedLevels[0].grid
      : rotate2DMatrix(dungeon.grid, width, height, rot, CELL_VOID),
    roomGrid: rotatedLevels
      ? rotatedLevels[0].roomGrid
      : rotate2DMatrix(dungeon.roomGrid, width, height, rot, null),
    elevationGrid: rotatedLevels
      ? rotatedLevels[0].elevationGrid
      : rotate2DMatrix(dungeon.elevationGrid, width, height, rot, 0),
    levels: rotatedLevels ?? dungeon.levels,
    shafts: (dungeon.shafts || []).map((s) => rotatePointObj(s, width, height, rot)),
    rooms: rotatedLevels
      ? rotatedLevels.flatMap((l) => l.rooms)
      : (dungeon.rooms || []).map((r) => rotateRoomBox(r, width, height, rot)),
    doors: rotatedLevels
      ? rotatedLevels.flatMap((l) => l.doors)
      : (dungeon.doors || []).map((d) => rotateDoorObj(d, width, height, rot)),
    stairs: rotatedLevels
      ? rotatedLevels.flatMap((l) => l.stairs)
      : (dungeon.stairs || []).map((s) => rotatePointObj(s, width, height, rot)),
  };
}

function parseHexToRgb(colorStr) {
  if (!colorStr) return null;
  const trimmed = colorStr.trim();
  const hexMatch = trimmed.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hexMatch) {
    let hex = hexMatch[1];
    if (hex.length === 3) {
      hex = hex
        .split('')
        .map((c) => c + c)
        .join('');
    }
    return {
      r: Number.parseInt(hex.slice(0, 2), 16),
      g: Number.parseInt(hex.slice(2, 4), 16),
      b: Number.parseInt(hex.slice(4, 6), 16),
    };
  }
  const rgbMatch = trimmed.match(/^rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/i);
  if (rgbMatch) {
    return {
      r: Number.parseInt(rgbMatch[1], 10),
      g: Number.parseInt(rgbMatch[2], 10),
      b: Number.parseInt(rgbMatch[3], 10),
    };
  }
  return null;
}

function isDarkColor(colorStr) {
  const rgb = parseHexToRgb(colorStr);
  if (!rgb) return false;
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance < 0.48;
}

export function readCanvasPalette(dungeonTheme) {
  const styles =
    typeof window !== 'undefined'
      ? window.getComputedStyle(document.documentElement)
      : null;

  const getVar = (name, fallback) => {
    const val = styles?.getPropertyValue(name)?.trim();
    return val || fallback;
  };

  const bgPrimary = getVar('--color-bg-primary', '#f7f3e8');
  const bgSubtle = getVar('--bg-subtle', '#efe8d5');
  const textPrimary = getVar('--color-text-primary', '#241e18');
  const textSecondary = getVar('--color-text-secondary', '#635647');
  const accent = getVar('--color-accent', '#8b3a2b');
  const border = getVar('--color-surface-border', '#cfc3aa');
  const fontMono = getVar('--font-mono', 'monospace');
  const fontBody = getVar('--font-body', 'sans-serif');

  const dark = isDarkColor(bgPrimary);
  const themeAccent = dungeonTheme?.mapStyle?.accentHex || accent;
  const floorTint = dark
    ? dungeonTheme?.mapStyle?.darkTint || 'rgba(255, 255, 255, 0.05)'
    : dungeonTheme?.mapStyle?.lightTint || 'rgba(0, 0, 0, 0.04)';

  return {
    dark,
    voidBg: dark ? '#12141a' : '#e9e1cf',
    hatchStroke: dark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(66, 52, 36, 0.16)',
    floorBg: dark ? '#20242e' : '#fbf8ef',
    corridorBg: dark ? '#1b1f28' : '#f3ede0',
    floorTint,
    gridLine: dark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(72, 58, 42, 0.13)',
    wallStroke: dark ? '#d7dce8' : '#2c241c',
    wallNorthFace: dark ? '#313849' : '#c9bca3',
    wallWestFace: dark ? '#262b38' : '#b2a387',
    wallTopCap: dark ? '#414a5e' : '#dcd1bc',
    wallCourseStroke: dark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(44, 36, 28, 0.15)',
    cutawayLip: dark ? '#171b24' : '#96876c',
    chasmBg: dark ? '#0b0d12' : '#4a4035',
    chasmHatch: dark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 245, 225, 0.22)',
    elevHighTint: dark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 250, 235, 0.35)',
    elevLowTint: dark ? 'rgba(0, 0, 0, 0.22)' : 'rgba(54, 42, 30, 0.12)',
    pillarFill: dark ? '#343b4b' : '#b7a98e',
    pillarTop: dark ? '#4c566d' : '#dfd4be',
    pillarLeft: dark ? '#2b3140' : '#aba088',
    pillarRight: dark ? '#3a4254' : '#c7baa1',
    doorFill: dark ? '#2a303f' : '#fdfbf5',
    doorLockedFill: themeAccent,
    secretColor: accent,
    selectedFill: dark ? 'rgba(235, 180, 92, 0.24)' : 'rgba(181, 88, 42, 0.18)',
    selectedStroke: accent,
    hoverFill: dark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
    badgeBg: dark ? '#14171f' : '#fffdf7',
    badgeStroke: themeAccent,
    badgeText: textPrimary,
    mutedText: textSecondary,
    border,
    themeAccent,
    accent,
    fontMono,
    fontBody,
    bgSubtle,
  };
}

export const CORRIDOR_CEILING_FT = 10;

export function getWallHeightPxForFeet(ceilingHeightFt, metrics) {
  const feet =
    Number.isFinite(ceilingHeightFt) && ceilingHeightFt > 0
      ? ceilingHeightFt
      : CORRIDOR_CEILING_FT;
  return Math.max(10, Math.round((feet / 5) * metrics.elevStepPx));
}

function getTileWallHeightPx(gx, gy, roomGrid, roomById, metrics) {
  const rId = roomGrid?.[gy]?.[gx];
  if (rId) {
    const room = roomById.get(rId);
    if (room?.ceilingHeightFt) {
      return getWallHeightPxForFeet(room.ceilingHeightFt, metrics);
    }
    return metrics.wallH;
  }
  return getWallHeightPxForFeet(CORRIDOR_CEILING_FT, metrics);
}

/**
 * Computes isometric projection geometry metrics for a dungeon grid.
 * Uses the exact same 5-ft vertical scale (`elevStepPx`) for both floor
 * elevations and room ceiling wall heights.
 */
export function getIsometricMetrics(dungeon, tileSize) {
  const ratio = THEME_WALL_HEIGHT_RATIO[dungeon.theme?.id] ?? 0.85;
  const isoTileW = Math.max(18, Math.round((tileSize * 1.48) / 2) * 2);
  const isoTileH = Math.max(10, Math.round((isoTileW * 0.5) / 2) * 2);
  const halfW = isoTileW / 2;
  const halfH = isoTileH / 2;
  const elevStepPx = Math.max(6, Math.round(tileSize * 0.42));

  const levels = dungeon.levels?.length ? dungeon.levels : null;
  const floorCount = levels ? levels.length : 1;

  const allRooms = levels
    ? levels.flatMap((l) => l.rooms || [])
    : dungeon.rooms || [];
  const ceilingHeights = allRooms
    .map((r) => r.ceilingHeightFt)
    .filter((h) => Number.isFinite(h) && h > 0);

  const wallH = ceilingHeights.length
    ? Math.max(12, Math.round((Math.max(...ceilingHeights) / 5) * elevStepPx))
    : Math.max(12, Math.round(tileSize * ratio));

  const floorGapPx =
    floorCount > 1
      ? Math.max(Math.round(wallH + tileSize * 1.6), Math.round(tileSize * 3.8))
      : 0;

  const maxElev = levels
    ? Math.max(0, ...levels.map((l) => l.maxElevation ?? 0))
    : Math.max(0, dungeon.maxElevation ?? 0);
  const minElev = levels
    ? Math.min(0, ...levels.map((l) => l.minElevation ?? 0))
    : Math.min(0, dungeon.minElevation ?? 0);

  const topElevPad = maxElev * elevStepPx;
  const bottomElevPad = Math.abs(minElev) * elevStepPx;
  const totalFloorDropPx = (floorCount - 1) * floorGapPx;
  const marginX = Math.max(34, Math.round(tileSize * 1.4));
  const marginY = Math.max(28, Math.round(tileSize * 1.2));

  const originX = dungeon.height * halfW + marginX;
  const originY = wallH + topElevPad + marginY;
  const logicalW = (dungeon.width + dungeon.height) * halfW + marginX * 2;
  const logicalH =
    (dungeon.width + dungeon.height) * halfH +
    wallH +
    topElevPad +
    bottomElevPad +
    totalFloorDropPx +
    marginY * 2;

  return {
    isoTileW,
    isoTileH,
    halfW,
    halfH,
    wallH,
    elevStepPx,
    floorCount,
    floorGapPx,
    minElev,
    maxElev,
    marginX,
    marginY,
    originX,
    originY,
    canvasCenterX: logicalW / 2,
    canvasCenterY: originY + ((dungeon.width + dungeon.height) * halfH) / 2,
    gridCenterX: dungeon.width / 2,
    gridCenterY: dungeon.height / 2,
    logicalW,
    logicalH,
  };
}

/**
 * Projects grid coordinate `(gx, gy)` at height `elevation` under any continuous
 * clockwise camera angle `angleDeg` (matches `projectIso` exactly at 0°/90°/180°/270°).
 */
export function projectIsoAtAngle(gx, gy, elevation, angleDeg, metrics) {
  const phi = ((45 + (Number(angleDeg) || 0)) * Math.PI) / 180;
  const cosP = Math.cos(phi);
  const sinP = Math.sin(phi);
  const isoScale = metrics.halfW * Math.SQRT2;
  const dx = gx - metrics.gridCenterX;
  const dy = gy - metrics.gridCenterY;
  const rx = dx * cosP - dy * sinP;
  const ry = dx * sinP + dy * cosP;
  return {
    x: metrics.canvasCenterX + rx * isoScale,
    y: metrics.canvasCenterY + ry * (isoScale * 0.5) - elevation,
  };
}

export function getFloorBaseElevationPx(floorIndex, metrics) {
  return -(floorIndex || 0) * (metrics.floorGapPx || 0);
}

/**
 * Projects fractional or integer grid coordinates `(gx, gy)` at height `elevation`
 * (in logical pixels) to isometric canvas coordinates (North vertex of tile).
 */
export function projectIso(gx, gy, elevation, metrics) {
  return {
    x: metrics.originX + (gx - gy) * metrics.halfW,
    y: metrics.originY + (gx + gy) * metrics.halfH - elevation,
  };
}

/**
 * Inverse-projects isometric canvas logical coordinates `(cx, cy)` on the floor
 * plane (`elevation = 0`) back to integer grid tile coordinates `(gx, gy)`.
 */
export function unprojectIso(cx, cy, metrics) {
  const rx = cx - metrics.originX;
  const ry = cy - metrics.originY;
  const gx = Math.floor((rx / metrics.halfW + ry / metrics.halfH) / 2);
  const gy = Math.floor((ry / metrics.halfH - rx / metrics.halfW) / 2);
  return { gx, gy };
}

export function getCanvasDimensions(
  dungeon,
  tileSize,
  projection = 'top-down',
  rotation = 0
) {
  if (projection === 'isometric') {
    const { width, height } = isCardinalAngle(rotation)
      ? getRotatedDimensions(dungeon.width, dungeon.height, rotation)
      : { width: dungeon.width, height: dungeon.height };
    const metrics = getIsometricMetrics({ ...dungeon, width, height }, tileSize);
    return { logicalW: metrics.logicalW, logicalH: metrics.logicalH };
  }

  if (isCardinalAngle(rotation)) {
    const { width, height } = getRotatedDimensions(
      dungeon.width,
      dungeon.height,
      rotation
    );
    return {
      logicalW: width * tileSize,
      logicalH: height * tileSize,
    };
  }

  const rad = ((Number(rotation) || 0) * Math.PI) / 180;
  const absCos = Math.abs(Math.cos(rad));
  const absSin = Math.abs(Math.sin(rad));
  const baseW = dungeon.width * tileSize;
  const baseH = dungeon.height * tileSize;
  return {
    logicalW: Math.ceil(baseW * absCos + baseH * absSin),
    logicalH: Math.ceil(baseW * absSin + baseH * absCos),
  };
}

export function pointerToGridTile({
  cx,
  cy,
  dungeon,
  tileSize,
  projection = 'top-down',
  activeFloor = 'all',
  selectedRoomId = null,
  rotation = 0,
}) {
  const rot = normalizeRotation(rotation);
  const viewDungeon = rot === 0 ? dungeon : createRotatedDungeonView(dungeon, rot);

  const toOriginal = (vx, vy, floorIndex, roomId) => {
    const { gx, gy } = unrotateGridPoint(
      vx,
      vy,
      dungeon.width,
      dungeon.height,
      rot
    );
    return { gx, gy, floorIndex, roomId };
  };

  if (projection === 'isometric') {
    const metrics = getIsometricMetrics(viewDungeon, tileSize);
    const levels = viewDungeon.levels?.length
      ? viewDungeon.levels
      : [
          {
            index: 0,
            grid: viewDungeon.grid,
            roomGrid: viewDungeon.roomGrid,
            elevationGrid: viewDungeon.elevationGrid,
            minElevation: viewDungeon.minElevation ?? 0,
            maxElevation: viewDungeon.maxElevation ?? 0,
          },
        ];

    // Order floors for hit-testing: focused floor first, else selected lower floor first, then top-to-bottom
    let candidateLevels;
    if (typeof activeFloor === 'number') {
      const focused = levels.find((l) => l.index === activeFloor);
      candidateLevels = focused ? [focused] : levels;
    } else {
      const selectedRoom = selectedRoomId
        ? viewDungeon.rooms?.find((r) => r.id === selectedRoomId)
        : null;
      const selFloor = selectedRoom?.floorIndex ?? 0;
      const topDown = [...levels].sort((a, b) => a.index - b.index);
      if (selFloor > 0) {
        const focused = topDown.find((l) => l.index === selFloor);
        const others = topDown.filter((l) => l.index !== selFloor);
        candidateLevels = focused ? [focused, ...others] : topDown;
      } else {
        candidateLevels = topDown;
      }
    }

    for (const lvl of candidateLevels) {
      const floorBasePx = getFloorBaseElevationPx(lvl.index, metrics);
      const maxE = lvl.maxElevation ?? metrics.maxElev;
      const minE = lvl.minElevation ?? metrics.minElev;

      if (viewDungeon.is3D && lvl.elevationGrid) {
        for (let elev = maxE; elev >= minE; elev -= 1) {
          const totalElevPx = floorBasePx + elev * metrics.elevStepPx;
          const cand = unprojectIso(cx, cy + totalElevPx, metrics);
          if (
            cand.gx >= 0 &&
            cand.gy >= 0 &&
            cand.gx < viewDungeon.width &&
            cand.gy < viewDungeon.height &&
            isCarved(lvl.grid[cand.gy]?.[cand.gx]) &&
            (lvl.elevationGrid[cand.gy]?.[cand.gx] ?? 0) === elev
          ) {
            return toOriginal(
              cand.gx,
              cand.gy,
              lvl.index,
              lvl.roomGrid?.[cand.gy]?.[cand.gx] ?? null
            );
          }
        }
      } else {
        const cand = unprojectIso(cx, cy + floorBasePx, metrics);
        if (
          cand.gx >= 0 &&
          cand.gy >= 0 &&
          cand.gx < viewDungeon.width &&
          cand.gy < viewDungeon.height &&
          (levels.length === 1 || isCarved(lvl.grid[cand.gy]?.[cand.gx]))
        ) {
          return toOriginal(
            cand.gx,
            cand.gy,
            lvl.index,
            lvl.roomGrid?.[cand.gy]?.[cand.gx] ?? null
          );
        }
      }
    }

    return null;
  }

  const vx = Math.floor(cx / tileSize);
  const vy = Math.floor(cy / tileSize);
  if (vx < 0 || vy < 0 || vx >= viewDungeon.width || vy >= viewDungeon.height) {
    return null;
  }

  return toOriginal(vx, vy, 0, viewDungeon.roomGrid?.[vy]?.[vx] ?? null);
}

function renderTopDownContinuous(
  ctx,
  {
    dungeon,
    tileSize,
    selectedRoomId,
    hoveredRoomId,
    showGrid,
    showDmOverlay,
    angleDeg,
    palette,
  }
) {
  const tile = tileSize;
  const { logicalW, logicalH } = getCanvasDimensions(
    dungeon,
    tile,
    'top-down',
    angleDeg
  );
  const rad = (angleDeg * Math.PI) / 180;
  const mapW = dungeon.width * tile;
  const mapH = dungeon.height * tile;
  const { grid, roomGrid, width, height, rooms, doors, stairs } = dungeon;

  ctx.fillStyle = palette.voidBg;
  ctx.fillRect(0, 0, logicalW, logicalH);

  ctx.save();
  ctx.translate(logicalW / 2, logicalH / 2);
  ctx.rotate(rad);
  ctx.translate(-mapW / 2, -mapH / 2);

  // Carved floor & corridor tiles
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const cell = grid[y][x];
      if (!isCarved(cell)) continue;
      const px = x * tile;
      const py = y * tile;

      ctx.fillStyle =
        cell === CELL_CORRIDOR ? palette.corridorBg : palette.floorBg;
      ctx.fillRect(px, py, tile, tile);

      if (cell === CELL_ROOM || cell === CELL_PILLAR) {
        ctx.fillStyle = palette.floorTint;
        ctx.fillRect(px, py, tile, tile);
      }

      const rId = roomGrid[y][x];
      if (rId && rId === selectedRoomId) {
        ctx.fillStyle = palette.selectedFill;
        ctx.fillRect(px, py, tile, tile);
      } else if (rId && rId === hoveredRoomId) {
        ctx.fillStyle = palette.hoverFill;
        ctx.fillRect(px, py, tile, tile);
      }
    }
  }

  if (showGrid) {
    ctx.strokeStyle = palette.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (!isCarved(grid[y][x])) continue;
        ctx.rect(x * tile + 0.5, y * tile + 0.5, tile, tile);
      }
    }
    ctx.stroke();
  }

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (grid[y][x] !== CELL_PILLAR) continue;
      const pad = Math.max(3, Math.floor(tile * 0.18));
      ctx.fillStyle = palette.pillarFill;
      ctx.fillRect(x * tile + pad, y * tile + pad, tile - pad * 2, tile - pad * 2);
      ctx.strokeStyle = palette.wallStroke;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x * tile + pad, y * tile + pad, tile - pad * 2, tile - pad * 2);
    }
  }

  ctx.strokeStyle = palette.wallStroke;
  ctx.lineWidth = Math.max(2, Math.round(tile * 0.11));
  ctx.lineCap = 'square';
  ctx.beginPath();
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!isCarved(grid[y][x])) continue;
      const px = x * tile;
      const py = y * tile;
      if (!isCarved(grid[y - 1]?.[x])) {
        ctx.moveTo(px, py);
        ctx.lineTo(px + tile, py);
      }
      if (!isCarved(grid[y + 1]?.[x])) {
        ctx.moveTo(px, py + tile);
        ctx.lineTo(px + tile, py + tile);
      }
      if (!isCarved(grid[y]?.[x - 1])) {
        ctx.moveTo(px, py);
        ctx.lineTo(px, py + tile);
      }
      if (!isCarved(grid[y]?.[x + 1])) {
        ctx.moveTo(px + tile, py);
        ctx.lineTo(px + tile, py + tile);
      }
    }
  }
  ctx.stroke();

  if (selectedRoomId) {
    ctx.strokeStyle = palette.selectedStroke;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (roomGrid[y][x] !== selectedRoomId) continue;
        const px = x * tile;
        const py = y * tile;
        if (roomGrid[y - 1]?.[x] !== selectedRoomId) {
          ctx.moveTo(px, py);
          ctx.lineTo(px + tile, py);
        }
        if (roomGrid[y + 1]?.[x] !== selectedRoomId) {
          ctx.moveTo(px, py + tile);
          ctx.lineTo(px + tile, py + tile);
        }
        if (roomGrid[y]?.[x - 1] !== selectedRoomId) {
          ctx.moveTo(px, py);
          ctx.lineTo(px, py + tile);
        }
        if (roomGrid[y]?.[x + 1] !== selectedRoomId) {
          ctx.moveTo(px + tile, py);
          ctx.lineTo(px + tile, py + tile);
        }
      }
    }
    ctx.stroke();
  }

  stairs.forEach((stair) => {
    const px = stair.x * tile;
    const py = stair.y * tile;
    const inset = tile * 0.16;
    const stepCount = 4;
    ctx.strokeStyle = palette.wallStroke;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < stepCount; i += 1) {
      const sy = py + inset + ((tile - inset * 2) * i) / (stepCount - 1);
      const shrink =
        stair.direction === 'down' ? i * 1.4 : (stepCount - 1 - i) * 1.4;
      ctx.beginPath();
      ctx.moveTo(px + inset + shrink, sy);
      ctx.lineTo(px + tile - inset - shrink, sy);
      ctx.stroke();
    }
  });

  doors.forEach((door) => {
    if (door.isSecret && !showDmOverlay) return;
    const cx = (door.x + 0.5) * tile;
    const cy = (door.y + 0.5) * tile;
    if (door.isSecret) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-rad);
      const r = Math.max(7, tile * 0.34);
      ctx.fillStyle = palette.secretColor;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${Math.max(9, Math.round(tile * 0.42))}px ${palette.fontMono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('S', 0, 0.5);
      ctx.restore();
      return;
    }
    const longSide = tile * 0.72;
    const shortSide = Math.max(5, tile * 0.26);
    const w = door.orientation === 'horizontal' ? longSide : shortSide;
    const h = door.orientation === 'horizontal' ? shortSide : longSide;
    ctx.fillStyle = door.isLocked ? palette.doorLockedFill : palette.doorFill;
    ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
    ctx.strokeStyle = palette.wallStroke;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);
  });

  // Keep room number medallions upright while map rotates
  rooms.forEach((room) => {
    const rcx = (room.x + room.w / 2) * tile;
    const rcy = (room.y + room.h / 2) * tile;
    const isSelected = room.id === selectedRoomId;
    const radius = Math.max(9, Math.round(tile * (isSelected ? 0.46 : 0.41)));

    ctx.save();
    ctx.translate(rcx, rcy);
    ctx.rotate(-rad);
    drawRoomMedallion(ctx, {
      cx: 0,
      cy: 0,
      radius,
      room,
      isSelected,
      showDmOverlay,
      tile,
      palette,
    });
    ctx.restore();
  });

  ctx.restore();

  // HUD scale bar + continuously rotating North arrow
  const margin = 12;
  ctx.fillStyle = palette.mutedText;
  ctx.font = `600 10px ${palette.fontMono}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('1 sq = 5 ft', margin, logicalH - margin + 2);

  const nx = logicalW - 26;
  const ny = 26;
  ctx.save();
  ctx.translate(nx, ny);
  ctx.rotate(rad);
  ctx.strokeStyle = palette.mutedText;
  ctx.fillStyle = palette.mutedText;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.lineTo(0, -8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(-4, -3);
  ctx.lineTo(4, -3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const northRad = ((angleDeg - 90) * Math.PI) / 180;
  ctx.fillStyle = palette.mutedText;
  ctx.font = `700 10px ${palette.fontMono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', nx + Math.cos(northRad) * 16, ny + Math.sin(northRad) * 16);
}

export function renderTopDownDungeon(
  ctx,
  {
    dungeon,
    tileSize,
    selectedRoomId,
    hoveredRoomId,
    showGrid,
    showDmOverlay,
    rotation = 0,
    palette,
  }
) {
  if (!isCardinalAngle(rotation)) {
    renderTopDownContinuous(ctx, {
      dungeon,
      tileSize,
      selectedRoomId,
      hoveredRoomId,
      showGrid,
      showDmOverlay,
      angleDeg: Number(rotation) || 0,
      palette,
    });
    return;
  }

  const rot = normalizeRotation(rotation);
  const viewDungeon = rot === 0 ? dungeon : createRotatedDungeonView(dungeon, rot);
  const tile = tileSize;
  const logicalW = viewDungeon.width * tile;
  const logicalH = viewDungeon.height * tile;
  const { grid, roomGrid, width, height, rooms, doors, stairs } = viewDungeon;

  // 1. Background solid rock fill
  ctx.fillStyle = palette.voidBg;
  ctx.fillRect(0, 0, logicalW, logicalH);

  // 2. Tabletop crosshatch along rock tiles neighboring carved cells
  ctx.strokeStyle = palette.hatchStroke;
  ctx.lineWidth = 1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (grid[y][x] !== CELL_VOID) continue;
      let nearCarved = false;
      for (let dy = -1; dy <= 1 && !nearCarved; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          if (isCarved(grid[y + dy]?.[x + dx])) {
            nearCarved = true;
            break;
          }
        }
      }
      if (!nearCarved) continue;

      const px = x * tile;
      const py = y * tile;
      const hatchAlt = (x + y) % 2 === 0;
      ctx.beginPath();
      if (hatchAlt) {
        ctx.moveTo(px + 2, py + tile * 0.35);
        ctx.lineTo(px + tile * 0.65, py + 2);
        ctx.moveTo(px + 2, py + tile - 2);
        ctx.lineTo(px + tile - 2, py + 2);
        ctx.moveTo(px + tile * 0.35, py + tile - 2);
        ctx.lineTo(px + tile - 2, py + tile * 0.35);
      } else {
        ctx.moveTo(px + 2, py + tile * 0.65);
        ctx.lineTo(px + tile * 0.65, py + tile - 2);
        ctx.moveTo(px + 2, py + 2);
        ctx.lineTo(px + tile - 2, py + tile - 2);
        ctx.moveTo(px + tile * 0.35, py + 2);
        ctx.lineTo(px + tile - 2, py + tile * 0.65);
      }
      ctx.stroke();
    }
  }

  // 3. Draw carved floor & corridor tiles
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const cell = grid[y][x];
      if (!isCarved(cell)) continue;
      const px = x * tile;
      const py = y * tile;

      ctx.fillStyle =
        cell === CELL_CORRIDOR ? palette.corridorBg : palette.floorBg;
      ctx.fillRect(px, py, tile, tile);

      if (cell === CELL_ROOM || cell === CELL_PILLAR) {
        ctx.fillStyle = palette.floorTint;
        ctx.fillRect(px, py, tile, tile);
      }

      const rId = roomGrid[y][x];
      if (rId && rId === selectedRoomId) {
        ctx.fillStyle = palette.selectedFill;
        ctx.fillRect(px, py, tile, tile);
      } else if (rId && rId === hoveredRoomId) {
        ctx.fillStyle = palette.hoverFill;
        ctx.fillRect(px, py, tile, tile);
      }
    }
  }

  // 4. Draw 5-ft floor grid lines
  if (showGrid) {
    ctx.strokeStyle = palette.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (!isCarved(grid[y][x])) continue;
        ctx.rect(x * tile + 0.5, y * tile + 0.5, tile, tile);
      }
    }
    ctx.stroke();
  }

  // 5. Draw interior pillars
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (grid[y][x] !== CELL_PILLAR) continue;
      const pad = Math.max(3, Math.floor(tile * 0.18));
      const px = x * tile + pad;
      const py = y * tile + pad;
      const s = tile - pad * 2;
      ctx.fillStyle = palette.pillarFill;
      ctx.fillRect(px, py, s, s);
      ctx.strokeStyle = palette.wallStroke;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px, py, s, s);
    }
  }

  // 6. Draw thick architectural wall outlines
  ctx.strokeStyle = palette.wallStroke;
  ctx.lineWidth = Math.max(2, Math.round(tile * 0.11));
  ctx.lineCap = 'square';
  ctx.beginPath();
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!isCarved(grid[y][x])) continue;
      const px = x * tile;
      const py = y * tile;
      if (!isCarved(grid[y - 1]?.[x])) {
        ctx.moveTo(px, py);
        ctx.lineTo(px + tile, py);
      }
      if (!isCarved(grid[y + 1]?.[x])) {
        ctx.moveTo(px, py + tile);
        ctx.lineTo(px + tile, py + tile);
      }
      if (!isCarved(grid[y]?.[x - 1])) {
        ctx.moveTo(px, py);
        ctx.lineTo(px, py + tile);
      }
      if (!isCarved(grid[y]?.[x + 1])) {
        ctx.moveTo(px + tile, py);
        ctx.lineTo(px + tile, py + tile);
      }
    }
  }
  ctx.stroke();

  // 7. Highlight selected room perimeter
  if (selectedRoomId) {
    ctx.strokeStyle = palette.selectedStroke;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (roomGrid[y][x] !== selectedRoomId) continue;
        const px = x * tile;
        const py = y * tile;
        if (roomGrid[y - 1]?.[x] !== selectedRoomId) {
          ctx.moveTo(px, py);
          ctx.lineTo(px + tile, py);
        }
        if (roomGrid[y + 1]?.[x] !== selectedRoomId) {
          ctx.moveTo(px, py + tile);
          ctx.lineTo(px + tile, py + tile);
        }
        if (roomGrid[y]?.[x - 1] !== selectedRoomId) {
          ctx.moveTo(px, py);
          ctx.lineTo(px, py + tile);
        }
        if (roomGrid[y]?.[x + 1] !== selectedRoomId) {
          ctx.moveTo(px + tile, py);
          ctx.lineTo(px + tile, py + tile);
        }
      }
    }
    ctx.stroke();
  }

  // 8. Draw stairs
  stairs.forEach((stair) => {
    const px = stair.x * tile;
    const py = stair.y * tile;
    const inset = tile * 0.16;
    const stepCount = 4;
    ctx.strokeStyle = palette.wallStroke;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < stepCount; i += 1) {
      const sy = py + inset + ((tile - inset * 2) * i) / (stepCount - 1);
      const shrink =
        stair.direction === 'down' ? i * 1.4 : (stepCount - 1 - i) * 1.4;
      ctx.beginPath();
      ctx.moveTo(px + inset + shrink, sy);
      ctx.lineTo(px + tile - inset - shrink, sy);
      ctx.stroke();
    }
  });

  // 9. Draw doors
  doors.forEach((door) => {
    if (door.isSecret && !showDmOverlay) return;

    const cx = (door.x + 0.5) * tile;
    const cy = (door.y + 0.5) * tile;

    if (door.isSecret) {
      const r = Math.max(7, tile * 0.34);
      ctx.fillStyle = palette.secretColor;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${Math.max(9, Math.round(tile * 0.42))}px ${palette.fontMono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('S', cx, cy + 0.5);
      return;
    }

    if (door.type === 'archway') {
      ctx.strokeStyle = palette.wallStroke;
      ctx.lineWidth = 2;
      const half = tile * 0.44;
      ctx.beginPath();
      if (door.orientation === 'horizontal') {
        ctx.moveTo(cx - half, cy - 3);
        ctx.lineTo(cx - half + 4, cy - 3);
        ctx.moveTo(cx + half - 4, cy - 3);
        ctx.lineTo(cx + half, cy - 3);
      } else {
        ctx.moveTo(cx - 3, cy - half);
        ctx.lineTo(cx - 3, cy - half + 4);
        ctx.moveTo(cx - 3, cy + half - 4);
        ctx.lineTo(cx - 3, cy + half);
      }
      ctx.stroke();
      return;
    }

    if (door.type === 'portcullis') {
      ctx.fillStyle = palette.wallStroke;
      const bars = 3;
      for (let i = 0; i < bars; i += 1) {
        const offset = ((i - 1) * tile) / 4;
        const bx = door.orientation === 'horizontal' ? cx + offset : cx;
        const by = door.orientation === 'horizontal' ? cy : cy + offset;
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(1.8, tile * 0.08), 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    const longSide = tile * 0.72;
    const shortSide = Math.max(5, tile * 0.26);
    const w = door.orientation === 'horizontal' ? longSide : shortSide;
    const h = door.orientation === 'horizontal' ? shortSide : longSide;

    ctx.fillStyle = door.isLocked ? palette.doorLockedFill : palette.doorFill;
    ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
    ctx.strokeStyle = palette.wallStroke;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);
  });

  // 10. Draw room number medallions & DM content indicators
  rooms.forEach((room) => {
    const cx = (room.x + room.w / 2) * tile;
    const cy = (room.y + room.h / 2) * tile;
    const isSelected = room.id === selectedRoomId;
    const radius = Math.max(9, Math.round(tile * (isSelected ? 0.46 : 0.41)));
    const badgeY = room.hasStairs ? cy - tile * 0.55 : cy;

    drawRoomMedallion(ctx, {
      cx,
      cy: badgeY,
      radius,
      room,
      isSelected,
      showDmOverlay,
      tile,
      palette,
    });
  });

  // 11. Draw subtle compass rose & scale bar
  const margin = 12;
  ctx.fillStyle = palette.mutedText;
  ctx.font = `600 10px ${palette.fontMono}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('1 sq = 5 ft', margin, logicalH - margin + 2);

  const barY = logicalH - margin - 14;
  ctx.strokeStyle = palette.mutedText;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(margin, barY - 3);
  ctx.lineTo(margin, barY);
  ctx.lineTo(margin + tile * 2, barY);
  ctx.lineTo(margin + tile * 2, barY - 3);
  ctx.stroke();
  ctx.fillText('10 ft', margin + tile * 2 + 5, barY + 3);

  const nx = logicalW - 26;
  const ny = 26;
  ctx.save();
  ctx.translate(nx, ny);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.strokeStyle = palette.mutedText;
  ctx.fillStyle = palette.mutedText;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.lineTo(0, -8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(-4, -3);
  ctx.lineTo(4, -3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Place 'N' label cleanly opposite the arrow tail along true rotated North
  const northRad = ((rot - 90) * Math.PI) / 180;
  ctx.fillStyle = palette.mutedText;
  ctx.font = `700 10px ${palette.fontMono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    'N',
    nx + Math.cos(northRad) * 16,
    ny + Math.sin(northRad) * 16
  );
}

function drawQuad(ctx, p1, p2, p3, p4, fillStyle, strokeStyle = null, lineWidth = 1) {
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.lineTo(p4.x, p4.y);
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawIsoPillar(ctx, gx, gy, elevPx, pillarHeightPx, metrics, palette) {
  const inset = 0.24;
  const h = Math.max(10, (pillarHeightPx ?? metrics.wallH) * 0.94);
  const n = projectIso(gx + inset, gy + inset, elevPx, metrics);
  const e = projectIso(gx + 1 - inset, gy + inset, elevPx, metrics);
  const s = projectIso(gx + 1 - inset, gy + 1 - inset, elevPx, metrics);
  const w = projectIso(gx + inset, gy + 1 - inset, elevPx, metrics);

  const nt = { x: n.x, y: n.y - h };
  const et = { x: e.x, y: e.y - h };
  const st = { x: s.x, y: s.y - h };
  const wt = { x: w.x, y: w.y - h };

  // Left visible face (W -> S)
  drawQuad(ctx, w, s, st, wt, palette.pillarLeft, palette.wallStroke, 1.1);
  // Right visible face (S -> E)
  drawQuad(ctx, s, e, et, st, palette.pillarRight, palette.wallStroke, 1.1);
  // Top diamond cap
  drawQuad(ctx, nt, et, st, wt, palette.pillarTop, palette.wallStroke, 1.1);
}

function drawIsoStairs(ctx, stair, elevPx, metrics, palette) {
  const steps = 4;
  const { x: gx, y: gy } = stair;
  const stairSpan = Math.min(metrics.wallH * 0.4, metrics.elevStepPx * 1.4);
  for (let i = 0; i < steps; i += 1) {
    const t0 = 0.14 + (i * 0.72) / steps;
    const t1 = 0.14 + ((i + 1) * 0.72) / steps;
    const stepLift =
      elevPx +
      (stair.direction === 'up'
        ? ((steps - i) / steps) * stairSpan
        : ((i + 1) / steps) * (stairSpan * 0.65) * -0.45);

    const p1 = projectIso(gx + 0.16, gy + t0, stepLift, metrics);
    const p2 = projectIso(gx + 0.84, gy + t0, stepLift, metrics);
    const p3 = projectIso(gx + 0.84, gy + t1, stepLift, metrics);
    const p4 = projectIso(gx + 0.16, gy + t1, stepLift, metrics);

    const riserH = Math.max(2.5, metrics.isoTileH * 0.16);
    const r3 = { x: p3.x, y: p3.y + riserH };
    const r4 = { x: p4.x, y: p4.y + riserH };

    drawQuad(ctx, p1, p2, p3, p4, palette.wallTopCap, palette.wallStroke, 0.9);
    drawQuad(ctx, p4, p3, r3, r4, palette.wallWestFace, palette.wallStroke, 0.9);
  }
}

function drawIsoDoor(ctx, door, elevPx, tileWallH, metrics, tile, showDmOverlay, palette) {
  if (door.isSecret && !showDmOverlay) return;

  const center = projectIso(door.x + 0.5, door.y + 0.5, elevPx, metrics);
  const humanoidDoorH = Math.min(
    (tileWallH ?? metrics.wallH) * 0.82,
    getWallHeightPxForFeet(9, metrics)
  );

  if (door.isSecret) {
    const cy = center.y - humanoidDoorH * 0.4;
    const r = Math.max(7, tile * 0.34);
    ctx.fillStyle = palette.secretColor;
    ctx.beginPath();
    ctx.arc(center.x, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.badgeBg;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.max(9, Math.round(tile * 0.42))}px ${palette.fontMono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S', center.x, cy + 0.5);
    return;
  }

  const doorH = humanoidDoorH;
  const isHoriz = door.orientation === 'horizontal';

  if (door.type === 'archway') {
    const a1 = isHoriz
      ? projectIso(door.x + 0.12, door.y + 0.5, elevPx, metrics)
      : projectIso(door.x + 0.5, door.y + 0.12, elevPx, metrics);
    const a2 = isHoriz
      ? projectIso(door.x + 0.88, door.y + 0.5, elevPx, metrics)
      : projectIso(door.x + 0.5, door.y + 0.88, elevPx, metrics);
    ctx.strokeStyle = palette.wallStroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a1.x, a1.y);
    ctx.lineTo(a1.x, a1.y - doorH * 0.65);
    ctx.moveTo(a2.x, a2.y);
    ctx.lineTo(a2.x, a2.y - doorH * 0.65);
    ctx.stroke();
    return;
  }

  if (door.type === 'portcullis') {
    ctx.strokeStyle = palette.wallStroke;
    ctx.lineWidth = 1.6;
    const bars = 4;
    for (let i = 0; i < bars; i += 1) {
      const f = 0.18 + (i * 0.64) / (bars - 1);
      const base = isHoriz
        ? projectIso(door.x + f, door.y + 0.5, elevPx, metrics)
        : projectIso(door.x + 0.5, door.y + f, elevPx, metrics);
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.lineTo(base.x, base.y - doorH * 0.8);
      ctx.stroke();
    }
    const topL = isHoriz
      ? projectIso(door.x + 0.16, door.y + 0.5, elevPx + doorH * 0.8, metrics)
      : projectIso(door.x + 0.5, door.y + 0.16, elevPx + doorH * 0.8, metrics);
    const topR = isHoriz
      ? projectIso(door.x + 0.84, door.y + 0.5, elevPx + doorH * 0.8, metrics)
      : projectIso(door.x + 0.5, door.y + 0.84, elevPx + doorH * 0.8, metrics);
    ctx.beginPath();
    ctx.moveTo(topL.x, topL.y);
    ctx.lineTo(topR.x, topR.y);
    ctx.stroke();
    return;
  }

  // Solid 3D isometric door slab (wooden / locked / iron / stone)
  const p1 = isHoriz
    ? projectIso(door.x + 0.14, door.y + 0.44, elevPx, metrics)
    : projectIso(door.x + 0.44, door.y + 0.14, elevPx, metrics);
  const p2 = isHoriz
    ? projectIso(door.x + 0.86, door.y + 0.44, elevPx, metrics)
    : projectIso(door.x + 0.44, door.y + 0.86, elevPx, metrics);
  const p3 = isHoriz
    ? projectIso(door.x + 0.86, door.y + 0.56, elevPx, metrics)
    : projectIso(door.x + 0.56, door.y + 0.86, elevPx, metrics);
  const p4 = isHoriz
    ? projectIso(door.x + 0.14, door.y + 0.56, elevPx, metrics)
    : projectIso(door.x + 0.56, door.y + 0.14, elevPx, metrics);

  const t1 = { x: p1.x, y: p1.y - doorH };
  const t2 = { x: p2.x, y: p2.y - doorH };
  const t3 = { x: p3.x, y: p3.y - doorH };
  const t4 = { x: p4.x, y: p4.y - doorH };

  const faceFill = door.isLocked ? palette.doorLockedFill : palette.doorFill;

  // Front face
  drawQuad(ctx, p4, p3, t3, t4, faceFill, palette.wallStroke, 1.3);
  // Side edge
  drawQuad(ctx, p3, p2, t2, t3, palette.wallWestFace, palette.wallStroke, 1.1);
  // Top edge
  drawQuad(ctx, t1, t2, t3, t4, palette.wallTopCap, palette.wallStroke, 1.1);
}

function drawRoomMedallion(
  ctx,
  { cx, cy, radius, room, isSelected, showDmOverlay, tile, palette }
) {
  ctx.save();
  ctx.shadowColor = palette.dark ? 'rgba(0, 0, 0, 0.45)' : 'rgba(44, 36, 28, 0.22)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;

  ctx.fillStyle = isSelected ? palette.accent : palette.badgeBg;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = isSelected ? palette.wallStroke : palette.badgeStroke;
  ctx.lineWidth = isSelected ? 2 : 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = isSelected ? '#ffffff' : palette.badgeText;
  ctx.font = `700 ${Math.max(10, Math.round(tile * 0.44))}px ${palette.fontMono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(room.number), cx, cy + 0.5);

  if (showDmOverlay && room.contents.category !== 'empty') {
    const pipColor =
      DM_PIP_COLORS[room.contents.category] || palette.themeAccent;
    ctx.fillStyle = pipColor;
    ctx.beginPath();
    ctx.arc(
      cx + radius * 0.78,
      cy - radius * 0.72,
      Math.max(3.5, tile * 0.16),
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.strokeStyle = palette.badgeBg;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

/**
 * Renders a 3D helical spiral staircase shaft column connecting two stacked floors
 * at the exact same `(x, y)` tile coordinate.
 */
function drawIsoSpiralShaftSegment(
  ctx,
  {
    shaft,
    upperElevPx,
    lowerElevPx,
    metrics,
    palette,
    projectFn = null,
    angleOffsetRad = 0,
    topLabel = null,
  }
) {
  const proj =
    projectFn || ((gx, gy, e) => projectIso(gx, gy, e, metrics));
  const bottom = proj(shaft.x + 0.5, shaft.y + 0.5, lowerElevPx);
  const top = proj(shaft.x + 0.5, shaft.y + 0.5, upperElevPx);
  const radiusX = metrics.halfW * 0.58;
  const radiusY = metrics.halfH * 0.58;
  const columnRadius = Math.max(2.6, metrics.halfW * 0.14);

  // Subtle translucent stairwell cylinder enclosure
  ctx.save();
  ctx.strokeStyle = palette.accent;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(bottom.x - radiusX, bottom.y);
  ctx.lineTo(top.x - radiusX, top.y);
  ctx.moveTo(bottom.x + radiusX, bottom.y);
  ctx.lineTo(top.x + radiusX, top.y);
  ctx.stroke();
  ctx.restore();

  // Central stone newel column
  ctx.fillStyle = palette.pillarLeft;
  ctx.fillRect(
    top.x - columnRadius,
    top.y,
    columnRadius * 2,
    bottom.y - top.y
  );
  ctx.strokeStyle = palette.wallStroke;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(top.x - columnRadius, top.y);
  ctx.lineTo(bottom.x - columnRadius, bottom.y);
  ctx.moveTo(top.x + columnRadius, top.y);
  ctx.lineTo(bottom.x + columnRadius, bottom.y);
  ctx.stroke();

  // Winding helical stair treads scaled cleanly to shaft height
  const heightPx = Math.max(12, bottom.y - top.y);
  const stepCount = Math.max(7, Math.min(18, Math.round(heightPx / 6)));
  const turns = Math.max(1, Math.min(2, heightPx / 50));
  for (let i = 0; i < stepCount; i += 1) {
    const t = i / (stepCount - 1);
    const yPos = bottom.y + (top.y - bottom.y) * t;
    const angle0 = angleOffsetRad + t * Math.PI * 2 * turns;
    const angle1 = angle0 + ((Math.PI * 2 * turns) / stepCount) * 0.92;

    const pCenter = { x: bottom.x, y: yPos };
    const pOuter0 = {
      x: bottom.x + Math.cos(angle0) * radiusX,
      y: yPos + Math.sin(angle0) * radiusY,
    };
    const pOuter1 = {
      x: bottom.x + Math.cos(angle1) * radiusX,
      y: yPos + Math.sin(angle1) * radiusY,
    };

    const isFront = Math.sin((angle0 + angle1) / 2) >= 0;
    ctx.beginPath();
    ctx.moveTo(pCenter.x, pCenter.y);
    ctx.lineTo(pOuter0.x, pOuter0.y);
    ctx.lineTo(pOuter1.x, pOuter1.y);
    ctx.closePath();
    ctx.fillStyle = isFront ? palette.wallTopCap : palette.wallNorthFace;
    ctx.fill();
    ctx.strokeStyle = palette.wallStroke;
    ctx.lineWidth = 0.85;
    ctx.stroke();
  }

  // Top landing collar ring
  ctx.save();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(top.x, top.y, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (topLabel) {
    ctx.fillStyle = palette.accent;
    ctx.font = `700 9px ${palette.fontMono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(topLabel, top.x, top.y - radiusY - 2);
  }
  ctx.restore();
}

function drawIsoShaftLanding(ctx, { shaft, elevPx, metrics, palette }) {
  const center = projectIso(shaft.x + 0.5, shaft.y + 0.5, elevPx, metrics);
  const rx = metrics.halfW * 0.56;
  const ry = metrics.halfH * 0.56;

  ctx.save();
  ctx.fillStyle = palette.chasmBg;
  ctx.beginPath();
  ctx.ellipse(center.x, center.y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Radial spiral stair lines inside the opening
  ctx.strokeStyle = palette.wallTopCap;
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(center.x, center.y);
    ctx.lineTo(center.x + Math.cos(a) * rx, center.y + Math.sin(a) * ry);
    ctx.stroke();
  }

  // Central newel cap
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.arc(center.x, center.y, Math.max(2.4, rx * 0.2), 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(center.x, center.y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawWallMasonryCourses(ctx, p1, p2, wallH, elevStepPx, strokeStyle) {
  const courseStep = Math.max(8, elevStepPx * 2); // Every 10 ft vertically
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let h = courseStep; h < wallH - 3; h += courseStep) {
    ctx.moveTo(p1.x, p1.y - h);
    ctx.lineTo(p2.x, p2.y - h);
  }
  ctx.stroke();
}

function renderIsometricLevel(
  ctx,
  {
    level,
    dungeon,
    metrics,
    tileSize,
    selectedRoomId,
    hoveredRoomId,
    showGrid,
    showDmOverlay,
    palette,
    alpha = 1,
    shaftsOnLevel = [],
    upperFloorVisible = false,
  }
) {
  const { elevStepPx } = metrics;
  const { grid, roomGrid, elevationGrid, rooms, doors, stairs } = level;
  const { width, height } = dungeon;
  const floorBasePx = getFloorBaseElevationPx(level.index, metrics);
  const getElev = (gx, gy) => elevationGrid?.[gy]?.[gx] ?? 0;
  const roomById = new Map((rooms || []).map((r) => [r.id, r]));

  const doorByCell = new Map();
  (doors || []).forEach((door) => {
    doorByCell.set(`${door.x},${door.y}`, door);
  });

  const stairByCell = new Map();
  (stairs || []).forEach((stair) => {
    stairByCell.set(`${stair.x},${stair.y}`, stair);
  });

  const shaftByCell = new Map();
  shaftsOnLevel.forEach((shaft) => {
    shaftByCell.set(`${shaft.x},${shaft.y}`, shaft);
  });

  ctx.save();
  ctx.globalAlpha = alpha;

  const lipDepth = Math.max(4, Math.round(tileSize * 0.22));

  // Subtle isometric bedrock grid dots around this level's perimeter (full opacity levels only)
  if (alpha >= 0.8) {
    ctx.fillStyle = palette.hatchStroke;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (grid[y][x] !== CELL_VOID) continue;
        let nearCarved = false;
        for (let dy = -1; dy <= 1 && !nearCarved; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            if (dx === 0 && dy === 0) continue;
            if (isCarved(grid[y + dy]?.[x + dx])) {
              nearCarved = true;
              break;
            }
          }
        }
        if (!nearCarved) continue;
        const c = projectIso(x + 0.5, y + 0.5, floorBasePx, metrics);
        ctx.beginPath();
        ctx.arc(c.x, c.y, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Painter's algorithm pass (back-to-front: increasing y, then increasing x)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const cell = grid[y][x];
      if (!isCarved(cell)) continue;

      const elev = getElev(x, y);
      const elevPx = floorBasePx + elev * elevStepPx;
      const tileWallH = getTileWallHeightPx(x, y, roomGrid, roomById, metrics);

      const N = projectIso(x, y, elevPx, metrics);
      const E = projectIso(x + 1, y, elevPx, metrics);
      const S = projectIso(x + 1, y + 1, elevPx, metrics);
      const W = projectIso(x, y + 1, elevPx, metrics);

      const Nt = { x: N.x, y: N.y - tileWallH };
      const Et = { x: E.x, y: E.y - tileWallH };
      const Wt = { x: W.x, y: W.y - tileWallH };

      const northOpen = isCarved(grid[y - 1]?.[x]);
      const westOpen = isCarved(grid[y]?.[x - 1]);
      const southOpen = isCarved(grid[y + 1]?.[x]);
      const eastOpen = isCarved(grid[y]?.[x + 1]);

      const northElev = northOpen ? getElev(x, y - 1) : elev;
      const westElev = westOpen ? getElev(x - 1, y) : elev;
      const southElev = southOpen ? getElev(x, y + 1) : elev;
      const eastElev = eastOpen ? getElev(x + 1, y) : elev;

      // North back interior wall OR interior step-up cliff face
      if (!northOpen) {
        drawQuad(ctx, N, E, Et, Nt, palette.wallNorthFace);
        drawWallMasonryCourses(ctx, N, E, tileWallH, elevStepPx, palette.wallCourseStroke);

        const Ncap = projectIso(x, y - 0.18, elevPx + tileWallH, metrics);
        const Ecap = projectIso(x + 1, y - 0.18, elevPx + tileWallH, metrics);
        drawQuad(ctx, Nt, Et, Ecap, Ncap, palette.wallTopCap);

        ctx.strokeStyle = palette.wallStroke;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(Nt.x, Nt.y);
        ctx.lineTo(Et.x, Et.y);
        ctx.moveTo(N.x, N.y);
        ctx.lineTo(E.x, E.y);
        ctx.stroke();
      } else if (northElev > elev) {
        const diffPx = (northElev - elev) * elevStepPx;
        const Nup = { x: N.x, y: N.y - diffPx };
        const Eup = { x: E.x, y: E.y - diffPx };
        drawQuad(ctx, N, E, Eup, Nup, palette.wallNorthFace, palette.wallStroke, 1.1);
      }

      // West back interior wall OR interior step-up cliff face
      if (!westOpen) {
        drawQuad(ctx, W, N, Nt, Wt, palette.wallWestFace);
        drawWallMasonryCourses(ctx, W, N, tileWallH, elevStepPx, palette.wallCourseStroke);

        const Wcap = projectIso(x - 0.18, y + 1, elevPx + tileWallH, metrics);
        const Ncap = projectIso(x - 0.18, y, elevPx + tileWallH, metrics);
        drawQuad(ctx, Wt, Nt, Ncap, Wcap, palette.wallTopCap);

        ctx.strokeStyle = palette.wallStroke;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(Wt.x, Wt.y);
        ctx.lineTo(Nt.x, Nt.y);
        ctx.moveTo(W.x, W.y);
        ctx.lineTo(N.x, N.y);
        ctx.stroke();
      } else if (westElev > elev) {
        const diffPx = (westElev - elev) * elevStepPx;
        const Wup = { x: W.x, y: W.y - diffPx };
        const Nup = { x: N.x, y: N.y - diffPx };
        drawQuad(ctx, W, N, Nup, Wup, palette.wallWestFace, palette.wallStroke, 1.1);
      }

      if (!northOpen && !westOpen) {
        ctx.strokeStyle = palette.wallStroke;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(N.x, N.y);
        ctx.lineTo(Nt.x, Nt.y);
        ctx.stroke();
      }

      // Carved floor diamond
      if (cell === CELL_CHASM) {
        drawQuad(ctx, N, E, S, W, palette.chasmBg);
        ctx.strokeStyle = palette.chasmHatch;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo((N.x + W.x) / 2, (N.y + W.y) / 2);
        ctx.lineTo((E.x + S.x) / 2, (E.y + S.y) / 2);
        ctx.moveTo((N.x + E.x) / 2, (N.y + E.y) / 2);
        ctx.lineTo((W.x + S.x) / 2, (W.y + S.y) / 2);
        ctx.stroke();
      } else {
        const baseFloor =
          cell === CELL_CORRIDOR ? palette.corridorBg : palette.floorBg;
        drawQuad(ctx, N, E, S, W, baseFloor);

        if (cell === CELL_ROOM || cell === CELL_PILLAR) {
          drawQuad(ctx, N, E, S, W, palette.floorTint);
        }

        if (dungeon.is3D) {
          if (elev > 0) {
            drawQuad(ctx, N, E, S, W, palette.elevHighTint);
          } else if (elev < 0) {
            drawQuad(ctx, N, E, S, W, palette.elevLowTint);
          }
        }
      }

      const rId = roomGrid[y][x];
      if (rId && rId === selectedRoomId) {
        drawQuad(ctx, N, E, S, W, palette.selectedFill);
      } else if (rId && rId === hoveredRoomId) {
        drawQuad(ctx, N, E, S, W, palette.hoverFill);
      }

      if (showGrid && cell !== CELL_CHASM) {
        drawQuad(ctx, N, E, S, W, null, palette.gridLine, 0.9);
      }

      // Stepped corridor stair treads
      if (
        cell === CELL_CORRIDOR &&
        ((northOpen && northElev !== elev) ||
          (southOpen && southElev !== elev) ||
          (westOpen && westElev !== elev) ||
          (eastOpen && eastElev !== elev))
      ) {
        const horizRun =
          (westOpen && westElev !== elev) || (eastOpen && eastElev !== elev);
        ctx.strokeStyle = palette.wallStroke;
        ctx.lineWidth = 1;
        for (let step = 1; step <= 2; step += 1) {
          const f = step / 3;
          const s1 = horizRun
            ? projectIso(x + f, y + 0.14, elevPx, metrics)
            : projectIso(x + 0.14, y + f, elevPx, metrics);
          const s2 = horizRun
            ? projectIso(x + f, y + 0.86, elevPx, metrics)
            : projectIso(x + 0.86, y + f, elevPx, metrics);
          ctx.beginPath();
          ctx.moveTo(s1.x, s1.y);
          ctx.lineTo(s2.x, s2.y);
          ctx.stroke();
        }
      }

      // Spiral staircase: downward floor pit and/or protruding upward spiral column to ceiling
      const shaftHere = shaftByCell.get(`${x},${y}`);
      if (shaftHere) {
        const goesDown = shaftHere.floors.includes(level.index + 1);
        const goesUp = shaftHere.floors.includes(level.index - 1);

        if (goesDown) {
          drawIsoShaftLanding(ctx, { shaft: shaftHere, elevPx, metrics, palette });
        }

        if (goesUp && !upperFloorVisible) {
          drawIsoSpiralShaftSegment(ctx, {
            shaft: shaftHere,
            lowerElevPx: elevPx,
            upperElevPx: elevPx + tileWallH,
            metrics,
            palette,
            topLabel: `▲ L${level.number - 1}`,
          });
        }
      }

      // 3D Stairs
      const stair = stairByCell.get(`${x},${y}`);
      if (stair) {
        drawIsoStairs(ctx, stair, elevPx, metrics, palette);
      }

      // 3D Pillar (rises to room's actual ceiling height)
      if (cell === CELL_PILLAR) {
        drawIsoPillar(ctx, x, y, elevPx, tileWallH, metrics, palette);
      }

      // 3D Door (humanoid height proportional to room ceiling)
      const door = doorByCell.get(`${x},${y}`);
      if (door) {
        drawIsoDoor(ctx, door, elevPx, tileWallH, metrics, tileSize, showDmOverlay, palette);
      }

      // Front drop faces (South & East)
      if (southOpen && southElev < elev) {
        const dropPx = (elev - southElev) * elevStepPx;
        const Wdrop = { x: W.x, y: W.y + dropPx };
        const Sdrop = { x: S.x, y: S.y + dropPx };
        drawQuad(ctx, W, S, Sdrop, Wdrop, palette.pillarLeft, palette.wallStroke, 1.2);
      } else if (!southOpen) {
        const Wlip = { x: W.x, y: W.y + lipDepth };
        const Slip = { x: S.x, y: S.y + lipDepth };
        drawQuad(ctx, W, S, Slip, Wlip, palette.cutawayLip);
        ctx.strokeStyle = palette.wallStroke;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(W.x, W.y);
        ctx.lineTo(S.x, S.y);
        ctx.stroke();
      }

      if (eastOpen && eastElev < elev) {
        const dropPx = (elev - eastElev) * elevStepPx;
        const Edrop = { x: E.x, y: E.y + dropPx };
        const Sdrop = { x: S.x, y: S.y + dropPx };
        drawQuad(ctx, S, E, Edrop, Sdrop, palette.pillarRight, palette.wallStroke, 1.2);
      } else if (!eastOpen) {
        const Elip = { x: E.x, y: E.y + lipDepth };
        const Slip = { x: S.x, y: S.y + lipDepth };
        drawQuad(ctx, S, E, Elip, Slip, palette.wallWestFace);
        ctx.strokeStyle = palette.wallStroke;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(S.x, S.y);
        ctx.lineTo(E.x, E.y);
        ctx.stroke();
      }

      if (!northOpen && eastOpen) {
        ctx.strokeStyle = palette.wallStroke;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(E.x, E.y);
        ctx.lineTo(Et.x, Et.y);
        ctx.stroke();
      }
      if (!westOpen && southOpen) {
        ctx.strokeStyle = palette.wallStroke;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(W.x, W.y);
        ctx.lineTo(Wt.x, Wt.y);
        ctx.stroke();
      }
    }
  }

  // Selected room perimeter highlight on this floor
  if (selectedRoomId) {
    ctx.strokeStyle = palette.selectedStroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (roomGrid[y][x] !== selectedRoomId) continue;
        const elevPx = floorBasePx + getElev(x, y) * elevStepPx;
        const N = projectIso(x, y, elevPx, metrics);
        const E = projectIso(x + 1, y, elevPx, metrics);
        const S = projectIso(x + 1, y + 1, elevPx, metrics);
        const W = projectIso(x, y + 1, elevPx, metrics);

        if (roomGrid[y - 1]?.[x] !== selectedRoomId) {
          ctx.moveTo(N.x, N.y);
          ctx.lineTo(E.x, E.y);
        }
        if (roomGrid[y + 1]?.[x] !== selectedRoomId) {
          ctx.moveTo(W.x, W.y);
          ctx.lineTo(S.x, S.y);
        }
        if (roomGrid[y]?.[x - 1] !== selectedRoomId) {
          ctx.moveTo(W.x, W.y);
          ctx.lineTo(N.x, N.y);
        }
        if (roomGrid[y]?.[x + 1] !== selectedRoomId) {
          ctx.moveTo(S.x, S.y);
          ctx.lineTo(E.x, E.y);
        }
      }
    }
    ctx.stroke();
  }

  // Room number medallions for this floor (skip medallions on faint ghost floors)
  if (alpha >= 0.45) {
    (rooms || []).forEach((room) => {
      const midX = Math.min(width - 1, Math.floor(room.x + room.w / 2));
      const midY = Math.min(height - 1, Math.floor(room.y + room.h / 2));
      const roomWallH = room.ceilingHeightFt
        ? getWallHeightPxForFeet(room.ceilingHeightFt, metrics)
        : metrics.wallH;
      const roomElevPx =
        floorBasePx +
        Math.max(room.baseElevation ?? 0, getElev(midX, midY)) * elevStepPx;
      const center = projectIso(
        room.x + room.w / 2,
        room.y + room.h / 2,
        roomElevPx + Math.min(roomWallH * 0.45, tileSize * 0.7),
        metrics
      );
      const isSelected = room.id === selectedRoomId;
      const radius = Math.max(9, Math.round(tileSize * (isSelected ? 0.45 : 0.4)));

      drawRoomMedallion(ctx, {
        cx: center.x,
        cy: center.y,
        radius,
        room,
        isSelected,
        showDmOverlay,
        tile: tileSize,
        palette,
      });
    });
  }

  ctx.restore();
}

/**
 * True continuous-angle 2.5D/3D isometric turntable renderer for smooth
 * animated orbiting across arbitrary angles `angleDeg` (0..360).
 */
function renderIsometricContinuous(
  ctx,
  {
    dungeon,
    tileSize,
    selectedRoomId,
    hoveredRoomId,
    showGrid,
    showDmOverlay,
    activeFloor = 'all',
    angleDeg,
    palette,
  }
) {
  const metrics = getIsometricMetrics(dungeon, tileSize);
  const { logicalW, logicalH, wallH, isoTileW, isoTileH, elevStepPx } = metrics;
  const phi = ((45 + angleDeg) * Math.PI) / 180;
  const cosP = Math.cos(phi);
  const sinP = Math.sin(phi);

  const proj = (gx, gy, elevPx) =>
    projectIsoAtAngle(gx, gy, elevPx, angleDeg, metrics);

  const levels = dungeon.levels?.length
    ? dungeon.levels
    : [
        {
          index: 0,
          number: 1,
          label: 'Level 1',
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
  const shafts = dungeon.shafts || [];

  ctx.fillStyle = palette.voidBg;
  ctx.fillRect(0, 0, logicalW, logicalH);

  const selectedRoom = selectedRoomId
    ? dungeon.rooms?.find((r) => r.id === selectedRoomId)
    : null;
  const selectedFloorIdx = selectedRoom?.floorIndex ?? 0;

  // Cardinal wall edge definitions around tile (x, y)
  const WALL_EDGES = [
    {
      name: 'N',
      nx: 0,
      ny: -1,
      v1: (x, y) => [x, y],
      v2: (x, y) => [x + 1, y],
      outX: 0,
      outY: -0.18,
    },
    {
      name: 'S',
      nx: 0,
      ny: 1,
      v1: (x, y) => [x, y + 1],
      v2: (x, y) => [x + 1, y + 1],
      outX: 0,
      outY: 0.18,
    },
    {
      name: 'W',
      nx: -1,
      ny: 0,
      v1: (x, y) => [x, y],
      v2: (x, y) => [x, y + 1],
      outX: -0.18,
      outY: 0,
    },
    {
      name: 'E',
      nx: 1,
      ny: 0,
      v1: (x, y) => [x + 1, y],
      v2: (x, y) => [x + 1, y + 1],
      outX: 0.18,
      outY: 0,
    },
  ];

  // Classify edges by camera dot product: dot < 0 => back wall, dot >= 0 => front edge
  const backEdges = [];
  const frontEdges = [];
  WALL_EDGES.forEach((edge) => {
    const dot = edge.nx * sinP + edge.ny * cosP;
    const isLit = edge.nx * cosP - edge.ny * sinP >= 0;
    const enriched = { ...edge, dot, isLit };
    if (dot < 0) {
      backEdges.push(enriched);
    } else {
      frontEdges.push(enriched);
    }
  });

  const lipDepth = Math.max(4, Math.round(tileSize * 0.22));
  const levelsBottomUp = [...levels].sort((a, b) => b.index - a.index);

  levelsBottomUp.forEach((lvl) => {
    const fIdx = lvl.index;
    const isFocusedSingle = typeof activeFloor === 'number';
    if (isFocusedSingle && fIdx < activeFloor) return;

    let alpha = 1;
    if (isFocusedSingle) {
      alpha = fIdx === activeFloor ? 1 : 0.2;
    } else if (levels.length > 1 && selectedFloorIdx > fIdx) {
      alpha = 0.28;
    }

    const { grid, roomGrid, elevationGrid, rooms, doors } = lvl;
    const { width, height } = dungeon;
    const floorBasePx = getFloorBaseElevationPx(fIdx, metrics);
    const getElev = (gx, gy) => elevationGrid?.[gy]?.[gx] ?? 0;
    const roomById = new Map((rooms || []).map((r) => [r.id, r]));
    const upperFloorVisible =
      fIdx > 0 && (!isFocusedSingle || fIdx - 1 >= activeFloor);

    const doorByCell = new Map();
    (doors || []).forEach((d) => doorByCell.set(`${d.x},${d.y}`, d));

    const shaftByCell = new Map();
    shafts
      .filter((s) => s.floors.includes(fIdx))
      .forEach((s) => shaftByCell.set(`${s.x},${s.y}`, s));

    // Collect carved tiles and depth-sort strictly back-to-front along camera axis
    const carvedTiles = [];
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (!isCarved(grid[y][x])) continue;
        const depth =
          (x + 0.5 - metrics.gridCenterX) * sinP +
          (y + 0.5 - metrics.gridCenterY) * cosP;
        carvedTiles.push({ x, y, depth });
      }
    }
    carvedTiles.sort((a, b) => a.depth - b.depth);

    ctx.save();
    ctx.globalAlpha = alpha;

    carvedTiles.forEach(({ x, y }) => {
      const cell = grid[y][x];
      const elev = getElev(x, y);
      const elevPx = floorBasePx + elev * elevStepPx;
      const tileWallH = getTileWallHeightPx(x, y, roomGrid, roomById, metrics);

      // 1. Back walls & step-up interior risers
      backEdges.forEach((edge) => {
        const neighbor = grid[y + edge.ny]?.[x + edge.nx];
        const neighborOpen = isCarved(neighbor);
        const [x1, y1] = edge.v1(x, y);
        const [x2, y2] = edge.v2(x, y);
        const p1 = proj(x1, y1, elevPx);
        const p2 = proj(x2, y2, elevPx);
        const faceColor = edge.isLit
          ? palette.wallNorthFace
          : palette.wallWestFace;

        if (!neighborOpen) {
          const t1 = { x: p1.x, y: p1.y - tileWallH };
          const t2 = { x: p2.x, y: p2.y - tileWallH };
          drawQuad(ctx, p1, p2, t2, t1, faceColor);
          drawWallMasonryCourses(ctx, p1, p2, tileWallH, elevStepPx, palette.wallCourseStroke);

          const c1 = proj(x1 + edge.outX, y1 + edge.outY, elevPx + tileWallH);
          const c2 = proj(x2 + edge.outX, y2 + edge.outY, elevPx + tileWallH);
          drawQuad(ctx, t1, t2, c2, c1, palette.wallTopCap);

          ctx.strokeStyle = palette.wallStroke;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(t1.x, t1.y);
          ctx.lineTo(t2.x, t2.y);
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        } else {
          const nElev = getElev(x + edge.nx, y + edge.ny);
          if (nElev > elev) {
            const diffPx = (nElev - elev) * elevStepPx;
            const u1 = { x: p1.x, y: p1.y - diffPx };
            const u2 = { x: p2.x, y: p2.y - diffPx };
            drawQuad(ctx, p1, p2, u2, u1, faceColor, palette.wallStroke, 1.1);
          }
        }
      });

      // 2. Floor diamond
      const pNW = proj(x, y, elevPx);
      const pNE = proj(x + 1, y, elevPx);
      const pSE = proj(x + 1, y + 1, elevPx);
      const pSW = proj(x, y + 1, elevPx);

      if (cell === CELL_CHASM) {
        drawQuad(ctx, pNW, pNE, pSE, pSW, palette.chasmBg);
      } else {
        const baseFloor =
          cell === CELL_CORRIDOR ? palette.corridorBg : palette.floorBg;
        drawQuad(ctx, pNW, pNE, pSE, pSW, baseFloor);
        if (cell === CELL_ROOM || cell === CELL_PILLAR) {
          drawQuad(ctx, pNW, pNE, pSE, pSW, palette.floorTint);
        }
        if (dungeon.is3D) {
          if (elev > 0) drawQuad(ctx, pNW, pNE, pSE, pSW, palette.elevHighTint);
          else if (elev < 0) drawQuad(ctx, pNW, pNE, pSE, pSW, palette.elevLowTint);
        }
      }

      const rId = roomGrid[y][x];
      if (rId && rId === selectedRoomId) {
        drawQuad(ctx, pNW, pNE, pSE, pSW, palette.selectedFill);
      } else if (rId && rId === hoveredRoomId) {
        drawQuad(ctx, pNW, pNE, pSE, pSW, palette.hoverFill);
      }

      if (showGrid && cell !== CELL_CHASM) {
        drawQuad(ctx, pNW, pNE, pSE, pSW, null, palette.gridLine, 0.9);
      }

      // 3. Spiral staircase: downward opening and/or upward protruding column to ceiling
      const shaftHere = shaftByCell.get(`${x},${y}`);
      if (shaftHere) {
        const goesDown = shaftHere.floors.includes(fIdx + 1);
        const goesUp = shaftHere.floors.includes(fIdx - 1);

        if (goesDown) {
          const c = proj(x + 0.5, y + 0.5, elevPx);
          const rx = metrics.halfW * 0.54;
          const ry = metrics.halfH * 0.54;
          ctx.fillStyle = palette.chasmBg;
          ctx.beginPath();
          ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        if (goesUp && !upperFloorVisible) {
          drawIsoSpiralShaftSegment(ctx, {
            shaft: shaftHere,
            lowerElevPx: elevPx,
            upperElevPx: elevPx + tileWallH,
            metrics,
            palette,
            projectFn: proj,
            angleOffsetRad: (angleDeg * Math.PI) / 180,
            topLabel: `▲ L${lvl.number - 1}`,
          });
        }
      }

      // 4. 3D Pillar prism rotated at angle (matches room ceiling height)
      if (cell === CELL_PILLAR) {
        const inset = 0.24;
        const h = tileWallH * 0.94;
        const b1 = proj(x + inset, y + inset, elevPx);
        const b2 = proj(x + 1 - inset, y + inset, elevPx);
        const b3 = proj(x + 1 - inset, y + 1 - inset, elevPx);
        const b4 = proj(x + inset, y + 1 - inset, elevPx);
        const t1 = { x: b1.x, y: b1.y - h };
        const t2 = { x: b2.x, y: b2.y - h };
        const t3 = { x: b3.x, y: b3.y - h };
        const t4 = { x: b4.x, y: b4.y - h };
        // Draw the 2 front-facing vertical faces of the pillar
        frontEdges.forEach((edge) => {
          let fa;
          let fb;
          let ta;
          let tb;
          if (edge.name === 'N') {
            [fa, fb, ta, tb] = [b1, b2, t1, t2];
          } else if (edge.name === 'S') {
            [fa, fb, ta, tb] = [b4, b3, t4, t3];
          } else if (edge.name === 'W') {
            [fa, fb, ta, tb] = [b1, b4, t1, t4];
          } else {
            [fa, fb, ta, tb] = [b2, b3, t2, t3];
          }
          drawQuad(
            ctx,
            fa,
            fb,
            tb,
            ta,
            edge.isLit ? palette.pillarRight : palette.pillarLeft,
            palette.wallStroke,
            1.05
          );
        });
        drawQuad(ctx, t1, t2, t3, t4, palette.pillarTop, palette.wallStroke, 1.05);
      }

      // 5. 3D Door slab rotated at angle (realistic 9-ft humanoid height)
      const door = doorByCell.get(`${x},${y}`);
      if (door && (!door.isSecret || showDmOverlay)) {
        const doorH = Math.min(tileWallH * 0.82, getWallHeightPxForFeet(9, metrics));
        if (door.isSecret) {
          const c = proj(x + 0.5, y + 0.5, elevPx + doorH * 0.4);
          const r = Math.max(7, tileSize * 0.34);
          ctx.fillStyle = palette.secretColor;
          ctx.beginPath();
          ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = `700 ${Math.max(9, Math.round(tileSize * 0.42))}px ${palette.fontMono}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('S', c.x, c.y + 0.5);
        } else if (door.type !== 'archway') {
          const isHoriz = door.orientation === 'horizontal';
          const d1 = isHoriz
            ? proj(x + 0.14, y + 0.5, elevPx)
            : proj(x + 0.5, y + 0.14, elevPx);
          const d2 = isHoriz
            ? proj(x + 0.86, y + 0.5, elevPx)
            : proj(x + 0.5, y + 0.86, elevPx);
          const dt1 = { x: d1.x, y: d1.y - doorH };
          const dt2 = { x: d2.x, y: d2.y - doorH };
          drawQuad(
            ctx,
            d1,
            d2,
            dt2,
            dt1,
            door.isLocked ? palette.doorLockedFill : palette.doorFill,
            palette.wallStroke,
            1.3
          );
        }
      }

      // 6. Front drop-off cliff faces & cutaway stone lips
      frontEdges.forEach((edge) => {
        const neighbor = grid[y + edge.ny]?.[x + edge.nx];
        const neighborOpen = isCarved(neighbor);
        const [x1, y1] = edge.v1(x, y);
        const [x2, y2] = edge.v2(x, y);
        const p1 = proj(x1, y1, elevPx);
        const p2 = proj(x2, y2, elevPx);

        if (neighborOpen) {
          const nElev = getElev(x + edge.nx, y + edge.ny);
          if (nElev < elev) {
            const dropPx = (elev - nElev) * elevStepPx;
            const d1 = { x: p1.x, y: p1.y + dropPx };
            const d2 = { x: p2.x, y: p2.y + dropPx };
            drawQuad(
              ctx,
              p1,
              p2,
              d2,
              d1,
              edge.isLit ? palette.pillarRight : palette.pillarLeft,
              palette.wallStroke,
              1.15
            );
          }
        } else {
          const l1 = { x: p1.x, y: p1.y + lipDepth };
          const l2 = { x: p2.x, y: p2.y + lipDepth };
          drawQuad(
            ctx,
            p1,
            p2,
            l2,
            l1,
            edge.isLit ? palette.wallWestFace : palette.cutawayLip
          );
          ctx.strokeStyle = palette.wallStroke;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      });
    });

    // Floating room medallions
    if (alpha >= 0.45) {
      (rooms || []).forEach((room) => {
        const midX = Math.min(width - 1, Math.floor(room.x + room.w / 2));
        const midY = Math.min(height - 1, Math.floor(room.y + room.h / 2));
        const roomWallH = room.ceilingHeightFt
          ? getWallHeightPxForFeet(room.ceilingHeightFt, metrics)
          : wallH;
        const roomElevPx =
          floorBasePx +
          Math.max(room.baseElevation ?? 0, getElev(midX, midY)) * elevStepPx;
        const c = proj(
          room.x + room.w / 2,
          room.y + room.h / 2,
          roomElevPx + Math.min(roomWallH * 0.45, tileSize * 0.7)
        );
        const isSelected = room.id === selectedRoomId;
        const radius = Math.max(9, Math.round(tileSize * (isSelected ? 0.45 : 0.4)));
        drawRoomMedallion(ctx, {
          cx: c.x,
          cy: c.y,
          radius,
          room,
          isSelected,
          showDmOverlay,
          tile: tileSize,
          palette,
        });
      });
    }

    ctx.restore();

    // Draw helical spiral staircase shafts rising to the level directly above
    if (fIdx > 0) {
      const upperLevel = levels.find((l) => l.index === fIdx - 1);
      const upperVisible = !isFocusedSingle || fIdx - 1 >= activeFloor;
      if (upperLevel && upperVisible) {
        const connectingShafts = shafts.filter(
          (s) => s.floors.includes(fIdx) && s.floors.includes(fIdx - 1)
        );
        const lowerFloorBase = getFloorBaseElevationPx(fIdx, metrics);
        const upperFloorBase = getFloorBaseElevationPx(fIdx - 1, metrics);

        connectingShafts.forEach((shaft) => {
          const lowerLocalE = lvl.elevationGrid?.[shaft.y]?.[shaft.x] ?? 0;
          const upperLocalE = upperLevel.elevationGrid?.[shaft.y]?.[shaft.x] ?? 0;
          const bottom = proj(
            shaft.x + 0.5,
            shaft.y + 0.5,
            lowerFloorBase + lowerLocalE * elevStepPx
          );
          const top = proj(
            shaft.x + 0.5,
            shaft.y + 0.5,
            upperFloorBase + upperLocalE * elevStepPx
          );
          const rx = metrics.halfW * 0.56;
          const ry = metrics.halfH * 0.56;
          const colR = Math.max(2.6, metrics.halfW * 0.14);

          ctx.fillStyle = palette.pillarLeft;
          ctx.fillRect(top.x - colR, top.y, colR * 2, bottom.y - top.y);
          ctx.strokeStyle = palette.wallStroke;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(top.x - colR, top.y);
          ctx.lineTo(bottom.x - colR, bottom.y);
          ctx.moveTo(top.x + colR, top.y);
          ctx.lineTo(bottom.x + colR, bottom.y);
          ctx.stroke();

          const stepCount = 10;
          const basePhase = (angleDeg * Math.PI) / 180;
          for (let i = 0; i < stepCount; i += 1) {
            const t = i / (stepCount - 1);
            const yPos = bottom.y + (top.y - bottom.y) * t;
            const a0 = basePhase + t * Math.PI * 3;
            const a1 = a0 + (Math.PI * 3) / stepCount * 0.9;
            ctx.beginPath();
            ctx.moveTo(bottom.x, yPos);
            ctx.lineTo(bottom.x + Math.cos(a0) * rx, yPos + Math.sin(a0) * ry);
            ctx.lineTo(bottom.x + Math.cos(a1) * rx, yPos + Math.sin(a1) * ry);
            ctx.closePath();
            ctx.fillStyle =
              Math.sin((a0 + a1) / 2) >= 0 ? palette.wallTopCap : palette.wallNorthFace;
            ctx.fill();
            ctx.strokeStyle = palette.wallStroke;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        });
      }
    }
  });

  // Scale bar & continuously rotating isometric North compass rose
  const margin = 14;
  ctx.fillStyle = palette.mutedText;
  ctx.font = `600 10px ${palette.fontMono}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  const modeLabel =
    levels.length > 1
      ? `3D Multi-Level (${levels.length} floors · ${dungeon.elevationSpanFt || 0} ft span) · 1 sq = 5 ft`
      : dungeon.is3D
        ? `3D Isometric (${dungeon.elevationSpanFt || 0} ft span) · 1 sq = 5 ft`
        : 'Isometric · 1 sq = 5 ft';
  ctx.fillText(modeLabel, margin, logicalH - margin + 2);

  const sx = margin + 12;
  const sy = logicalH - margin - 22;
  ctx.strokeStyle = palette.mutedText;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(sx, sy - isoTileH * 0.3);
  ctx.lineTo(sx + isoTileW * 0.3, sy);
  ctx.lineTo(sx, sy + isoTileH * 0.3);
  ctx.lineTo(sx - isoTileW * 0.3, sy);
  ctx.closePath();
  ctx.stroke();

  // Continuous North vector: project (0, -1) in isometric space at angleDeg
  const ndx = sinP * 19;
  const ndy = -cosP * 9.5;
  const cx = logicalW - 40;
  const cy = 34;
  const nLen = Math.hypot(ndx, ndy) || 1;
  const ux = ndx / nLen;
  const uy = ndy / nLen;
  const px = -uy;
  const py = ux;

  ctx.strokeStyle = palette.mutedText;
  ctx.fillStyle = palette.mutedText;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - ndx * 0.6, cy - ndy * 0.6);
  ctx.lineTo(cx + ndx, cy + ndy);
  ctx.stroke();

  const tipX = cx + ndx + ux * 2;
  const tipY = cy + ndy + uy * 2;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX - ux * 7 + px * 3.5, tipY - uy * 7 + py * 3.5);
  ctx.lineTo(tipX - ux * 7 - px * 3.5, tipY - uy * 7 - py * 3.5);
  ctx.closePath();
  ctx.fill();

  ctx.font = `700 10px ${palette.fontMono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', tipX + ux * 9, tipY + uy * 9);
}

export function renderIsometricDungeon(
  ctx,
  {
    dungeon,
    tileSize,
    selectedRoomId,
    hoveredRoomId,
    showGrid,
    showDmOverlay,
    activeFloor = 'all',
    rotation = 0,
    palette,
  }
) {
  if (!isCardinalAngle(rotation)) {
    renderIsometricContinuous(ctx, {
      dungeon,
      tileSize,
      selectedRoomId,
      hoveredRoomId,
      showGrid,
      showDmOverlay,
      activeFloor,
      angleDeg: Number(rotation) || 0,
      palette,
    });
    return;
  }

  const rot = normalizeRotation(rotation);
  const viewDungeon = rot === 0 ? dungeon : createRotatedDungeonView(dungeon, rot);
  const metrics = getIsometricMetrics(viewDungeon, tileSize);
  const { logicalW, logicalH, isoTileW, isoTileH, elevStepPx } = metrics;

  const levels = viewDungeon.levels?.length
    ? viewDungeon.levels
    : [
        {
          index: 0,
          number: 1,
          label: 'Level 1',
          baseDepthFt: 0,
          grid: viewDungeon.grid,
          roomGrid: viewDungeon.roomGrid,
          elevationGrid: viewDungeon.elevationGrid,
          rooms: viewDungeon.rooms,
          corridors: viewDungeon.corridors,
          doors: viewDungeon.doors,
          stairs: viewDungeon.stairs,
        },
      ];

  const shafts = viewDungeon.shafts || [];

  // 1. Background solid rock fill
  ctx.fillStyle = palette.voidBg;
  ctx.fillRect(0, 0, logicalW, logicalH);

  // Determine selected room's floor so overlapping upper floors can ghost cleanly
  const selectedRoom = selectedRoomId
    ? viewDungeon.rooms?.find((r) => r.id === selectedRoomId)
    : null;
  const selectedFloorIdx = selectedRoom?.floorIndex ?? 0;

  // 2. Render stacked floors bottom-to-top with vertical spiral staircases between them
  const levelsBottomUp = [...levels].sort((a, b) => b.index - a.index);

  levelsBottomUp.forEach((lvl) => {
    const fIdx = lvl.index;
    const isFocusedSingle = typeof activeFloor === 'number';

    // In single-floor slice mode, omit floors above the active floor
    if (isFocusedSingle && fIdx < activeFloor) {
      return;
    }

    let alpha = 1;
    if (isFocusedSingle) {
      alpha = fIdx === activeFloor ? 1 : 0.2;
    } else if (levels.length > 1 && selectedFloorIdx > fIdx) {
      // Automatically ghost floors overlapping ABOVE the currently selected lower room
      alpha = 0.28;
    }

    const shaftsTouchingThisLevel = shafts.filter((s) => s.floors.includes(fIdx));
    const upperFloorVisible =
      fIdx > 0 && (!isFocusedSingle || fIdx - 1 >= activeFloor);

    renderIsometricLevel(ctx, {
      level: lvl,
      dungeon: viewDungeon,
      metrics,
      tileSize,
      selectedRoomId,
      hoveredRoomId,
      showGrid,
      showDmOverlay,
      palette,
      alpha,
      shaftsOnLevel: shaftsTouchingThisLevel,
      upperFloorVisible,
    });

    // Draw helical spiral staircase columns rising from this floor up to the floor directly above
    if (fIdx > 0) {
      const upperLevel = levels.find((l) => l.index === fIdx - 1);
      const upperVisible = !isFocusedSingle || fIdx - 1 >= activeFloor;
      if (upperLevel && upperVisible) {
        const connectingShafts = shafts.filter(
          (s) => s.floors.includes(fIdx) && s.floors.includes(fIdx - 1)
        );
        const lowerFloorBase = getFloorBaseElevationPx(fIdx, metrics);
        const upperFloorBase = getFloorBaseElevationPx(fIdx - 1, metrics);

        connectingShafts.forEach((shaft) => {
          const lowerLocalE = lvl.elevationGrid?.[shaft.y]?.[shaft.x] ?? 0;
          const upperLocalE = upperLevel.elevationGrid?.[shaft.y]?.[shaft.x] ?? 0;
          drawIsoSpiralShaftSegment(ctx, {
            shaft,
            lowerElevPx: lowerFloorBase + lowerLocalE * elevStepPx,
            upperElevPx: upperFloorBase + upperLocalE * elevStepPx,
            metrics,
            palette,
          });
        });
      }
    }
  });

  // 3. Multi-level depth indicator labels along the left margin
  if (levels.length > 1) {
    ctx.save();
    ctx.font = `700 10px ${palette.fontMono}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    levels.forEach((lvl) => {
      const fBase = getFloorBaseElevationPx(lvl.index, metrics);
      const anchorPt = projectIso(0, viewDungeon.height * 0.5, fBase, metrics);
      const isActive =
        activeFloor === lvl.index ||
        (activeFloor === 'all' && selectedFloorIdx === lvl.index);
      const label = `L${lvl.number} (${lvl.baseDepthFt === 0 ? '0 ft' : `${lvl.baseDepthFt} ft`})`;
      ctx.fillStyle = isActive ? palette.accent : palette.mutedText;
      ctx.fillText(label, 12, Math.max(16, Math.min(logicalH - 40, anchorPt.y)));
    });
    ctx.restore();
  }

  // 4. Isometric Compass Rose (rotates cleanly with camera angle) & Scale Bar
  const margin = 14;
  ctx.fillStyle = palette.mutedText;
  ctx.font = `600 10px ${palette.fontMono}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  const modeLabel =
    levels.length > 1
      ? `3D Multi-Level (${levels.length} floors · ${viewDungeon.elevationSpanFt || 0} ft span) · 1 sq = 5 ft`
      : viewDungeon.is3D
        ? `3D Isometric (${viewDungeon.elevationSpanFt || 0} ft span) · 1 sq = 5 ft`
        : 'Isometric · 1 sq = 5 ft';
  ctx.fillText(modeLabel, margin, logicalH - margin + 2);

  // Small isometric diamond scale indicator
  const sx = margin + 12;
  const sy = logicalH - margin - 22;
  ctx.strokeStyle = palette.mutedText;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(sx, sy - isoTileH * 0.3);
  ctx.lineTo(sx + isoTileW * 0.3, sy);
  ctx.lineTo(sx, sy + isoTileH * 0.3);
  ctx.lineTo(sx - isoTileW * 0.3, sy);
  ctx.closePath();
  ctx.stroke();

  // Isometric North vector rotates cleanly across the 4 isometric axes
  const isoNorthVectors = {
    0: { dx: 14, dy: -7 },
    90: { dx: 14, dy: 7 },
    180: { dx: -14, dy: 7 },
    270: { dx: -14, dy: -7 },
  };
  const { dx, dy } = isoNorthVectors[rot] || isoNorthVectors[0];
  const cx = logicalW - 40;
  const cy = 34;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;

  ctx.strokeStyle = palette.mutedText;
  ctx.fillStyle = palette.mutedText;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - dx * 0.6, cy - dy * 0.6);
  ctx.lineTo(cx + dx, cy + dy);
  ctx.stroke();

  // Crisp oriented arrowhead along (ux, uy)
  const tipX = cx + dx + ux * 2;
  const tipY = cy + dy + uy * 2;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX - ux * 7 + px * 3.5, tipY - uy * 7 + py * 3.5);
  ctx.lineTo(tipX - ux * 7 - px * 3.5, tipY - uy * 7 - py * 3.5);
  ctx.closePath();
  ctx.fill();

  ctx.font = `700 10px ${palette.fontMono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', tipX + ux * 9, tipY + uy * 9);
}
