// Pure helpers (no astro:content), so they can be used in page scripts too.
export const recipeCountLabel = (n: number) => `${n} ${n === 1 ? 'recipe' : 'recipes'}`;
