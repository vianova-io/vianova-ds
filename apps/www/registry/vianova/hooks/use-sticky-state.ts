"use client";

import * as React from "react";

/**
 * State that survives a reload, and a trip to another page and back.
 *
 * For the handful of choices a reader expects to find as they left them.
 * Filters are the case this was written for: Gothenburg and Atlanta both
 * reported setting four filters, going to another page, coming back and
 * setting the same four again. Column visibility and row density are **not**
 * that case -- `useTableView` keeps those per visit on purpose, because they
 * are how somebody wants to look right now.
 *
 * Three rules it follows, each learned the hard way somewhere in this
 * repository:
 *
 * 1. **Read after mount, never in the initial state.** The server has no
 *    `localStorage`, so reading it while hydrating puts the markup and the
 *    client out of step. `ready` is false for that first frame, which is what
 *    a caller watches if it must not persist its own default back.
 * 2. **Reading can throw.** When site data is blocked, touching
 *    `localStorage` raises rather than returning null, so every access is
 *    guarded and a failure means "no stored value" rather than a crash.
 * 3. **The key carries a version.** A stored shape that no longer parses is
 *    dropped, not patched: bump `version` when the value's shape changes and
 *    yesterday's copy is ignored instead of half-read.
 */
export function useStickyState<T>(
  /** Unique within the app. Stored as `vianova:<key>:v<version>`. */
  key: string,
  initial: T,
  {
    version = 1,
    /** Rejects a parsed value whose shape is wrong. Default accepts anything. */
    accepts,
  }: { version?: number; accepts?: (value: unknown) => value is T } = {},
): [T, React.Dispatch<React.SetStateAction<T>>, { ready: boolean; clear: () => void }] {
  const slot = `vianova:${key}:v${version}`;
  const [value, setValue] = React.useState<T>(initial);
  const [ready, setReady] = React.useState(false);

  // The effect, not the initial state: see rule 1.
  React.useEffect(() => {
    const raw = read(slot);
    if (raw !== null) {
      try {
        const parsed: unknown = JSON.parse(raw);
        if (!accepts || accepts(parsed)) setValue(parsed as T);
      } catch {
        // A value that no longer parses is yesterday's shape. Drop it.
      }
    }
    setReady(true);
    // `accepts` is a predicate the caller usually declares inline, so it would
    // re-run this on every render if it were a dependency. The slot is the
    // identity that matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot]);

  React.useEffect(() => {
    // Nothing is written until the stored value has been read, or the first
    // frame's default would overwrite what was saved.
    if (!ready) return;
    write(slot, JSON.stringify(value));
  }, [ready, slot, value]);

  const clear = React.useCallback(() => {
    setValue(initial);
    remove(slot);
    // `initial` is frequently an inline literal; capturing the first one is
    // the intent -- clear means "back to the default this was mounted with".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot]);

  return [value, setValue, { ready, clear }];
}

function store(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    // Reading localStorage throws, rather than returning null, when site data
    // is blocked.
    return null;
  }
}

function read(slot: string): string | null {
  try {
    return store()?.getItem(slot) ?? null;
  } catch {
    return null;
  }
}

function write(slot: string, value: string) {
  try {
    store()?.setItem(slot, value);
  } catch {
    // Full, or in private mode with a zero quota. Losing the preference is
    // the correct failure here.
  }
}

function remove(slot: string) {
  try {
    store()?.removeItem(slot);
  } catch {
    // As above.
  }
}
