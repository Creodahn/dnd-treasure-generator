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

export default class HoardRewards extends Component {
  @service diceBag;
  @service router;
  @service session;
  @service treasureRoller;

  @tracked coinRewards = [];
  @tracked cr = null;
  @tracked percentileRoll = null;
  @tracked rewards = [];

  get hasRewards() {
    return this.coinRewards.length > 0 || this.rewards.length > 0;
  }

  selectCR = (selectedCr) => {
    const result = this.treasureRoller.rollHoard(selectedCr);
    if (!result) return;

    this.cr = String(result.cr);
    this.percentileRoll = result.percentileRoll;
    this.coinRewards = result.coinRewards;
    this.rewards = result.itemRewards;

    if (this.session.isAuthenticated) {
      result.rolls.forEach((roll, idx) => {
        roll.order = idx;
      });
      this.diceBag.createRollEvent(result.rolls, this.router.currentRouteName);
    }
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
