export function textRewardFormat(count, text) {
  if (!text) return '';
  if (count === 1) return text;
  if (text.endsWith('s') || text.endsWith('x') || text.endsWith('ch') || text.endsWith('sh')) {
    return `${text}es`;
  }
  if (/[^aeiou]y$/i.test(text)) {
    return `${text.slice(0, -1)}ies`;
  }
  return `${text}s`;
}

export default textRewardFormat;
