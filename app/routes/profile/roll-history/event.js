import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class RollHistoryEventRoute extends Route {
  @service store;

  model(params) {
    return this.store.findRecord('dice-roll-event', params.id);
  }
}
