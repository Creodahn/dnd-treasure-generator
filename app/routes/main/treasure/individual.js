import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class IndividualRoute extends Route {
  @service rulebook;

  model() {
    return this.rulebook.lookupRules('individual');
  }
}
