import Component from '@glimmer/component';
import { service } from '@ember/service';
import { Card, FlexColumn, TextInput } from '@creodahn/ember-core-ui';

export default class ProfileIndexTemplate extends Component {
  @service currentUser;

  get profile() {
    return this.args.model ?? this.currentUser.profile;
  }

  <template>
    <Card
      @variant="panel"
      @title="Account Details"
      @subtitle="Your registered adventurer credentials."
      data-test-profile-info
    >
      <FlexColumn @gap="14px">
        <TextInput
          @label="Full Name"
          value={{this.profile.name}}
          disabled={{true}}
          data-test-profile-name
        />
        <TextInput
          @label="Email"
          value={{this.profile.email}}
          disabled={{true}}
          data-test-profile-email
        />
      </FlexColumn>
    </Card>
  </template>
}
