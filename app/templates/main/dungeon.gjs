import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import {
  Accordion,
  Button,
  Callout,
  Card,
  FlexColumn,
  FlexRow,
  InputLabel,
  RadioGroup,
  SectionHeader,
  StatBox,
  Tabs,
  TextInput,
} from '@creodahn/ember-core-ui';
import DungeonMapCanvas from 'dnd-treasure-generator/components/dungeon-map-canvas';
import DungeonRoomCard from 'dnd-treasure-generator/components/dungeon-room-card';
import DungeonRoomCards from 'dnd-treasure-generator/components/dungeon-room-cards';
import { getThemeById } from 'dnd-treasure-generator/data/dungeon-tables';

const VIEW_TABS = [
  { id: 'both', label: 'Map & Room Key', icon: '🗺️' },
  { id: 'map', label: 'Map Focus', icon: '🧭' },
  { id: 'cards', label: 'Room Cards Only', icon: '📜' },
];

const LAYOUT_DIMENSION_OPTIONS = [
  {
    value: '2d',
    label: 'Flat (2D)',
    description: 'Single-level layout viewable in Top-Down or Isometric',
  },
  {
    value: '3d',
    label: '3D Multi-Level',
    description: 'Adds multi-elevation rooms, overlapping floors & spiral staircases (Isometric only)',
  },
];

const FLOOR_COUNT_OPTIONS = [
  { value: 1, label: '1 Floor', description: 'Single multi-elevation floor' },
  { value: 2, label: '2 Floors', description: '2 overlapping floors linked by spiral staircases' },
  { value: 3, label: '3 Floors', description: '3 stacked floors pierced by a grand spiral staircase' },
];

export default class DungeonTemplate extends Component {
  @service dungeonArchitect;
  @service toast;

  @tracked themeId = 'crypt';
  @tracked sizeId = 'medium';
  @tracked layoutDimension = '2d';
  @tracked floorCount = 2;
  @tracked activeFloor = 'all';
  @tracked crTier = 2;
  @tracked seedInput = '';
  @tracked viewMode = 'both';
  @tracked showDmOverlay = true;
  @tracked allChambersExpanded = false;
  @tracked selectedRoomId = null;
  @tracked dungeon = null;

  viewTabs = VIEW_TABS;
  layoutDimensionOptions = LAYOUT_DIMENSION_OPTIONS;
  floorCountOptions = FLOOR_COUNT_OPTIONS;

  constructor(owner, args) {
    super(owner, args);
    this.generateNewDungeon();
  }

  get themeOptions() {
    return this.dungeonArchitect.themes.map((t) => ({
      value: t.id,
      label: t.name,
      icon: t.icon,
      description: t.tagline,
    }));
  }

  get sizeOptions() {
    return this.dungeonArchitect.sizes.map((s) => ({
      value: s.id,
      label: s.label,
      description: s.description,
    }));
  }

  get crTierOptions() {
    return this.dungeonArchitect.crTiers;
  }

  get activeTheme() {
    return getThemeById(this.themeId);
  }

  get showMap() {
    return this.viewMode === 'both' || this.viewMode === 'map';
  }

  get showCards() {
    return this.viewMode === 'both' || this.viewMode === 'cards';
  }

  get displayDungeon() {
    if (!this.dungeon) return null;
    if (this.showDmOverlay) return this.dungeon;
    return this.dungeonArchitect.getPlayerVisibleDungeon(this.dungeon);
  }

  get selectedRoom() {
    const active = this.displayDungeon;
    if (!active) return null;
    if (this.selectedRoomId) {
      const found = active.rooms.find((r) => r.id === this.selectedRoomId);
      if (found) return found;
    }
    return active.rooms[0] ?? null;
  }

  get doorsSubLabel() {
    if (!this.displayDungeon) return '';
    if (!this.showDmOverlay) return 'Visible thresholds';
    const secrets = this.displayDungeon.stats.secretDoors;
    return secrets === 1 ? '1 secret door' : `${secrets} secret doors`;
  }

  get trapsAndTricksTotal() {
    if (!this.dungeon) return 0;
    return this.dungeon.stats.hazards + this.dungeon.stats.tricks;
  }

  get stockedTreasureRoomsCount() {
    if (!this.dungeon) return 0;
    return this.dungeon.rooms.filter((r) => Boolean(r.treasure)).length;
  }

  get is3DEnabled() {
    return this.layoutDimension === '3d';
  }

  get areaSubLabel() {
    if (!this.displayDungeon) return 'square feet (5 ft grid)';
    if (this.displayDungeon.is3D && this.displayDungeon.stats.elevationSpanFt > 0) {
      return `sq ft · ${this.displayDungeon.stats.elevationSpanFt} ft vertical span`;
    }
    return 'square feet (5 ft grid)';
  }

  get chambersSubLabel() {
    if (!this.displayDungeon) return '';
    const s = this.displayDungeon.stats;
    if ((s.floors ?? 1) > 1) {
      return `${s.floors} levels · ${s.shafts ?? 0} spiral ${s.shafts === 1 ? 'stair' : 'stairs'}`;
    }
    return `${s.corridors} corridors`;
  }

  generateNewDungeon = (customSeed = null) => {
    const seed =
      typeof customSeed === 'string' && customSeed.trim()
        ? customSeed.trim()
        : this.dungeonArchitect.createRandomSeed(this.themeId);

    const generated = this.dungeonArchitect.generate({
      themeId: this.themeId,
      sizeId: this.sizeId,
      cr: this.crTier,
      enable3D: this.is3DEnabled,
      floorCount: this.is3DEnabled ? this.floorCount : 1,
      seed,
    });

    this.dungeon = generated;
    this.seedInput = generated.seed;
    this.activeFloor = 'all';
    this.selectedRoomId = generated.rooms[0]?.id ?? null;
  };

  handleThemeChange = (nextThemeId) => {
    this.themeId = nextThemeId;
    if (this.dungeon) {
      // Live-retheme descriptions & map tint while keeping geometry + rolled treasure
      this.dungeon = this.dungeonArchitect.applyTheme(
        this.dungeon,
        nextThemeId
      );
    }
  };

  handleSizeChange = (nextSizeId) => {
    this.sizeId = nextSizeId;
    this.generateNewDungeon();
  };

  handleLayoutDimensionChange = (nextDimension) => {
    this.layoutDimension = nextDimension;
    this.generateNewDungeon(this.seedInput);
  };

  handleFloorCountChange = (nextFloorCount) => {
    this.floorCount = nextFloorCount;
    this.generateNewDungeon(this.seedInput);
  };

  handleActiveFloorChange = (nextFloor) => {
    this.activeFloor = nextFloor;
    if (typeof nextFloor === 'number' && this.displayDungeon) {
      const currentRoom = this.selectedRoom;
      if (!currentRoom || currentRoom.floorIndex !== nextFloor) {
        const firstOnFloor = this.displayDungeon.rooms.find(
          (r) => r.floorIndex === nextFloor
        );
        if (firstOnFloor) {
          this.selectedRoomId = firstOnFloor.id;
        }
      }
    }
  };

  handleCrTierChange = (nextCr) => {
    this.crTier = nextCr;
    if (this.dungeon) {
      this.dungeon = this.dungeonArchitect.stockTreasure(this.dungeon, nextCr);
    }
  };

  handleSeedInput = (event) => {
    this.seedInput = event.target.value;
  };

  handleFormSubmit = (event) => {
    event.preventDefault();
    this.generateNewDungeon(this.seedInput);
  };

  handleRollFresh = () => {
    this.generateNewDungeon(null);
  };

  handleViewModeChange = (tabId) => {
    this.viewMode = tabId;
  };

  handleAllChambersToggle = (nextOpen) => {
    this.allChambersExpanded = nextOpen;
  };

  handleSelectRoom = (roomId) => {
    this.selectedRoomId = roomId;
    if (typeof this.activeFloor === 'number' && this.displayDungeon) {
      const target = this.displayDungeon.rooms.find((r) => r.id === roomId);
      if (target && target.floorIndex !== this.activeFloor) {
        this.activeFloor = target.floorIndex;
      }
    }
  };

  handlePrevRoom = () => {
    const rooms = this.displayDungeon?.rooms;
    if (!rooms?.length || !this.selectedRoom) return;
    const idx = rooms.findIndex((r) => r.id === this.selectedRoom.id);
    const prevIdx = (idx - 1 + rooms.length) % rooms.length;
    this.selectedRoomId = rooms[prevIdx].id;
  };

  handleNextRoom = () => {
    const rooms = this.displayDungeon?.rooms;
    if (!rooms?.length || !this.selectedRoom) return;
    const idx = rooms.findIndex((r) => r.id === this.selectedRoom.id);
    const nextIdx = (idx + 1) % rooms.length;
    this.selectedRoomId = rooms[nextIdx].id;
  };

  handleRerollRoomTreasure = (roomId, type) => {
    if (!this.dungeon) return;
    this.dungeon = this.dungeonArchitect.rerollRoomTreasure(
      this.dungeon,
      roomId,
      type,
      this.crTier
    );
  };

  handleToggleDmOverlay = () => {
    this.showDmOverlay = !this.showDmOverlay;
    if (!this.showDmOverlay && this.displayDungeon) {
      const stillVisible = this.displayDungeon.rooms.some(
        (r) => r.id === this.selectedRoomId
      );
      if (!stillVisible) {
        this.selectedRoomId = this.displayDungeon.rooms[0]?.id ?? null;
      }
    }
  };

  handleCopyMarkdown = async () => {
    if (!this.dungeon) return;
    const active = this.displayDungeon;
    const markdown = this.dungeonArchitect.formatMarkdown(this.dungeon, {
      includeSecrets: this.showDmOverlay,
    });

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(markdown);
      }
      this.toast.show({
        title: 'Dungeon key copied',
        message: `${active.title} (${active.rooms.length} chambers) copied as Markdown.`,
        variant: 'success',
        icon: '📋',
        duration: 3000,
      });
    } catch {
      this.toast.show({
        title: 'Could not access clipboard',
        message: 'Your browser blocked automatic clipboard copy.',
        variant: 'warning',
        icon: '⚠️',
        duration: 3000,
      });
    }
  };

  <template>
    <FlexColumn @gap="20px" data-test-dungeon-page>
      <SectionHeader
        @icon="🗺️"
        @title="Random Dungeon Generator"
        @subtitle="Roll a procedural dungeon layout on a 5-foot canvas grid with theme-flavored chamber cards, doors, hazards, and DMG-rolled treasure."
      />

      <Card
        @variant="panel"
        @icon="🧭"
        @title="Dungeon Architect Controls"
        @subtitle="Select a theme to flavor room descriptions immediately, choose a CR tier for treasure stocking, or roll a fresh geometry."
        data-test-dungeon-controls
      >
        <form {{on "submit" this.handleFormSubmit}}>
          <FlexColumn @gap="16px">
            <FlexColumn @gap="6px">
              <InputLabel>Dungeon Theme (live-flavors room descriptions &amp; map tint)</InputLabel>
              <RadioGroup
                @variant="card"
                @orientation="horizontal"
                @label="Dungeon theme"
                @options={{this.themeOptions}}
                @value={{this.themeId}}
                @onChange={{this.handleThemeChange}}
                class="dungeon-theme-grid"
                data-test-dungeon-theme-picker
              />
            </FlexColumn>

            <div class="dungeon-controls-row">
              <FlexColumn @gap="6px">
                <InputLabel>Dungeon Size</InputLabel>
                <RadioGroup
                  @variant="segmented"
                  @label="Dungeon size"
                  @options={{this.sizeOptions}}
                  @value={{this.sizeId}}
                  @onChange={{this.handleSizeChange}}
                  data-test-dungeon-size-picker
                />
              </FlexColumn>

              <FlexColumn @gap="6px">
                <InputLabel>Layout Depth</InputLabel>
                <RadioGroup
                  @variant="segmented"
                  @label="Dungeon layout depth"
                  @options={{this.layoutDimensionOptions}}
                  @value={{this.layoutDimension}}
                  @onChange={{this.handleLayoutDimensionChange}}
                  data-test-dungeon-3d-toggle
                />
              </FlexColumn>

              {{#if this.is3DEnabled}}
                <FlexColumn @gap="6px">
                  <InputLabel>Stacked Floors</InputLabel>
                  <RadioGroup
                    @variant="segmented"
                    @label="Number of dungeon floors"
                    @options={{this.floorCountOptions}}
                    @value={{this.floorCount}}
                    @onChange={{this.handleFloorCountChange}}
                    data-test-dungeon-floor-count
                  />
                </FlexColumn>
              {{/if}}

              <FlexColumn @gap="6px">
                <InputLabel>Treasure CR Tier</InputLabel>
                <RadioGroup
                  @variant="segmented"
                  @label="Treasure Challenge Rating tier"
                  @options={{this.crTierOptions}}
                  @value={{this.crTier}}
                  @onChange={{this.handleCrTierChange}}
                  data-test-dungeon-cr-picker
                />
              </FlexColumn>

              <div class="dungeon-seed-field">
                <TextInput
                  @label="Map Seed"
                  @hint="Reuse a seed to recreate the exact floorplan"
                  @onInput={{this.handleSeedInput}}
                  value={{this.seedInput}}
                  placeholder="e.g. CRYPT-4829"
                  data-test-dungeon-seed-input
                />
              </div>

              <FlexRow @gap="8px" @align="center" @wrap="wrap" class="dungeon-action-buttons">
                <Button
                  @type="button"
                  @variant="primary"
                  data-test-generate-dungeon
                  {{on "click" this.handleRollFresh}}
                >
                  🎲 Generate New Dungeon
                </Button>
                <Button
                  @type="submit"
                  @variant="secondary"
                  data-test-apply-seed
                >
                  Apply Seed
                </Button>
              </FlexRow>
            </div>
          </FlexColumn>
        </form>
      </Card>

      {{#if this.displayDungeon}}
        <Callout @variant="info" @icon={{this.displayDungeon.theme.icon}} data-test-dungeon-overview>
          <strong>{{this.displayDungeon.title}}</strong> — {{this.displayDungeon.overview}}
        </Callout>

        <div class="dungeon-stats-grid" data-test-dungeon-stats>
          <StatBox
            @label="Chambers"
            @value={{this.displayDungeon.stats.chambers}}
            @sub={{this.chambersSubLabel}}
          />
          <StatBox
            @label="Doors"
            @value={{this.displayDungeon.stats.doors}}
            @sub={{this.doorsSubLabel}}
          />
          <StatBox
            @label="Encounters"
            @value={{if this.showDmOverlay this.displayDungeon.stats.encounters "—"}}
            @sub={{if this.showDmOverlay "Stocked rooms" "Hidden in Player View"}}
          />
          <StatBox
            @label="Stocked Loot"
            @value={{if this.showDmOverlay this.stockedTreasureRoomsCount "—"}}
            @sub={{if this.showDmOverlay (concat "CR " this.crTier " · " this.trapsAndTricksTotal " traps/tricks") "Hidden in Player View"}}
          />
          <StatBox
            @label="Total Floor Area"
            @value={{formatNumber this.displayDungeon.stats.totalAreaSqFt}}
            @sub={{this.areaSubLabel}}
          />
        </div>

        <Tabs
          @tabs={{this.viewTabs}}
          @activeTab={{this.viewMode}}
          @onChange={{this.handleViewModeChange}}
          @label="Dungeon display mode"
          data-test-dungeon-view-tabs
        />

        {{#if this.showMap}}
          <div class="dungeon-map-split-layout" data-test-dungeon-map-split>
            <DungeonMapCanvas
              @dungeon={{this.displayDungeon}}
              @selectedRoomId={{this.selectedRoom.id}}
              @showDmOverlay={{this.showDmOverlay}}
              @activeFloor={{this.activeFloor}}
              @onSelectRoom={{this.handleSelectRoom}}
              @onToggleDmOverlay={{this.handleToggleDmOverlay}}
              @onFloorChange={{this.handleActiveFloorChange}}
            />

            {{#if this.selectedRoom}}
              <div class="dungeon-quick-ref-pane" data-test-map-inspector-card>
                <DungeonRoomCard
                  @room={{this.selectedRoom}}
                  @isQuickRef={{true}}
                  @showDmOverlay={{this.showDmOverlay}}
                  @onSelectRoom={{this.handleSelectRoom}}
                  @onRerollTreasure={{this.handleRerollRoomTreasure}}
                  @onPrevRoom={{this.handlePrevRoom}}
                  @onNextRoom={{this.handleNextRoom}}
                />
              </div>
            {{/if}}
          </div>
        {{/if}}

        {{#if (eq this.viewMode "both")}}
          <Accordion
            @variant="panel"
            @icon="📜"
            @title="All Chambers & Room Key"
            @subtitle="Expand to browse every chamber, filter by type, or copy the full Markdown key."
            @badge={{concat this.displayDungeon.rooms.length " chambers"}}
            @open={{this.allChambersExpanded}}
            @onToggle={{this.handleAllChambersToggle}}
            data-test-all-chambers-accordion
          >
            <DungeonRoomCards
              @dungeon={{this.displayDungeon}}
              @selectedRoomId={{this.selectedRoom.id}}
              @showDmOverlay={{this.showDmOverlay}}
              @onSelectRoom={{this.handleSelectRoom}}
              @onRerollTreasure={{this.handleRerollRoomTreasure}}
              @onCopyMarkdown={{this.handleCopyMarkdown}}
            />
          </Accordion>
        {{else if this.showCards}}
          <FlexColumn @gap="12px" data-test-all-chambers-section>
            <SectionHeader
              @icon="📜"
              @title={{concat "All Chambers & Room Key (" this.displayDungeon.rooms.length ")"}}
              @subtitle="Browse every room in the dungeon, filter by type, or click a card to focus it on the map."
            />

            <DungeonRoomCards
              @dungeon={{this.displayDungeon}}
              @selectedRoomId={{this.selectedRoom.id}}
              @showDmOverlay={{this.showDmOverlay}}
              @onSelectRoom={{this.handleSelectRoom}}
              @onRerollTreasure={{this.handleRerollRoomTreasure}}
              @onCopyMarkdown={{this.handleCopyMarkdown}}
            />
          </FlexColumn>
        {{/if}}
      {{/if}}
    </FlexColumn>
  </template>
}

function concat(...parts) {
  return parts.join('');
}

function eq(a, b) {
  return a === b;
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString();
}
