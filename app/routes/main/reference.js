import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class ReferenceRoute extends Route {
  @service router;

  beforeModel(transition) {
    const targets = ['main.reference', 'main.reference.index'];
    if (targets.includes(transition.to?.name)) {
      this.router.transitionTo('main.reference.coin-conversions');
    }
  }
}
