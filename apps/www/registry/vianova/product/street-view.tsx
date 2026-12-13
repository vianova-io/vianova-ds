"use client";

import * as React from "react";

import { cn } from "@/registry/vianova/lib/utils";

/**
 * Google Street View for one spot, through the Maps Embed API.
 *
 * An iframe and not the JavaScript API: look-around only, no overlays and no
 * pano events, and the embed is the free SKU where the dynamic one is metered.
 *
 * It answers the question a dot on a map cannot: a row says a scooter was left
 * at a coordinate, and the panorama says what is actually there -- a tram
 * platform, a ramp, the mouth of an alley. The caveat matters as much as the
 * picture, so this component carries it: the panorama is of the PLACE, not of
 * the vehicle, and it may be years old.
 */

/*
 * The Maps Embed key, which is free, restricted to that one API and to a list
 * of referrers, and therefore safe in page source -- but it is still a secret
 * of someone else's, so it is read from the environment and never written
 * here. A copy deployed without the secret simply has no live Street View in
 * it. The expression must read `process.env.NEXT_PUBLIC_...` verbatim,
 * because Next inlines it at build time by matching the text.
 *
 * `process` itself is declared locally, as every other item in the registry
 * that reads the environment does, so that this file still compiles once it is
 * installed into a project that has no @types/node. The registry consume smoke
 * test builds exactly such a project, and it is the reason this is not left to
 * the consumer.
 */
declare const process: { env: Record<string, string | undefined> };

const MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? "";

/**
 * Draw a stand-in instead of calling Google. TEMPORARY.
 *
 * The flag lives here rather than in the environment so that switching it off
 * is one visible line in a diff, and so nobody has to be told which variable
 * to unset. A real embed against the current key comes back as Google's own
 * red panel, which tells you nothing about whether the layout works and is
 * worse to look at than no view at all. Flip this to `false` once one frame
 * shows a panorama.
 *
 * Checked again on 2026-12-12, and it is TWO switches on the Google Cloud
 * project behind the `vianova-maps` key, not one:
 *
 *   1. Billing is not enabled on the project. Geocoding, which IS enabled,
 *      answers "You must enable Billing on the Google Cloud Project" -- so
 *      the key is live and the project is real, it just has no billing
 *      account attached. The Maps Embed API is the free, unmetered SKU, so
 *      attaching one does not put this frame on the bill; Google requires
 *      the account regardless.
 *   2. The Maps Embed API itself is not activated: "This API is not
 *      activated on your API project." The Street View Static API is off
 *      too, in case a future frame wants a still rather than an iframe.
 *
 * Neither is a code change, and neither can be done from this repo.
 */
const FAKE_STREET_VIEW = true;

/** Whether a frame is drawn at all, which is what a caller's layout turns on. */
export const HAS_STREET_VIEW = FAKE_STREET_VIEW || Boolean(MAPS_KEY);

/**
 * A stable pseudo-random stream for one spot: mulberry32 over an FNV-1a hash
 * of the rounded coordinates.
 *
 * The same corner has to draw the same street every time. A frame that
 * reshuffles its scenery whenever it re-renders reads as a bug, and the point
 * of the stand-in is that it looks like somewhere in particular rather than
 * like decoration.
 */
function sceneRandom(lng: number, lat: number): () => number {
  const key = `${lng.toFixed(5)},${lat.toFixed(5)}`;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let seed = hash >>> 0;
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A fake street, as an SVG data URL.
 *
 * Deliberately not a photograph. No stock image is licensed for a public repo,
 * and one of the wrong corner would answer a different question anyway. What
 * the stand-in has to settle is whether a band of dense, mid-toned, roughly
 * photographic stuff AT THIS SIZE makes the panel read better or worse -- a
 * flat grey rectangle cannot answer that, because its whole argument is that
 * it has no weight. So: a skyline, a road, and the device parked at the kerb,
 * all drawn from the coordinates, plus a corner chip that says what it is.
 * Nobody should be able to screenshot this and believe Street View works.
 */
function fakeStreetView(lng: number, lat: number): string {
  const rand = sceneRandom(lng, lat);
  const pick = <T,>(list: readonly T[]): T =>
    list[Math.floor(rand() * list.length)]!;

  const HORIZON = 68;
  const WALLS = [
    "#8d9496",
    "#a2a7a3",
    "#7c8285",
    "#b3b0a7",
    "#96918a",
    "#9fa6a8",
  ] as const;

  let shapes = "";
  // A skyline, walked left to right so the facades touch rather than overlap.
  for (let x = -12; x < 332; ) {
    const w = 24 + Math.round(rand() * 34);
    const h = 22 + Math.round(rand() * 32);
    const y = HORIZON - h;
    shapes += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${pick(WALLS)}"/>`;
    // Windows, in a loose grid, skipping some so the facade is not a waffle.
    for (let wy = y + 5; wy < HORIZON - 7; wy += 9) {
      for (let wx = x + 4; wx < x + w - 6; wx += 8) {
        if (rand() < 0.38) continue;
        shapes += `<rect x="${wx}" y="${wy}" width="4" height="5" fill="#2f3539" opacity="${(0.18 + rand() * 0.3).toFixed(2)}"/>`;
      }
    }
    x += w;
  }

  // Pavement, kerb, road.
  shapes +=
    `<rect y="${HORIZON}" width="320" height="8" fill="#a9adaa"/>` +
    `<rect y="${HORIZON + 8}" width="320" height="1.5" fill="#c3c7c4"/>` +
    `<rect y="${HORIZON + 9.5}" width="320" height="${100 - HORIZON - 9.5}" fill="#6e7275"/>`;
  for (let x = 6 + Math.round(rand() * 20); x < 320; x += 34) {
    shapes += `<rect x="${x}" y="88" width="16" height="2" fill="#cfd3d0" opacity=".55"/>`;
  }

  /*
   * The device itself, parked at the kerb: the thing the stand-in is there to
   * show. `slice` crops the sides to fill the frame, and how much it crops
   * depends on the frame's ratio. 45 to 225 is the band that survives the
   * ratios this is used at, so the device is never half a wheel hanging off
   * an edge.
   */
  const vx = 45 + Math.round(rand() * 180);
  shapes +=
    `<g fill="#41474a">` +
    `<circle cx="${vx}" cy="${HORIZON + 4}" r="2.4"/>` +
    `<circle cx="${vx + 12}" cy="${HORIZON + 4}" r="2.4"/>` +
    `<rect x="${vx + 1}" y="${HORIZON + 1.4}" width="10.5" height="2" rx=".8"/>` +
    `<path d="M${vx + 10.3} ${HORIZON + 2.6} ${vx + 12.6} ${HORIZON - 11}h2l-2.3 13.6z"/>` +
    `<rect x="${vx + 10}" y="${HORIZON - 12.4}" width="6" height="1.8" rx=".9"/>` +
    `</g>`;

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 100" preserveAspectRatio="xMidYMid slice">` +
    `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#a9c3d6"/><stop offset="1" stop-color="#e3e8e5"/>` +
    `</linearGradient></defs>` +
    `<rect width="320" height="100" fill="url(#sky)"/>${shapes}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Street View at a spot, in Google Maps proper.
 *
 * The `map_action=pano` form of the universal URL, which is the documented way
 * to hand a panorama off to the full product. The embed is deliberately
 * look-around-only, so this is the whole of the escape hatch: measure, walk
 * down the street, check the date, anything the frame cannot do.
 */
export function panoHref(at: [number, number] | null): string | undefined {
  if (!at) return undefined;
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${at[1]},${at[0]}`;
}

/**
 * The panorama at one spot, filling whatever box it is given.
 *
 * `height` is optional: without it the frame fills its parent, which is how a
 * caller that already sizes the box (an aspect ratio, a fixed band) should use
 * it. Returns null where there is nothing to show, so a caller can test
 * `HAS_STREET_VIEW` to decide whether a frame exists at all before laying one
 * out.
 */
export function StreetView({
  at,
  label,
  height,
  className,
}: {
  /** Where to stand, as a map holds a position: [lng, lat]. */
  at: [number, number] | null;
  label?: string;
  height?: number;
  className?: string;
}) {
  const [box, setBox] = React.useState<HTMLDivElement | null>(null);
  const [near, setNear] = React.useState(false);
  /*
   * Each frame is a whole Street View app, so one is mounted only once it has
   * come near the viewport. A list can hold a dozen of these and four are on
   * screen; without this, looking at four panoramas would fetch a dozen.
   */
  React.useEffect(() => {
    if (!box || near) return;
    const watch = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { rootMargin: "128px" },
    );
    watch.observe(box);
    return () => watch.disconnect();
  }, [box, near]);

  /*
   * Keyed on the two numbers rather than on `at`, which is a fresh array on
   * every render and would defeat the memo entirely -- and redrawing a few
   * hundred SVG nodes per render is exactly what the memo is for.
   */
  const lng = at?.[0];
  const lat = at?.[1];
  const live = !FAKE_STREET_VIEW && Boolean(MAPS_KEY);
  const src = React.useMemo(() => {
    if (lng === undefined || lat === undefined) return "";
    return live
      ? `https://www.google.com/maps/embed/v1/streetview?key=${encodeURIComponent(
          MAPS_KEY,
        )}&location=${lat},${lng}&fov=90`
      : fakeStreetView(lng, lat);
  }, [lng, lat, live]);

  if (!HAS_STREET_VIEW || !at) return null;
  return (
    <div
      ref={setBox}
      className={cn(
        "bg-muted relative overflow-hidden",
        height === undefined ? "size-full" : "shrink-0",
        className,
      )}
      style={height === undefined ? undefined : { height }}
    >
      {!near ? null : live ? (
        <iframe
          key={src}
          title={label ? `Street View at ${label}` : "Street View"}
          src={src}
          className="size-full border-0"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element -- a data URL has
           nothing for the image optimiser to fetch, resize or cache. */
        <>
          <img
            src={src}
            alt={label ? `Sample view at ${label}` : "Sample view"}
            className="size-full object-cover"
          />
          {/* In the DOM rather than in the SVG, because `slice` crops the
              sides and would eat the last letters of it. Where Google's own
              attribution sits, so it reads as chrome rather than as content. */}
          <span className="absolute top-2 right-2 rounded bg-black/55 px-1.5 py-[3px] text-[10px] leading-none font-medium text-white">
            Sample view
          </span>
        </>
      )}
    </div>
  );
}
