// Content schema: the single source of truth. The CMS config in cms/ mirrors it.
import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { categorySlugs, tagSlugs, units, type CategorySlug } from './data/taxonomy';

const nonEmpty = z.string().trim().min(1);

const ingredientLine = z.object({
  quantity: z.number().positive().nullish(),
  // The CMS pick list stores "no unit" as an empty string.
  unit: z.preprocess((v) => (v === '' ? null : v), z.enum(units).nullish()),
  ingredient: nonEmpty,
  preparation: z.string().nullish(),
  optional: z.boolean().default(false),
});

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
      ingredientGroups: z
        .array(z.object({ heading: z.string().nullish(), lines: z.array(ingredientLine).min(1) }))
        .min(1),
      stepGroups: z
        .array(z.object({ heading: z.string().nullish(), steps: z.array(nonEmpty).min(1) }))
        .min(1),
      completeThePlatter: z
        .array(reference('recipes'))
        .max(4)
        .refine((picks) => picks.length === 0 || picks.length >= 2, 'Pick 2 to 4 dishes, or none')
        .default([]),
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
      recipes: z.array(reference('recipes')).min(4).max(5),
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
