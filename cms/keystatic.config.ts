// Keystatic CMS config. Mirrors src/content.config.ts, which is the source of truth.
// All Keystatic-specific code lives in this folder (plus the root re-export and the
// keystatic() integration in astro.config.mjs), so the CMS can be swapped later.
import { collection, config, fields, singleton } from '@keystatic/core';
import { categories, tags, units } from '../src/data/taxonomy';

// Local mode in dev (writes files on disk). GitHub mode once deployed, set by env var.
const storage =
  import.meta.env.PUBLIC_KEYSTATIC_STORAGE === 'github'
    ? ({ kind: 'github', repo: import.meta.env.PUBLIC_KEYSTATIC_GITHUB_REPO } as const)
    : ({ kind: 'local' } as const);

const photoFields = {
  photo: fields.image({
    label: 'Photo',
    description: 'JPEG or PNG. On iPhone, photos are converted to JPEG when uploaded.',
    validation: { isRequired: true },
  }),
  photoAlt: fields.text({
    label: 'Photo description',
    description: 'Describe the photo for people who cannot see it, e.g. "Jeera rice in a steel bowl with fried cumin seeds".',
    validation: { isRequired: true },
  }),
};

const ingredientLine = fields.object({
  quantity: fields.number({
    label: 'Quantity',
    description: 'Leave empty for lines like "Salt, to taste". Use decimals: 1.5 shows as 1½.',
    step: 0.25,
    validation: { min: 0 },
  }),
  unit: fields.select({
    label: 'Unit',
    options: [{ label: '—', value: '' }, ...units.map((u) => ({ label: u, value: u }))],
    defaultValue: '',
  }),
  ingredient: fields.text({ label: 'Ingredient', validation: { isRequired: true } }),
  preparation: fields.text({ label: 'Preparation', description: 'e.g. "washed and soaked 30 min"' }),
  optional: fields.checkbox({ label: 'Optional', defaultValue: false }),
});

export default config({
  storage,
  ui: {
    brand: { name: 'Platter Philosophy' },
    navigation: { Content: ['recipes', 'platters'], Site: ['home'] },
  },
  collections: {
    recipes: collection({
      label: 'Recipes',
      slugField: 'title',
      path: 'src/content/recipes/*/',
      format: { contentField: 'notes' },
      columns: ['title', 'category', 'draft'],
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
        ...photoFields,
        intro: fields.text({ label: 'Intro', description: 'One or two sentences.', multiline: true, validation: { isRequired: true } }),
        category: fields.select({
          label: 'Category',
          options: categories,
          defaultValue: categories[0].value,
        }),
        tags: fields.multiselect({ label: 'Tags', options: tags }),
        prepMinutes: fields.integer({ label: 'Prep time (minutes)', validation: { isRequired: true, min: 0 } }),
        cookMinutes: fields.integer({ label: 'Cook time (minutes)', validation: { isRequired: true, min: 0 } }),
        servings: fields.integer({ label: 'Servings', defaultValue: 4, validation: { isRequired: true, min: 1 } }),
        ingredientGroups: fields.array(
          fields.object({
            heading: fields.text({ label: 'Group heading (optional)', description: 'e.g. "For the dough"' }),
            lines: fields.array(ingredientLine, {
              label: 'Ingredients',
              itemLabel: (props) => {
                const { quantity, unit, ingredient } = props.fields;
                return [quantity.value, unit.value, ingredient.value].filter(Boolean).join(' ') || 'New ingredient';
              },
              validation: { length: { min: 1 } },
            }),
          }),
          {
            label: 'Ingredient groups',
            itemLabel: (props) => props.fields.heading.value || 'Ingredients',
            validation: { length: { min: 1 } },
          },
        ),
        stepGroups: fields.array(
          fields.object({
            heading: fields.text({ label: 'Group heading (optional)' }),
            steps: fields.array(fields.text({ label: 'Step', multiline: true, validation: { isRequired: true } }), {
              label: 'Steps',
              itemLabel: (props) => props.value.slice(0, 60) || 'New step',
              validation: { length: { min: 1 } },
            }),
          }),
          {
            label: 'Step groups',
            itemLabel: (props) => props.fields.heading.value || 'Method',
            validation: { length: { min: 1 } },
          },
        ),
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
            description: 'Pick 2 to 4 dishes that go with this one, or leave empty.',
            itemLabel: (props) => props.value ?? 'Pick a dish',
            validation: { length: { max: 4 } },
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
      schema: {
        title: fields.slug({ name: { label: 'Title' }, slug: { label: 'Web address' } }),
        ...photoFields,
        intro: fields.text({ label: 'Intro', multiline: true, validation: { isRequired: true } }),
        recipes: fields.array(
          fields.relationship({ label: 'Dish', collection: 'recipes', validation: { isRequired: true } }),
          {
            label: 'Dishes, in serving order',
            itemLabel: (props) => props.value ?? 'Pick a dish',
            validation: { length: { min: 4, max: 5 } },
          },
        ),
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
