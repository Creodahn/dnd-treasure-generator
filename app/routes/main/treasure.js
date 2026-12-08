import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class TreasureRoute extends Route {
  @service router;

  beforeModel(transition) {
    const targets = ['main.treasure', 'main.treasure.index'];
    if (targets.includes(transition.to?.name)) {
      this.router.transitionTo('main.treasure.individual');
    }
  }
}
