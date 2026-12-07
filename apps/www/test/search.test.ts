import { test } from "node:test";
import assert from "node:assert/strict";

import {
  categoryOrder,
  groupByCategory,
  matchesQuery,
  variantName,
  type SearchableComponent,
} from "../lib/search.ts";

/**
 * The real date family, which is the case the related-name matching exists
 * for: four components split across three categories by directory, so
 * browsing never puts them side by side.
 */
const CALENDAR: SearchableComponent = {
  name: "calendar",
  title: "Calendar",
  description: "Calendar component, themed by @vianova/tokens.",
  category: "Forms",
  relatedNames: ["date-range-picker", "date-compare-panel", "schedule-editor"],
};

const RANGE_PICKER: SearchableComponent = {
  name: "date-range-picker",
  title: "Date Range Picker",
  description: "Date Range Picker — primitives composed into one pattern.",
  category: "Patterns",
  relatedNames: ["calendar", "date-compare-panel", "schedule-editor"],
};

const COMPARE_PANEL: SearchableComponent = {
  name: "date-compare-panel",
  title: "Date Compare Panel",
  description: "Date Compare Panel, themed by @vianova/tokens.",
  category: "Product",
  relatedNames: ["calendar", "date-range-picker", "schedule-editor"],
};

const SCHEDULE_EDITOR: SearchableComponent = {
  name: "schedule-editor",
  title: "Schedule Editor",
  description: "Schedule Editor — primitives composed into one pattern.",
  category: "Patterns",
  relatedNames: ["calendar", "date-range-picker", "date-compare-panel"],
};

/** Carries no relatedNames at all, the way the rail's narrowed objects do. */
const BUTTON: SearchableComponent = {
  name: "button",
  title: "Button",
  description: "Button component, themed by @vianova/tokens.",
  category: "Actions",
};

/**
 * The case the variant matching exists for: the duration filter is a variant
 * of Filter Facets, not a component, so nothing else on the card says
 * "duration".
 */
const FILTER_FACETS: SearchableComponent = {
  name: "filter-facets",
  title: "Filter Facets",
  description: "Filter Facets — a Vianova product component.",
  category: "Product",
  relatedNames: ["filter-builder"],
  variantNames: ["default", "duration", "with counts"],
};

const FAMILY = [CALENDAR, RANGE_PICKER, COMPARE_PANEL, SCHEDULE_EDITOR];

test("an empty or whitespace query matches everything", () => {
  for (const c of [...FAMILY, BUTTON]) {
    assert.equal(matchesQuery(c, ""), true);
    assert.equal(matchesQuery(c, "   "), true);
  }
});

test("matches on title, name, hyphen-stripped name, category and description", () => {
  assert.equal(matchesQuery(COMPARE_PANEL, "Date Compare Panel"), true);
  assert.equal(matchesQuery(COMPARE_PANEL, "date-compare-panel"), true);
  assert.equal(matchesQuery(COMPARE_PANEL, "compare panel"), true);
  assert.equal(matchesQuery(COMPARE_PANEL, "product"), true);
  assert.equal(matchesQuery(COMPARE_PANEL, "tokens"), true);
});

test("is case-insensitive in both directions", () => {
  assert.equal(matchesQuery(CALENDAR, "CALENDAR"), true);
  assert.equal(matchesQuery(COMPARE_PANEL, "PRODUCT"), true);
});

test("every word must match, but not all in the same field", () => {
  // The behaviour the module's own comment is about: one word hits the
  // category, the other the title.
  assert.equal(matchesQuery(COMPARE_PANEL, "product compare"), true);
  assert.equal(matchesQuery(RANGE_PICKER, "patterns range"), true);

  // Adding a word may only ever narrow.
  assert.equal(matchesQuery(COMPARE_PANEL, "compare"), true);
  assert.equal(matchesQuery(COMPARE_PANEL, "compare forms"), false);
});

test("typing one member's name finds the whole family", () => {
  // The complaint this exists for: "calendar" has to reach all four, across
  // Forms, Patterns and Product.
  for (const c of FAMILY) {
    assert.equal(matchesQuery(c, "calendar"), true, `${c.name} should match "calendar"`);
  }

  // And it is symmetric, because the clusters are, so it works from any
  // member rather than only from the obvious one.
  for (const c of FAMILY) {
    assert.equal(matchesQuery(c, "schedule editor"), true, `${c.name} should match "schedule editor"`);
    assert.equal(matchesQuery(c, "date-compare-panel"), true, `${c.name} should match the panel`);
  }
});

test("a sibling matches on its hyphenated name and its spaced form alike", () => {
  assert.equal(matchesQuery(CALENDAR, "date-range-picker"), true);
  assert.equal(matchesQuery(CALENDAR, "date range picker"), true);
  // Title-cased, as someone would read it off the Related row.
  assert.equal(matchesQuery(CALENDAR, "Date Range Picker"), true);
});

test("a related name can supply one word of a multi-word query", () => {
  // "forms" is Calendar's own category, "schedule" only its sibling's name.
  assert.equal(matchesQuery(CALENDAR, "forms schedule"), true);
  assert.equal(matchesQuery(BUTTON, "forms schedule"), false);
});

test("the cluster notes are not searchable", () => {
  // schedule-editor's note is "native date inputs, by design". It is prose
  // meant to be read on the page; if it reached the haystack then every
  // sibling would match "native" and "design".
  for (const c of FAMILY) {
    assert.equal(matchesQuery(c, "native"), false, `${c.name} should not match "native"`);
    assert.equal(matchesQuery(c, "by design"), false, `${c.name} should not match "by design"`);
  }
});

test("a component with no relatedNames still matches on its own fields", () => {
  assert.equal(matchesQuery(BUTTON, "button"), true);
  assert.equal(matchesQuery(BUTTON, "actions"), true);
  assert.equal(matchesQuery(BUTTON, "calendar"), false);
});

test("unrelated components are not dragged in by the family", () => {
  assert.equal(matchesQuery(BUTTON, "date"), false);
  assert.equal(matchesQuery(CALENDAR, "slider"), false);
});

test("a variant is a way in to the component that has it", () => {
  // What was merged as "the duration filter" lives inside Filter Facets, and
  // before this nothing on the index said the word.
  assert.equal(matchesQuery(FILTER_FACETS, "duration"), true);
  assert.equal(matchesQuery(FILTER_FACETS, "counts"), true);
  // Still narrows with the rest of the fields.
  assert.equal(matchesQuery(FILTER_FACETS, "product duration"), true);
  assert.equal(matchesQuery(FILTER_FACETS, "forms duration"), false);
  // A variant nobody has an example for is not a way in.
  assert.equal(matchesQuery(FILTER_FACETS, "currency"), false);
});

test("'default' names no variant, so it matches nothing on its own", () => {
  // Every component has a default example. Letting it through would make one
  // word return the entire index.
  assert.equal(matchesQuery(FILTER_FACETS, "default"), false);
});

test("a component with no variants is unaffected", () => {
  assert.equal(matchesQuery(BUTTON, "button"), true);
  assert.equal(matchesQuery(BUTTON, "duration"), false);
});

test("variantName strips the component's own prefix", () => {
  assert.equal(variantName("filter-facets", "filter-facets-duration"), "duration");
  assert.equal(variantName("calendar", "calendar-week-numbers"), "week numbers");
  // An example that is not prefixed keeps its own name, which is what the
  // page shows as its title.
  assert.equal(variantName("calendar", "schedule-editor-demo"), "schedule editor demo");
  // The prefix must be followed by a hyphen, or "card" would eat "cards-grid".
  assert.equal(variantName("card", "cards-grid"), "cards grid");
});

test("groupByCategory keeps the given order and drops empty groups", () => {
  const groups = groupByCategory(FAMILY, ["Forms", "Blocks", "Patterns", "Product"]);

  assert.deepEqual(
    groups.map((g) => g.category),
    ["Forms", "Patterns", "Product"],
    "Blocks has no members and should not appear",
  );

  // Within a group, by title.
  assert.deepEqual(
    groups.find((g) => g.category === "Patterns")?.items.map((i) => i.name),
    ["date-range-picker", "schedule-editor"],
  );
});

test("categoryOrder puts Patterns and Product last, in that order", () => {
  assert.deepEqual(categoryOrder(["Product", "Forms", "Patterns", "Actions"]), [
    "Forms",
    "Actions",
    "Patterns",
    "Product",
  ]);
});
