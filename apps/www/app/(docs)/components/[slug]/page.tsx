import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CodeBlock } from "@/components/code-block";
import { ComponentPreview } from "@/components/component-preview";
import { InstallTabs } from "@/components/install-tabs";
import { readRegistryFile, rewriteAliases } from "@/lib/source";
import { Badge } from "@/registry/vianova/ui/badge";
import { Index } from "@/__registry__";

/**
 * Fully registry-driven: adding an example file and re-running
 * `pnpm registry:index` publishes a new preview card with no page edits.
 * Hand-authoring one MDX file per component is what kills these sites by
 * month three.
 */
export function generateStaticParams() {
  return Object.keys(Index).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const entry = Index[slug];
  if (!entry) return {};
  return { title: entry.title, description: entry.description };
}

export default async function ComponentPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = Index[slug];
  if (!entry) notFound();

  const source = rewriteAliases(readRegistryFile(entry.source));

  return (
    <article className="mx-auto max-w-3xl space-y-10">
      <header className="space-y-3">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            {entry.title}
          </h1>
          {entry.status !== "stable" ? (
            <Badge variant="secondary">{entry.status}</Badge>
          ) : null}
        </div>
        <p className="text-muted-foreground">{entry.description}</p>

        {/*
          The family this component belongs to, from RELATED_CLUSTERS in
          scripts/build-registry.ts. It sits here rather than at the foot of the
          page because the question it answers -- "is this the right one of
          these?" -- is asked before reading the examples, not after.

          `next/link`, not an anchor: basePath rewrites the former and leaves a
          raw href alone, and nothing in the export checks would catch it.
          `flex-wrap` is not decoration either -- responsive.spec.ts measures
          this route for document overflow down to 375px.
        */}
        {entry.related.length ? (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm">
            <span className="text-muted-foreground">Related</span>
            {entry.related.map((r) => (
              <Link
                key={r.name}
                href={`/components/${r.name}`}
                className="border-border hover:border-ring/50 hover:text-primary-ink inline-flex items-center gap-1.5 rounded-md border px-2 py-1 transition-colors"
              >
                {r.title}
                {r.note ? (
                  <span className="text-muted-foreground text-xs">
                    {r.note}
                  </span>
                ) : null}
              </Link>
            ))}
          </div>
        ) : null}
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Installation</h2>
        <InstallTabs name={entry.name} />
      </section>

      {entry.examples.length > 0 ? (
        <section className="space-y-8">
          <h2 className="text-sm font-medium">Examples</h2>
          {entry.examples.map((ex) => (
            <ComponentPreview key={ex.name} component={entry.name} example={ex.name} />
          ))}
        </section>
      ) : (
        <section className="space-y-3">
          <h2 className="text-sm font-medium">Examples</h2>
          <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
            No examples yet. Add{" "}
            <code className="text-foreground">
              registry/vianova/examples/{entry.name}-&lt;variant&gt;.tsx
            </code>{" "}
            and re-run <code className="text-foreground">pnpm registry:index</code> — it
            will appear here automatically.
          </p>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Source</h2>
        <CodeBlock code={source} />
      </section>
    </article>
  );
}
