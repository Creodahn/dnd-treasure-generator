import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class DungeonRoute extends Route {
  @service rulebook;

  async model() {
    await Promise.all([
      this.rulebook.lookupRules('individual'),
      this.rulebook.lookupRules('hoard'),
    ]);
  }
}
