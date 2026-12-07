import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import {
  Button,
  Callout,
  Card,
  ErrorBanner,
  FlexColumn,
  TextInput,
} from '@creodahn/ember-core-ui';

export default class LoginTemplate extends Component {
  @service currentUser;
  @service router;
  @service session;

  @tracked username = '';
  @tracked password = '';
  @tracked errorText = null;
  @tracked isSubmitting = false;

  updateUsername = (event) => {
    this.username = event.target.value;
    this.errorText = null;
  };

  updatePassword = (event) => {
    this.password = event.target.value;
    this.errorText = null;
  };

  login = async (event) => {
    event.preventDefault();
    this.errorText = null;
    this.isSubmitting = true;

    try {
      await this.session.authenticate(this.username, this.password);
      await this.currentUser.load({ force: true });
      this.router.transitionTo('main.home');
    } catch (err) {
      this.errorText =
        err?.message || 'Could not validate provided username and password';
    } finally {
      this.isSubmitting = false;
    }
  };

  <template>
    <div class="auth-stage" data-test-login-page>
      <FlexColumn @gap="16px">
        <Card
          @variant="panel"
          @title="Log in"
          @subtitle="Sign in to track your dice roll history across encounters."
        >
          <:default>
            <form id="login-form" class="auth-form" novalidate {{on "submit" this.login}}>
              <TextInput
                @label="Email"
                @required={{true}}
                @onInput={{this.updateUsername}}
                type="email"
                value={{this.username}}
                placeholder="adventurer@dnd.local"
                data-test-login-username-input
              />

              <TextInput
                @label="Password"
                @required={{true}}
                @type="password"
                @onInput={{this.updatePassword}}
                value={{this.password}}
                placeholder="Enter password"
                data-test-login-password-input
              />

              {{#if this.errorText}}
                <ErrorBanner data-test-login-error>
                  {{this.errorText}}
                </ErrorBanner>
              {{/if}}
            </form>
          </:default>

          <:footer>
            <LinkTo @route="signup" class="nav-link">
              Need an account?
            </LinkTo>
            <Button
              @type="submit"
              @variant="primary"
              form="login-form"
              disabled={{this.isSubmitting}}
              data-test-login-submit
            >
              Log in
            </Button>
          </:footer>
        </Card>

        <Callout @variant="info" @title="Mirage Demo Account">
          Use <strong>adventurer@dnd.local</strong> / <strong>dungeon</strong>, or create a new adventurer via Sign up.
        </Callout>
      </FlexColumn>
    </div>
  </template>
}
