// Formatting for ingredient lines and cooking times.
// e.g. { quantity: 1.5, unit: 'cup', ingredient: 'basmati rice', preparation: 'washed' }
//   → "1½ cups basmati rice, washed"

const FRACTIONS: [number, string][] = [
  [1 / 8, '⅛'],
  [1 / 4, '¼'],
  [1 / 3, '⅓'],
  [1 / 2, '½'],
  [2 / 3, '⅔'],
  [3 / 4, '¾'],
];

/** 1.5 → "1½", 0.25 → "¼", 2 → "2". Falls back to a trimmed decimal for anything else. */
export function formatQuantity(value: number): string {
  const whole = Math.floor(value);
  const rest = value - whole;
  // Tiny amounts (e.g. 0.01) would otherwise round to "0".
  if (whole === 0 && rest < 0.1) return String(Number(value.toFixed(2)));
  if (rest < 0.02) return String(whole);
  if (rest > 0.98) return String(whole + 1);
  const match = FRACTIONS.find(([f]) => Math.abs(rest - f) < 0.02);
  if (!match) return String(Number(value.toFixed(2)));
  return whole === 0 ? match[1] : `${whole}${match[1]}`;
}

// Units that read naturally in the plural. Metric and spoon abbreviations don't change.
const PLURALS: Record<string, string> = {
  cup: 'cups',
  piece: 'pieces',
  clove: 'cloves',
  sprig: 'sprigs',
  pinch: 'pinches',
  inch: 'inches',
};

/** Plural is decided from the quantity as displayed, so 1.01 cups reads "1 cup", not "1 cups". */
export function formatUnit(unit: string, quantity: number | null | undefined): string {
  const plural = quantity != null && formatQuantity(quantity) !== '1' && quantity > 1;
  return plural && PLURALS[unit] ? PLURALS[unit] : unit;
}

export interface IngredientLine {
  quantity?: number | null;
  unit?: string | null;
  ingredient: string;
  preparation?: string | null;
  optional?: boolean;
}

export function formatIngredient(line: IngredientLine): string {
  const parts: string[] = [];
  if (line.quantity != null) parts.push(formatQuantity(line.quantity));
  if (line.unit) parts.push(formatUnit(line.unit, line.quantity));
  parts.push(line.ingredient);
  let text = parts.join(' ');
  if (line.preparation?.trim()) text += `, ${line.preparation.trim()}`;
  if (line.optional) text += ' (optional)';
  return text;
}

/** 40 → "40 min", 75 → "1 hr 15 min", 120 → "2 hr". */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}
