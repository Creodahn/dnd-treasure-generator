import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class HoardRoute extends Route {
  @service rulebook;

  model() {
    return this.rulebook.lookupRules('hoard');
  }
}
