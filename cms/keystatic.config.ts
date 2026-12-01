// Keystatic CMS config. Mirrors src/content.config.ts, which is the source of truth.
// All Keystatic-specific code lives in this folder (plus the root re-export and the
// keystatic() integration in astro.config.mjs), so the CMS can be swapped later.
import { collection, config, fields, singleton } from '@keystatic/core';
import { categories, quickTag } from '../src/data/taxonomy';

// Local mode in dev (writes files on disk). GitHub mode once deployed, set by env var.
const storage =
  import.meta.env.PUBLIC_KEYSTATIC_STORAGE === 'github'
    ? ({ kind: 'github', repo: import.meta.env.PUBLIC_KEYSTATIC_GITHUB_REPO } as const)
    : ({ kind: 'local' } as const);

// Both optional. Without a photo the site shows a placeholder: the category cover for a recipe,
// the first dish's photo for a platter (see src/lib/recipes.ts).
const photoFields = (placeholder: string) => ({
  photo: fields.image({
    label: 'Photo',
    description: `JPEG or PNG. On iPhone, photos are converted to JPEG when uploaded. Leave empty for now to show ${placeholder} instead.`,
  }),
  photoAlt: fields.text({
    label: 'Photo description',
    description: 'Describe the photo for people who cannot see it, e.g. "Jeera rice in a steel bowl with fried cumin seeds". Only needed when there is a photo.',
  }),
});

export default config({
  storage,
  ui: {
    brand: { name: 'Platter Philosophy' },
    navigation: { Content: ['recipes', 'platters'], Lists: ['cuisines', 'tags'], Site: ['home'] },
  },
  collections: {
    recipes: collection({
      label: 'Recipes',
      slugField: 'title',
      path: 'src/content/recipes/*/',
      format: { contentField: 'notes' },
      columns: ['title', 'category', 'cuisine', 'draft'],
      schema: {
        title: fields.slug({
          name: { label: 'Title' },
          slug: {
            label: 'Web address',
            description: 'Set from the title. Do not change it after publishing — links to this recipe would break.',
          },
        }),
        draft: fields.checkbox({
          label: 'Draft',
          description: 'Drafts are not shown on the site. Untick when the recipe is ready.',
          defaultValue: true,
        }),
        ...photoFields('the category cover photo'),
        intro: fields.text({ label: 'Intro', description: 'One or two sentences.', multiline: true, validation: { isRequired: true } }),
        category: fields.select({
          label: 'Category',
          options: categories,
          defaultValue: categories[0].value,
        }),
        cuisine: fields.relationship({
          label: 'Cuisine',
          description: 'Pick the most specific one, e.g. Maharashtrian rather than Indian. Add new ones under Lists → Cuisines.',
          collection: 'cuisines',
          validation: { isRequired: true },
        }),
        tags: fields.multiRelationship({
          label: 'Tags',
          description: `“${quickTag.label}” is added automatically when prep + cook time is 30 minutes or less. Add new tags under Lists → Tags.`,
          collection: 'tags',
        }),
        prepMinutes: fields.integer({ label: 'Prep time (minutes)', validation: { isRequired: true, min: 0 } }),
        cookMinutes: fields.integer({ label: 'Cook time (minutes)', validation: { isRequired: true, min: 0 } }),
        servings: fields.integer({ label: 'Servings', defaultValue: 4, validation: { isRequired: true, min: 1 } }),
        ingredients: fields.text({
          label: 'Ingredients',
          description:
            'One per line, e.g. "1½ cups basmati rice, washed" or "Salt, to taste". Add "(optional)" at the end of optional ones. ' +
            'To group them, put a heading ending in ":" on its own line, e.g. "For the dough:". Pasting a whole list works.',
          multiline: true,
          validation: { isRequired: true },
        }),
        method: fields.text({
          label: 'Method',
          description:
            'One step per line (or per paragraph). Numbers like "1." are optional: the site numbers the steps itself. ' +
            'To group them, put a heading ending in ":" on its own line, e.g. "To cook:". Pasting the whole method works.',
          multiline: true,
          validation: { isRequired: true },
        }),
        notes: fields.markdoc({
          label: 'Notes',
          description: 'Substitutions, storage, tips.',
          extension: 'md',
          options: { image: false, table: false, codeBlock: false, heading: false, blockquote: false, divider: false },
        }),
        completeThePlatter: fields.array(
          fields.relationship({ label: 'Dish', collection: 'recipes', validation: { isRequired: true } }),
          {
            label: 'Complete the platter',
            description: 'Dishes that go well with this one, in the order you want them shown. Optional, and as many as you like.',
            itemLabel: (props) => props.value ?? 'Pick a dish',
          },
        ),
        publishedDate: fields.date({
          label: 'Published date',
          defaultValue: { kind: 'today' },
          validation: { isRequired: true },
        }),
        updatedDate: fields.date({ label: 'Updated date (optional)' }),
      },
    }),
    platters: collection({
      label: 'Curated platters',
      slugField: 'title',
      path: 'src/content/platters/*/',
      format: { data: 'yaml' },
      columns: ['title', 'draft'],
      schema: {
        title: fields.slug({
          name: { label: 'Title' },
          slug: {
            label: 'Web address',
            description: 'Set from the title. Do not change it after publishing — links to this platter would break.',
          },
        }),
        draft: fields.checkbox({
          label: 'Draft',
          description: 'Drafts are not shown on the site. Untick when the platter is ready.',
          defaultValue: true,
        }),
        ...photoFields("the first dish's photo"),
        intro: fields.text({ label: 'Intro', multiline: true, validation: { isRequired: true } }),
        recipes: fields.array(
          fields.relationship({ label: 'Dish', collection: 'recipes', validation: { isRequired: true } }),
          {
            label: 'Dishes, in serving order',
            description: 'As many as the platter has. Draft recipes are left out on the live site until they are published.',
            itemLabel: (props) => props.value ?? 'Pick a dish',
            validation: { length: { min: 1 } },
          },
        ),
      },
    }),
    cuisines: collection({
      label: 'Cuisines',
      slugField: 'name',
      path: 'src/content/cuisines/*',
      format: { data: 'yaml' },
      columns: ['name', 'parent'],
      schema: {
        name: fields.slug({
          name: { label: 'Name', description: 'e.g. Thai, or a region like Maharashtrian.' },
          slug: {
            label: 'Web address',
            description: 'Set from the name. Do not change it later — links to this cuisine would break. Renaming is fine.',
          },
        }),
        parent: fields.relationship({
          label: 'Region of',
          description:
            'For a region only, e.g. Indian for Maharashtrian. Leave empty for a cuisine. Regions can’t have regions of their own.',
          collection: 'cuisines',
        }),
      },
    }),
    tags: collection({
      label: 'Tags',
      slugField: 'name',
      path: 'src/content/tags/*',
      format: { data: 'yaml' },
      columns: ['name'],
      schema: {
        name: fields.slug({
          name: { label: 'Name', description: 'e.g. Festive.' },
          slug: {
            label: 'Web address',
            description: 'Set from the name. Do not change it later — links to this tag would break. Renaming is fine.',
          },
        }),
      },
    }),
  },
  singletons: {
    home: singleton({
      label: 'Homepage',
      path: 'src/content/site/home',
      format: { data: 'yaml' },
      schema: {
        intro: fields.text({ label: 'About the blog', description: 'Two or three lines.', multiline: true, validation: { isRequired: true } }),
        categoryCovers: fields.object(
          Object.fromEntries(
            categories.map((c) => [
              c.value,
              fields.object(
                {
                  photo: fields.image({
                    label: `${c.label} cover photo`,
                    directory: 'src/assets/category-covers',
                    publicPath: '../../assets/category-covers/',
                    validation: { isRequired: true },
                  }),
                  photoAlt: fields.text({ label: `${c.label} photo description`, validation: { isRequired: true } }),
                },
                { label: c.label },
              ),
            ]),
          ),
          { label: 'Category cover photos' },
        ),
      },
    }),
  },
});
