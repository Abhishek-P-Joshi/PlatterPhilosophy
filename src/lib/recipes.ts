import { getCollection } from 'astro:content';

/**
 * Recipes the site should show, newest first.
 * Drafts are included in `astro dev` so the author can preview them, never in a build.
 */
export async function getVisibleRecipes() {
  const recipes = await getCollection('recipes', ({ data }) => import.meta.env.DEV || !data.draft);
  return recipes.sort((a, b) => b.data.publishedDate.valueOf() - a.data.publishedDate.valueOf());
}

export const recipeCountLabel = (n: number) => `${n} ${n === 1 ? 'recipe' : 'recipes'}`;
