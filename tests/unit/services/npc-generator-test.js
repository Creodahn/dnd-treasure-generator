import { module, test } from 'qunit';
import {
  computeNpcCombatStats,
  getNamePoolForRaceAndGender,
  pickRandomNpcName,
  rollNpcAbilityScores,
} from 'dnd-treasure-generator/services/npc-generator';

const SAMPLE_RACE = {
  id: '1',
  name: 'elf',
  strength: 0,
  dexterity: 2,
  constitution: 0,
  intelligence: 0,
  wisdom: 0,
  charisma: 0,
  speed: 30,
  size: 'Medium',
  names: {
    male: ['Adran', 'Aramil', 'Erevan'],
    female: ['Althaea', 'Caelynn', 'Keyleth'],
    nonbinary: ['Aelar', 'Caelum', 'Sylvar'],
    surnames: ['Amastacia', 'Galanodel', 'Liadon'],
  },
  traits: ['Darkvision (60 ft.)', 'Fey Ancestry'],
};

module('Unit | Service | npc-generator helpers', function () {
  test('pickRandomNpcName picks from the requested race and gender pool and pairs with surname', function (assert) {
    for (const gender of ['male', 'female', 'nonbinary']) {
      const pool = getNamePoolForRaceAndGender(SAMPLE_RACE, gender);
      const generated = pickRandomNpcName(SAMPLE_RACE, gender);
      const [first, last] = generated.split(' ');

      assert.ok(
        pool.given.includes(first),
        `${gender} given name "${first}" comes from ${gender} pool`
      );
      assert.ok(
        pool.surnames.includes(last),
        `${gender} surname "${last}" comes from surnames pool`
      );
    }
  });

  test('pickRandomNpcName avoids repeating the excluded name when alternatives exist', function (assert) {
    const first = pickRandomNpcName(SAMPLE_RACE, 'female');
    const second = pickRandomNpcName(SAMPLE_RACE, 'female', {
      excludeName: first,
    });
    assert.notStrictEqual(
      second,
      first,
      'subsequent roll produces a distinct name'
    );
  });

  test('rollNpcAbilityScores applies racial bonuses and computes valid modifiers and combat stats', function (assert) {
    const abilities = rollNpcAbilityScores(SAMPLE_RACE, {
      id: 'scout',
      label: 'Frontier Scout',
      primaryStat: 'dexterity',
      acBase: 13,
      hpBonus: 8,
    });

    assert.strictEqual(abilities.length, 6);
    const dex = abilities.find((a) => a.key === 'dexterity');
    assert.strictEqual(dex.racialBonus, 2);
    assert.strictEqual(dex.total, dex.base + 2);
    assert.strictEqual(dex.modifier, Math.floor((dex.total - 10) / 2));

    const combat = computeNpcCombatStats(abilities, SAMPLE_RACE, {
      acBase: 13,
      hpBonus: 8,
    });
    assert.strictEqual(combat.ac, Math.max(8, 13 + dex.modifier));
    assert.strictEqual(combat.speed, 30);
    assert.ok(combat.hp >= 4, 'HP is at least 4');
  });
});
