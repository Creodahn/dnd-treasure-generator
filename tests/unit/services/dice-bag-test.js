import { module, test } from 'qunit';
import {
  parseDiceNotation,
  formatCupNotation,
} from 'dnd-treasure-generator/services/dice-bag';

module('Unit | Service | dice-bag helpers', function () {
  test('parseDiceNotation parses standard, shorthand, and multi-term dice expressions', function (assert) {
    assert.deepEqual(parseDiceNotation('2d6+3'), {
      diceTerms: [{ count: 2, sides: 6 }],
      modifier: 3,
      notation: '2d6+3',
    });

    assert.deepEqual(parseDiceNotation('d20 - 2'), {
      diceTerms: [{ count: 1, sides: 20 }],
      modifier: -2,
      notation: '1d20-2',
    });

    assert.deepEqual(parseDiceNotation('2d6 + 1d4 + 5'), {
      diceTerms: [
        { count: 2, sides: 6 },
        { count: 1, sides: 4 },
      ],
      modifier: 5,
      notation: '2d6+1d4+5',
    });
  });

  test('parseDiceNotation rejects invalid and out-of-range formulas', function (assert) {
    assert.ok(parseDiceNotation('').error, 'rejects empty input');
    assert.ok(parseDiceNotation('hello').error, 'rejects non-dice text');
    assert.ok(parseDiceNotation('101d6').error, 'rejects excessive dice count');
    assert.ok(parseDiceNotation('1d1').error, 'rejects 1-sided die');
    assert.ok(parseDiceNotation('1d20-1d4').error, 'rejects subtracted dice terms');
  });

  test('formatCupNotation groups dice by sides and appends modifier', function (assert) {
    const cup = [
      { id: 1, sides: 20 },
      { id: 2, sides: 6 },
      { id: 3, sides: 6 },
    ];

    assert.strictEqual(formatCupNotation([], 0), '');
    assert.strictEqual(formatCupNotation(cup, 0), '1d20 + 2d6');
    assert.strictEqual(formatCupNotation(cup, 4), '1d20 + 2d6 + 4');
    assert.strictEqual(formatCupNotation(cup, -2), '1d20 + 2d6 - 2');
  });
});
