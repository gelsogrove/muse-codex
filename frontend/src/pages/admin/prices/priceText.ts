// Used both by the browser (the `pattern` attribute) and to read the values, so they cannot disagree.

/** From 0 to 100 euro, with at most two decimals after a comma or a point. */
export const PRICE_PATTERN = '\\s*0*(100([.,]0{1,2})?|\\d{1,2}([.,]\\d{1,2})?)\\s*';
/** A whole number from 1 to 100. */
export const COUNT_PATTERN = '\\s*0*(100|[1-9]\\d?)\\s*';

/** A whole number from 1 to 999. */
export const CAPACITY_PATTERN = '\\s*0*[1-9]\\d{0,2}\\s*';

const PRICE = new RegExp(`^(?:${PRICE_PATTERN})$`);
const COUNT = new RegExp(`^(?:${COUNT_PATTERN})$`);
const CAPACITY = new RegExp(`^(?:${CAPACITY_PATTERN})$`);

/** 700 is «7», 750 is «7,50». */
export function priceText(cents: number): string {
  const euros = Math.floor(cents / 100);
  const rest = cents % 100;
  return rest === 0 ? `${euros}` : `${euros},${String(rest).padStart(2, '0')}`;
}

/** Undefined when the text is not an allowed price. */
export function priceCents(text: string): number | undefined {
  if (!PRICE.test(text)) {
    return undefined;
  }
  // Whole numbers only: multiplying a decimal by 100 can give the wrong cent.
  const [euros, decimals = ''] = text.trim().split(/[.,]/);
  return Number(euros) * 100 + Number(decimals.padEnd(2, '0'));
}

export function countValue(text: string): number | undefined {
  return COUNT.test(text) ? Number(text) : undefined;
}

export function capacityValue(text: string): number | undefined {
  return CAPACITY.test(text) ? Number(text) : undefined;
}
