import Component from '@glimmer/component';
import { service } from '@ember/service';
import { FlexColumn, Tabs } from '@creodahn/ember-core-ui';

const TREASURE_TABS = [
  { id: 'main.treasure.individual', label: 'Individual', icon: '🪙' },
  { id: 'main.treasure.hoard', label: 'Hoard', icon: '👑' },
];

export default class TreasureTemplate extends Component {
  @service router;

  tabs = TREASURE_TABS;

  get activeTab() {
    const current = this.router.currentRouteName;
    if (current === 'main.treasure.hoard') {
      return 'main.treasure.hoard';
    }
    return 'main.treasure.individual';
  }

  handleTabChange = (routeName) => {
    this.router.transitionTo(routeName);
  };

  <template>
    <FlexColumn @gap="20px">
      <Tabs
        @tabs={{this.tabs}}
        @activeTab={{this.activeTab}}
        @onChange={{this.handleTabChange}}
        @label="Treasure generator mode"
        data-test-treasure-tabs
      />

      {{outlet}}
    </FlexColumn>
  </template>
}
