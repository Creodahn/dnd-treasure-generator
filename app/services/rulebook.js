import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';

export default class RulebookService extends Service {
  @service store;

  @tracked hoard = null;
  @tracked individual = null;

  getRuleSetForCr(treasureType, cr) {
    const records = this[treasureType];
    if (!Array.isArray(records) || Number.isNaN(cr)) return null;

    return (
      records.find((rule) => {
        const { minCr, maxCr } = rule;
        const skipMaxComparison = maxCr === null || maxCr === undefined;
        return cr >= minCr && (skipMaxComparison || cr <= maxCr);
      }) ?? null
    );
  }

  async lookupRules(treasureType) {
    if (this[treasureType]) {
      return this[treasureType];
    }

    const rules = await this.store.query('treasure-rule-set', {
      filter: { treasure_type: treasureType },
      include: 'dice-calculations,treasure-rules',
    });

    this[treasureType] = rules;
    return rules;
  }
}
