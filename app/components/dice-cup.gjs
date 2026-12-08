import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import { modifier } from 'ember-modifier';
import { Badge, Button } from '@creodahn/ember-core-ui';
import DieShape from './die-shape';

function formatRollTime(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function formatModifier(mod) {
  if (!mod) return '+0';
  return mod > 0 ? `+${mod}` : String(mod);
}

function isGreaterThanZero(value) {
  return value > 0;
}

function isZero(value) {
  return value === 0;
}

export default class DiceCup extends Component {
  @service diceBag;
  @service router;

  @tracked notationInput = '';
  @tracked notationError = '';
  @tracked isOverCup = false;
  @tracked draggingDie = null;
  @tracked isShaking = false;
  @tracked panelOffset = null;

  _cupZoneEl = null;
  _panelEl = null;
  _shakeTimer = null;
  _suppressNextClick = false;

  get hasCupDice() {
    return this.diceBag.cupDice.length > 0;
  }

  get hasHistory() {
    return this.diceBag.history.length > 0;
  }

  get modifierLabel() {
    return formatModifier(this.diceBag.cupModifier);
  }

  registerCupZone = modifier((element) => {
    this._cupZoneEl = element;
    return () => {
      if (this._cupZoneEl === element) {
        this._cupZoneEl = null;
      }
    };
  });

  registerPanel = modifier((element) => {
    this._panelEl = element;
    return () => {
      if (this._panelEl === element) {
        this._panelEl = null;
      }
    };
  });

  applyPanelPosition = modifier((element, [offset]) => {
    if (offset) {
      element.style.left = `${offset.x}px`;
      element.style.top = `${offset.y}px`;
      element.style.right = 'auto';
    } else {
      element.style.left = '';
      element.style.top = '';
      element.style.right = '';
    }
  });

  applyGhostPosition = modifier((element, [dragState]) => {
    if (!dragState) return;
    element.style.left = `${dragState.x}px`;
    element.style.top = `${dragState.y}px`;
  });

  bindEscape = modifier(() => {
    const onKeydown = (event) => {
      if (event.key === 'Escape' && this.diceBag.isCupOpen) {
        this.diceBag.closeCup();
      }
    };

    document.addEventListener('keydown', onKeydown);
    return () => {
      document.removeEventListener('keydown', onKeydown);
      if (this._shakeTimer) {
        clearTimeout(this._shakeTimer);
        this._shakeTimer = null;
      }
    };
  });

  _isPointOverCup(clientX, clientY) {
    if (!this._cupZoneEl) return false;
    const rect = this._cupZoneEl.getBoundingClientRect();
    return (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    );
  }

  _triggerShake() {
    if (this._shakeTimer) {
      clearTimeout(this._shakeTimer);
    }
    this.isShaking = true;
    this._shakeTimer = setTimeout(() => {
      this.isShaking = false;
      this._shakeTimer = null;
    }, 320);
  }

  startPanelDrag = (event) => {
    if (event.button !== 0) return;
    if (event.target.closest('button')) return;
    if (!this._panelEl) return;

    const rect = this._panelEl.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const initialLeft = rect.left;
    const initialTop = rect.top;

    const onMove = (moveEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      const maxX = Math.max(8, window.innerWidth - rect.width - 8);
      const maxY = Math.max(8, window.innerHeight - 64);
      const nextX = Math.max(8, Math.min(maxX, initialLeft + dx));
      const nextY = Math.max(8, Math.min(maxY, initialTop + dy));
      this.panelOffset = { x: nextX, y: nextY };
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  startDieDrag = (die, event) => {
    if (event.button !== 0) return;
    const startX = event.clientX;
    const startY = event.clientY;
    let moved = false;

    const onMove = (moveEvent) => {
      const dx = Math.abs(moveEvent.clientX - startX);
      const dy = Math.abs(moveEvent.clientY - startY);
      if (!moved && (dx > 6 || dy > 6)) {
        moved = true;
      }

      if (moved) {
        this.draggingDie = {
          die,
          sides: die.ceil,
          x: moveEvent.clientX,
          y: moveEvent.clientY,
        };
        this.isOverCup = this._isPointOverCup(
          moveEvent.clientX,
          moveEvent.clientY
        );
      }
    };

    const onUp = (upEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);

      if (moved) {
        const droppedOnCup = this._isPointOverCup(
          upEvent.clientX,
          upEvent.clientY
        );
        this._suppressNextClick = true;
        setTimeout(() => {
          this._suppressNextClick = false;
        }, 0);

        if (droppedOnCup) {
          this.diceBag.addDieToCup(die);
        }
      }

      this.draggingDie = null;
      this.isOverCup = false;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  pickDie = (die) => {
    if (this._suppressNextClick) {
      this._suppressNextClick = false;
      return;
    }
    this.diceBag.addDieToCup(die);
  };

  removeDie = (entry) => {
    this.diceBag.removeDieFromCup(entry.id);
  };

  decrementModifier = () => {
    this.diceBag.adjustCupModifier(-1);
  };

  incrementModifier = () => {
    this.diceBag.adjustCupModifier(1);
  };

  clearCup = () => {
    this.diceBag.clearCup();
  };

  rollCup = () => {
    if (!this.hasCupDice) return;
    this.notationError = '';
    this.diceBag.rollCup(this.router.currentRouteName || 'dice-cup');
    this._triggerShake();
  };

  updateNotation = (event) => {
    this.notationInput = event.target.value;
    if (this.notationError) {
      this.notationError = '';
    }
  };

  submitNotation = (event) => {
    event.preventDefault();
    const res = this.diceBag.rollNotation(
      this.notationInput,
      this.router.currentRouteName || 'dice-cup'
    );
    if (res.error) {
      this.notationError = res.error;
      return;
    }
    this.notationError = '';
    this.notationInput = '';
    this._triggerShake();
  };

  deleteRoll = (roll, event) => {
    event.stopPropagation();
    this.diceBag.deleteHistoryItem(roll.id);
  };

  clearHistory = () => {
    this.diceBag.clearHistory();
  };

  closeCup = () => {
    this.diceBag.closeCup();
  };

  <template>
    {{#if this.diceBag.isCupOpen}}
      <section
        class="dice-cup-widget"
        role="dialog"
        aria-label="Dice Cup"
        data-test-dice-cup-widget
        {{this.registerPanel}}
        {{this.applyPanelPosition this.panelOffset}}
        {{this.bindEscape}}
      >
        <header
          class="dice-cup-header"
          title="Drag to move Dice Cup"
          {{on "pointerdown" this.startPanelDrag}}
        >
          <div class="dice-cup-title-group">
            <span class="dice-cup-title-icon" aria-hidden="true">🎲</span>
            <div>
              <h2 class="dice-cup-title">Dice Cup</h2>
              {{#if this.diceBag.cupNotation}}
                <span class="dice-cup-formula" data-test-cup-notation>
                  {{this.diceBag.cupNotation}}
                </span>
              {{else}}
                <span class="dice-cup-subtitle">Pick dice from the Dice Bag</span>
              {{/if}}
            </div>
          </div>

          <button
            type="button"
            class="dice-cup-close-btn"
            aria-label="Close Dice Cup"
            data-test-dice-cup-close
            {{on "click" this.closeCup}}
          >
            ✕
          </button>
        </header>

        <div class="dice-cup-body">
          {{! Left column: Dice Cup Drop Zone + Dice Bag + Custom Notation }}
          <div class="dice-cup-controls">
            {{! The Dice Cup }}
            <div
              class="dice-cup-zone {{if this.isOverCup 'is-drag-over'}} {{if this.isShaking 'is-shaking'}}"
              data-test-dice-cup-zone
              {{this.registerCupZone}}
            >
              {{#if this.hasCupDice}}
                <div class="dice-cup-pool" data-test-cup-dice>
                  {{#each this.diceBag.cupDice as |entry|}}
                    <button
                      type="button"
                      class="cup-die-btn"
                      title="Click to remove {{entry.dieName}} from the cup"
                      data-test-cup-die={{entry.dieName}}
                      {{on "click" (fn this.removeDie entry)}}
                    >
                      <DieShape
                        @sides={{entry.sides}}
                        @colorIndex={{entry.colorIndex}}
                        @size="38px"
                      />
                    </button>
                  {{/each}}
                </div>

                <div class="dice-cup-actions">
                  <div class="dice-cup-modifier" aria-label="Roll modifier">
                    <button
                      type="button"
                      class="cup-mod-btn"
                      aria-label="Decrease modifier"
                      data-test-modifier-dec
                      {{on "click" this.decrementModifier}}
                    >
                      −
                    </button>
                    <span class="cup-mod-value" data-test-modifier-value>
                      {{this.modifierLabel}}
                    </span>
                    <button
                      type="button"
                      class="cup-mod-btn"
                      aria-label="Increase modifier"
                      data-test-modifier-inc
                      {{on "click" this.incrementModifier}}
                    >
                      +
                    </button>
                  </div>

                  <div class="dice-cup-action-buttons">
                    <Button
                      @variant="ghost"
                      @size="sm"
                      data-test-reset-dice
                      {{on "click" this.clearCup}}
                    >
                      Clear
                    </Button>
                    <Button
                      @variant="primary"
                      @size="sm"
                      data-test-roll-dice
                      {{on "click" this.rollCup}}
                    >
                      🎲 Roll Cup
                    </Button>
                  </div>
                </div>
              {{else}}
                <div class="dice-cup-empty" data-test-empty-dice>
                  <span class="dice-cup-empty-icon" aria-hidden="true">🥤</span>
                  <span class="dice-cup-empty-text">
                    Drop or pick dice from the Dice Bag
                  </span>
                </div>
              {{/if}}
            </div>

            {{! The Dice Bag }}
            <div class="dice-bag-section" data-test-dice-bag>
              <div class="dice-bag-header">
                <span class="dice-bag-label">Dice Bag</span>
                <span class="dice-bag-hint">Click or drag into cup</span>
              </div>

              <div class="dice-bag-grid">
                {{#each this.diceBag.rollableDice as |die|}}
                  <button
                    type="button"
                    class="dice-bag-btn"
                    title="Add {{die.name}} to Dice Cup (click or drag)"
                    data-test-add-die={{die.name}}
                    {{on "pointerdown" (fn this.startDieDrag die)}}
                    {{on "click" (fn this.pickDie die)}}
                  >
                    <DieShape @sides={{die.ceil}} @size="42px" />
                  </button>
                {{/each}}
              </div>
            </div>

            {{! Custom Notation Input }}
            <form
              class="dice-notation-form"
              data-test-notation-form
              {{on "submit" this.submitNotation}}
            >
              <input
                type="text"
                class="dice-notation-input"
                placeholder="Custom roll (e.g. 2d6+3, 1d20-1)"
                aria-label="Custom dice notation"
                value={{this.notationInput}}
                data-test-notation-input
                {{on "input" this.updateNotation}}
              />
              <Button
                @type="submit"
                @variant="secondary"
                @size="sm"
                data-test-notation-submit
              >
                Roll
              </Button>
            </form>

            {{#if this.notationError}}
              <p class="dice-notation-error" role="alert" data-test-notation-error>
                {{this.notationError}}
              </p>
            {{/if}}
          </div>

          {{! Right column: Roll History }}
          <div class="dice-cup-history" data-test-dice-cup-history>
            <div class="dice-history-header">
              <div class="dice-history-title-row">
                <span class="dice-history-title">Roll History</span>
                {{#if this.hasHistory}}
                  <Badge @variant="neutral">{{this.diceBag.history.length}}</Badge>
                {{/if}}
              </div>

              {{#if this.hasHistory}}
                <Button
                  @variant="ghost"
                  @size="sm"
                  data-test-clear-history
                  {{on "click" this.clearHistory}}
                >
                  Clear
                </Button>
              {{/if}}
            </div>

            {{#if this.hasHistory}}
              <div class="dice-history-list" data-test-history-list>
                {{#each this.diceBag.history as |roll index|}}
                  <div
                    class="dice-history-item {{if (isZero index) 'is-latest'}}"
                    data-test-history-item
                  >
                    <div class="dice-history-dice">
                      {{#each roll.diceResults as |dieRes dieIdx|}}
                        {{#if (isGreaterThanZero dieIdx)}}
                          <span class="dice-history-op" aria-hidden="true">+</span>
                        {{/if}}
                        <DieShape
                          @sides={{dieRes.sides}}
                          @result={{dieRes.result}}
                          @colorIndex={{dieRes.colorIndex}}
                          @size="28px"
                        />
                      {{/each}}

                      {{#if roll.modifier}}
                        <span class="dice-history-mod">
                          {{formatModifier roll.modifier}}
                        </span>
                      {{/if}}
                    </div>

                    <span class="dice-history-time">
                      {{formatRollTime roll.rolledAt}}
                    </span>

                    <span
                      class="dice-history-total {{if roll.isCrit 'is-crit'}} {{if roll.isFumble 'is-fumble'}}"
                      data-test-roll-total={{if (isZero index) "latest"}}
                    >
                      {{roll.total}}
                    </span>

                    <button
                      type="button"
                      class="dice-history-delete"
                      title="Remove this roll"
                      aria-label="Remove roll"
                      data-test-delete-roll
                      {{on "click" (fn this.deleteRoll roll)}}
                    >
                      ×
                    </button>
                  </div>
                {{/each}}
              </div>
            {{else}}
              <div class="dice-history-empty" data-test-history-empty>
                <span class="dice-history-empty-icon" aria-hidden="true">🎲</span>
                <span>No rolls yet</span>
              </div>
            {{/if}}
          </div>
        </div>
      </section>

      {{#if this.draggingDie}}
        <div
          class="dice-drag-ghost"
          aria-hidden="true"
          {{this.applyGhostPosition this.draggingDie}}
        >
          <DieShape @sides={{this.draggingDie.sides}} @size="52px" />
        </div>
      {{/if}}
    {{/if}}
  </template>
}
