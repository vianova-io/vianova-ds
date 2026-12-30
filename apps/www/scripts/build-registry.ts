/**
 * Generates two things from the files on disk, so neither is hand-maintained:
 *
 *   registry.json          the manifest `npx shadcn build` consumes
 *   __registry__/index.tsx a STATIC map of example name -> lazy component
 *
 * The map must be generated rather than built at runtime: Next cannot code-split
 * a dynamic `import()` whose specifier is a template literal, so a runtime
 * lookup silently ships every example in one chunk (or fails outright).
 *
 * Component metadata is DERIVED, not listed. With 60+ components a hand-written
 * table goes stale the moment anyone runs `shadcn add`, and its npm/registry
 * dependencies are exactly the thing that breaks a consumer's install if it
 * drifts -- so both are parsed from the source instead.
 */
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
const REG = join(APP, "registry", "vianova");

const UI = join(REG, "ui");
const LIB = join(REG, "lib");
const HOOKS = join(REG, "hooks");
const EXAMPLES = join(REG, "examples");
const BLOCKS = join(REG, "blocks");
const PRODUCT = join(REG, "product");
const PATTERNS = join(REG, "patterns");

/** Only affects grouping on the index page; unlisted components fall through. */
const CATEGORY: Record<string, string> = {
  button: "Actions", "button-group": "Actions", toggle: "Actions",
  "toggle-group": "Actions", spinner: "Actions",

  input: "Forms", "input-group": "Forms", "input-otp": "Forms", textarea: "Forms",
  label: "Forms", checkbox: "Forms", "radio-group": "Forms", switch: "Forms",
  select: "Forms", "native-select": "Forms", combobox: "Forms", slider: "Forms",
  calendar: "Forms", field: "Forms", form: "Forms", questionnaire: "Forms",
  attachment: "Forms", "choice-card": "Forms",

  dialog: "Overlays", "alert-dialog": "Overlays", sheet: "Overlays", drawer: "Overlays",
  popover: "Overlays", "hover-card": "Overlays", tooltip: "Overlays",
  "dropdown-menu": "Overlays", "context-menu": "Overlays", menubar: "Overlays",
  command: "Overlays", sonner: "Overlays", toast: "Overlays",

  accordion: "Disclosure", collapsible: "Disclosure", tabs: "Disclosure",

  table: "Data display", badge: "Data display", avatar: "Data display",
  chart: "Data display", progress: "Data display", skeleton: "Data display",
  empty: "Data display", item: "Data display", kbd: "Data display",
  marker: "Data display", alert: "Data display",

  card: "Layout", separator: "Layout", "aspect-ratio": "Layout",
  "scroll-area": "Layout", resizable: "Layout", sidebar: "Layout", direction: "Layout",

  breadcrumb: "Navigation", pagination: "Navigation", "navigation-menu": "Navigation",
  carousel: "Navigation",

  bubble: "AI", message: "AI", "message-scroller": "AI",
};

/**
 * Blocks whose generated title is not what the thing is called.
 *
 * `titleCase` turns a filename into a label, which is right for a hundred
 * components and wrong for these: they are the product's workspaces, and
 * "Datahub Workspace" is neither how Data Hub is spelled nor how the rail
 * lists it. Overriding at the generator keeps ONE source of truth -- the page
 * heading, the side rail, registry.json and `shadcn add` all read this, so a
 * rename cannot leave the rail and the heading disagreeing.
 */
const BLOCK_TITLES: Record<string, string> = {
  "map-workspace": "Map workspace",
  "datahub-workspace": "Data Hub workspace",
  "dashboard-workspace": "Dashboard workspace",
  "reports-workspace": "Reports workspace",
  "regulations-workspace": "Regulations workspace",
  "alerts-workspace": "Alerts workspace",
  "control-workspace": "Control workspace",
  "rearview-mirror-workspace": "Rearview Mirror workspace",
  "feeds-workspace": "Feeds workspace",
  "citizen-workspace": "Citizen Platform workspace",
  "operator-response-times-workspace": "Operator response times workspace",
};

/**
 * Families of components that answer the same question, listed once.
 *
 * The date components are the case this exists for: `calendar` is in ui/ and
 * groups under Forms, `date-range-picker` is a pattern, `date-compare-panel` is
 * product. The directory decides the group for the last two, and that split is
 * load-bearing -- `shadcn add` overwrites ui/, which is why they are not in it
 * -- so the three can never share a heading in the rail. Without a link between
 * them, finding one tells you nothing about the other two.
 *
 * A CLUSTER, not a map of `name -> related`. A directed map plus derived
 * reciprocity gives a star: declare calendar's two siblings and
 * date-range-picker's page learns about `calendar` and never about
 * `date-compare-panel`. Listing the set and handing each member "the set minus
 * me" gives every page the whole family, and there is no direction to keep in
 * step.
 *
 * A member may carry a note, for when belonging to the family needs a word of
 * explanation. It is a property of the MEMBER, not of the edge, so it reads the
 * same from whichever sibling you arrive -- and is omitted on the member's own
 * page, where its source is right there.
 */
const RELATED_CLUSTERS: ReadonlyArray<
  ReadonlyArray<string | readonly [name: string, note: string]>
> = [
  [
    "calendar",
    "date-range-picker",
    "date-compare-panel",
    // Deliberately not built on Calendar. Its own doc comment has the reason:
    // a range calendar reads a missing end as an unfinished selection rather
    // than a valid answer, which is wrong for "runs until someone stops it".
    ["schedule-editor", "native date inputs, by design"],
  ],
  [
    // Six places had written their own filter control before any of these
    // were shared, which is how one of them shipped without a Clear all and
    // another without a way to untick eight boxes at once.
    "facet-filter",
    "column-head-filter",
    "filter-facets",
    "filter-chip-bar",
    "filter-builder",
    ["zone-picker", "its own select-all, over a library of hundreds"],
    ["table-settings", "the view, which is per visit, not the filter"],
    "column-manager",
  ],
  [
    // The three a data region needs together: what it says while it waits,
    // what it says when there is nothing, and the difference between nothing
    // and nothing that matches.
    "data-state",
    "data-grid",
    "table-card",
    "skeleton",
    "empty",
    "spinner",
  ],
];

const titleCase = (name: string) =>
  name
    .split("-")
    .map((w) => (w.length <= 3 && w === w.toUpperCase() ? w : w[0]!.toUpperCase() + w.slice(1)))
    .join(" ");

/**
 * Parses every bare-module import so `dependencies` reflects what the file
 * actually needs. Scoped packages keep two segments; deep paths are trimmed to
 * the package root.
 */
function externalDeps(source: string): string[] {
  const found = new Set<string>();
  for (const m of source.matchAll(/from\s+["']([^"']+)["']/g)) {
    const spec = m[1]!;
    if (spec.startsWith(".") || spec.startsWith("@/")) continue;
    if (spec === "react" || spec === "react-dom" || spec.startsWith("react/")) continue;
    if (spec === "next" || spec.startsWith("next/")) continue;
    const parts = spec.split("/");
    found.add(spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0]!);
  }
  return [...found].sort();
}

/**
 * Internal `@/registry/vianova/...` imports become namespaced registry deps.
 *
 * `patterns` belongs in this list: patterns are published as registry:ui and
 * install next to ui and product, so a block that composes one depends on it
 * exactly as it would on a primitive. Leaving it out does not fail the build —
 * it ships a block whose install is quietly missing a file.
 */
function registryDeps(source: string): string[] {
  const found = new Set<string>();
  for (const m of source.matchAll(/from\s+["']@\/registry\/vianova\/(ui|product|patterns|lib|hooks)\/([^"']+)["']/g)) {
    const kind = m[1]!;
    const file = basename(m[2]!);
    found.add(kind === "lib" && file === "utils" ? "@vianova/utils" : `@vianova/${file}`);
  }
  return [...found].sort();
}

// --- Discover ----------------------------------------------------------------

const uiNames = readdirSync(UI)
  .filter((f) => f.endsWith(".tsx"))
  .map((f) => basename(f, ".tsx"))
  .sort();

if (!uiNames.length) throw new Error(`No components found in ${UI}`);

/**
 * Vianova-specific components live in product/, not ui/. Keeping them apart
 * matters: `shadcn add` overwrites files in ui/ when a component is re-pulled
 * from upstream, which would silently destroy anything of ours parked there.
 */
const productNames = existsSync(PRODUCT)
  ? readdirSync(PRODUCT).filter((f) => f.endsWith(".tsx")).map((f) => basename(f, ".tsx")).sort()
  : [];

/**
 * Composed patterns live in patterns/: several primitives wired into one
 * opinionated arrangement (app-shell, date-range-picker, tag-input). Kept out
 * of ui/ for the same overwrite reason as product/, and out of product/
 * because they carry no Vianova-specific domain knowledge -- any shadcn app
 * could install them.
 */
const patternNames = existsSync(PATTERNS)
  ? readdirSync(PATTERNS).filter((f) => f.endsWith(".tsx")).map((f) => basename(f, ".tsx")).sort()
  : [];

const allNames = [...uiNames, ...productNames, ...patternNames];
const dirOf = (name: string): RegistryDir =>
  productNames.includes(name) ? "product" : patternNames.includes(name) ? "patterns" : "ui";

type RelatedLink = { name: string; title: string; note?: string };

/**
 * Expands each cluster into per-component lists.
 *
 * `title` is resolved here rather than on the page, so rendering a link needs
 * no lookup back into the index.
 *
 * The throw matters as much as the expansion: only ui/, product/ and patterns/
 * get a `/components/<name>` page, because `generateStaticParams` enumerates
 * this index. Naming a lib or a hook -- `compare` is the tempting one -- would
 * emit a link to a route that was never exported, and `output: "export"` has
 * nothing that catches a 404 at build time. A typo would do the same silently.
 */
const relatedByName = new Map<string, RelatedLink[]>();
for (const cluster of RELATED_CLUSTERS) {
  const members = cluster.map((m) =>
    typeof m === "string" ? { name: m } : { name: m[0], note: m[1] },
  );
  for (const { name } of members) {
    if (!allNames.includes(name)) {
      throw new Error(
        `RELATED_CLUSTERS lists "${name}", which is not a component in ui/, product/ or patterns/.`,
      );
    }
  }
  for (const self of members) {
    const list = relatedByName.get(self.name) ?? [];
    for (const other of members) {
      if (other.name === self.name) continue;
      if (list.some((l) => l.name === other.name)) continue;
      list.push({ name: other.name, title: titleCase(other.name), note: other.note });
    }
    relatedByName.set(self.name, list);
  }
}

/** Every lib/*.ts is installable on its own; components declare what they use. */
const libNames = readdirSync(LIB)
  .filter((f) => f.endsWith(".ts"))
  .map((f) => basename(f, ".ts"))
  .sort();

const LIB_DESCRIPTION: Record<string, string> = {
  utils: "cn() class-name helper.",
};

const hookNames = existsSync(HOOKS)
  ? readdirSync(HOOKS).filter((f) => f.endsWith(".ts")).map((f) => basename(f, ".ts")).sort()
  : [];

const exampleFiles = existsSync(EXAMPLES)
  ? readdirSync(EXAMPLES).filter((f) => f.endsWith(".tsx")).map((f) => basename(f, ".tsx")).sort()
  : [];

// Longest matching component name wins, so `button-group-x` is not attributed
// to `button`.
const byComponent = new Map<string, string[]>();
for (const ex of exampleFiles) {
  const owner = allNames
    .filter((c) => ex === c || ex.startsWith(`${c}-`))
    .sort((a, b) => b.length - a.length)[0];
  if (!owner) {
    throw new Error(
      `Example "${ex}.tsx" matches no component. Name it "<component>-<variant>.tsx".`,
    );
  }
  byComponent.set(owner, [...(byComponent.get(owner) ?? []), ex]);
}

/**
 * Blocks are whole compositions rather than single primitives, so they are
 * registry:block and get their own index and route. Their dependencies are
 * parsed exactly like a component's -- a block pulls in far more of them,
 * which is precisely why they must not be hand-listed.
 */
const blockNames = existsSync(BLOCKS)
  ? readdirSync(BLOCKS).filter((f) => f.endsWith(".tsx")).map((f) => basename(f, ".tsx")).sort()
  : [];

const blocks = blockNames.map((name) => {
  const source = readFileSync(join(BLOCKS, `${name}.tsx`), "utf8");
  const title = BLOCK_TITLES[name] ?? titleCase(name);
  return {
    name,
    title,
    description: `${title} layout, composed from Vianova components.`,
    dependencies: externalDeps(source),
    registryDependencies: registryDeps(source),
  };
});

const components = allNames.map((name) => {
  const dir = dirOf(name);
  const source = readFileSync(join(REG, dir, `${name}.tsx`), "utf8");
  return {
    name,
    dir,
    title: titleCase(name),
    description:
      dir === "product"
        ? `${titleCase(name)} — a Vianova product component.`
        : dir === "patterns"
          ? `${titleCase(name)} — primitives composed into one pattern.`
          : `${titleCase(name)} component, themed by @vianova/tokens.`,
    category:
      dir === "product" ? "Product" : dir === "patterns" ? "Patterns" : (CATEGORY[name] ?? "Components"),
    status: "stable" as const,
    dependencies: externalDeps(source),
    registryDependencies: registryDeps(source),
    examples: byComponent.get(name) ?? [],
    // Docs-only, so it stays out of registry.json: `shadcn build` re-serialises
    // the PARSED item and the schema is not strict, so an unknown key is
    // silently dropped from public/r/<name>.json. The only way to publish it
    // would be inside `meta`, where it would read as install metadata that no
    // consumer can act on -- these are docs routes, not dependencies.
    related: relatedByName.get(name) ?? [],
  };
});

/**
 * Where an installed file lands.
 *
 * Given no `target`, shadcn derives the destination from `type` alone: every
 * registry:ui file goes to the consumer's `ui` alias regardless of the
 * directory it came from. It then tries to recover any subdirectory by looking
 * for the alias's own leaf segment inside the source path -- which finds `ui`
 * in `registry/vianova/ui/button.tsx` and finds nothing in
 * `registry/vianova/patterns/tool-band.tsx`, so the pattern is flattened to
 * `<ui>/tool-band.tsx`. That silently folds patterns/ and product/ into ui/:
 * all 71 of them, so a consumer who already keeps our tree gets a second copy
 * of each in the wrong directory, and the split that ui/ vs product/ vs
 * patterns/ exists to maintain is lost on the way out of the registry.
 *
 * So every file states its destination. The target is written against the
 * consumer's aliases (`@components/`, `@ui/`, `@lib/`, `@hooks/` -- resolved by
 * shadcn >= 4), never against a path: a plain target would be resolved from the
 * project root and would hardcode OUR directory names into every consumer.
 * patterns/, product/ and blocks/ hang off `@components/` because that is the
 * alias shadcn's own import rewriter sends `@/registry/vianova/<dir>/x` to, so
 * the file arrives exactly where the imports in it point.
 */
const TARGET_ALIAS = {
  ui: "ui",
  lib: "lib",
  hooks: "hooks",
  // Not ui/: these keep their own directory under the components alias.
  patterns: "components",
  product: "components",
  blocks: "components",
} as const;

type RegistryDir = keyof typeof TARGET_ALIAS;

function file(dir: RegistryDir, name: string, ext: ".ts" | ".tsx", type: string) {
  const alias = TARGET_ALIAS[dir];
  const subdir = alias === "components" ? `${dir}/` : "";
  return {
    path: `registry/vianova/${dir}/${name}${ext}`,
    type,
    target: `@${alias}/${subdir}${name}${ext}`,
  };
}

// --- registry.json -----------------------------------------------------------

const items = [
  ...libNames.map((l) => {
    const source = readFileSync(join(LIB, `${l}.ts`), "utf8");
    return {
      name: l,
      type: "registry:lib",
      title: titleCase(l),
      description: LIB_DESCRIPTION[l] ?? `${titleCase(l)} helpers.`,
      files: [file("lib", l, ".ts", "registry:lib")],
      ...(externalDeps(source).length ? { dependencies: externalDeps(source) } : {}),
      ...(registryDeps(source).length ? { registryDependencies: registryDeps(source) } : {}),
    };
  }),
  ...hookNames.map((h) => ({
    name: h,
    type: "registry:hook",
    title: titleCase(h),
    description: `${titleCase(h)} hook.`,
    files: [file("hooks", h, ".ts", "registry:hook")],
    dependencies: externalDeps(readFileSync(join(HOOKS, `${h}.ts`), "utf8")),
  })),
  ...blocks.map((b) => ({
    name: b.name,
    type: "registry:block",
    title: b.title,
    description: b.description,
    ...(b.dependencies.length ? { dependencies: b.dependencies } : {}),
    registryDependencies: [...new Set(["@vianova/utils", ...b.registryDependencies])].sort(),
    files: [file("blocks", b.name, ".tsx", "registry:block")],
    meta: { status: "stable" },
  })),
  ...components.map((c) => ({
    name: c.name,
    type: "registry:ui",
    title: c.title,
    description: c.description,
    categories: [c.category],
    ...(c.dependencies.length ? { dependencies: c.dependencies } : {}),
    // cn() is imported by nearly every component. Declaring it is load-bearing:
    // shadcn rewrites the alias to the consumer's @/lib/utils either way, so an
    // undeclared dep produces an install that looks fine and then fails to
    // compile on a file that was never written.
    registryDependencies: [...new Set(["@vianova/utils", ...c.registryDependencies])].sort(),
    files: [file(c.dir, c.name, ".tsx", "registry:ui")],
    meta: { status: c.status },
  })),
];

const theme = JSON.parse(
  readFileSync(join(APP, "..", "..", "packages", "tokens", "dist", "registry-theme.json"), "utf8"),
);

writeFileSync(
  join(APP, "registry.json"),
  JSON.stringify(
    {
      $schema: "https://ui.shadcn.com/schema/registry.json",
      name: "vianova",
      homepage: "https://vianova-io.github.io/vianova-ds",
      items: [{ ...theme, files: [] }, ...items],
    },
    null,
    2,
  ) + "\n",
);

// --- __registry__/index.tsx ---------------------------------------------------

const outDir = join(APP, "__registry__");
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

const index = `// GENERATED by scripts/build-registry.ts -- do not edit by hand.
import * as React from "react";

export type RegistryExample = {
  name: string;
  component: React.LazyExoticComponent<React.ComponentType>;
  file: string;
};

/** A sibling in the same family. \`title\` is resolved at generate time. */
export type RegistryRelated = {
  name: string;
  title: string;
  note?: string;
};

export type RegistryComponent = {
  name: string;
  title: string;
  description: string;
  category: string;
  status: "stable" | "beta" | "deprecated";
  source: string;
  examples: RegistryExample[];
  related: RegistryRelated[];
};

export const Index: Record<string, RegistryComponent> = {
${components
  .map(
    (c) => `  "${c.name}": {
    name: "${c.name}",
    title: ${JSON.stringify(c.title)},
    description: ${JSON.stringify(c.description)},
    category: ${JSON.stringify(c.category)},
    status: "${c.status}",
    source: "registry/vianova/${c.dir}/${c.name}.tsx",
    related: ${JSON.stringify(c.related)},
    examples: [${
      c.examples.length
        ? "\n" +
          c.examples
            .map(
              (e) => `      {
        name: "${e}",
        component: React.lazy(() => import("@/registry/vianova/examples/${e}")),
        file: "registry/vianova/examples/${e}.tsx",
      },`,
            )
            .join("\n") +
          "\n    "
        : ""
    }],
  },`,
  )
  .join("\n")}
};

export type RegistryBlock = {
  name: string;
  title: string;
  description: string;
  source: string;
  component: React.LazyExoticComponent<React.ComponentType>;
};

export const Blocks: Record<string, RegistryBlock> = {
${blocks
  .map(
    (b) => `  "${b.name}": {
    name: "${b.name}",
    title: ${JSON.stringify(b.title)},
    description: ${JSON.stringify(b.description)},
    source: "registry/vianova/blocks/${b.name}.tsx",
    component: React.lazy(() => import("@/registry/vianova/blocks/${b.name}")),
  },`,
  )
  .join("\n")}
};

export const categories = ${JSON.stringify([...new Set(components.map((c) => c.category))].sort())};
`;

writeFileSync(join(outDir, "index.tsx"), index);

const withExamples = components.filter((c) => c.examples.length).length;
console.log(
  `registry: ${components.length} components (${productNames.length} product, ${patternNames.length} patterns, ${withExamples} with examples), ` +
    `${blocks.length} blocks, ${hookNames.length} hooks, ${exampleFiles.length} examples`,
);
