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
  /* Lying flat. Not `grass` (upright) and not `doorway` (leaning). */
  "Fallen over": ["pavement.jpg", "cyclelane.jpg"],
  /* Standing, but somewhere it has no business standing. */
  "Bad parking": ["doorway.jpg", "grass.jpg", "kerb.jpg"],
  /* Across a lane or a footway, in somebody's path. */
  "Obstruction of traffic": ["cyclelane.jpg", "pavement.jpg", "kerb.jpg"],
  /* `kerb` is the tactile crossing ramp itself. */
  "Blocking a ramp": ["kerb.jpg", "doorway.jpg"],
  /* `hedge` is the only one that shows a vehicle actually thrown about. */
  Vandalism: ["hedge.jpg"],
};

/**
 * The same idea for an infringement, keyed off the rule being broken rather
 * than a citizen's words, because an infringement has no citizen behind it.
 */
/**
 * A vehicle row claims nothing about why it is there, only what state it is
 * in -- so the one thing the picture must not contradict is the chip beside
 * it. A card reading "Parked" over a scooter lying flat argues with itself.
 */
const PHOTO_BY_STATE: Record<string, string[]> = {
  Parked: ["grass.jpg", "doorway.jpg"],
  Maintenance: ["hedge.jpg", "pavement.jpg"],
};

const PHOTO_BY_RULE: Record<string, string[]> = {
  "No parking": ["doorway.jpg", "kerb.jpg", "grass.jpg"],
  "No go": ["grass.jpg", "hedge.jpg"],
  "Low speed": ["cyclelane.jpg", "pavement.jpg"],
  Parking: ["pavement.jpg", "grass.jpg"],
};

/** Everything in the pool, for padding a set out to a believable count. */
const ALL_PHOTOS = [
  "pavement.jpg",
  "doorway.jpg",
  "kerb.jpg",
  "cyclelane.jpg",
  "grass.jpg",
  "hedge.jpg",
];

const href = (file: string) => `/mockups/photos/${file}`;

/** A stable number from a string, so a row keeps the same pictures. */
const seedOf = (text: string): number =>
  [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * The photographs attached to a row.
 *
 * Every device gets one. The earlier draft gave photographs only to a
 * citizen's report, on the grounds that an officer standing in front of the
 * vehicle has no upload to make -- true of the data, but it left most cards
 * showing a drawn stand-in, and a drawn stand-in beside a real photograph
 * reads as a missing asset rather than as a deliberate difference. So the
 * cards carry photographs throughout and the drawing is gone from them.
 *
 * A regulation is the one exception: it is an area, not a device standing
 * somewhere, so there is nothing to photograph and it keeps the plain card.
 *
 * The picture still has to agree with the words beside it, so the set is keyed
 * off whatever the row says about itself -- a report's `Reason`, an
 * infringement's rule -- and only falls back to the pool for a vehicle row,
 * which claims nothing about its own state beyond where it is parked.
 */
export function photosOf(row: Record<string, string>): string[] {
  const ref = row["Case #"] ?? row.Ref ?? row.Vehicle;
  if (!ref) return [];

  const rule = row._regType ?? (row.Regulation ?? "").split(" \u2014 ")[0] ?? "";
  const first =
    PHOTO_BY_REASON[row.Reason ?? ""] ??
    PHOTO_BY_RULE[rule] ??
    PHOTO_BY_STATE[row.State ?? ""];

  /*
   * A stable count per row, so the "1 / 3" counter does not change under the
   * reader between renders. Seeded off the row's own reference rather than
   * Math.random for the same reason the Street View scenery is seeded off its
   * coordinates.
   */
  const seed = seedOf(ref);
  const count = 1 + (seed % 3);
  /*
   * Rotated, not taken from the front: two rows with the same reason sat side
   * by side in the tray showing the same photograph, which reads as a bug
   * rather than as a coincidence.
   */
  const turn = first ? seed % first.length : 0;
  const set = first ? [...first.slice(turn), ...first.slice(0, turn)] : [];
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
  photoAlt,
  height,
  rounded = "top",
  controls = true,
  mapsHref,
  className,
  source: controlledSource,
  onSourceChange,
  children,
}: {
  photos: string[];
  /** The Street View box to show instead, or null where there is none. */
  street: React.ReactNode;
  label?: string;
  /**
   * What the photograph is, when "reported at" would be a lie -- an
   * infringement and a vehicle row both have a picture and neither has a
   * citizen behind it.
   */
  photoAlt?: string;
  /** A fixed height, or "fill" to take the whole of a sized parent. */
  height: number | "fill";
  rounded?: "top" | "all";
  /** False on a card, where there is no room for a toggle or arrows. */
  controls?: boolean;
  mapsHref?: string;
  className?: string;
  /**
   * Which source is showing, when the caller needs to know.
   *
   * The panel has to: in Street View, Google's attribution and the "shows the
   * place, not the vehicle" line take the foot of the frame, which is exactly
   * where the floating headline sits in photo mode. One of them has to move, so
   * the panel moves the headline below the image -- and it can only do that if
   * it is told which source is up. A card passes neither and the frame keeps
   * the state itself.
   */
  source?: Source;
  onSourceChange?: (source: Source) => void;
  /** The scrim and whatever floats on it. */
  children?: React.ReactNode;
}) {
  const hasPhotos = photos.length > 0;
  const hasStreet = Boolean(street);
  const [ownSource, setOwnSource] = React.useState<Source>(
    hasPhotos ? "photo" : "street",
  );
  const source = controlledSource ?? ownSource;
  const setSource = (next: Source) => {
    setOwnSource(next);
    onSourceChange?.(next);
  };
  const [index, setIndex] = React.useState(0);

  /* A different case took the frame over: start again at its first photo. */
  const key = photos.join("|");
  React.useEffect(() => {
    setOwnSource(hasPhotos ? "photo" : "street");
    onSourceChange?.(hasPhotos ? "photo" : "street");
    setIndex(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, hasPhotos]);

  const showPhoto = source === "photo" && hasPhotos;
  const current = photos[Math.min(index, photos.length - 1)];
  const step = (by: number) =>
    setIndex((i) => (i + by + photos.length) % photos.length);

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
          alt={
            photoAlt ??
            (label ? `Photo reported at ${label}` : "Photo from the report")
          }
          className="size-full object-cover"
        />
      ) : (
        <div className="size-full [&>*]:size-full [&>*]:rounded-none [&>*]:border-0">
          {street}
        </div>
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
