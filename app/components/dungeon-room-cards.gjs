import Component from '@glimmer/component';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { tracked } from '@glimmer/tracking';
import {
  Button,
  Chip,
  EmptyState,
  FlexColumn,
  FlexRow,
} from '@creodahn/ember-core-ui';
import DungeonRoomCard from 'dnd-treasure-generator/components/dungeon-room-card';

const FILTER_OPTIONS = [
  { id: 'all', label: 'All Rooms' },
  { id: 'encounter', label: 'Encounters' },
  { id: 'hazard', label: 'Traps & Hazards' },
  { id: 'trick', label: 'Tricks' },
  { id: 'treasure', label: 'Treasure' },
  { id: 'empty', label: 'Empty' },
];

function matchesFilter(room, filterId) {
  if (filterId === 'all') return true;
  const cat = room.contents.category;
  if (filterId === 'encounter') {
    return cat === 'encounter' || cat === 'encounter-treasure';
  }
  if (filterId === 'treasure') {
    return (
      cat === 'treasure' ||
      cat === 'encounter-treasure' ||
      Boolean(room.treasure)
    );
  }
  return cat === filterId;
}

export default class DungeonRoomCards extends Component {
  @tracked activeFilter = 'all';

  get showDmOverlay() {
    return this.args.showDmOverlay ?? true;
  }

  get rooms() {
    return this.args.dungeon?.rooms ?? [];
  }

  get filterTabs() {
    return FILTER_OPTIONS.map((opt) => ({
      ...opt,
      count: this.rooms.filter((r) => matchesFilter(r, opt.id)).length,
      active: this.activeFilter === opt.id,
    }));
  }

  get filteredRooms() {
    return this.rooms.filter((r) => matchesFilter(r, this.activeFilter));
  }

  setFilter = (filterId) => {
    this.activeFilter = filterId;
  };

  <template>
    <FlexColumn @gap="14px" data-test-dungeon-room-cards>
      <div class="room-cards-toolbar">
        <FlexRow @gap="6px" @wrap="wrap" @align="center">
          {{#each this.filterTabs as |filter|}}
            <Chip
              @active={{filter.active}}
              @onClick={{fn this.setFilter filter.id}}
              data-test-room-filter={{filter.id}}
            >
              {{filter.label}} ({{filter.count}})
            </Chip>
          {{/each}}
        </FlexRow>

        {{#if @onCopyMarkdown}}
          <Button
            @variant="secondary"
            @size="sm"
            data-test-copy-dungeon-key
            {{on "click" @onCopyMarkdown}}
          >
            📋 Copy Key (Markdown)
          </Button>
        {{/if}}
      </div>

      {{#if this.filteredRooms.length}}
        <div class="room-cards-grid" data-test-room-cards-grid>
          {{#each this.filteredRooms as |room|}}
            <DungeonRoomCard
              @room={{room}}
              @isSelected={{eq room.id @selectedRoomId}}
              @showDmOverlay={{this.showDmOverlay}}
              @onSelectRoom={{@onSelectRoom}}
              @onRerollTreasure={{@onRerollTreasure}}
              data-test-room-card={{room.number}}
            />
          {{/each}}
        </div>
      {{else}}
        <EmptyState
          @icon="🔍"
          @title="No chambers match this filter"
          @description="Try selecting All Rooms or another category to view chambers in this dungeon."
        />
      {{/if}}
    </FlexColumn>
  </template>
}

function eq(a, b) {
  return a === b;
}
