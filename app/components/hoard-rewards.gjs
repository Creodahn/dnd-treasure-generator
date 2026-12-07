import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import {
  Badge,
  Card,
  EmptyState,
  FlexColumn,
  SectionHeader,
} from '@creodahn/ember-core-ui';
import CrInput from './cr-input.gjs';
import { currencyFormat } from '../helpers/currency-format';
import { rollFormat } from '../helpers/roll-format';
import { textRewardFormat } from '../helpers/text-reward-format';

const ITEM_COLLECTION_MAP = {
  gemstone: 'gemstones',
  'art-object': 'artObjects',
  'magic-item': 'magicItems',
};

export default class HoardRewards extends Component {
  @service diceBag;
  @service router;
  @service rulebook;
  @service session;
  @service treasureChest;

  @tracked coinRewards = [];
  @tracked cr = null;
  @tracked percentileRoll = null;
  @tracked rewards = [];

  _rollsToTrack = [];

  get hasRewards() {
    return this.coinRewards.length > 0 || this.rewards.length > 0;
  }

  countUniqueItems(selectedItems) {
    const names = selectedItems
      .filter(Boolean)
      .map((item) => item.name)
      .filter(Boolean)
      .sort();

    const uniqueNames = [...new Set(names)];
    return uniqueNames.map((name) => ({
      name,
      count: names.filter((n) => n === name).length,
    }));
  }

  getItemsToChooseFrom(itemTable, itemType, itemValue) {
    const collectionKey = itemTable
      ? 'magicItems'
      : ITEM_COLLECTION_MAP[itemType] || 'magicItems';
    const pool = this.treasureChest[collectionKey] || [];
    if (itemTable) {
      return pool.filter((item) => item.table === itemTable);
    }
    return pool.filter((item) => item.value === itemValue);
  }

  runCalculation(calculation) {
    const { diceCount, dieType, itemTable, itemType, itemValue, multiplier } =
      calculation;
    const count = diceCount ?? 1;
    const rolled = this.diceBag.rollMultipleDice({ count, dieType });
    const mult = typeof multiplier === 'number' ? multiplier : 1;
    const itemsToPickTotal = rolled.total * mult;

    rolled.rolls.forEach((r) => this._rollsToTrack.push(r));

    const itemsToChooseFrom = this.getItemsToChooseFrom(
      itemTable,
      itemType,
      itemValue
    );
    const selectedItems = [];

    for (let i = 0; i < itemsToPickTotal; i += 1) {
      if (!itemsToChooseFrom.length) break;
      const pickedIndex = this.diceBag.rollFakeDie(itemsToChooseFrom.length);
      let picked = itemsToChooseFrom[pickedIndex];

      if (picked && picked.dieType && picked.children?.length) {
        const subRoll = this.diceBag.rollDie(picked.dieType);
        const child = picked.children.find(
          (c) => subRoll.result >= c.min && subRoll.result <= c.max
        );
        if (child) {
          this._rollsToTrack.push(subRoll);
          picked = child;
        }
      }

      if (picked) {
        selectedItems.push(picked);
      }
    }

    const label = itemTable
      ? `Magic Item Table ${itemTable}`
      : itemType === 'art-object'
        ? `${itemValue} gp Art Objects`
        : `${itemValue} gp Gemstones`;

    return {
      label,
      diceCount: count,
      dieType,
      items: this.countUniqueItems(selectedItems),
      rolls: rolled.rolls,
      total: itemsToPickTotal,
    };
  }

  calculateReward(ruleSet) {
    this._rollsToTrack = [];

    const coinCalcs = ruleSet.diceCalculations || [];
    this.coinRewards = coinCalcs.map((calculation) => {
      const { coinType, diceCount, dieType, multiplier } = calculation;
      const rolled = this.diceBag.rollMultipleDice({
        dieType,
        count: diceCount,
      });

      rolled.rolls.forEach((r) => this._rollsToTrack.push(r));

      return {
        coinType,
        diceCount,
        dieType,
        multiplier: multiplier || 1,
        rolls: rolled.rolls,
        total: rolled.total * (multiplier || 1),
      };
    });

    const pctRoll = this.diceBag.rollDie('d100');
    this._rollsToTrack.push(pctRoll);
    this.percentileRoll = pctRoll.result;

    const matchedRule = (ruleSet.treasureRules || []).find(
      (rule) => pctRoll.result >= rule.min && pctRoll.result <= rule.max
    );
    const itemCalcs = matchedRule?.diceCalculations || [];

    this.rewards = itemCalcs
      .map((calc) => this.runCalculation(calc))
      .filter((entry) => entry.total > 0);

    if (this.session.isAuthenticated) {
      this._rollsToTrack.forEach((roll, idx) => {
        roll.order = idx;
      });
      this.diceBag.createRollEvent(
        this._rollsToTrack,
        this.router.currentRouteName
      );
      this._rollsToTrack = [];
    }
  }

  selectCR = (selectedCr) => {
    const cr = Number.parseInt(String(selectedCr).replace(/[^0-9]/g, ''), 10);
    if (Number.isNaN(cr)) return;

    const ruleSet = this.rulebook.getRuleSetForCr('hoard', cr);
    if (!ruleSet) return;

    this.cr = String(cr);
    this.calculateReward(ruleSet);
  };

  <template>
    <FlexColumn @gap="16px">
      <SectionHeader
        @icon="👑"
        @title="Treasure Hoard"
        @subtitle="Generate a full dragon's hoard including bulk coinage, gemstones, art objects, and magic items."
      />

      <div class="split-grid">
        <CrInput
          @title="Hoard Challenge Rating"
          @selectCR={{this.selectCR}}
          data-test-hoard-cr-input
        />

        <Card
          @variant="panel"
          @title="Hoard Results"
          @subtitle={{if this.cr (concat "CR " this.cr " · d100 rolled " this.percentileRoll) "Awaiting your roll"}}
          data-test-hoard-result-card
        >
          {{#if this.hasRewards}}
            <ul class="reward-list" data-test-hoard-rewards-list>
              {{#each this.coinRewards as |coin|}}
                <li class="reward-row">
                  <div class="reward-row-head">
                    <span class="roll-formula">
                      {{coin.diceCount}}{{coin.dieType}} ({{rollFormat coin.rolls}}){{#if (gt coin.multiplier 1)}} × {{coin.multiplier}}{{/if}}
                    </span>
                    <Badge @variant="accent">
                      {{currencyFormat coin.total coin.coinType}}
                    </Badge>
                  </div>
                </li>
              {{/each}}

              {{#each this.rewards as |reward|}}
                <li class="reward-row">
                  <div class="reward-row-head">
                    <span class="reward-value">{{reward.label}}</span>
                    <span class="roll-formula">
                      {{reward.diceCount}}{{reward.dieType}} ({{rollFormat reward.rolls}}) = {{reward.total}}
                    </span>
                  </div>
                  {{#if reward.items.length}}
                    <div class="reward-items">
                      {{#each reward.items as |item|}}
                        <Badge @variant="neutral">
                          {{item.count}} × {{textRewardFormat item.count item.name}}
                        </Badge>
                      {{/each}}
                    </div>
                  {{/if}}
                </li>
              {{/each}}
            </ul>
          {{else}}
            <EmptyState
              @icon="🗝️"
              @title="No rolls yet"
              @description="Enter a Challenge Rating or click a tier preset to roll a treasure hoard."
              data-test-hoard-no-rewards-msg
            />
          {{/if}}
        </Card>
      </div>
    </FlexColumn>
  </template>
}

function concat(...parts) {
  return parts.join('');
}

function gt(a, b) {
  return a > b;
}
