const WORDS = new Map([
  [1, 'one'],
  [2, 'two'],
  [3, 'three'],
  [4, 'four'],
  [5, 'five'],
  [6, 'six'],
  [7, 'seven'],
  [8, 'eight'],
  [9, 'nine'],
  [10, 'ten'],
  [11, 'eleven'],
  [12, 'twelve'],
  [13, 'thirteen'],
  [14, 'fourteen'],
  [15, 'fifteen'],
  [16, 'sixteen'],
  [17, 'seventeen'],
  [18, 'eighteen'],
  [19, 'nineteen'],
  [20, 'twenty'],
  [30, 'thirty'],
  [40, 'forty'],
  [50, 'fifty'],
  [60, 'sixty'],
  [70, 'seventy'],
  [80, 'eighty'],
  [90, 'ninety'],
]);

function parseThreeDigits(digits) {
  const padded = digits.slice();
  while (padded.length < 3) {
    padded.unshift('0');
  }

  const results = [];
  const hundreds = Number.parseInt(padded[0], 10);
  const remainder = Number.parseInt(padded.slice(1).join(''), 10);

  if (hundreds > 0) {
    results.push(`${WORDS.get(hundreds)} hundred`);
  }

  if (remainder > 0 && remainder <= 20) {
    results.push(WORDS.get(remainder));
  } else if (remainder > 20) {
    const tens = Math.floor(remainder / 10) * 10;
    const ones = remainder % 10;
    if (tens > 0) results.push(WORDS.get(tens));
    if (ones > 0) results.push(WORDS.get(ones));
  }

  return results.join(' ');
}

export function numberToWord(num) {
  if (num === 0) return 'zero';
  const modifiers = ['', 'thousand', 'million', 'billion'];
  const chars = String(Math.round(Number(num))).split('').reverse();
  const parts = [];

  for (let index = 0; index < modifiers.length; index += 1) {
    const slice = chars.slice(index * 3, index * 3 + 3).reverse();
    if (!slice.length) continue;
    const chunk = parseThreeDigits(slice);
    if (chunk) {
      parts.push(modifiers[index] ? `${chunk} ${modifiers[index]}` : chunk);
    }
  }

  return parts.reverse().join(' ').trim();
}

export default numberToWord;
