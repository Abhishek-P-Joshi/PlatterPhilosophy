// Content schema: the single source of truth. The CMS config in cms/ mirrors it.
import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { categorySlugs, tagSlugs, units, type CategorySlug } from './data/taxonomy';
import { KNOWN_UNITS, parseIngredients, parseMethod } from './lib/recipe-text';

// The text parser must know every spelling of every unit in the taxonomy.
const missingUnits = units.filter((u) => !KNOWN_UNITS.includes(u));
if (missingUnits.length) throw new Error(`Add ${missingUnits.join(', ')} to UNIT_ALIASES in src/lib/recipe-text.ts`);

const nonEmpty = z.string().trim().min(1);

const recipes = defineCollection({
  loader: glob({ pattern: '*/index.md', base: './src/content/recipes' }),
  schema: ({ image }) =>
    z.object({
      title: nonEmpty,
      photo: image(),
      photoAlt: nonEmpty,
      intro: nonEmpty,
      category: z.enum(categorySlugs),
      tags: z.array(z.enum(tagSlugs)).default([]),
      prepMinutes: z.number().int().nonnegative(),
      cookMinutes: z.number().int().nonnegative(),
      servings: z.number().int().positive(),
      // Written as plain text in the editor, read into groups here (see src/lib/recipe-text.ts).
      ingredients: nonEmpty
        .transform(parseIngredients)
        .refine((groups) => groups.length > 0, 'Add at least one ingredient'),
      method: nonEmpty.transform(parseMethod).refine((groups) => groups.length > 0, 'Add at least one step'),
      // Dishes that go with this one, in the author's order. No limit.
      completeThePlatter: z.array(reference('recipes')).default([]),
      publishedDate: z.coerce.date(),
      updatedDate: z.coerce.date().nullish(),
      draft: z.boolean().default(true),
    }),
});

const platters = defineCollection({
  loader: glob({ pattern: '*/index.yaml', base: './src/content/platters' }),
  schema: ({ image }) =>
    z.object({
      title: nonEmpty,
      photo: image(),
      photoAlt: nonEmpty,
      intro: nonEmpty,
      // In serving order. No upper limit: a festival thali can have a dozen dishes.
      recipes: z.array(reference('recipes')).min(1, 'Pick at least one dish'),
      draft: z.boolean().default(true),
    }),
});

// Homepage singleton: intro text and one required cover photo per category.
const site = defineCollection({
  loader: glob({ pattern: 'home.yaml', base: './src/content/site' }),
  schema: ({ image }) => {
    const cover = z.object({ photo: image(), photoAlt: nonEmpty });
    return z.object({
      intro: nonEmpty,
      categoryCovers: z.object(
        Object.fromEntries(categorySlugs.map((slug) => [slug, cover])) as Record<CategorySlug, typeof cover>,
      ),
    });
  },
});

export const collections = { recipes, platters, site };
