export function currencyFormat(total, coinType) {
  const formatted = typeof total === 'number' ? total.toLocaleString('en-US') : total;
  return `${formatted} ${coinType}`;
}

export default currencyFormat;
