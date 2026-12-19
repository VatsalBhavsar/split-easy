// Cleans what the user typed or pasted into a plain number string: digits and one dot,
// at most 2 decimals, no leading zeros. "1,234.5" -> "1234.5". Returns "" for empty input.
export function sanitizeAmountInput(text: string): string {
  let cleaned = (text || '').replace(/[^0-9.]/g, '');
  const firstDot = cleaned.indexOf('.');
  if (firstDot !== -1) {
    const intPart = cleaned.slice(0, firstDot);
    const decPart = cleaned.slice(firstDot + 1).replace(/\./g, '').slice(0, 2);
    cleaned = `${intPart}.${decPart}`;
  }
  if (cleaned.startsWith('.')) cleaned = `0${cleaned}`;
  return cleaned.replace(/^0+(?=\d)/, '');
}

// Adds thousands separators to the whole-number part while keeping a trailing dot or decimals.
// "1234567.5" -> "1,234,567.5"; "1234." -> "1,234."
export function formatAmountDisplay(raw: string): string {
  if (!raw) return '';
  const [intPart, decPart] = raw.split('.');
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart !== undefined ? `${withCommas}.${decPart}` : withCommas;
}

export function formatCurrency(amount: number, currency: string) {
  if (Number.isNaN(amount)) return '0';
  try {
    const formatter = new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
    return formatter.format(amount);
  } catch {
    const value = Math.round(amount * 100) / 100;
    return `${currency} ${value}`;
  }
}
