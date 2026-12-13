"use client";

import { DataEmpty, ListSkeleton, TableSkeleton } from "@/registry/vianova/patterns/data-state";

export default function DataStateDefault() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      {/* The two kinds are a different sentence, not a different wording.
          Showing "no match" where there is simply nothing sends a reader
          hunting for a filter that is not set. */}
      <DataEmpty reason="filtered" subject="reports" onClear={() => {}} />
      <DataEmpty reason="none" subject="reports" />
      <DataEmpty reason="error" subject="reports" onRetry={() => {}} />
      <div className="rounded-xl border">
        <TableSkeleton rows={4} columns={["w-20", "w-full", "w-16", "w-12"]} />
      </div>
      <div className="rounded-xl border">
        <ListSkeleton rows={3} />
      </div>
    </div>
  );
}
