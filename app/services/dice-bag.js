import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';

export default class DiceBagService extends Service {
  @service currentUser;
  @service session;
  @service store;

  @tracked dice = [];

  get rollableDice() {
    return this.dice.filter((die) => die.showToUser !== false);
  }

  get canCreateRollEvent() {
    return Boolean(this.session.isAuthenticated && this.currentUser.profile);
  }

  load(dice) {
    this.dice = Array.isArray(dice) ? dice : [];
  }

  rollDie(dieType, order = 0) {
    const die = this.dice.find((d) => d.name === dieType);
    const attrs = { order, result: null, die: null };

    if (die) {
      attrs.die = die;
      attrs.result =
        Math.floor(Math.random() * (die.ceil - die.floor + 1)) + die.floor;
    }

    return attrs;
  }

  rollFakeDie(numberOfChoices) {
    if (!numberOfChoices || numberOfChoices <= 0) return 0;
    return Math.floor(Math.random() * numberOfChoices);
  }

  _rollMultipleDice({ dice, dieType, count = 1 }) {
    const diceToRoll = Array.isArray(dice) && dice.length
      ? dice
      : Array.from({ length: count }, () => dieType);

    const rolls = [];
    let total = 0;

    diceToRoll.forEach((type, index) => {
      const roll = this.rollDie(type, index);
      rolls.push(roll);
      total += roll.result ?? 0;
    });

    return { rolls, total };
  }

  async createRollEvent(rolls, route = 'main.dice-roll') {
    const profile = this.currentUser.profile;
    if (!profile) return null;

    const created = await this.store.create('dice-roll-event', {
      profileId: profile.id,
      route,
      rolls: rolls.map((roll, idx) => ({
        order: roll.order ?? idx,
        result: roll.result,
        dieId: roll.die?.id ?? null,
        dieName: roll.die?.name ?? null,
      })),
    });

    // Refresh cached profile roll history so navigating to Profile shows it immediately
    await this.currentUser.load({ force: true });
    return created;
  }

  rollMultipleDice(params, createEvent = false, route = 'main.dice-roll') {
    const results = this._rollMultipleDice(params);

    if (this.canCreateRollEvent && createEvent) {
      this.createRollEvent(results.rolls, route);
    }

    return results;
  }
}
