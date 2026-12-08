import Component from '@glimmer/component';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import {
  Badge,
  Button,
  Card,
  FlexColumn,
  FlexRow,
} from '@creodahn/ember-core-ui';
import { currencyFormat } from 'dnd-treasure-generator/helpers/currency-format';
import { rollFormat } from 'dnd-treasure-generator/helpers/roll-format';
import { textRewardFormat } from 'dnd-treasure-generator/helpers/text-reward-format';

export default class DungeonRoomCard extends Component {
  get showDmOverlay() {
    return this.args.showDmOverlay ?? true;
  }

  get visibleExits() {
    const exits = this.args.room?.exits ?? [];
    return exits.filter((exit) => this.showDmOverlay || !exit.door?.isSecret);
  }

  get hasRolledLoot() {
    const t = this.args.room?.treasure;
    if (!t) return false;
    return (t.coinRewards?.length ?? 0) > 0 || (t.itemRewards?.length ?? 0) > 0;
  }

  get has3DArchitecture() {
    return Boolean(
      this.args.room?.architecture3D &&
        this.args.room.architecture3D.type !== 'flat'
    );
  }

  get hasElevationOffset() {
    const val =
      this.args.room?.globalElevationFt ?? this.args.room?.elevationFt ?? 0;
    return val !== 0;
  }

  get isMultiLevel() {
    return (this.args.room?.totalFloors ?? 1) > 1;
  }

  handleCardClick = () => {
    if (!this.args.isQuickRef && this.args.room) {
      this.args.onSelectRoom?.(this.args.room.id);
    }
  };

  handleExitClick = (targetRoomId, event) => {
    event?.stopPropagation?.();
    this.args.onSelectRoom?.(targetRoomId);
  };

  handleRerollTreasure = (type, event) => {
    event?.stopPropagation?.();
    if (!this.args.room) return;
    this.args.onRerollTreasure?.(this.args.room.id, type);
  };

  <template>
    <Card
      @variant={{if (or @isSelected @isQuickRef) "accent" "panel"}}
      @interactive={{not @isQuickRef}}
      class={{if @isQuickRef "room-key-card is-quick-ref" (if @isSelected "room-key-card is-selected" "room-key-card")}}
      data-selected={{if @isSelected "true"}}
      {{on "click" this.handleCardClick}}
      ...attributes
    >
      <FlexColumn @gap="10px">
        {{#if @isQuickRef}}
          <div class="room-quick-ref-bar">
            <span class="room-quick-ref-label">📍 Selected Chamber · Quick Reference</span>
            <FlexRow @gap="4px" @align="center">
              {{#if @onPrevRoom}}
                <Button
                  @variant="ghost"
                  @size="sm"
                  aria-label="Previous room"
                  data-test-quick-ref-prev
                  {{on "click" @onPrevRoom}}
                >
                  ← Prev
                </Button>
              {{/if}}
              {{#if @onNextRoom}}
                <Button
                  @variant="ghost"
                  @size="sm"
                  aria-label="Next room"
                  data-test-quick-ref-next
                  {{on "click" @onNextRoom}}
                >
                  Next →
                </Button>
              {{/if}}
            </FlexRow>
          </div>
        {{/if}}

        <div class="room-card-head">
          <div class="room-card-title-row">
            <span class="room-number-pill" aria-label={{concat "Room " @room.number}}>
              #{{@room.number}}
            </span>
            <div>
              <h3 class="room-card-name">{{@room.name}}</h3>
              <p class="room-card-dims">
                {{@room.widthFt}} × {{@room.heightFt}} ft · {{formatArea @room.areaSqFt}} sq ft · {{capitalize @room.shape}}
              </p>
            </div>
          </div>

          <FlexRow @gap="6px" @wrap="wrap" @align="center">
            {{#if @room.isStartingArea}}
              <Badge @variant="accent" @pill={{true}}>
                Entry
              </Badge>
            {{/if}}
            {{#if this.isMultiLevel}}
              <Badge @variant="accent" @pill={{true}} data-test-room-floor={{@room.number}}>
                Level {{@room.floorNumber}}
              </Badge>
            {{/if}}
            {{#if this.has3DArchitecture}}
              <Badge @variant="subtle" @pill={{true}} data-test-room-3d-badge={{@room.number}}>
                {{@room.architecture3D.icon}} {{@room.architecture3D.label}}
              </Badge>
            {{/if}}
            {{#if this.hasElevationOffset}}
              <Badge @variant="neutral" @pill={{true}} data-test-room-elevation={{@room.number}}>
                {{@room.elevationLabel}}
              </Badge>
            {{/if}}
            {{#if this.showDmOverlay}}
              <Badge @variant={{@room.contents.badgeVariant}} @pill={{true}}>
                {{@room.contents.icon}} {{@room.contents.label}}
              </Badge>
            {{/if}}
          </FlexRow>
        </div>

        <blockquote class="room-read-aloud" data-test-room-description={{@room.number}}>
          {{@room.description}}
        </blockquote>

        <div class="room-meta-grid">
          <div class="room-meta-item">
            <span class="room-meta-label">Ceiling</span>
            <span class="room-meta-value">{{@room.ceiling}}</span>
          </div>
          <div class="room-meta-item">
            <span class="room-meta-label">Lighting</span>
            <span class="room-meta-value">{{@room.lighting}}</span>
          </div>
        </div>

        {{#if this.showDmOverlay}}
          <div class="room-contents-box" data-test-room-contents={{@room.number}}>
            <div class="room-contents-head">
              <strong>{{@room.contents.icon}} {{@room.contents.title}}</strong>
              <span class="roll-formula">{{@room.contentsRoll}}</span>
            </div>
            <p class="room-contents-text">{{@room.contents.detail}}</p>
            {{#if @room.contents.treasureNote}}
              <p class="room-treasure-note">
                🗺️ {{@room.contents.treasureNote}}
              </p>
            {{/if}}
          </div>

          {{#if @room.treasure}}
            <div class="room-treasure-box" data-test-room-treasure={{@room.number}}>
              <div class="room-treasure-head">
                <div>
                  <strong>
                    {{if (eq @room.treasure.type "hoard") "👑 Treasure Hoard" "🪙 Pocket Loot (Individual)"}}
                  </strong>
                  <span class="roll-formula">
                    CR {{@room.treasure.cr}} · d100 ({{@room.treasure.percentileRoll}})
                  </span>
                </div>
                {{#if @onRerollTreasure}}
                  <Button
                    @variant="ghost"
                    @size="sm"
                    data-test-reroll-room-treasure={{@room.number}}
                    {{on "click" (fn this.handleRerollTreasure @room.treasure.type)}}
                  >
                    🎲 Re-roll
                  </Button>
                {{/if}}
              </div>

              {{#if this.hasRolledLoot}}
                {{#if @room.treasure.coinRewards.length}}
                  <div class="room-treasure-coins" data-test-room-treasure-coins={{@room.number}}>
                    {{#each @room.treasure.coinRewards as |coin|}}
                      <Badge
                        @variant="accent"
                        title={{concat coin.diceCount coin.dieType " (" (rollFormat coin.rolls) ")" (if (gt coin.multiplier 1) (concat " × " coin.multiplier) "")}}
                      >
                        {{currencyFormat coin.total coin.coinType}}
                      </Badge>
                    {{/each}}
                  </div>
                {{/if}}

                {{#if @room.treasure.itemRewards.length}}
                  <div class="room-treasure-groups" data-test-room-treasure-items={{@room.number}}>
                    {{#each @room.treasure.itemRewards as |group|}}
                      <div class="room-treasure-group">
                        <span class="room-meta-label">{{group.label}}</span>
                        <div class="reward-items">
                          {{#each group.items as |item|}}
                            <Badge @variant="neutral">
                              {{item.count}} × {{textRewardFormat item.count item.name}}
                            </Badge>
                          {{/each}}
                        </div>
                      </div>
                    {{/each}}
                  </div>
                {{/if}}
              {{else}}
                <p class="room-contents-text">No coins or valuables found on this roll.</p>
              {{/if}}
            </div>
          {{else if @onRerollTreasure}}
            <div class="room-stock-actions">
              <Button
                @variant="ghost"
                @size="sm"
                data-test-stock-room-hoard={{@room.number}}
                {{on "click" (fn this.handleRerollTreasure "hoard")}}
              >
                + Roll Hoard Treasure
              </Button>
              <Button
                @variant="ghost"
                @size="sm"
                data-test-stock-room-individual={{@room.number}}
                {{on "click" (fn this.handleRerollTreasure "individual")}}
              >
                + Roll Individual Coins
              </Button>
            </div>
          {{/if}}
        {{/if}}

        {{#if @room.features.length}}
          <div class="room-section">
            <span class="room-meta-label">Notable Dressing</span>
            <ul class="room-feature-list">
              {{#each @room.features as |feature|}}
                <li>{{feature}}</li>
              {{/each}}
            </ul>
          </div>
        {{/if}}

        {{#if @room.stairsInfo}}
          <div class="room-stairs-note">
            <span>🪜</span>
            <span>{{@room.stairsInfo.label}}</span>
          </div>
        {{/if}}

        {{#if this.visibleExits.length}}
          <div class="room-section">
            <span class="room-meta-label">Exits &amp; Doors</span>
            <div class="room-exits-list">
              {{#each this.visibleExits as |exit|}}
                <button
                  type="button"
                  class={{if exit.isVertical "room-exit-btn is-vertical" (if exit.door.isSecret "room-exit-btn is-secret" "room-exit-btn")}}
                  data-test-room-exit-link={{exit.toRoomNumber}}
                  data-vertical-exit={{if exit.isVertical "true"}}
                  {{on "click" (fn this.handleExitClick exit.toRoomId)}}
                >
                  <span class="exit-dir">{{exit.direction}}</span>
                  <span class="exit-door">
                    {{#if exit.isVertical}}🌀 {{/if}}{{exit.door.label}}{{#if exit.door.dc}} (DC {{exit.door.dc}}){{/if}}{{#if exit.elevationDeltaFt}} · {{formatElevDelta exit.elevationDeltaFt}}{{/if}}
                  </span>
                  <span class="exit-target">
                    → #{{exit.toRoomNumber}}{{#if exit.isVertical}} (L{{exit.toFloorNumber}}){{/if}}
                  </span>
                </button>
              {{/each}}
            </div>
          </div>
        {{/if}}

        {{#if this.showDmOverlay}}
          <div class="room-roll-trace">
            {{@room.rollTrace}}
          </div>
        {{/if}}
      </FlexColumn>
    </Card>
  </template>
}

function eq(a, b) {
  return a === b;
}

function gt(a, b) {
  return a > b;
}

function or(a, b) {
  return Boolean(a || b);
}

function not(a) {
  return !a;
}

function concat(...parts) {
  return parts.join('');
}

function formatArea(value) {
  return Number(value || 0).toLocaleString();
}

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatElevDelta(deltaFt) {
  if (deltaFt > 0) return `▲ +${deltaFt} ft stairs`;
  if (deltaFt < 0) return `▼ −${Math.abs(deltaFt)} ft stairs`;
  return '';
}
