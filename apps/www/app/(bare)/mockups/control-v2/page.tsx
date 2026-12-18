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

import {
  BookOpen,
  Database,
  FileText,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  type LucideIcon,
  Map as MapIcon,
  Plus,
  Radar,
  ScrollText,
  Settings,
  Shield,
  UserRound,
} from "lucide-react";
import { useTheme } from "next-themes";
import type { AvatarColor } from "@/registry/vianova/ui/avatar";
import { Button } from "@/registry/vianova/ui/button";
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/registry/vianova/ui/dropdown-menu";
import {
  NavRail,
  NavRailAccount,
  NavRailAccountRow,
  NavRailCollapse,
  NavRailFooter,
  NavRailGroup,
  NavRailHeader,
  NavRailItem,
  NavRailSeparator,
  type NavRailState,
  NavRailSwitcher,
  NavRailSwitcherItem,
  NavRailToggle,
  type ThemeMode,
  useNavRail,
} from "@/registry/vianova/patterns/nav-rail";
import { ControlWorkspace } from "@/registry/vianova/blocks/control-workspace";

/*
 * The tools, in the product's own order.
 *
 * Two groups, because the rail has two: the six a city opens every day, then
 * the three it sets up once. The gap between them is the only grouping an
 * icon rail can carry, so it is spent on the distinction that matters.
 */
type Tool = { label: string; icon: LucideIcon };

/** The six a city opens every day. */
const TOOLS: Tool[] = [
  { label: "Maps", icon: MapIcon },
  { label: "Dashboards", icon: LayoutDashboard },
  { label: "Reports", icon: FileText },
  { label: "Data", icon: Database },
  { label: "Control", icon: Radar },
  { label: "Regulations", icon: ScrollText },
];

/**
 * The other solutions this city runs, and the other cities this account can
 * see. Both are made up for the mockup; the point is the shape of the menu,
 * not the list. Two solutions over the same territory are ordinary, so each
 * carries the territory underneath it -- the name alone does not separate
 * "Mobility" from "Parking" for someone who has not opened either.
 */
const SOLUTIONS = [
  { name: "Mobility", caption: "Câmara de Lisboa", initials: "MO", color: 1 },
  { name: "Parking", caption: "Lisboa centro", initials: "PA", color: 5 },
  {
    name: "Air quality",
    caption: "Câmara de Lisboa",
    initials: "AQ",
    color: 8,
  },
] satisfies {
  name: string;
  caption: string;
  initials: string;
  color: AvatarColor;
}[];

/*
 * Each city keeps one colour wherever it appears. It is the only thing in the
 * menu that is the same shape at a glance as it is at a read: a list of city
 * names is one word apart until you give them colours.
 */
const ORGS = [
  { name: "Câmara de Lisboa", initials: "CL", color: 2 },
  { name: "Gemeente Almere", initials: "GA", color: 3 },
  { name: "Rennes Métropole", initials: "RM", color: 7 },
] satisfies { name: string; initials: string; color: AvatarColor }[];

/**
 * The foot of the rail, which is not a fourth tool.
 *
 * Feeds and Zones used to sit here and have gone back where they belong --
 * both are things you do inside Data and Maps, and putting them at the foot
 * made the rail promise two destinations that were really tabs somewhere
 * else. What is left is the way to get more tools and the way to configure
 * the ones you have, which is what the solution shell already does.
 */
const SETUP: Tool[] = [
  { label: "Add tools", icon: Plus },
  { label: "Settings", icon: Settings },
];

/**
 * The tools, pinned to the left edge, drawn by the design system.
 *
 * This used to be a hand-rolled 48px strip. It is now `NavRail`, which is the
 * same rail VIP Solutions ships: two widths the reader chooses between with
 * ⌘B, a visibility the workspace owns, labels that become tooltips when there
 * is no room for them, and the account at the foot with the theme inside it.
 * Nothing about Control's navigation was special enough to justify a second
 * implementation of it, and the two had already drifted -- the strip had no
 * expanded state, no account, and a 36px target on a screen used from a
 * tablet in a van.
 *
 * The identity at the top is the city, not the tool: the rail is the
 * application and the screen is what is inside it, so the screen's own name
 * belongs in the row above the map, beside the control that puts this away.
 */
function ControlRail({ rail, here }: { rail: NavRailState; here: string }) {
  const { theme, setTheme } = useTheme();
  return (
    /*
     * `pt-3`, not the rail's own `py-2`, so its first row and the work's
     * first row share a centre line.
     *
     * The two rows are different heights -- the rail's is 44, the touch
     * target every entry gets, and the chrome on the map is a 36px control
     * on the 16px frame. Centres at 16 + 18 = 34, so the rail needs
     * 34 - 22 = 12 above it. The rail cannot work this out: it does not know
     * what the workspace beside it is doing, and the screen that composes
     * both does. If a second workspace needs the same sum, it belongs in the
     * DS instead of being written twice.
     */
    <NavRail rail={rail} className="pt-3" aria-label="Tools">
      <NavRailHeader className="px-1.5">
        <NavRailSwitcher
          name="Câmara de Lisboa"
          caption="Mobility"
          initials="CL"
          color={2}
          label="Câmara de Lisboa, Mobility. Switch solution or city"
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel>Solutions in Câmara de Lisboa</DropdownMenuLabel>
            {SOLUTIONS.map((solution) => (
              <NavRailSwitcherItem
                key={solution.name}
                name={solution.name}
                caption={solution.caption}
                initials={solution.initials}
                color={solution.color}
                checked={solution.name === "Mobility"}
              />
            ))}
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuGroup>
            <DropdownMenuLabel>Cities</DropdownMenuLabel>
            {ORGS.map((org) => (
              <NavRailSwitcherItem
                key={org.name}
                name={org.name}
                initials={org.initials}
                color={org.color}
                checked={org.name === "Câmara de Lisboa"}
              />
            ))}
            <DropdownMenuItem>
              <LayoutGrid /> All cities
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </NavRailSwitcher>
      </NavRailHeader>

      <NavRailGroup>
        {TOOLS.map(({ label, icon: Icon }) => (
          <NavRailItem
            key={label}
            icon={<Icon />}
            label={label}
            active={label === here}
          />
        ))}
      </NavRailGroup>

      {/* The three a city sets up once, then the rail's own width control --
        chrome last, so it never reads as another place you can go. */}
      <NavRailFooter>
        {SETUP.map(({ label, icon: Icon }) => (
          <NavRailItem key={label} icon={<Icon />} label={label} />
        ))}
        <NavRailCollapse rail={rail} />
      </NavRailFooter>

      <NavRailSeparator />
      <div className="flex w-full shrink-0 justify-center px-1.5">
        <NavRailAccount
          name="Duty operator"
          email="operator@example.org"
          initials="DO"
          avatarUrl={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/avatar.png`}
          color={4}
          version="1.0.0"
          /* next-themes has not read the browser yet during prerender, so the
             mode is briefly undefined and no segment is pressed. The popover
             only mounts its contents when opened, which is long after. */
          mode={theme as ThemeMode | undefined}
          onModeChange={(next) => setTheme(next)}
          footer={
            <Button variant="outline" className="w-full">
              Sign out <LogOut />
            </Button>
          }
        >
          {/* Everything a screen with no header bar has nowhere else to put.
            The theme sits between them, drawn by the component itself. */}
          <NavRailAccountRow
            icon={<UserRound />}
            title="Personal settings"
            description="Manage your personal info"
          />
          <NavRailAccountRow
            icon={<Shield />}
            title="Security settings"
            description="Manage your security preferences"
          />
          <NavRailAccountRow
            icon={<BookOpen />}
            title="Documentation"
            description="API reference and service status"
          />
        </NavRailAccount>
      </div>
    </NavRail>
  );
}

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
          <ControlRail rail={rail} here="Control" />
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
