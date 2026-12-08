import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class MainRoute extends Route {
  @service diceBag;
  @service store;
  @service treasureChest;

  async model() {
    const dice = this.diceBag.dice.length
      ? this.diceBag.dice
      : await this.store.findAll('die');
    this.diceBag.load(dice);
    await this.treasureChest.load();
  }
}
