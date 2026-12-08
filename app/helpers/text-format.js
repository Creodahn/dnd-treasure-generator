export function textFormat(text, formatting) {
  const value = String(text ?? '');
  if (!value) return '';

  switch (formatting) {
    case 'capitalize':
      return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
    case 'lower':
      return value.toLowerCase();
    case 'upper':
      return value.toUpperCase();
    default:
      return value;
  }
}

export default textFormat;
