/** Shared matching for the component search, used by the rail and the index. */

export type SearchableComponent = {
  name: string;
  title: string;
  description: string;
  category: string;
  /**
   * The cluster siblings' registry names, from RELATED_CLUSTERS in
   * scripts/build-registry.ts.
   *
   * Optional because the rail only groups and never searches, so its narrowed
   * objects do not carry them.
   */
  relatedNames?: readonly string[];
  /**
   * The variants this component has examples for -- "duration", "range" --
   * from `variantName` over its example file names.
   *
   * Optional for the same reason as `relatedNames`: the rail groups and never
   * searches.
   */
  variantNames?: readonly string[];
};

/**
 * The variant a `<component>-<variant>` example file names.
 *
 * `filter-facets-duration` under `filter-facets` is "duration". The prefix is
 * stripped rather than assumed away, because an example whose name does not
 * start with its component's is shown under its own name on the page, and the
 * label here has to be the one the reader will see when they arrive.
 */
export function variantName(component: string, example: string): string {
  const suffix = example.startsWith(`${component}-`)
    ? example.slice(component.length + 1)
    : example;
  return suffix.replaceAll("-", " ");
}

/**
 * Every query word must match somewhere, but not necessarily in the same field.
 *
 * That is what makes "product legend" or "forms input" work: the first word
 * hits the category and the second the title. Requiring one contiguous match
 * across a joined string would fail both, and matching *any* word instead of
 * all of them turns a two-word query into a longer list than a one-word query,
 * which is the opposite of what typing more should do.
 */
export function matchesQuery(component: SearchableComponent, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;

  const related = component.relatedNames ?? [];
  const variants = (component.variantNames ?? []).filter((v) => v !== "default");

  const haystack = [
    component.title,
    // The registry name matters on its own: someone who knows they want
    // `data-grid` should not have to guess it is titled "Data Grid".
    component.name,
    component.name.replaceAll("-", " "),
    component.category,
    component.description,
    // A component is findable by its family. Typing "calendar" has to reach
    // the range picker, the compare panel and the schedule editor, because
    // the split that hides them -- Forms, Patterns and Product -- is derived
    // from the directory and is not going to change.
    //
    // Names only, never the cluster notes. A note is prose written to be read
    // on the page ("native date inputs, by design"); folding it in would make
    // every sibling match on "native" or "design".
    //
    // Titles need no entry of their own: a sibling's title is titleCase of
    // its name, so the hyphen-stripped form already covers every word in it.
    ...related,
    ...related.map((n) => n.replaceAll("-", " ")),
    // A variant is a reason to come looking. The duration filter is a variant
    // of Filter Facets, not a component of its own, so nothing on this page
    // said the word "duration" and a reader who knew exactly what they wanted
    // had to already know which component it had been built into.
    //
    // "default" is dropped on the way in: every component has one, so it
    // names no variant and would match everything.
    ...variants,
  ]
    .join(" ")
    .toLowerCase();

  return words.every((word) => haystack.includes(word));
}

/** Groups by category, preserving the order given and dropping empty groups. */
export function groupByCategory<T extends SearchableComponent>(
  components: T[],
  order: string[],
): { category: string; items: T[] }[] {
  return order
    .map((category) => ({
      category,
      items: components
        .filter((c) => c.category === category)
        .sort((a, b) => a.title.localeCompare(b.title)),
    }))
    .filter((group) => group.items.length > 0);
}

/** Patterns and Product last: they are ours, and belong together at the end. */
export function categoryOrder(categories: readonly string[]): string[] {
  return [
    ...categories.filter((c) => c !== "Patterns" && c !== "Product"),
    "Patterns",
    "Product",
  ];
}
