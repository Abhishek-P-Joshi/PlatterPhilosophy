// Single source of truth for categories, tags and units.
// Used by the Astro content schema (src/content.config.ts) and mirrored by the CMS config (cms/).
// Adding a category here also requires a cover photo in the Homepage entry.

export const categories = [
  { value: 'rice', label: 'Rice' },
  { value: 'soups', label: 'Soups' },
  { value: 'starters', label: 'Starters' },
  { value: 'chutneys', label: 'Chutneys' },
  { value: 'curries', label: 'Curries' },
  { value: 'breads', label: 'Breads' },
  { value: 'desserts', label: 'Desserts' },
  { value: 'drinks', label: 'Drinks' },
] as const;

export const tags = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'snack', label: 'Snack' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
] as const;

export const units = [
  'g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'pinch', 'piece', 'clove', 'sprig', 'inch',
] as const;

export type CategorySlug = (typeof categories)[number]['value'];

// Zod's z.enum needs a non-empty tuple.
const values = <T extends readonly { value: string }[]>(list: T) =>
  list.map((item) => item.value) as unknown as [T[number]['value'], ...T[number]['value'][]];

export const categorySlugs = values(categories);
export const tagSlugs = values(tags);
