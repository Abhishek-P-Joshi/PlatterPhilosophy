import { getCollection, getEntries, type CollectionEntry } from 'astro:content';
import { categories } from '../data/taxonomy';
import { formatMinutes } from './ingredients';

// `npm run build:drafts` includes drafts in a local build, e.g. to test search.
// Ignored on Vercel, so drafts can never reach the live site.
const showDrafts = import.meta.env.DEV || (process.env.SHOW_DRAFTS === '1' && !process.env.VERCEL);

/**
 * Recipes the site should show, newest first.
 * Drafts are included in `astro dev` and `npm run build:drafts`, never in a deployed build.
 */
export async function getVisibleRecipes() {
  const recipes = await getCollection('recipes', ({ data }) => showDrafts || !data.draft);
  return recipes.sort((a, b) => b.data.publishedDate.valueOf() - a.data.publishedDate.valueOf());
}

/** Platters the site should show, A–Z. Same draft rules as recipes. */
export async function getVisiblePlatters() {
  const platters = await getCollection('platters', ({ data }) => showDrafts || !data.draft);
  return platters.sort((a, b) => a.data.title.localeCompare(b.data.title));
}

/**
 * Picked recipes, in the order picked, leaving out drafts the site isn't showing.
 * References are checked by the schema, so missing entries can't happen here.
 */
export async function visibleRecipesFrom(refs: { collection: 'recipes'; id: string }[]) {
  if (refs.length === 0) return [];
  const entries = (await getEntries(refs)) as CollectionEntry<'recipes'>[];
  return entries.filter((r) => r && (showDrafts || !r.data.draft));
}

/** Tile caption for a recipe shown outside its category, e.g. "Curries · 40 min". */
export const recipeTileMeta = (r: CollectionEntry<'recipes'>) =>
  `${categories.find((c) => c.value === r.data.category)!.label} · ${formatMinutes(r.data.prepMinutes + r.data.cookMinutes)}`;

/** Visible platters with their visible dishes. Platters with no visible dishes are left out. */
export async function getPlattersWithDishes() {
  const platters = await getVisiblePlatters();
  const withDishes = await Promise.all(
    platters.map(async (platter) => ({ platter, dishes: await visibleRecipesFrom(platter.data.recipes) })),
  );
  return withDishes.filter((p) => p.dishes.length > 0);
}

export { recipeCountLabel } from './labels';
export const dishCountLabel = (n: number) => `${n} ${n === 1 ? 'dish' : 'dishes'}`;
