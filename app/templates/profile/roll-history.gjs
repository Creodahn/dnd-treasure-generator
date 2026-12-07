import Component from '@glimmer/component';
import { LinkTo } from '@ember/routing';
import { Badge, Card, EmptyState } from '@creodahn/ember-core-ui';
import { formatDate } from 'dnd-treasure-generator/helpers/format-date';

export default class RollHistoryTemplate extends Component {
  get events() {
    return this.args.model?.diceRollEvents ?? [];
  }

  <template>
    <div class="split-grid" data-test-roll-history>
      <Card
        @variant="panel"
        @title="Recorded Rolls"
        @subtitle="Select a timestamp to inspect each die rolled."
      >
        {{#if this.events.length}}
          <ul class="side-nav-list" data-test-roll-history-list>
            {{#each this.events as |diceRollEvent|}}
              <li>
                <LinkTo
                  @route="profile.roll-history.event"
                  @model={{diceRollEvent.id}}
                  data-test-roll-event-link={{diceRollEvent.id}}
                >
                  <span>{{formatDate diceRollEvent.createdAt}}</span>
                  <Badge @variant="neutral">{{diceRollEvent.dieRolls.length}}</Badge>
                </LinkTo>
              </li>
            {{/each}}
          </ul>
        {{else}}
          <EmptyState
            @icon="📜"
            @title="No roll history yet"
            @description="Roll dice or generate treasure while signed in to record your rolls."
          />
        {{/if}}
      </Card>

      <div>
        {{outlet}}
      </div>
    </div>
  </template>
}
