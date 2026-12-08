"use client";

/**
 * The one image frame a case is read through, and the photographs behind it.
 *
 * TEMPORARY, like the rest of this mockup.
 *
 * The decision this encodes: **the citizen's photograph leads wherever there is
 * one.** Street View is the fallback and never the headline. A report raised by
 * a citizen is evidence of a specific device in a specific state; Street View is
 * evidence of a place, photographed by a car, possibly years ago. Leading with
 * the street was the earlier draft and it put the weakest image in the strongest
 * position.
 *
 * So one frame, two sources, and a segmented control to move between them. The
 * control appears only when both exist: with no photo, Street View fills the
 * frame and there is nothing to toggle.
 */

import * as React from "react";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";

import { cn } from "@/registry/vianova/lib/utils";

/**
 * Stand-in photographs, generated rather than photographed.
 *
 * Six scenes under `public/mockups/photos`, generated through Figma's image
 * model on 2026-12-08 and deliberately free of logos, faces, plates and
 * readable text -- this repo is public, and a mockup is the wrong place to
 * publish somebody's branding or somebody's front door.
 *
 * They are keyed by the report's own `Reason` so that the picture agrees with
 * the words next to it. A photo of a scooter in a hedge under the headline
 * "Blocking a ramp" is worse than no photo: it teaches a reviewer to stop
 * trusting the page.
 */
const PHOTO_BY_REASON: Record<string, string[]> = {
  "Fallen over": ["pavement.jpg", "grass.jpg"],
  "Bad parking": ["doorway.jpg", "grass.jpg"],
  "Obstruction of traffic": ["cyclelane.jpg", "pavement.jpg"],
  "Blocking a ramp": ["kerb.jpg", "cyclelane.jpg"],
  Vandalism: ["hedge.jpg", "grass.jpg"],
};

/** Everything in the pool, for padding a set out to a believable count. */
const ALL_PHOTOS = ["pavement.jpg", "doorway.jpg", "kerb.jpg", "cyclelane.jpg", "grass.jpg", "hedge.jpg"];

const href = (file: string) => `/mockups/photos/${file}`;

/**
 * The photographs attached to a row, in the order they were uploaded.
 *
 * Only a citizen's report has any. An officer raises a case from the street
 * with the vehicle in front of them and an automatic one has no human at all,
 * so both get an empty set and fall through to Street View -- which is a real
 * property of the data and not a gap in the mockup. Five of the twelve reports
 * are officer-raised and one is automatic, so both states are on screen in any
 * session, which is the point.
 */
export function photosOf(row: Record<string, string>): string[] {
  if (row.Origin !== "Citizen") return [];
  const reason = row.Reason ?? "";
  const first = PHOTO_BY_REASON[reason];
  if (!first) return [];
  /*
   * A stable count per case, so the "1 / 3" counter does not change under the
   * reader between renders. Seeded off the case number rather than Math.random
   * for the same reason the Street View scenery is seeded off its coordinates.
   */
  const seed = [...(row["Case #"] ?? reason)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const count = 1 + (seed % 3);
  const set = [...first];
  for (let i = 0; set.length < count; i += 1) {
    const candidate = ALL_PHOTOS[(seed + i * 5) % ALL_PHOTOS.length];
    if (candidate && !set.includes(candidate)) set.push(candidate);
  }
  return set.slice(0, count).map(href);
}

/** Which source the frame is showing. */
type Source = "photo" | "street";

/**
 * One case's image frame: the citizen's photographs, Street View, and the
 * control between them.
 *
 * `street` is handed in rather than imported so that this file knows nothing
 * about the Maps key, the fake-street flag or the embed URL -- all of which
 * live next door in `page.tsx` and are none of a picture frame's business.
 */
export function CaseImage({
  photos,
  street,
  label,
  height,
  rounded = "top",
  controls = true,
  mapsHref,
  className,
  children,
}: {
  photos: string[];
  /** The Street View box to show instead, or null where there is none. */
  street: React.ReactNode;
  label?: string;
  /** A fixed height, or "fill" to take the whole of a sized parent. */
  height: number | "fill";
  rounded?: "top" | "all";
  /** False on a card, where there is no room for a toggle or arrows. */
  controls?: boolean;
  mapsHref?: string;
  className?: string;
  /** The scrim and whatever floats on it. */
  children?: React.ReactNode;
}) {
  const hasPhotos = photos.length > 0;
  const hasStreet = Boolean(street);
  const [source, setSource] = React.useState<Source>(hasPhotos ? "photo" : "street");
  const [index, setIndex] = React.useState(0);

  /* A different case took the frame over: start again at its first photo. */
  const key = photos.join("|");
  React.useEffect(() => {
    setSource(hasPhotos ? "photo" : "street");
    setIndex(0);
  }, [key, hasPhotos]);

  const showPhoto = source === "photo" && hasPhotos;
  const current = photos[Math.min(index, photos.length - 1)];
  const step = (by: number) => setIndex((i) => (i + by + photos.length) % photos.length);

  return (
    <div
      className={cn(
        "bg-muted relative shrink-0 overflow-hidden",
        rounded === "top" ? "rounded-t-xl" : "rounded-xl",
        className,
      )}
      style={height === "fill" ? undefined : { height }}
    >
      {showPhoto ? (
        /* eslint-disable-next-line @next/next/no-img-element -- a static file
           in `public`, already sized for the frame; the optimiser would only
           add a round trip to a mockup that is going to be thrown away. */
        <img
          src={current}
          alt={label ? `Photo reported at ${label}` : "Photo from the report"}
          className="size-full object-cover"
        />
      ) : (
        <div className="size-full [&>*]:size-full [&>*]:rounded-none [&>*]:border-0">{street}</div>
      )}

      {/* The gradient and whatever the caller floats on it. Under the controls
          in the stacking order, so a chip never sits on top of a button. */}
      {children}

      {controls && hasPhotos && hasStreet ? (
        /* The segmented control, top left, over the image. It is also the only
           thing on the page that says a street shot exists at all. */
        <div
          role="group"
          aria-label="Image source"
          className="absolute top-2 left-2 flex rounded-full bg-black/55 p-0.5 backdrop-blur-sm"
        >
          {(
            [
              ["photo", "Photo"],
              ["street", "Street View"],
            ] as const
          ).map(([value, text]) => (
            <button
              key={value}
              type="button"
              aria-pressed={source === value}
              onClick={() => setSource(value)}
              className={cn(
                "rounded-full px-3 py-1 text-[11px] leading-none font-medium transition-colors pointer-coarse:min-h-11 pointer-coarse:px-4",
                source === value
                  ? "bg-white text-neutral-900"
                  : "text-white/85 hover:text-white",
              )}
            >
              {text}
            </button>
          ))}
        </div>
      ) : null}

      {/* Always drawn, never hover-only: this workspace is used on tablets in
          the field, where there is no hover to reveal them with. */}
      {controls && showPhoto && photos.length > 1 ? (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={() => step(-1)}
            className="absolute top-1/2 left-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm hover:bg-black/65 pointer-coarse:size-11"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={() => step(1)}
            className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm hover:bg-black/65 pointer-coarse:size-11"
          >
            <ChevronRight className="size-4" />
          </button>
        </>
      ) : null}

      {/* A label, not a control: it says how many there are, and the arrows or
          a swipe are what move between them. */}
      {showPhoto && photos.length > 1 ? (
        <span className="absolute top-2 right-2 rounded-full bg-black/55 px-2 py-1 text-[10px] leading-none font-semibold text-white backdrop-blur-sm">
          {index + 1} / {photos.length}
        </span>
      ) : null}

      {/* Street View's own escape hatch, and the sentence Florent's mock is
          right to insist on: the panorama is of the place, not of this device,
          and somebody reading a case has to be told that before they act. */}
      {controls && !showPhoto && hasStreet && mapsHref ? (
        <div className="absolute inset-x-0 bottom-0 bg-black/65 px-3 py-2 backdrop-blur-sm">
          <p className="text-[10.5px] leading-tight text-white/90">
            The image shows the place, not the vehicle.
          </p>
          <a
            href={mapsHref}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] leading-tight font-medium text-teal-200 hover:text-teal-100"
          >
            Open in Google Maps
            <ExternalLink className="size-3" />
          </a>
        </div>
      ) : null}
    </div>
  );
}
