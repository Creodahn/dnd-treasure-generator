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

export default class IndividualRewards extends Component {
  @service diceBag;
  @service router;
  @service rulebook;
  @service session;

  @tracked cr = null;
  @tracked percentileRoll = null;
  @tracked rewards = null;

  _rollsToTrack = [];

  getRuleForPercentileRoll(rules) {
    const diceRoll = this.diceBag.rollDie('d100');
    this._rollsToTrack.push(diceRoll);
    this.percentileRoll = diceRoll.result;

    const matched = rules.find(
      (rule) => diceRoll.result >= rule.min && diceRoll.result <= rule.max
    );
    return matched ? matched.diceCalculations : [];
  }

  calculateReward(rules) {
    this._rollsToTrack = [];
    const diceCalculations = this.getRuleForPercentileRoll(rules);

    const results = diceCalculations.map((calculation) => {
      const { coinType, diceCount, dieType, multiplier } = calculation;
      const rolled = this.diceBag.rollMultipleDice({
        dieType,
        count: diceCount,
      });

      rolled.rolls.forEach((r) => this._rollsToTrack.push(r));

      return {
        coinType,
        dieType,
        diceCount,
        multiplier: multiplier || 1,
        rolls: rolled.rolls,
        total: rolled.total * (multiplier || 1),
      };
    });

    this.rewards = results;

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

    const ruleSet = this.rulebook.getRuleSetForCr('individual', cr);
    if (!ruleSet) return;

    this.cr = String(cr);
    this.calculateReward(ruleSet.treasureRules || []);
  };

  <template>
    <FlexColumn @gap="16px">
      <SectionHeader
        @icon="🪙"
        @title="Individual Treasure"
        @subtitle="Generate pocket coinage carried by a single creature based on its Challenge Rating."
      />

      <div class="split-grid">
        <CrInput
          @title="Creature Challenge Rating"
          @selectCR={{this.selectCR}}
          data-test-individual-cr-input
        />

        <Card
          @variant="panel"
          @title="Roll Results"
          @subtitle={{if this.cr (concat "CR " this.cr " · d100 rolled " this.percentileRoll) "Awaiting your roll"}}
          data-test-individual-result-card
        >
          {{#if this.rewards.length}}
            <ul class="reward-list" data-test-individual-rewards-list>
              {{#each this.rewards as |reward|}}
                <li class="reward-row">
                  <div class="reward-row-head">
                    <span class="roll-formula">
                      {{reward.diceCount}}{{reward.dieType}} ({{rollFormat reward.rolls}}){{#if (gt reward.multiplier 1)}} × {{reward.multiplier}}{{/if}}
                    </span>
                    <Badge @variant="accent">
                      {{currencyFormat reward.total reward.coinType}}
                    </Badge>
                  </div>
                </li>
              {{/each}}
            </ul>
          {{else}}
            <EmptyState
              @icon="🎲"
              @title="No rolls yet"
              @description="Enter a Challenge Rating or click a tier preset to roll individual coinage."
              data-test-individual-no-rewards-msg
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
