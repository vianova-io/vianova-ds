"use client";

import * as React from "react";
import type { DataDrivenPropertyValueSpecification, Map as MapLibreMap } from "maplibre-gl";

import {
  composeBadge,
  type CategoryStyle,
} from "@/registry/vianova/lib/category-style";
import { resolveCssColor } from "@/registry/vianova/lib/css-color";

/** The radius the dots were hardcoded to, and what icon-size was tuned against. */
const DEFAULT_RADIUS = 9;

/** The badge canvas, in device px. Added at pixelRatio 2, so 32 CSS px. */
const DEFAULT_BADGE_PX = 64;

/**
 * `icon-size` for a badge, as an expression on zoom.
 *
 * Two shapes, one job. A caller that gave a ramp is naming widths on screen,
 * so each stop is divided by the width the image draws at size 1. A caller
 * that did not gets the old derivation, which keeps the badge the size of the
 * dot it takes over from.
 */
function badgeSize({
  ramp,
  badgePx,
  radius,
  logoScale,
  logoZoom,
}: {
  ramp?: ReadonlyArray<readonly [zoom: number, px: number]>;
  badgePx: number;
  radius: number;
  logoScale: number;
  logoZoom: number;
}) {
  const stops = ramp?.length
    ? ramp.flatMap(([zoom, px]) => [zoom, px / (badgePx / 2)])
    : [
        logoZoom,
        (0.7 * radius * logoScale) / DEFAULT_RADIUS,
        logoZoom + 3,
        (1.3 * radius * logoScale) / DEFAULT_RADIUS,
      ];
  return [
    "interpolate",
    ["linear"],
    ["zoom"],
    ...stops,
  ] as unknown as DataDrivenPropertyValueSpecification<number>;
}

export type CategoryPoint = {
  /** [longitude, latitude] */
  position: [number, number];
  category: string;
  /**
   * Carried onto the map feature beside `category`, for a caller that reads a
   * click back with `queryRenderedFeatures`.
   *
   * Opt-in, and left out by every caller that only paints: everything here is
   * serialised into the GeoJSON source and re-encoded by MapLibre's tiler for
   * each of up to 20,000 points, so a column nobody will read -- a WKT
   * geometry above all -- costs real memory for nothing.
   */
  properties?: Record<string, string>;
};

/**
 * Draws points on a map by category: a colour dot zoomed out, and the
 * category's logo on its colour zoomed in.
 *
 * Two layers rather than one expression because a circle layer cannot draw an
 * image and a symbol layer cannot be told "dot below zoom 14" without a layer
 * of its own. They hand over at `logoZoom` by `maxzoom` and `minzoom`, so the
 * map never draws both and there is no per-frame work to do the switch.
 *
 * `logoZoom: 0` is the other arrangement: no dot layer at all, badges from
 * the first zoom to the last. It costs a symbol per point at city zoom, which
 * is why it is not the default -- but when the categories ARE the operators,
 * a map of anonymous colour dots that only becomes legible three zooms in
 * answers nothing at the zoom people actually sit at.
 *
 * Every value gets a badge image, logo or not -- a value with no logo is simply
 * its colour disc -- so a symbol never falls back to MapLibre's missing-image
 * blank.
 */
export function useCategoryPointLayer({
  map,
  enabled,
  points,
  styles,
  logoZoom,
  strokeColor,
  radius = DEFAULT_RADIUS,
  logoScale = 1,
  logoRamp,
  badgePx = DEFAULT_BADGE_PX,
  id = "category-points",
}: {
  map: MapLibreMap | null;
  enabled: boolean;
  points: CategoryPoint[];
  /** Keyed by category value. Keep this referentially stable between renders. */
  styles: Record<string, CategoryStyle>;
  /**
   * The zoom at which the badge takes over from the dot.
   *
   * Nought means there is no dot: the badge layer runs at every zoom and the
   * circle layer is never added. Use it where the mark itself is the
   * information -- whose vehicle this is -- rather than a position that only
   * needs a colour until the reader is close enough to care.
   */
  logoZoom: number;
  /**
   * The outline round each dot. Defaults to the theme's `--border`, read each
   * time the layer is built, so it follows a light/dark switch. Pass a colour
   * for a map that is drawn in a theme other than the one on screen.
   */
  strokeColor?: string;
  /**
   * The dot radius in px, at the zoom where the badge takes over.
   *
   * A number rather than an expression, unlike the ramp layer: the dots carry
   * a category and no measure, so there is nothing on this layer to graduate
   * by -- and icon-size has to be scaled to match, which cannot be done
   * against an expression that already interpolates on zoom (MapLibre refuses
   * to nest one zoom expression inside another).
   */
  radius?: number;
  /**
   * How much bigger the badge is than the dot it replaces. 1 keeps the
   * hand-over invisible, which is what the ramp below was tuned for.
   *
   * Its own knob rather than a larger `radius`, because the two are not the
   * same wish: a reader who wants the operator's mark legible at street zoom
   * does not also want fatter dots across the whole city view. Pushed far
   * enough the hand-over does become visible -- the badge appears a size up
   * from the dot it replaced -- so this is a nudge, not a free parameter.
   */
  logoScale?: number;
  /**
   * How wide the badge is drawn, in CSS px, at given zooms -- `[[12, 14], [18,
   * 64]]` and so on, in ascending zoom order, interpolated between and held
   * flat outside.
   *
   * Given, it replaces the derived ramp outright, and `radius` and `logoScale`
   * no longer reach the badge. That is the point: the derived ramp exists to
   * keep the badge the size of the dot it replaces, and a caller with no dot
   * to match is better off saying the size it wants in the units it can
   * measure on screen than reasoning backwards through a circle radius.
   */
  logoRamp?: ReadonlyArray<readonly [zoom: number, px: number]>;
  /**
   * The badge's own canvas, in device px. It is added at `pixelRatio: 2`, so
   * this is twice the width the badge draws at `icon-size: 1`.
   *
   * Raise it with the ramp above. MapLibre will happily scale a 64px badge up
   * to 60 CSS px and it looks exactly as soft as that sounds; the cost of
   * raising it is memory, one image per category and no more.
   */
  badgePx?: number;
  id?: string;
}) {
  const dotsId = `${id}-dots`;

  /* Read by build(), which runs again on style.load long after the effect
     closed over its props. */
  const radiusRef = React.useRef(radius);
  radiusRef.current = radius;
  const logoScaleRef = React.useRef(logoScale);
  logoScaleRef.current = logoScale;
  const rampRef = React.useRef(logoRamp);
  rampRef.current = logoRamp;

  React.useEffect(() => {
    if (!map || !enabled || points.length === 0) return;
    const entries = Object.entries(styles);
    if (entries.length === 0) return;

    const dots = `${id}-dots`;
    const logos = `${id}-logos`;
    const imageId = (value: string) => `${id}:${value}`;
    let cancelled = false;

    const remove = () => {
      // A map that is being torn down throws on any of these.
      try {
        for (const layer of [logos, dots]) if (map.getLayer(layer)) map.removeLayer(layer);
        if (map.getSource(id)) map.removeSource(id);
        for (const [value] of entries) if (map.hasImage(imageId(value))) map.removeImage(imageId(value));
      } catch {
        /* the map is gone */
      }
    };

    // Not `map.isStyleLoaded()`: that is false whenever ANY source is still
    // fetching tiles, which is nearly always right after a fly-to, and nothing
    // would call build again. All that matters here is that a style exists to
    // add layers to, and getStyle() throws until one does.
    const hasStyle = () => {
      try {
        return !!map.getStyle();
      } catch {
        return false;
      }
    };

    const build = async () => {
      if (!hasStyle()) return;
      // The dots' outline and the badges' ring are one colour, so a category
      // looks the same at either zoom. Read now, not once: a theme switch
      // rebuilds this, and the border is a different colour in the new theme.
      const stroke = strokeColor ?? resolveCssColor("--border") ?? "#ffffff";
      const badges = await Promise.all(
        entries.map(
          async ([value, style]) =>
            [value, await composeBadge(style, badgePx, stroke)] as const,
        ),
      );
      // Superseded while the logos were decoding: a newer build owns the map.
      if (cancelled || !hasStyle()) return;

      remove();
      for (const [value, image] of badges) map.addImage(imageId(value), image, { pixelRatio: 2 });

      map.addSource(id, {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: points.map((p) => ({
            type: "Feature" as const,
            /* `category` last, so a carried column of that name cannot
               silently take over the colouring. */
            properties: { ...p.properties, category: p.category },
            geometry: { type: "Point" as const, coordinates: p.position },
          })),
        },
      });

      const fallback = "#888888";
      /* No dot layer at all when the badge runs the whole range: an empty
         circle layer under a symbol layer is one more thing for MapLibre to
         walk per frame, and `maxzoom: 0` is not a way of saying "never". */
      if (logoZoom > 0)
        map.addLayer({
          id: dots,
          type: "circle",
          source: id,
          maxzoom: logoZoom,
          paint: {
            "circle-color": [
              "match",
              ["get", "category"],
              ...entries.flatMap(([value, style]) => [value, style.color]),
              fallback,
              // `match` takes an open-ended list of label/output pairs, which
              // MapLibre's tuple types cannot express with a spread.
            ] as unknown as DataDrivenPropertyValueSpecification<string>,
            // Grows towards the hand-over so the dot and the badge that replaces
            // it are close in size and the switch does not read as a jump.
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              8,
              radiusRef.current / 3,
              Math.max(9, logoZoom),
              radiusRef.current,
            ],
            "circle-stroke-color": stroke,
            "circle-stroke-width": 1.25,
          },
        });

      map.addLayer({
        id: logos,
        type: "symbol",
        source: id,
        ...(logoZoom > 0 ? { minzoom: logoZoom } : {}),
        layout: {
          "icon-image": [
            "match",
            ["get", "category"],
            ...entries.flatMap(([value]) => [value, imageId(value)]),
            imageId(entries[0]![0]),
          ] as unknown as DataDrivenPropertyValueSpecification<string>,
          // Either the sizes the caller named on screen, or -- with no ramp
          // -- the derivation that keeps the badge the size of the dot it
          // takes over from. `badgeSize` says which and why.
          "icon-size": badgeSize({
            ramp: rampRef.current,
            badgePx,
            radius: radiusRef.current,
            logoScale: logoScaleRef.current,
            logoZoom,
          }),
          /* Vehicles bunch up, and every one of them stays drawn. Letting
             the renderer drop what collides would thin a city view into
             something readable, but a reader cannot tell a mark that is not
             there from a vehicle that is not there -- and the only way to
             find out would be to zoom, on every part of the map, forever.
             Density is the answer here; the size ramp is what makes it
             legible. */
          "icon-allow-overlap": true,
        },
      });
    };

    void build();
    // setStyle discards every custom layer and image, so rebuild when it lands.
    const rebuild = () => void build();
    map.on("style.load", rebuild);

    return () => {
      cancelled = true;
      map.off("style.load", rebuild);
      remove();
    };
    // No radius or ramp here: this effect rebuilds the source, re-renders
    // every badge and re-adds the images, which is far too much for a slider.
    // It reaches build() through the refs and the live layer through the
    // effect below. `badgePx` IS here, because it is the canvas the badges
    // are drawn on and changing it means drawing them again.
  }, [
    map,
    enabled,
    points,
    styles,
    logoZoom,
    strokeColor,
    badgePx,
    id,
  ]);

  /**
   * A radius or badge-scale change repaints what is already on the map; it
   * does not re-render the badges.
   */
  React.useEffect(() => {
    if (!map) return;
    try {
      /* The dots may not exist at all -- `logoZoom: 0` never built them --
         so this is a skip, not a bail: the badge layer below still wants its
         new size. */
      if (map.getLayer(dotsId))
        map.setPaintProperty(dotsId, "circle-radius", [
          "interpolate",
          ["linear"],
          ["zoom"],
          8,
          radius / 3,
          Math.max(9, logoZoom),
          radius,
        ]);
      // The badge layer is layout, not paint, so it takes setLayoutProperty.
      // Left in step with the dots for the reason given at build time.
      if (!map.getLayer(`${id}-logos`)) return;
      map.setLayoutProperty(
        `${id}-logos`,
        "icon-size",
        badgeSize({ ramp: logoRamp, badgePx, radius, logoScale, logoZoom }),
      );
    } catch {
      /* the map is gone */
    }
  }, [map, dotsId, id, logoZoom, radius, logoScale, logoRamp, badgePx]);
}
