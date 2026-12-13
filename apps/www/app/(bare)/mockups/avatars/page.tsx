"use client";

/**
 * The identity avatar, laid out so the three decisions in it can be judged
 * next to each other: how big it is, what colour it carries, and what happens
 * when a real logo or photograph turns up.
 *
 * This is a scratch page for looking, not a DS example. It imports nothing the
 * registry does not already ship.
 */

import * as React from "react";

import { OPERATOR_LOGOS } from "@/registry/vianova/lib/operator-logos";
import {
  Avatar,
  type AvatarColor,
  AvatarFallback,
  AvatarImage,
} from "@/registry/vianova/ui/avatar";

const PHOTO = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/avatar.png`;

const COLORS: AvatarColor[] = [1, 2, 3, 4, 5, 6, 7, 8];
const SIZES = [
  { size: "sm", px: 24 },
  { size: "default", px: 32 },
  { size: "md", px: 36 },
  { size: "lg", px: 40 },
] as const;

function Row({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {note ? (
          <p className="text-muted-foreground max-w-prose text-xs">{note}</p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-end gap-4">{children}</div>
    </section>
  );
}

function Caption({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-muted-foreground text-[11px] tabular-nums">
      {children}
    </span>
  );
}

/** The rail's top row, drawn at a size, so the three can be compared. */
function RailHeader({
  size,
  px,
}: {
  size: "default" | "md" | "lg";
  px: number;
}) {
  return (
    <div className="bg-sidebar text-sidebar-foreground border-sidebar-border w-60 rounded-lg border p-1.5">
      <div className="flex h-11 items-center gap-2.5 rounded-lg px-2">
        <Avatar shape="square" size={size} color={2} className="shrink-0">
          <AvatarFallback className="text-sm font-semibold">BM</AvatarFallback>
        </Avatar>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-sm font-semibold">
            Bordeaux Métropole
          </span>
          <span className="text-sidebar-foreground/70 block truncate text-xs">
            Mobility
          </span>
        </span>
      </div>
      <div className="flex h-11 items-center gap-2.5 rounded-lg px-2">
        <Avatar size={size} color={4} className="shrink-0">
          <AvatarImage src={PHOTO} alt="" />
          <AvatarFallback className="text-sm">DO</AvatarFallback>
        </Avatar>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-sm">Duty operator</span>
          <span className="text-sidebar-foreground/70 block truncate text-xs">
            operator@example.org
          </span>
        </span>
      </div>
      <p className="text-sidebar-foreground/60 px-2 pt-1 text-[11px] tabular-nums">
        {px}px in a 44px row
      </p>
    </div>
  );
}

export default function AvatarVariants() {
  return (
    <main className="bg-background text-foreground min-h-dvh p-10">
      <div className="mx-auto flex max-w-4xl flex-col gap-10">
        <header>
          <h1 className="text-xl font-semibold">Identity avatars</h1>
          <p className="text-muted-foreground text-sm">
            Square is an organisation, round is a person.
          </p>
        </header>

        <Row
          title="Size"
          note="md is 36 — the height of a default Button and an Input, so an avatar can stand on a line of controls."
        >
          {SIZES.map(({ size, px }) => (
            <div key={size} className="flex flex-col items-center gap-1.5">
              <Avatar shape="square" size={size} color={1}>
                <AvatarFallback className="font-semibold">BM</AvatarFallback>
              </Avatar>
              <Caption>
                {size} · {px}
              </Caption>
            </div>
          ))}
        </Row>

        <Row
          title="Colour"
          note="The eight hold the same value in every theme, because an organisation's colour is not a UI surface. Each carries whichever ink reads on it; the worst pair in the set is 4.77:1."
        >
          {COLORS.map((c) => (
            <div key={c} className="flex flex-col items-center gap-1.5">
              <Avatar shape="square" size="md" color={c}>
                <AvatarFallback className="text-sm font-semibold">
                  BM
                </AvatarFallback>
              </Avatar>
              <Caption>{c}</Caption>
            </div>
          ))}
        </Row>

        <Row title="Colour, round" note="The same eight on a person.">
          {COLORS.map((c) => (
            <div key={c} className="flex flex-col items-center gap-1.5">
              <Avatar size="md" color={c}>
                <AvatarFallback className="text-sm">DO</AvatarFallback>
              </Avatar>
              <Caption>{c}</Caption>
            </div>
          ))}
        </Row>

        <Row
          title="With a picture"
          note="A logo or a photograph covers the tile. The colour underneath is what shows while it loads and what is left if it never arrives, so the same identity reads the same either way."
        >
          {Object.entries(OPERATOR_LOGOS).map(([name, src]) => (
            <div key={name} className="flex flex-col items-center gap-1.5">
              <Avatar shape="square" size="md" color={3}>
                <AvatarImage src={src} alt="" />
                <AvatarFallback className="text-sm font-semibold">
                  {name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <Caption>{name}</Caption>
            </div>
          ))}
          <div className="flex flex-col items-center gap-1.5">
            <Avatar size="md" color={4}>
              <AvatarImage src={PHOTO} alt="" />
              <AvatarFallback className="text-sm">DO</AvatarFallback>
            </Avatar>
            <Caption>photo</Caption>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <Avatar size="md" color={4}>
              <AvatarImage src="/does-not-exist.png" alt="" />
              <AvatarFallback className="text-sm">DO</AvatarFallback>
            </Avatar>
            <Caption>photo missing</Caption>
          </div>
        </Row>

        <Row
          title="In the rail"
          note="The same two rows at each size, in a 44px row. 36 leaves 4px above and below and matches the chrome across the top of the work."
        >
          <RailHeader size="default" px={32} />
          <RailHeader size="md" px={36} />
          <RailHeader size="lg" px={40} />
        </Row>
      </div>
    </main>
  );
}
