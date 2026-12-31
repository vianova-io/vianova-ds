"use client";

import * as React from "react";
import {
  Bell,
  BookOpen,
  Database,
  FileChartColumn,
  Files,
  Gauge,
  LayoutGrid,
  LogOut,
  Map,
  PanelLeftClose,
  Plus,
  Radar,
  Rss,
  Scale,
  Settings,
  Shield,
  User,
} from "lucide-react";
import { useTheme } from "next-themes";

import { asset } from "@/lib/asset";
import { cn } from "@/registry/vianova/lib/utils";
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
  NavRailSwitcher,
  NavRailSwitcherItem,
  type NavRailState,
  type ThemeMode,
} from "@/registry/vianova/patterns/nav-rail";
import { Button } from "@/registry/vianova/ui/button";
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/registry/vianova/ui/dropdown-menu";
import { SheetClose } from "@/registry/vianova/ui/sheet";

/**
 * The side nav the full-screen mockups share: the items, order and icons of
 * VIP Solutions, copied from the live app on 2026-12-28. How it looks is
 * NavRail's; this is only the list.
 *
 * Control is the one addition.
 *
 * Links go to this site's own demo of each tool. Traffic Counts has none.
 */
type Tool = {
  label: string;
  icon: React.ComponentType;
  to?: string;
  /** While active. Only for the tools a mockup can be in. */
  color?: string;
};

const TOOLS: Tool[] = [
  {
    label: "Maps",
    icon: Map,
    to: "/workspace/map-workspace/",
    color: "var(--tool-accent-7)",
  },
  {
    label: "Dashboards",
    icon: FileChartColumn,
    to: "/workspace/dashboard-workspace/",
  },
  { label: "Data Hub", icon: Database, to: "/workspace/datahub-workspace/" },
  {
    label: "Regulations",
    icon: Scale,
    to: "/workspace/regulations-workspace/",
    color: "var(--tool-accent-8)",
  },
  // Not in the live app yet: its place, icon and colour are ours to change.
  {
    label: "Control",
    icon: Radar,
    to: "/workspace/control-workspace/",
    color: "var(--tool-accent-5)",
  },
  { label: "Feeds", icon: Rss, to: "/workspace/feeds-workspace/" },
  { label: "Alerts", icon: Bell, to: "/workspace/alerts-workspace/" },
  { label: "Traffic Counts", icon: Gauge },
  { label: "Reports", icon: Files, to: "/workspace/reports-workspace/" },
];

const SOLUTIONS = [
  { name: "Mobiliteit Almere", caption: "Almere", color: 1 },
  { name: "Poort Monitoring", caption: "Almere Poort", color: 4 },
  { name: "Oosterwold Pilot", caption: "Oosterwold", color: 3 },
  { name: "Traffic Counts", caption: "Whole organization", color: 2 },
] as const;

const ORGANIZATIONS = [
  { name: "Gemeente Almere", color: 1 },
  { name: "Provincie Utrecht", color: 5 },
  { name: "Rennes Métropole", color: 4 },
] as const;

/**
 * Give it the state from `useNavRail` where it stands beside the work, and
 * nothing where it is the content of a drawer.
 */
export function SolutionNav({
  current,
  rail,
  mapsHref,
  className,
}: {
  current: string;
  rail?: NavRailState;
  /** Where Maps goes, for a mockup with a maps list of its own. */
  mapsHref?: string;
  className?: string;
}) {
  const { theme, setTheme } = useTheme();

  return (
    <NavRail
      rail={rail}
      collapsed={rail ? rail.collapsed : false}
      aria-label="Solution"
      className={cn(!rail && "w-full border-r-0", className)}
    >
      <NavRailHeader>
        <NavRailSwitcher
          name="Mobiliteit Almere"
          caption="Almere"
          color={1}
          label="Mobiliteit Almere. Switch solution or organization"
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel>Solutions in Gemeente Almere</DropdownMenuLabel>
            {SOLUTIONS.map((one, i) => (
              <NavRailSwitcherItem key={one.name} {...one} checked={i === 0} />
            ))}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>Organizations</DropdownMenuLabel>
            {ORGANIZATIONS.map((one, i) => (
              <NavRailSwitcherItem key={one.name} {...one} checked={i === 0} />
            ))}
            <DropdownMenuItem>
              <LayoutGrid />
              All organizations
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </NavRailSwitcher>
      </NavRailHeader>

      <NavRailGroup>
        {TOOLS.map(({ label, icon: Icon, to, color }) => (
          <NavRailItem
            key={label}
            label={label}
            icon={<Icon />}
            color={color}
            active={label === current}
            render={
              to ? (
                <a href={label === "Maps" && mapsHref ? mapsHref : asset(to)} />
              ) : undefined
            }
          />
        ))}
      </NavRailGroup>

      <NavRailFooter>
        <NavRailItem label="Add tools" icon={<Plus />} />
        <NavRailItem label="Settings" icon={<Settings />} />
        {rail ? (
          <NavRailCollapse rail={rail} />
        ) : (
          // In a drawer, collapsing the nav is closing it.
          <SheetClose
            render={
              <NavRailItem
                label="Collapse sidebar"
                icon={<PanelLeftClose />}
                hint="⌘B"
              />
            }
          />
        )}
      </NavRailFooter>
      <NavRailSeparator />
      {/* A made-up person: this repository is public. */}
      <NavRailAccount
        name="Duty operator"
        email="operator@example.org"
        avatarUrl={asset("/avatar.png")}
        color={4}
        mode={theme as ThemeMode | undefined}
        onModeChange={setTheme}
        footer={
          <Button variant="outline" className="w-full">
            Sign out
            <LogOut data-icon="inline-end" />
          </Button>
        }
      >
        <NavRailAccountRow
          icon={<User />}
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
    </NavRail>
  );
}
