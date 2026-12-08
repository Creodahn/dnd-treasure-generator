import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';

export default class TreasureChestService extends Service {
  @service store;

  @tracked artObjects = [];
  @tracked gemstones = [];
  @tracked magicItems = [];
  _loaded = false;

  async load() {
    if (this._loaded) return;

    const [artObjects, gemstones, magicItems] = await Promise.all([
      this.store.findAll('art-object'),
      this.store.findAll('gemstone'),
      this.store.findAll('magic-item'),
    ]);

    this.artObjects = artObjects;
    this.gemstones = gemstones;
    this.magicItems = magicItems;
    this._loaded = true;
  }
}
