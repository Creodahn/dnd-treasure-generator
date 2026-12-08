import Component from '@glimmer/component';
import { Card, FlexColumn, StatBox } from '@creodahn/ember-core-ui';
import DieShape from 'dnd-treasure-generator/components/die-shape';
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
        <ul class="roll-breakdown-list">
          {{#each this.dieRolls as |item index|}}
            <li class="roll-breakdown-slot">
              <DieShape
                @sides={{item.die.name}}
                @result={{item.result}}
                @colorIndex={{index}}
                @size="42px"
              />
              <span class="roll-breakdown-label">{{item.die.name}}</span>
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
