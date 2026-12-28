"use client";

/**
 * The Control workspace at the size of a window, with the application's rail.
 *
 * The workspace itself is the registry block,
 * `registry/vianova/blocks/control-workspace`. A block is the work and not the
 * application around it, so the rail is composed here -- the same way the
 * product's shell would -- and its switch is handed to the block's `navSlot`,
 * which puts it beside the screen's name on the map.
 */

import { ControlWorkspace } from "@/registry/vianova/blocks/control-workspace";
import { NavRailToggle, useNavRail } from "@/registry/vianova/patterns/nav-rail";

import { SolutionNav } from "../_nav/solution-nav";

export default function ControlV2Page() {
  /*
   * The rail's two axes. `hideKey` turns visibility on for this workspace
   * alone -- a map wants the width back, and that judgement should not follow
   * the reader into a screen that is all table.
   */
  const rail = useNavRail({
    collapseKey: "vianova.control-v2.rail",
    hideKey: "control-v2",
    hiddenStoreKey: "vianova.control-v2.rail-hidden",
  });

  return (
    <div className="bg-background flex h-dvh w-full overflow-hidden">
      {/*
       * From 768px only. A phone's navigation is a drawer over the screen,
       * which is the application shell's to draw and not this page's: an
       * open rail beside the workspace leaves it 134px of a 390px screen.
       * So below that the rail and its switch are simply absent, and the
       * workspace has the phone to itself.
       */}
      {rail.hidden ? null : (
        <div className="hidden md:contents">
          {/* `pt-3`, not the rail's own `py-2`, so its first row shares a centre
              line with the work's: 44px rows here, 36px controls on a 16px
              frame there, and 16 + 18 = 12 + 22. */}
          <SolutionNav rail={rail} current="Control" className="pt-3" />
        </div>
      )}
      <ControlWorkspace
        className="h-dvh min-w-0 flex-1 rounded-none border-0 md:h-dvh lg:h-dvh"
        navSlot={
          <NavRailToggle
            rail={rail}
            /* 44px where the workspace is touched, as everything else on
               its map is. */
            className="bg-card/95 size-9 shadow-lg backdrop-blur max-lg:size-11 max-md:hidden"
          />
        }
      />
    </div>
  );
}
