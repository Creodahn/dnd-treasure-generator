import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class CoinConversionsRoute extends Route {
  @service store;

  model() {
    const coins = this.store.peekAll('coin');
    return coins.length > 0 ? coins : this.store.findAll('coin');
  }
}
