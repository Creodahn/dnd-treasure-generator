export function rollFormat(rolls) {
  if (!Array.isArray(rolls) || !rolls.length) return '';
  return rolls.map((item) => item.result).join(' + ');
}

export default rollFormat;
