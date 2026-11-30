// Single source of truth for categories, tags and units.
// Used by the Astro content schema (src/content.config.ts) and mirrored by the CMS config (cms/).
// Adding a category here also requires a cover photo in the Homepage entry.

export const categories = [
  { value: 'rice', label: 'Rice' },
  { value: 'noodles-and-pasta', label: 'Noodles & Pasta' },
  { value: 'soups', label: 'Soups' },
  { value: 'starters', label: 'Starters' },
  { value: 'chutneys', label: 'Chutneys' },
  { value: 'curries', label: 'Curries' },
  { value: 'breads', label: 'Breads' },
  { value: 'desserts', label: 'Desserts' },
  { value: 'drinks', label: 'Drinks' },
] as const;

// Tags the author picks in the editor.
export const tags = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'snack', label: 'Snack' },
  { value: 'lunch-and-dinner', label: 'Lunch & Dinner' },
  { value: 'festive', label: 'Festive' },
  { value: 'no-onion-garlic', label: 'No onion, no garlic' },
] as const;

// Added automatically from prep + cook time, so it can't go out of date. Not in the editor.
export const QUICK_MINUTES = 30;
export const quickTag = { value: 'under-30-min', label: 'Under 30 min' } as const;

/** Every tag a recipe can show, in display order: the picked ones, then Under 30 min. */
export const allTags = [...tags, quickTag] as const;

/** A recipe's tags, including Under 30 min when it applies. */
export const tagsFor = (r: { tags: readonly string[]; prepMinutes: number; cookMinutes: number }): string[] => [
  ...r.tags,
  ...(r.prepMinutes + r.cookMinutes <= QUICK_MINUTES ? [quickTag.value] : []),
];

export const units = [
  'g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'pinch', 'piece', 'clove', 'sprig', 'inch',
] as const;

export type CategorySlug = (typeof categories)[number]['value'];

// Zod's z.enum needs a non-empty tuple.
const values = <T extends readonly { value: string }[]>(list: T) =>
  list.map((item) => item.value) as unknown as [T[number]['value'], ...T[number]['value'][]];

export const categorySlugs = values(categories);
export const tagSlugs = values(tags);
