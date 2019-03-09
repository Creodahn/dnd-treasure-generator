import { module, test } from 'qunit';
import { currencyFormat } from 'dnd-treasure-generator/helpers/currency-format';
import { numberToWord } from 'dnd-treasure-generator/helpers/number-to-word';
import { rollFormat } from 'dnd-treasure-generator/helpers/roll-format';
import { textFormat } from 'dnd-treasure-generator/helpers/text-format';
import { textRewardFormat } from 'dnd-treasure-generator/helpers/text-reward-format';
import { formatDate } from 'dnd-treasure-generator/helpers/format-date';

module('Unit | Helpers', function () {
  test('currencyFormat formats numbers with coin abbreviations', function (assert) {
    assert.strictEqual(currencyFormat(250, 'GP'), '250 GP');
    assert.strictEqual(currencyFormat(1500, 'SP'), '1,500 SP');
  });

  test('numberToWord converts integers to English words', function (assert) {
    assert.strictEqual(numberToWord(5), 'five');
    assert.strictEqual(numberToWord(10), 'ten');
    assert.strictEqual(numberToWord(100), 'one hundred');
    assert.strictEqual(numberToWord(1000), 'one thousand');
  });

  test('rollFormat joins roll results with +', function (assert) {
    assert.strictEqual(rollFormat([{ result: 3 }, { result: 6 }, { result: 2 }]), '3 + 6 + 2');
    assert.strictEqual(rollFormat([]), '');
  });

  test('textRewardFormat pluralizes item names when count != 1', function (assert) {
    assert.strictEqual(textRewardFormat(1, 'Azurite'), 'Azurite');
    assert.strictEqual(textRewardFormat(3, 'Azurite'), 'Azurites');
    assert.strictEqual(textRewardFormat(2, 'Ruby'), 'Rubies');
  });

  test('textFormat formats strings as capitalize, lower, upper, or unchanged', function (assert) {
    assert.strictEqual(textFormat('dWaRf', 'capitalize'), 'Dwarf');
    assert.strictEqual(textFormat('ELF', 'lower'), 'elf');
    assert.strictEqual(textFormat('gnome', 'upper'), 'GNOME');
    assert.strictEqual(textFormat('Half-Elf'), 'Half-Elf');
    assert.strictEqual(textFormat('', 'capitalize'), '');
  });

  test('formatDate formats ISO dates cleanly', function (assert) {
    const formatted = formatDate('2026-12-06T12:30:00Z');
    assert.ok(formatted.includes('2026'));
  });
});
