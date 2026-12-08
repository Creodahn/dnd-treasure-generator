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
  @service session;
  @service treasureRoller;

  @tracked cr = null;
  @tracked percentileRoll = null;
  @tracked rewards = null;

  selectCR = (selectedCr) => {
    const result = this.treasureRoller.rollIndividual(selectedCr);
    if (!result) return;

    this.cr = String(result.cr);
    this.percentileRoll = result.percentileRoll;
    this.rewards = result.coinRewards;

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
