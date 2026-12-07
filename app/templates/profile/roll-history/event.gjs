import Component from '@glimmer/component';
import { Badge, Card, FlexColumn, StatBox } from '@creodahn/ember-core-ui';
import { formatDate } from 'dnd-treasure-generator/helpers/format-date';

export default class RollHistoryEventTemplate extends Component {
  get event() {
    return this.args.model;
  }

  get dieRolls() {
    return this.event?.dieRolls ?? [];
  }

  get rollTotal() {
    return this.dieRolls.reduce((sum, roll) => sum + Number(roll.result || 0), 0);
  }

  <template>
    <Card
      @variant="panel"
      @title="Roll Breakdown"
      @subtitle={{formatDate this.event.createdAt}}
      data-test-roll-event-detail
    >
      <FlexColumn @gap="14px">
        <ul class="selected-dice-grid">
          {{#each this.dieRolls as |item|}}
            <li class="selected-die-slot">
              <Badge @variant="accent">{{item.die.name}}</Badge>
              <div class="die-result-value">{{item.result}}</div>
            </li>
          {{/each}}
        </ul>

        <StatBox
          @label="Combined Roll Total"
          @value={{this.rollTotal}}
          @icon="🎯"
        />
      </FlexColumn>
    </Card>
  </template>
}
