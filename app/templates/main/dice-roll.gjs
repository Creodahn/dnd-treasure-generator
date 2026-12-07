import Component from '@glimmer/component';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  FlexColumn,
  FlexRow,
  SectionHeader,
  StatBox,
} from '@creodahn/ember-core-ui';

export default class DiceRollTemplate extends Component {
  @service diceBag;
  @service router;

  @tracked selectedDice = [];
  @tracked results = [];
  @tracked total = null;

  get displayDice() {
    return this.selectedDice.map((item, index) => ({
      die: item.die,
      result: this.results[index]?.result ?? null,
    }));
  }

  addDie = (die) => {
    this.selectedDice = [...this.selectedDice, { die: die.name }];
  };

  removeDie = (index) => {
    this.selectedDice = this.selectedDice.filter((_, idx) => idx !== index);
    this.results = this.results.filter((_, idx) => idx !== index);
    if (!this.selectedDice.length) {
      this.total = null;
    }
  };

  rollDice = () => {
    const dice = this.selectedDice.map((item) => item.die);
    const rolled = this.diceBag.rollMultipleDice(
      { dice },
      true,
      this.router.currentRouteName
    );
    this.results = rolled.rolls;
    this.total = rolled.total;
  };

  reset = () => {
    this.selectedDice = [];
    this.results = [];
    this.total = null;
  };

  <template>
    <FlexColumn @gap="20px" data-test-dice-roll-page>
      <SectionHeader
        @icon="🎲"
        @title="Polyhedral Dice Tray"
        @subtitle="Click one or more dice to build your pool, then roll. Click any selected die to remove it."
      />

      <Card @variant="panel" @title="Available Dice">
        <div class="dice-tray" data-test-available-dice>
          {{#each this.diceBag.rollableDice as |die|}}
            <Button
              @variant="secondary"
              data-test-add-die={{die.name}}
              {{on "click" (fn this.addDie die)}}
            >
              {{die.name}}
            </Button>
          {{/each}}
        </div>
      </Card>

      <Card
        @variant="panel"
        @title="Selected Dice"
        @subtitle={{if this.selectedDice.length (concat this.selectedDice.length " dice queued") "Select dice from the tray above"}}
      >
        <:default>
          {{#if this.selectedDice.length}}
            <FlexColumn @gap="16px">
              <ul class="selected-dice-grid" data-test-selected-dice>
                {{#each this.displayDice as |item index|}}
                  <li class="selected-die-slot">
                    <Chip
                      @variant="accent"
                      data-test-remove-die={{index}}
                      {{on "click" (fn this.removeDie index)}}
                    >
                      {{item.die}} ✕
                    </Chip>
                    <div class="die-result-value" data-test-die-result={{index}}>
                      {{#if (hasValue item.result)}}{{item.result}}{{else}}—{{/if}}
                    </div>
                  </li>
                {{/each}}
              </ul>

              {{#if (hasValue this.total)}}
                <FlexRow @gap="12px">
                  <StatBox
                    @label="Roll Total"
                    @value={{this.total}}
                    @icon="🎯"
                    data-test-roll-total
                  />
                </FlexRow>
              {{/if}}
            </FlexColumn>
          {{else}}
            <EmptyState
              @icon="🎲"
              @title="No dice selected yet"
              @description="Click at least one die from the tray above to add it to your roll pool."
              data-test-empty-dice
            />
          {{/if}}
        </:default>

        <:footer>
          {{#if this.selectedDice.length}}
            <Button @variant="ghost" data-test-reset-dice {{on "click" this.reset}}>
              Reset
            </Button>
            <Button @variant="primary" data-test-roll-dice {{on "click" this.rollDice}}>
              🎲 Roll Dice
            </Button>
          {{/if}}
        </:footer>
      </Card>
    </FlexColumn>
  </template>
}

function concat(...parts) {
  return parts.join('');
}

function hasValue(val) {
  return val !== null && val !== undefined;
}
