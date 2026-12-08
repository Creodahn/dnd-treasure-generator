import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { modifier } from 'ember-modifier';
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  FlexColumn,
  FlexRow,
  RadioGroup,
} from '@creodahn/ember-core-ui';
import {
  getCanvasDimensions,
  pointerToGridTile,
  readCanvasPalette,
  renderIsometricDungeon,
  renderTopDownDungeon,
} from 'dnd-treasure-generator/utils/dungeon-canvas-renderer';

const BASE_TILE_SIZE = 24;
const MIN_ZOOM = 0.7;
const MAX_ZOOM = 1.6;
const ZOOM_STEP = 0.15;
const DRAG_THRESHOLD_PX = 4;
const ROTATION_ANIM_MS = 380;

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function easeOutCubic(t) {
  return 1 - (1 - t) ** 3;
}

export default class DungeonMapCanvas extends Component {
  @service theme;

  @tracked zoom = 1;
  @tracked showGrid = true;
  @tracked projection = 'top-down';
  @tracked rotation = 0;
  @tracked displayAngle = 0;
  @tracked isAnimatingRotation = false;
  @tracked hoveredRoomId = null;
  @tracked isDragging = false;

  canvasEl = null;
  stageEl = null;
  _dragState = null;
  _suppressNextClick = false;
  _animFrameId = null;
  _targetAngle = 0;

  get isIsometricLocked() {
    return Boolean(this.args.dungeon?.is3D);
  }

  get effectiveProjection() {
    return this.isIsometricLocked ? 'isometric' : this.projection;
  }

  get projectionOptions() {
    return [
      {
        value: 'top-down',
        label: '2D Top-Down',
        disabled: this.isIsometricLocked,
        description: this.isIsometricLocked
          ? 'Isometric view is required while 3D Multi-Elevation layout is active'
          : 'Flat 2D overhead blueprint',
      },
      {
        value: 'isometric',
        label: this.isIsometricLocked ? 'Isometric (3D)' : 'Isometric',
        description: '2.5D isometric view with wall depth and elevations',
      },
    ];
  }

  get zoomPercent() {
    return `${Math.round(this.zoom * 100)}%`;
  }

  get tileSize() {
    return Math.round(BASE_TILE_SIZE * this.zoom);
  }

  get showDmOverlay() {
    return this.args.showDmOverlay ?? true;
  }

  get hoveredRoom() {
    if (!this.hoveredRoomId || !this.args.dungeon) return null;
    return (
      this.args.dungeon.rooms.find((r) => r.id === this.hoveredRoomId) ?? null
    );
  }

  get selectedRoom() {
    if (!this.args.selectedRoomId || !this.args.dungeon) return null;
    return (
      this.args.dungeon.rooms.find((r) => r.id === this.args.selectedRoomId) ??
      null
    );
  }

  get isMultiLevel() {
    return (this.args.dungeon?.levels?.length ?? 1) > 1;
  }

  get activeFloor() {
    return this.args.activeFloor ?? 'all';
  }

  get floorOptions() {
    const levels = this.args.dungeon?.levels ?? [];
    if (levels.length <= 1) return [];
    return [
      { value: 'all', label: 'All Floors' },
      ...levels.map((lvl) => ({
        value: lvl.index,
        label: `L${lvl.number}`,
        description: lvl.label,
      })),
    ];
  }

  get activeStatusText() {
    const target = this.hoveredRoom || this.selectedRoom;
    if (target) {
      const floorPrefix =
        target.totalFloors > 1 ? `L${target.floorNumber} · ` : '';
      return `${floorPrefix}Room ${target.number}: ${target.name} (${target.widthFt} × ${target.heightFt} ft) · Drag map to pan`;
    }
    return 'Click any chamber to inspect · Drag map to pan';
  }

  get rotationLabel() {
    return `${this.rotation}°`;
  }

  zoomIn = () => {
    this.zoom = Math.min(MAX_ZOOM, Number((this.zoom + ZOOM_STEP).toFixed(2)));
  };

  zoomOut = () => {
    this.zoom = Math.max(MIN_ZOOM, Number((this.zoom - ZOOM_STEP).toFixed(2)));
  };

  resetZoom = () => {
    this.zoom = 1;
  };

  _centerStageHorizontal() {
    if (this.stageEl) {
      requestAnimationFrame(() => {
        if (!this.stageEl) return;
        const maxScrollX = Math.max(
          0,
          this.stageEl.scrollWidth - this.stageEl.clientWidth
        );
        this.stageEl.scrollLeft = Math.round(maxScrollX / 2);
      });
    }
  }

  _cancelRotationAnim() {
    if (this._animFrameId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animFrameId);
      this._animFrameId = null;
    }
    this.isAnimatingRotation = false;
  }

  _animateRotationBy(deltaDeg) {
    const nextNormalized = (((this.rotation + deltaDeg) % 360) + 360) % 360;
    this.rotation = nextNormalized;
    this.hoveredRoomId = null;

    if (
      prefersReducedMotion() ||
      typeof requestAnimationFrame !== 'function' ||
      deltaDeg === 0
    ) {
      this._cancelRotationAnim();
      this._targetAngle = nextNormalized;
      this.displayAngle = nextNormalized;
      this._centerStageHorizontal();
      return;
    }

    const startAngle = this.displayAngle;
    const targetAngle = this._targetAngle + deltaDeg;
    this._targetAngle = targetAngle;

    this._cancelRotationAnim();
    this.isAnimatingRotation = true;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / ROTATION_ANIM_MS);
      const eased = easeOutCubic(progress);

      if (progress < 1) {
        this.displayAngle = startAngle + (targetAngle - startAngle) * eased;
        this._animFrameId = requestAnimationFrame(step);
      } else {
        this._animFrameId = null;
        this.isAnimatingRotation = false;
        this._targetAngle = nextNormalized;
        this.displayAngle = nextNormalized;
        this._centerStageHorizontal();
      }
    };

    this._animFrameId = requestAnimationFrame(step);
  }

  rotateCCW = () => {
    this._animateRotationBy(-90);
  };

  rotateCW = () => {
    this._animateRotationBy(90);
  };

  resetRotation = () => {
    const currentNorm = ((this.rotation % 360) + 360) % 360;
    if (currentNorm === 0 && !this.isAnimatingRotation) return;
    // Take shortest angular path back to 0°
    const delta = currentNorm > 180 ? 360 - currentNorm : -currentNorm;
    this._animateRotationBy(delta);
  };

  toggleGrid = () => {
    this.showGrid = !this.showGrid;
  };

  handleFloorChange = (nextFloor) => {
    this.hoveredRoomId = null;
    this.args.onFloorChange?.(nextFloor);
  };

  handleProjectionChange = (nextProjection) => {
    if (this.isIsometricLocked && nextProjection !== 'isometric') return;
    this.projection = nextProjection;
    this.hoveredRoomId = null;
    this._centerStageHorizontal();
  };

  toggleDmOverlay = () => {
    this.args.onToggleDmOverlay?.();
  };

  exportPng = () => {
    if (!this.canvasEl || !this.args.dungeon) return;
    try {
      const url = this.canvasEl.toDataURL('image/png');
      const link = document.createElement('a');
      const slug = (this.args.dungeon.seed || 'dungeon')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-');
      const modeSuffix = this.effectiveProjection === 'isometric' ? '-iso' : '';
      link.download = `dungeon-${slug}${modeSuffix}.png`;
      link.href = url;
      link.click();
    } catch {
      // Ignore export errors in restricted test environments
    }
  };

  getTileFromPointer(event) {
    if (!this.canvasEl || !this.args.dungeon) return null;
    const rect = this.canvasEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;

    const { logicalW, logicalH } = getCanvasDimensions(
      this.args.dungeon,
      this.tileSize,
      this.effectiveProjection,
      this.displayAngle
    );
    const scaleX = logicalW / rect.width;
    const scaleY = logicalH / rect.height;

    const cx = (event.clientX - rect.left) * scaleX;
    const cy = (event.clientY - rect.top) * scaleY;

    return pointerToGridTile({
      cx,
      cy,
      dungeon: this.args.dungeon,
      tileSize: this.tileSize,
      projection: this.effectiveProjection,
      activeFloor: this.activeFloor,
      selectedRoomId: this.args.selectedRoomId,
      rotation: this.rotation,
    });
  }

  bindStage = modifier((element) => {
    this.stageEl = element;
    return () => {
      this._endDrag();
      this._cancelRotationAnim();
      this.stageEl = null;
    };
  });

  _onWindowPointerMove = (event) => {
    if (!this._dragState || !this.stageEl) return;

    const dx = event.clientX - this._dragState.startX;
    const dy = event.clientY - this._dragState.startY;

    if (!this._dragState.moved && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
      this._dragState.moved = true;
      this.isDragging = true;
    }

    if (this._dragState.moved) {
      event.preventDefault?.();
      this.stageEl.scrollLeft = this._dragState.startScrollLeft - dx;
      this.stageEl.scrollTop = this._dragState.startScrollTop - dy;
    }
  };

  _endDrag = () => {
    if (this._dragState?.moved) {
      this._suppressNextClick = true;
      setTimeout(() => {
        this._suppressNextClick = false;
      }, 0);
    }

    this._dragState = null;
    this.isDragging = false;

    if (typeof window !== 'undefined') {
      window.removeEventListener('pointermove', this._onWindowPointerMove);
      window.removeEventListener('pointerup', this._endDrag);
      window.removeEventListener('pointercancel', this._endDrag);
    }
  };

  handleStagePointerDown = (event) => {
    if (!this.stageEl || event.button !== 0) return;

    if (event.target === this.stageEl) {
      const rect = this.stageEl.getBoundingClientRect();
      const clickedRightScrollbar =
        event.clientX - rect.left > this.stageEl.clientWidth;
      const clickedBottomScrollbar =
        event.clientY - rect.top > this.stageEl.clientHeight;
      if (clickedRightScrollbar || clickedBottomScrollbar) {
        return;
      }
    }

    this._suppressNextClick = false;
    this._dragState = {
      startX: event.clientX,
      startY: event.clientY,
      startScrollLeft: this.stageEl.scrollLeft,
      startScrollTop: this.stageEl.scrollTop,
      moved: false,
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('pointermove', this._onWindowPointerMove);
      window.addEventListener('pointerup', this._endDrag);
      window.addEventListener('pointercancel', this._endDrag);
    }
  };

  handleCanvasMove = (event) => {
    if (this.isDragging) return;
    const tile = this.getTileFromPointer(event);
    if (!tile) {
      this.hoveredRoomId = null;
      return;
    }
    const roomId =
      tile.roomId ?? this.args.dungeon.roomGrid[tile.gy]?.[tile.gx] ?? null;
    if (roomId !== this.hoveredRoomId) {
      this.hoveredRoomId = roomId;
    }
  };

  handleCanvasLeave = () => {
    this.hoveredRoomId = null;
  };

  handleCanvasClick = (event) => {
    if (this._suppressNextClick) {
      this._suppressNextClick = false;
      return;
    }
    const tile = this.getTileFromPointer(event);
    if (!tile) return;
    const roomId =
      tile.roomId ?? this.args.dungeon.roomGrid[tile.gy]?.[tile.gx] ?? null;
    if (roomId) {
      this.args.onSelectRoom?.(roomId);
    }
  };

  renderCanvas = modifier(
    (
      element,
      [
        dungeon,
        selectedRoomId,
        hoveredRoomId,
        zoom,
        showGrid,
        showDmOverlay,
        projection,
        activeFloor,
        rotation,
        uiTheme,
      ]
    ) => {
      this.canvasEl = element;
      if (!dungeon) return;

      void uiTheme;
      void zoom;

      const tile = this.tileSize;
      const { logicalW, logicalH } = getCanvasDimensions(
        dungeon,
        tile,
        projection,
        rotation
      );
      const dpr =
        typeof window !== 'undefined'
          ? Math.min(window.devicePixelRatio || 1, 2)
          : 1;

      element.width = Math.round(logicalW * dpr);
      element.height = Math.round(logicalH * dpr);
      element.style.width = `${logicalW}px`;
      element.style.height = `${logicalH}px`;

      const ctx = element.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      const palette = readCanvasPalette(dungeon.theme);
      const renderOptions = {
        dungeon,
        tileSize: tile,
        selectedRoomId,
        hoveredRoomId,
        showGrid,
        showDmOverlay,
        activeFloor,
        rotation,
        palette,
      };

      if (projection === 'isometric') {
        renderIsometricDungeon(ctx, renderOptions);
      } else {
        renderTopDownDungeon(ctx, renderOptions);
      }

      ctx.restore();
    }
  );

  <template>
    <Card
      @variant="panel"
      @icon="🗺️"
      @title={{if @dungeon @dungeon.title "Dungeon Cartography"}}
      @subtitle={{if @dungeon (concat @dungeon.theme.name " · Seed " @dungeon.seed) "Generate a layout to render the map"}}
      data-test-dungeon-map-card
    >
      {{#if @dungeon}}
        <FlexColumn @gap="12px">
          <div class="dungeon-map-toolbar" data-test-dungeon-map-toolbar>
            <FlexRow @gap="8px" @align="center" @wrap="wrap">
              <RadioGroup
                @variant="segmented"
                @label="Map projection"
                @options={{this.projectionOptions}}
                @value={{this.effectiveProjection}}
                @onChange={{this.handleProjectionChange}}
                data-test-map-projection-toggle
              />

              {{#if this.isMultiLevel}}
                <RadioGroup
                  @variant="segmented"
                  @label="Floor focus"
                  @options={{this.floorOptions}}
                  @value={{this.activeFloor}}
                  @onChange={{this.handleFloorChange}}
                  data-test-map-floor-toggle
                />
              {{/if}}

              <FlexRow @gap="4px" @align="center">
                <Button
                  @variant="secondary"
                  @size="sm"
                  data-test-map-zoom-out
                  {{on "click" this.zoomOut}}
                >
                  −
                </Button>
                <Button
                  @variant="ghost"
                  @size="sm"
                  data-test-map-zoom-reset
                  {{on "click" this.resetZoom}}
                >
                  {{this.zoomPercent}}
                </Button>
                <Button
                  @variant="secondary"
                  @size="sm"
                  data-test-map-zoom-in
                  {{on "click" this.zoomIn}}
                >
                  +
                </Button>
              </FlexRow>

              <FlexRow @gap="4px" @align="center" role="group" aria-label="Rotate map">
                <Button
                  @variant="secondary"
                  @size="sm"
                  aria-label="Rotate map counter-clockwise"
                  title="Rotate 90° counter-clockwise"
                  data-test-map-rotate-ccw
                  {{on "click" this.rotateCCW}}
                >
                  ⟲
                </Button>
                <Button
                  @variant="ghost"
                  @size="sm"
                  title="Reset rotation to 0°"
                  data-test-map-rotate-reset
                  {{on "click" this.resetRotation}}
                >
                  {{this.rotationLabel}}
                </Button>
                <Button
                  @variant="secondary"
                  @size="sm"
                  aria-label="Rotate map clockwise"
                  title="Rotate 90° clockwise"
                  data-test-map-rotate-cw
                  {{on "click" this.rotateCW}}
                >
                  ⟳
                </Button>
              </FlexRow>
            </FlexRow>

            <FlexRow @gap="6px" @align="center" @wrap="wrap">
              <Chip
                @active={{this.showGrid}}
                @onClick={{this.toggleGrid}}
                data-test-map-toggle-grid
              >
                5ft Grid
              </Chip>
              <Chip
                @active={{this.showDmOverlay}}
                @onClick={{this.toggleDmOverlay}}
                data-test-map-toggle-dm
              >
                {{if this.showDmOverlay "DM Secrets: On" "Player View"}}
              </Chip>
              <Button
                @variant="secondary"
                @size="sm"
                data-test-map-export-png
                {{on "click" this.exportPng}}
              >
                Export PNG
              </Button>
            </FlexRow>
          </div>

          <div
            class={{if this.isDragging "dungeon-canvas-stage is-dragging" "dungeon-canvas-stage"}}
            data-test-dungeon-canvas-stage
            data-dragging={{if this.isDragging "true"}}
            data-projection={{this.effectiveProjection}}
            {{this.bindStage}}
            {{on "pointerdown" this.handleStagePointerDown}}
          >
            <canvas
              class={{if this.isDragging "dungeon-canvas is-dragging" (if this.hoveredRoomId "dungeon-canvas is-hovering-room" "dungeon-canvas")}}
              role="img"
              aria-label={{concat "Generated " this.effectiveProjection " dungeon map for " @dungeon.title " with " @dungeon.rooms.length " rooms"}}
              data-test-dungeon-canvas
              data-projection={{this.effectiveProjection}}
              data-rotation={{this.rotation}}
              data-animating-rotation={{if this.isAnimatingRotation "true"}}
              {{this.renderCanvas
                @dungeon
                @selectedRoomId
                this.hoveredRoomId
                this.zoom
                this.showGrid
                this.showDmOverlay
                this.effectiveProjection
                this.activeFloor
                this.displayAngle
                this.theme.theme
              }}
              {{on "mousemove" this.handleCanvasMove}}
              {{on "mouseleave" this.handleCanvasLeave}}
              {{on "click" this.handleCanvasClick}}
            ></canvas>
          </div>

          <div class="dungeon-map-footer">
            <span class="dungeon-map-status" data-test-map-status>
              {{this.activeStatusText}}
            </span>

            <div class="dungeon-map-legend" aria-label="Map Legend">
              <span class="legend-item">
                <span class="legend-swatch legend-door" aria-hidden="true"></span>
                Door
              </span>
              <span class="legend-item">
                <span class="legend-swatch legend-locked" aria-hidden="true"></span>
                Locked/Iron
              </span>
              {{#if this.showDmOverlay}}
                <span class="legend-item">
                  <span class="legend-swatch legend-secret" aria-hidden="true">S</span>
                  Secret
                </span>
              {{/if}}
              <span class="legend-item">
                <span class="legend-swatch legend-stairs" aria-hidden="true">≡</span>
                Stairs
              </span>
              {{#if this.isMultiLevel}}
                <span class="legend-item">
                  <Badge @variant="accent" @pill={{true}} data-test-map-shafts-badge>
                    🌀 {{@dungeon.shafts.length}} Spiral {{if (eq @dungeon.shafts.length 1) "Stair" "Stairs"}}
                  </Badge>
                </span>
              {{/if}}
              {{#if this.isIsometricLocked}}
                <span class="legend-item">
                  <Badge @variant="accent" @pill={{true}} data-test-map-3d-badge>
                    🧊 3D Elevation
                  </Badge>
                </span>
              {{/if}}
              <span class="legend-item">
                <Badge @variant="subtle" @pill={{true}}>
                  {{@dungeon.width}}×{{@dungeon.height}} tiles
                </Badge>
              </span>
            </div>
          </div>
        </FlexColumn>
      {{else}}
        <EmptyState
          @icon="🗺️"
          @title="No dungeon mapped yet"
          @description="Choose a dungeon theme and size, then click Generate Dungeon to draw a new floorplan."
        />
      {{/if}}
    </Card>
  </template>
}

function concat(...parts) {
  return parts.join('');
}

function eq(a, b) {
  return a === b;
}
