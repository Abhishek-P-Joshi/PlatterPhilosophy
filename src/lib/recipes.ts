import { getCollection, getEntries, getEntry, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
import { categories } from '../data/taxonomy';
import { formatMinutes } from './ingredients';

// `npm run build:drafts` includes drafts in a local build, e.g. to test search.
// Ignored on Vercel, so drafts can never reach the live site.
const showDrafts = import.meta.env.DEV || (process.env.SHOW_DRAFTS === '1' && !process.env.VERCEL);

/** A photo that's always there: the entry's own, or a placeholder. */
type WithPhoto<T extends { data: object }> = Omit<T, 'data'> & {
  data: Omit<T['data'], 'photo' | 'photoAlt'> & { photo: ImageMetadata; photoAlt: string; photoIsPlaceholder: boolean };
};
export type Recipe = WithPhoto<CollectionEntry<'recipes'>>;
export type Platter = WithPhoto<CollectionEntry<'platters'>>;

/**
 * The photo is optional in the editor. A recipe without one shows its category's cover photo.
 * The placeholder gets empty alt text: the recipe title is always right beside it.
 * A real photo with no description falls back to the title.
 */
async function withRecipePhoto(entry: CollectionEntry<'recipes'>): Promise<Recipe> {
  const { photo, photoAlt } = entry.data;
  if (photo) return { ...entry, data: { ...entry.data, photo, photoAlt: photoAlt || entry.data.title, photoIsPlaceholder: false } };
  const home = (await getEntry('site', 'home'))!;
  const cover = home.data.categoryCovers[entry.data.category];
  return { ...entry, data: { ...entry.data, photo: cover.photo, photoAlt: '', photoIsPlaceholder: true } };
}

// Lists published recipes still on a placeholder photo, once per build.
let warnedMissingPhotos = false;
function warnMissingPhotos(recipes: CollectionEntry<'recipes'>[]) {
  if (warnedMissingPhotos || import.meta.env.DEV) return;
  warnedMissingPhotos = true;
  const missing = recipes.filter((r) => !r.data.draft && !r.data.photo).map((r) => r.id);
  if (missing.length) {
    console.warn(`[photos] ${missing.length} published recipe(s) use the category cover until a photo is added: ${missing.join(', ')}`);
  }
}

/**
 * Recipes the site should show, newest first.
 * Drafts are included in `astro dev` and `npm run build:drafts`, never in a deployed build.
 */
export async function getVisibleRecipes(): Promise<Recipe[]> {
  const recipes = await getCollection('recipes', ({ data }) => showDrafts || !data.draft);
  warnMissingPhotos(recipes);
  recipes.sort((a, b) => b.data.publishedDate.valueOf() - a.data.publishedDate.valueOf());
  return Promise.all(recipes.map(withRecipePhoto));
}

/** Platters the site should show, A–Z. Same draft rules as recipes. */
async function getVisiblePlatters() {
  const platters = await getCollection('platters', ({ data }) => showDrafts || !data.draft);
  return platters.sort((a, b) => a.data.title.localeCompare(b.data.title));
}

/**
 * Picked recipes, in the order picked, leaving out drafts the site isn't showing.
 * References are checked by the schema, so missing entries can't happen here.
 */
export async function visibleRecipesFrom(refs: { collection: 'recipes'; id: string }[]): Promise<Recipe[]> {
  if (refs.length === 0) return [];
  const entries = (await getEntries(refs)) as CollectionEntry<'recipes'>[];
  return Promise.all(entries.filter((r) => r && (showDrafts || !r.data.draft)).map(withRecipePhoto));
}

/** Tile caption for a recipe shown outside its category, e.g. "Curries · 40 min". */
export const recipeTileMeta = (r: Recipe) =>
  `${categories.find((c) => c.value === r.data.category)!.label} · ${formatMinutes(r.data.prepMinutes + r.data.cookMinutes)}`;

/**
 * Visible platters with their visible dishes. Platters with no visible dishes are left out.
 * A platter without its own photo shows its first dish's photo.
 */
export async function getPlattersWithDishes(): Promise<{ platter: Platter; dishes: Recipe[] }[]> {
  const platters = await getVisiblePlatters();
  const withDishes = await Promise.all(
    platters.map(async (platter) => ({ platter, dishes: await visibleRecipesFrom(platter.data.recipes) })),
  );
  return withDishes
    .filter((p) => p.dishes.length > 0)
    .map(({ platter, dishes }) => {
      const { photo, photoAlt } = platter.data;
      const data = photo
        ? { ...platter.data, photo, photoAlt: photoAlt || platter.data.title, photoIsPlaceholder: false }
        : { ...platter.data, photo: dishes[0].data.photo, photoAlt: '', photoIsPlaceholder: true };
      return { platter: { ...platter, data }, dishes };
    });
}

export { recipeCountLabel } from './labels';
export const dishCountLabel = (n: number) => `${n} ${n === 1 ? 'dish' : 'dishes'}`;
