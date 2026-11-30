// Reads the Ingredients and Method text boxes into groups, so the author can type or paste
// a recipe the way it's normally written instead of entering items one at a time.
//
// Ingredients, one per line:
//   For the dough:                       ← a line ending in ":" starts a group
//   1½ cups basmati rice, washed         → quantity 1.5, unit cup, "basmati rice", prep "washed"
//   200g paneer                          → quantity 200, unit g, "paneer"
//   3 potatoes, boiled and mashed        → quantity 3, no unit
//   Salt, to taste                       → no quantity
//   1 green chilli, minced (optional)    → optional
// A line that can't be read (e.g. "2-3 green chillies", "a handful of coriander") still shows
// exactly as typed. It just has no separate quantity.
//
// Method: one step per line or paragraph. "1.", "1)", "Step 1:" and bullets are removed, since
// the site numbers steps itself. When steps are numbered, unnumbered lines continue the step above.
// A line ending in ":" starts a group.
//
// No imports, so this file also runs directly in Node (e.g. from scripts).

export interface ParsedLine {
  quantity: number | null;
  unit: string | null;
  ingredient: string;
  preparation: string | null;
  optional: boolean;
}
export interface IngredientGroup {
  heading: string | null;
  lines: ParsedLine[];
}
export interface StepGroup {
  heading: string | null;
  steps: string[];
}

// Every spelling accepted for each unit in src/data/taxonomy.ts, mapped to that unit.
const UNIT_ALIASES: Record<string, string[]> = {
  g: ['g', 'gm', 'gms', 'gram', 'grams', 'gr'],
  kg: ['kg', 'kgs', 'kilo', 'kilos', 'kilogram', 'kilograms'],
  ml: ['ml', 'mls', 'millilitre', 'millilitres', 'milliliter', 'milliliters'],
  l: ['l', 'ltr', 'ltrs', 'litre', 'litres', 'liter', 'liters'],
  tsp: ['tsp', 'tsps', 'teaspoon', 'teaspoons'],
  tbsp: ['tbsp', 'tbsps', 'tbs', 'tbl', 'tablespoon', 'tablespoons'],
  cup: ['cup', 'cups'],
  pinch: ['pinch', 'pinches'],
  piece: ['piece', 'pieces', 'pc', 'pcs'],
  clove: ['clove', 'cloves'],
  sprig: ['sprig', 'sprigs'],
  inch: ['inch', 'inches'],
};
export const KNOWN_UNITS = Object.keys(UNIT_ALIASES);
const UNIT_LOOKUP = new Map(
  Object.entries(UNIT_ALIASES).flatMap(([unit, aliases]) => aliases.map((a) => [a, unit] as const)),
);

const VULGAR: Record<string, number> = { '⅛': 1 / 8, '¼': 1 / 4, '⅓': 1 / 3, '½': 1 / 2, '⅔': 2 / 3, '¾': 3 / 4 };
const V = Object.keys(VULGAR).join('');

// "1 1/2", "1½", "1 ½", "1/2", "½", "1.5", "2". Must be followed by a space, a unit letter or the end.
const QUANTITY = new RegExp(`^(\\d+(?:\\.\\d+)?\\s+\\d+/\\d+|\\d+\\s*[${V}]|\\d+/\\d+|[${V}]|\\d+(?:\\.\\d+)?)(?=\\s|[a-zA-Z]|$)`);
// "2-3", "2 – 3", "2 to 3": ranges stay as typed.
const RANGE = new RegExp(`^[\\d${V}./\\s]+\\s*(?:-|–|—|to)\\s*[\\d${V}]`);

function toNumber(text: string): number {
  const t = text.replace(/\s+/g, ' ').trim();
  const mixed = t.match(/^(\d+) (\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const frac = t.match(/^(\d+)\/(\d+)$/);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  const vulgar = t.match(new RegExp(`^(\\d*)\\s*([${V}])$`));
  if (vulgar) return Number(vulgar[1] || 0) + VULGAR[vulgar[2]];
  return Number(t);
}

const BULLET = /^(?:[-*•–·]\s+)/;
const heading = (line: string): string | null => {
  const md = line.match(/^#{1,6}\s+(.+?)\s*:?$/) ?? line.match(/^\*\*(.+?):?\*\*:?$/);
  if (md) return md[1].trim();
  if (line.endsWith(':') && line.length <= 80) return line.slice(0, -1).trim();
  return null;
};
const lines = (text: string) => text.split(/\r?\n/).map((l) => l.trim());

export function parseIngredientLine(raw: string): ParsedLine {
  let text = raw.replace(BULLET, '').trim();
  let optional = false;
  text = text
    .replace(/\s*\(optional\)\s*/i, () => {
      optional = true;
      return ' ';
    })
    .trim();

  let quantity: number | null = null;
  let unit: string | null = null;
  const q = RANGE.test(text) ? null : text.match(QUANTITY);
  if (q) {
    const rest = text.slice(q[0].length).trimStart();
    const value = toNumber(q[0]);
    if (Number.isFinite(value) && value > 0 && rest) {
      quantity = value;
      text = rest;
      const u = text.match(/^([a-zA-Z]+)\.?(?=\s)/);
      const canonical = u && UNIT_LOOKUP.get(u[1].toLowerCase());
      if (u && canonical) {
        unit = canonical;
        text = text.slice(u[0].length).trimStart();
      }
    }
  }

  const comma = text.indexOf(',');
  const ingredient = (comma === -1 ? text : text.slice(0, comma)).trim();
  const preparation = comma === -1 ? null : text.slice(comma + 1).trim() || null;
  return { quantity, unit, ingredient: ingredient || raw.trim(), preparation, optional };
}

export function parseIngredients(text: string): IngredientGroup[] {
  const groups: IngredientGroup[] = [{ heading: null, lines: [] }];
  for (const line of lines(text)) {
    if (!line) continue;
    const h = heading(line);
    if (h) groups.push({ heading: h, lines: [] });
    else groups[groups.length - 1].lines.push(parseIngredientLine(line));
  }
  return groups.filter((g) => g.lines.length > 0);
}

// "1.", "1)", "1-", "1:", "Step 1". Not "2-3 minutes…" or "1.5 cups…": a digit right after the mark means it's a number.
const STEP_NUMBER = /^(?:step\s*)?\d+\s*[.):-](?!\d)\s*|^step\s*\d+\s+/i;

export function parseMethod(text: string): StepGroup[] {
  const all = lines(text);
  const numbered = all.some((l) => STEP_NUMBER.test(l.replace(BULLET, '')));
  const groups: StepGroup[] = [{ heading: null, steps: [] }];
  let continuing = false; // Whether the previous line was part of a step that may carry on.
  for (const line of all) {
    if (!line) {
      continuing = false;
      continue;
    }
    const isNumbered = STEP_NUMBER.test(line.replace(BULLET, ''));
    const h = isNumbered ? null : heading(line);
    if (h) {
      groups.push({ heading: h, steps: [] });
      continuing = false;
      continue;
    }
    const step = line.replace(BULLET, '').replace(STEP_NUMBER, '').trim();
    if (!step) continue;
    const steps = groups[groups.length - 1].steps;
    if (numbered && !isNumbered && continuing && steps.length) steps[steps.length - 1] += ` ${step}`;
    else steps.push(step);
    continuing = true;
  }
  return groups.filter((g) => g.steps.length > 0);
}
