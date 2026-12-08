import Service, { service } from '@ember/service';

const ITEM_COLLECTION_MAP = {
  gemstone: 'gemstones',
  'art-object': 'artObjects',
  'magic-item': 'magicItems',
};

export default class TreasureRollerService extends Service {
  @service diceBag;
  @service rulebook;
  @service treasureChest;

  get isReady() {
    return Boolean(
      this.diceBag.dice.length > 0 &&
        (this.rulebook.hoard?.length || this.rulebook.individual?.length)
    );
  }

  countUniqueItems(selectedItems) {
    const names = selectedItems
      .filter(Boolean)
      .map((item) => item.name)
      .filter(Boolean)
      .sort();

    const uniqueNames = [...new Set(names)];
    return uniqueNames.map((name) => ({
      name,
      count: names.filter((n) => n === name).length,
    }));
  }

  getItemsToChooseFrom(itemTable, itemType, itemValue) {
    const collectionKey = itemTable
      ? 'magicItems'
      : ITEM_COLLECTION_MAP[itemType] || 'magicItems';
    const pool = this.treasureChest[collectionKey] || [];
    if (itemTable) {
      return pool.filter((item) => item.table === itemTable);
    }
    return pool.filter((item) => item.value === itemValue);
  }

  _runItemCalculation(calculation, rollsToTrack) {
    const { diceCount, dieType, itemTable, itemType, itemValue, multiplier } =
      calculation;
    const count = diceCount ?? 1;
    const rolled = this.diceBag.rollMultipleDice({ count, dieType });
    const mult = typeof multiplier === 'number' ? multiplier : 1;
    const itemsToPickTotal = rolled.total * mult;

    rolled.rolls.forEach((r) => rollsToTrack.push(r));

    const itemsToChooseFrom = this.getItemsToChooseFrom(
      itemTable,
      itemType,
      itemValue
    );
    const selectedItems = [];

    for (let i = 0; i < itemsToPickTotal; i += 1) {
      if (!itemsToChooseFrom.length) break;
      const pickedIndex = this.diceBag.rollFakeDie(itemsToChooseFrom.length);
      let picked = itemsToChooseFrom[pickedIndex];

      if (picked && picked.dieType && picked.children?.length) {
        const subRoll = this.diceBag.rollDie(picked.dieType);
        const child = picked.children.find(
          (c) => subRoll.result >= c.min && subRoll.result <= c.max
        );
        if (child) {
          rollsToTrack.push(subRoll);
          picked = child;
        }
      }

      if (picked) {
        selectedItems.push(picked);
      }
    }

    const label = itemTable
      ? `Magic Item Table ${itemTable}`
      : itemType === 'art-object'
        ? `${itemValue} gp Art Objects`
        : `${itemValue} gp Gemstones`;

    return {
      label,
      diceCount: count,
      dieType,
      items: this.countUniqueItems(selectedItems),
      rolls: rolled.rolls,
      total: itemsToPickTotal,
    };
  }

  rollIndividual(cr) {
    const parsedCr = Number.parseInt(String(cr).replace(/[^0-9]/g, ''), 10);
    if (Number.isNaN(parsedCr)) return null;

    const ruleSet = this.rulebook.getRuleSetForCr('individual', parsedCr);
    if (!ruleSet) return null;

    const rolls = [];
    const pctRoll = this.diceBag.rollDie('d100');
    rolls.push(pctRoll);

    const rules = ruleSet.treasureRules || [];
    const matched = rules.find(
      (rule) => pctRoll.result >= rule.min && pctRoll.result <= rule.max
    );
    const diceCalculations = matched ? matched.diceCalculations || [] : [];

    const coinRewards = diceCalculations.map((calculation) => {
      const { coinType, diceCount, dieType, multiplier } = calculation;
      const rolled = this.diceBag.rollMultipleDice({
        dieType,
        count: diceCount,
      });
      rolled.rolls.forEach((r) => rolls.push(r));

      return {
        coinType,
        dieType,
        diceCount,
        multiplier: multiplier || 1,
        rolls: rolled.rolls,
        total: rolled.total * (multiplier || 1),
      };
    });

    return {
      type: 'individual',
      label: 'Individual Treasure',
      cr: parsedCr,
      percentileRoll: pctRoll.result,
      coinRewards,
      itemRewards: [],
      rolls,
    };
  }

  rollHoard(cr) {
    const parsedCr = Number.parseInt(String(cr).replace(/[^0-9]/g, ''), 10);
    if (Number.isNaN(parsedCr)) return null;

    const ruleSet = this.rulebook.getRuleSetForCr('hoard', parsedCr);
    if (!ruleSet) return null;

    const rolls = [];
    const coinCalcs = ruleSet.diceCalculations || [];
    const coinRewards = coinCalcs.map((calculation) => {
      const { coinType, diceCount, dieType, multiplier } = calculation;
      const rolled = this.diceBag.rollMultipleDice({
        dieType,
        count: diceCount,
      });
      rolled.rolls.forEach((r) => rolls.push(r));

      return {
        coinType,
        diceCount,
        dieType,
        multiplier: multiplier || 1,
        rolls: rolled.rolls,
        total: rolled.total * (multiplier || 1),
      };
    });

    const pctRoll = this.diceBag.rollDie('d100');
    rolls.push(pctRoll);

    const matchedRule = (ruleSet.treasureRules || []).find(
      (rule) => pctRoll.result >= rule.min && pctRoll.result <= rule.max
    );
    const itemCalcs = matchedRule?.diceCalculations || [];

    const itemRewards = itemCalcs
      .map((calc) => this._runItemCalculation(calc, rolls))
      .filter((entry) => entry.total > 0);

    return {
      type: 'hoard',
      label: 'Treasure Hoard',
      cr: parsedCr,
      percentileRoll: pctRoll.result,
      coinRewards,
      itemRewards,
      rolls,
    };
  }
}
