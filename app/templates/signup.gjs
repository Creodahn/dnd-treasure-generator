import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import {
  Button,
  Card,
  ErrorBanner,
  TextInput,
} from '@creodahn/ember-core-ui';

export default class SignupTemplate extends Component {
  @service currentUser;
  @service router;
  @service session;
  @service store;

  @tracked name = '';
  @tracked email = '';
  @tracked password = '';
  @tracked passwordConfirmation = '';
  @tracked errorText = null;
  @tracked isSubmitting = false;

  updateName = (event) => {
    this.name = event.target.value;
    this.errorText = null;
  };

  updateEmail = (event) => {
    this.email = event.target.value;
    this.errorText = null;
  };

  updatePassword = (event) => {
    this.password = event.target.value;
    this.errorText = null;
  };

  updatePasswordConfirmation = (event) => {
    this.passwordConfirmation = event.target.value;
    this.errorText = null;
  };

  signUp = async (event) => {
    event.preventDefault();
    const errors = [];

    if (!this.name.trim() || !this.email.trim()) {
      errors.push('Please check the provided email and name to make sure they are correct');
    }
    if (!this.password || this.password !== this.passwordConfirmation) {
      errors.push('The provided password and confirmation do not match');
    }

    if (errors.length > 0) {
      this.errorText = errors.join('\n');
      return;
    }

    this.errorText = null;
    this.isSubmitting = true;

    try {
      await this.store.create('user', {
        name: this.name.trim(),
        email: this.email.trim(),
        password: this.password,
      });
      await this.session.authenticate(this.email.trim(), this.password);
      await this.currentUser.load({ force: true });
      this.router.transitionTo('main.home');
    } catch (err) {
      this.errorText = err?.message || 'Unable to complete registration';
    } finally {
      this.isSubmitting = false;
    }
  };

  <template>
    <div class="auth-stage" data-test-signup-page>
      <Card
        @variant="panel"
        @title="Sign up"
        @subtitle="Creating an account allows you to track the treasures and dice rolls you generate."
      >
        <:default>
          <form id="signup-form" class="auth-form" novalidate {{on "submit" this.signUp}}>
            <TextInput
              @label="Full Name"
              @required={{true}}
              @onInput={{this.updateName}}
              value={{this.name}}
              placeholder="Elminster Aumar"
              data-test-signup-name-input
            />

            <TextInput
              @label="Email"
              @required={{true}}
              @type="email"
              @onInput={{this.updateEmail}}
              value={{this.email}}
              placeholder="elminster@shadowdale.dnd"
              data-test-signup-email-input
            />

            <TextInput
              @label="Password"
              @required={{true}}
              @type="password"
              @onInput={{this.updatePassword}}
              value={{this.password}}
              data-test-signup-password-input
            />

            <TextInput
              @label="Confirm Password"
              @required={{true}}
              @type="password"
              @onInput={{this.updatePasswordConfirmation}}
              value={{this.passwordConfirmation}}
              data-test-signup-password-confirm-input
            />

            {{#if this.errorText}}
              <ErrorBanner data-test-signup-error>
                {{this.errorText}}
              </ErrorBanner>
            {{/if}}
          </form>
        </:default>

        <:footer>
          <LinkTo @route="login" class="nav-link">
            Already have an account?
          </LinkTo>
          <Button
            @type="submit"
            @variant="primary"
            form="signup-form"
            disabled={{this.isSubmitting}}
            data-test-signup-submit
          >
            Sign up
          </Button>
        </:footer>
      </Card>
    </div>
  </template>
}
