import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';

export default class CurrentUserService extends Service {
  @service session;
  @service store;

  @tracked profile = null;

  async load({ force = false } = {}) {
    if (!this.session.isAuthenticated) {
      this.profile = null;
      return null;
    }
    if (this.profile && !force) {
      return this.profile;
    }

    const email = this.session.data?.login;
    if (!email) return null;

    const results = await this.store.query('profile', { filter: { email } });
    this.profile = results[0] ?? null;
    return this.profile;
  }

  clear() {
    this.profile = null;
  }
}
