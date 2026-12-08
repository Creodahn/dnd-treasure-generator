import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class MainNpcGeneratorRoute extends Route {
  @service store;

  async model() {
    return this.store.findAll('race');
  }
}
