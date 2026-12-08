import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';

const MAX_HISTORY_ITEMS = 50;
const MAX_COLORS = 10;

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function parseDiceNotation(rawInput) {
  const input = String(rawInput ?? '').trim();
  if (!input) {
    return { error: 'Enter a dice formula like 2d6+3 or 1d20.' };
  }

  // Normalize whitespace and ensure leading sign on terms
  const compact = input.replace(/\s+/g, '').toLowerCase();
  const tokenRegex = /([+-]?)([^+-]+)/g;
  const diceTerms = [];
  let modifier = 0;
  let matchedLength = 0;

  let match;
  while ((match = tokenRegex.exec(compact)) !== null) {
    matchedLength += match[0].length;
    const sign = match[1] === '-' ? -1 : 1;
    const body = match[2];

    const dieMatch = /^(\d*)d(\d+)$/.exec(body);
    if (dieMatch) {
      if (sign < 0) {
        return { error: 'Subtracting dice terms is not supported (use modifiers like 1d20-2).' };
      }
      const count = dieMatch[1] ? Number.parseInt(dieMatch[1], 10) : 1;
      const sides = Number.parseInt(dieMatch[2], 10);

      if (count < 1 || count > 100) {
        return { error: 'Dice count must be between 1 and 100.' };
      }
      if (sides < 2 || sides > 1000) {
        return { error: 'Die sides must be between 2 and 1000.' };
      }

      diceTerms.push({ count, sides });
      continue;
    }

    if (/^\d+$/.test(body)) {
      modifier += sign * Number.parseInt(body, 10);
      continue;
    }

    return { error: `Invalid dice notation "${input}". Try formats like 2d6+3 or 1d20.` };
  }

  if (matchedLength !== compact.length || diceTerms.length === 0) {
    return { error: `Invalid dice notation "${input}". Try formats like 2d6+3 or 1d20.` };
  }

  const totalDice = diceTerms.reduce((sum, term) => sum + term.count, 0);
  if (totalDice > 100) {
    return { error: 'Cannot roll more than 100 dice at once.' };
  }

  const notationParts = diceTerms.map((t) => `${t.count}d${t.sides}`);
  let notation = notationParts.join('+');
  if (modifier > 0) notation += `+${modifier}`;
  else if (modifier < 0) notation += `${modifier}`;

  return {
    diceTerms,
    modifier,
    notation,
  };
}

export function formatCupNotation(cupDice, modifier = 0) {
  if (!Array.isArray(cupDice) || cupDice.length === 0) {
    return '';
  }

  const counts = new Map();
  for (const item of cupDice) {
    const key = item.sides;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const parts = Array.from(counts.entries()).map(
    ([sides, count]) => `${count}d${sides}`
  );
  let label = parts.join(' + ');
  if (modifier > 0) label += ` + ${modifier}`;
  else if (modifier < 0) label += ` - ${Math.abs(modifier)}`;
  return label;
}

export default class DiceBagService extends Service {
  @service currentUser;
  @service router;
  @service session;
  @service store;

  @tracked dice = [];
  @tracked isCupOpen = false;
  @tracked cupDice = [];
  @tracked cupModifier = 0;
  @tracked history = [];

  _loadPromise = null;
  _nextCupEntryId = 1;
  _nextHistoryId = 1;
  _nextColorIndex = 0;

  get rollableDice() {
    return this.dice.filter((die) => die.showToUser !== false);
  }

  get canCreateRollEvent() {
    return Boolean(this.session.isAuthenticated && this.currentUser.profile);
  }

  get latestRoll() {
    return this.history[0] ?? null;
  }

  get cupNotation() {
    return formatCupNotation(this.cupDice, this.cupModifier);
  }

  load(dice) {
    this.dice = Array.isArray(dice) ? dice : [];
  }

  async ensureLoaded() {
    if (this.dice.length > 0) {
      return this.dice;
    }

    if (!this._loadPromise) {
      this._loadPromise = this.store
        .findAll('die')
        .then((loaded) => {
          this.load(loaded);
          return this.dice;
        })
        .finally(() => {
          this._loadPromise = null;
        });
    }

    return this._loadPromise;
  }

  openCup = () => {
    this.isCupOpen = true;
    this.ensureLoaded();
  };

  closeCup = () => {
    this.isCupOpen = false;
  };

  toggleCup = () => {
    if (this.isCupOpen) {
      this.closeCup();
    } else {
      this.openCup();
    }
  };

  addDieToCup = (dieOrName) => {
    let dieRecord = null;
    let sides = null;
    let dieName = null;

    if (typeof dieOrName === 'number') {
      sides = dieOrName;
      dieName = `d${sides}`;
      dieRecord = this.dice.find((d) => d.name === dieName) ?? null;
    } else if (typeof dieOrName === 'string') {
      dieName = dieOrName.toLowerCase();
      dieRecord = this.dice.find((d) => d.name === dieName) ?? null;
      sides = dieRecord?.ceil ?? Number.parseInt(dieName.replace(/^d/i, ''), 10);
    } else if (dieOrName && typeof dieOrName === 'object') {
      dieRecord = dieOrName;
      dieName = dieOrName.name;
      sides = dieOrName.ceil ?? Number.parseInt(String(dieName).replace(/^d/i, ''), 10);
    }

    if (!sides || Number.isNaN(sides)) {
      return null;
    }

    const entry = {
      id: this._nextCupEntryId++,
      dieName: dieName || `d${sides}`,
      sides,
      die: dieRecord,
      colorIndex: this._nextColorIndex++ % MAX_COLORS,
    };

    this.cupDice = [...this.cupDice, entry];
    return entry;
  };

  removeDieFromCup = (entryId) => {
    this.cupDice = this.cupDice.filter((entry) => entry.id !== entryId);
    if (this.cupDice.length === 0) {
      this._nextColorIndex = 0;
    }
  };

  clearCup = () => {
    this.cupDice = [];
    this.cupModifier = 0;
    this._nextColorIndex = 0;
  };

  adjustCupModifier = (delta) => {
    const next = this.cupModifier + delta;
    this.cupModifier = Math.max(-99, Math.min(99, next));
  };

  setCupModifier = (value) => {
    const parsed = Number.parseInt(value, 10);
    this.cupModifier = Number.isNaN(parsed)
      ? 0
      : Math.max(-99, Math.min(99, parsed));
  };

  deleteHistoryItem = (id) => {
    this.history = this.history.filter((item) => item.id !== id);
  };

  clearHistory = () => {
    this.history = [];
  };

  rollDie(dieType, order = 0) {
    const die = this.dice.find((d) => d.name === dieType);
    const attrs = { order, result: null, die: null };

    if (die) {
      attrs.die = die;
      attrs.result = randomInt(die.floor, die.ceil);
    }

    return attrs;
  }

  rollFakeDie(numberOfChoices) {
    if (!numberOfChoices || numberOfChoices <= 0) return 0;
    return Math.floor(Math.random() * numberOfChoices);
  }

  _rollMultipleDice({ dice, dieType, count = 1 }) {
    const diceToRoll =
      Array.isArray(dice) && dice.length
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

  async createRollEvent(rolls, route = 'dice-cup') {
    const profile = this.currentUser.profile;
    if (!profile) return null;

    const created = await this.store.create('dice-roll-event', {
      profileId: profile.id,
      route,
      rolls: rolls.map((roll, idx) => ({
        order: roll.order ?? idx,
        result: roll.result,
        dieId: roll.die?.id ?? null,
        dieName: roll.die?.name ?? roll.dieName ?? null,
      })),
    });

    // Refresh cached profile roll history so navigating to Profile shows it immediately
    await this.currentUser.load({ force: true });
    return created;
  }

  rollMultipleDice(params, createEvent = false, route = 'dice-cup') {
    const results = this._rollMultipleDice(params);

    if (this.canCreateRollEvent && createEvent) {
      this.createRollEvent(results.rolls, route);
    }

    return results;
  }

  _recordRoll({ diceSpecs, modifier = 0, notation, route }) {
    const diceResults = [];
    const rawRolls = [];
    let diceSum = 0;

    diceSpecs.forEach((spec, index) => {
      const dieName = spec.dieName || `d${spec.sides}`;
      const dieRecord =
        spec.die ?? this.dice.find((d) => d.name === dieName) ?? null;
      const floor = dieRecord?.floor ?? 1;
      const ceil = dieRecord?.ceil ?? spec.sides;
      const result = randomInt(floor, ceil);

      diceSum += result;

      diceResults.push({
        sides: spec.sides,
        dieName,
        result,
        colorIndex: spec.colorIndex,
      });

      rawRolls.push({
        order: index,
        result,
        die: dieRecord,
        dieName,
      });
    });

    const total = diceSum + modifier;
    const d20Rolls = diceResults.filter((d) => d.sides === 20);
    const isCrit = d20Rolls.some((d) => d.result === 20);
    const isFumble = !isCrit && d20Rolls.some((d) => d.result === 1);

    const entry = {
      id: this._nextHistoryId++,
      notation,
      diceResults,
      modifier,
      total,
      isCrit,
      isFumble,
      rolledAt: new Date().toISOString(),
    };

    this.history = [entry, ...this.history].slice(0, MAX_HISTORY_ITEMS);

    if (this.canCreateRollEvent) {
      const activeRoute = route || this.router.currentRouteName || 'dice-cup';
      this.createRollEvent(rawRolls, activeRoute);
    }

    return entry;
  }

  rollCup = (route) => {
    if (this.cupDice.length === 0) {
      return null;
    }

    const notation = this.cupNotation;
    return this._recordRoll({
      diceSpecs: this.cupDice,
      modifier: this.cupModifier,
      notation,
      route,
    });
  };

  rollNotation = (rawInput, route) => {
    const parsed = parseDiceNotation(rawInput);
    if (parsed.error) {
      return { error: parsed.error };
    }

    const diceSpecs = [];
    let colorIdx = 0;
    for (const term of parsed.diceTerms) {
      for (let i = 0; i < term.count; i++) {
        diceSpecs.push({
          sides: term.sides,
          dieName: `d${term.sides}`,
          colorIndex: diceSpecs.length > 0 || term.count > 1 || parsed.diceTerms.length > 1
            ? colorIdx++ % MAX_COLORS
            : undefined,
        });
      }
    }

    const entry = this._recordRoll({
      diceSpecs,
      modifier: parsed.modifier,
      notation: parsed.notation,
      route,
    });

    return { entry };
  };
}
