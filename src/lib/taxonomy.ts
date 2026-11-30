// Tags and cuisines, read from their editor-managed collections and checked once per build.
import { getCollection } from 'astro:content';
import { QUICK_MINUTES, quickTag } from '../data/taxonomy';

export interface Tag {
  value: string;
  label: string;
}
export interface Cuisine {
  value: string;
  label: string;
  /** The cuisine a region belongs to, e.g. Indian for Maharashtrian. */
  parent: Cuisine | null;
  /** Regions within this cuisine, A–Z. Empty for a region. */
  regions: Cuisine[];
}

type RecipeData = { tags: readonly string[]; cuisine: { id: string }; prepMinutes: number; cookMinutes: number };

const byLabel = (a: { label: string }, b: { label: string }) => a.label.localeCompare(b.label);

async function load() {
  const tagEntries = await getCollection('tags');
  if (tagEntries.some((t) => t.id === quickTag.value)) {
    throw new Error(`The tag "${quickTag.value}" is added automatically. Delete src/content/tags/${quickTag.value}.yaml.`);
  }
  // Picked tags A–Z, then the automatic one.
  const tags: Tag[] = [...tagEntries.map((t) => ({ value: t.id, label: t.data.name })).sort(byLabel), quickTag];

  const entries = await getCollection('cuisines');
  const cuisines = new Map<string, Cuisine>(
    entries.map((c) => [c.id, { value: c.id, label: c.data.name, parent: null, regions: [] }]),
  );
  for (const entry of entries) {
    const parentId = entry.data.parent?.id;
    if (!parentId) continue;
    const parentEntry = entries.find((e) => e.id === parentId);
    if (parentId === entry.id || parentEntry?.data.parent) {
      throw new Error(
        `Cuisine "${entry.data.name}" can't be part of "${parentEntry?.data.name ?? parentId}": ` +
          'only top-level cuisines (like Indian) can have regions.',
      );
    }
    const cuisine = cuisines.get(entry.id)!;
    cuisine.parent = cuisines.get(parentId)!;
    cuisine.parent.regions.push(cuisine);
  }
  for (const c of cuisines.values()) c.regions.sort(byLabel);
  const all = [...cuisines.values()];
  /** Top-level cuisines A–Z, each followed by its regions. */
  const ordered = all.filter((c) => !c.parent).sort(byLabel).flatMap((c) => [c, ...c.regions]);

  return {
    tags,
    cuisines: ordered,
    cuisine: (id: string) => cuisines.get(id)!,
    /** A recipe's tags in display order, leaving out deleted ones and adding Under 30 min when it applies. */
    tagsFor: (r: RecipeData): Tag[] =>
      tags.filter((t) =>
        t === quickTag ? r.prepMinutes + r.cookMinutes <= QUICK_MINUTES : r.tags.includes(t.value),
      ),
    /** The recipe's cuisine and, for a region, its parent: what a cuisine page or filter matches. */
    cuisineValuesFor: (r: RecipeData): string[] => {
      const c = cuisines.get(r.cuisine.id)!;
      return c.parent ? [c.value, c.parent.value] : [c.value];
    },
  };
}

let cached: ReturnType<typeof load> | undefined;
/** Tags and cuisines. Cached for a build; reloaded on every request in dev, so editor changes show. */
export const getTaxonomy = () => (import.meta.env.DEV ? load() : (cached ??= load()));
