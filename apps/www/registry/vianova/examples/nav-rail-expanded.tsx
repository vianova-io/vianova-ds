"use client";

import * as React from "react";
import {
  Bell,
  Database,
  FileChartColumn,
  Files,
  LogOut,
  Map,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Radar,
  Rss,
  Scale,
  Settings,
  UserRound,
} from "lucide-react";

import {
  NavRail,
  NavRailAccount,
  NavRailAccountRow,
  NavRailFooter,
  NavRailGroup,
  NavRailHeader,
  NavRailItem,
  NavRailSeparator,
  NavRailSwitcher,
  NavRailSwitcherItem,
} from "@/registry/vianova/patterns/nav-rail";
import { Button } from "@/registry/vianova/ui/button";
import {
  DropdownMenuGroup,
  DropdownMenuLabel,
} from "@/registry/vianova/ui/dropdown-menu";

const TOOLS = [
  { label: "Maps", icon: Map, color: "var(--tool-accent-7)" },
  { label: "Dashboards", icon: FileChartColumn, color: "var(--tool-accent-6)" },
  { label: "Data Hub", icon: Database, color: "var(--tool-accent-3)" },
  { label: "Regulations", icon: Scale, color: "var(--tool-accent-8)" },
  { label: "Control", icon: Radar, color: "var(--tool-accent-5)" },
  { label: "Feeds", icon: Rss, color: "var(--tool-accent-2)" },
  { label: "Alerts", icon: Bell, color: "var(--tool-accent-1)" },
  { label: "Reports", icon: Files, color: "var(--tool-accent-4)" },
];

// The whole sidebar, opening wide. An application lets `useNavRail` hold the
// width -- it remembers it, answers to Cmd+B and follows the viewport -- and
// puts `NavRailCollapse` in the footer. Plain state here, so the example
// always starts open and its shortcut does not reach the page around it.
export default function NavRailExpanded() {
  const [current, setCurrent] = React.useState("Maps");
  const [collapsed, setCollapsed] = React.useState(false);

  return (
    <div className="flex h-[640px] w-full overflow-hidden rounded-lg border">
      <NavRail collapsed={collapsed} aria-label="Solution, expanded">
        <NavRailHeader>
          <NavRailSwitcher
            name="Mobility"
            caption="City centre"
            initials="MO"
            color={1}
            label="Mobility. Switch solution"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel>Solutions</DropdownMenuLabel>
              <NavRailSwitcherItem
                name="Mobility"
                caption="City centre"
                initials="MO"
                color={1}
                checked
              />
              <NavRailSwitcherItem
                name="Parking"
                caption="Whole city"
                initials="PA"
                color={5}
              />
            </DropdownMenuGroup>
          </NavRailSwitcher>
        </NavRailHeader>
        <NavRailGroup>
          {TOOLS.map((tool) => (
            <NavRailItem
              key={tool.label}
              label={tool.label}
              icon={<tool.icon />}
              color={tool.color}
              active={current === tool.label}
              onClick={() => setCurrent(tool.label)}
            />
          ))}
        </NavRailGroup>
        <NavRailFooter>
          <NavRailItem label="Add tools" icon={<Plus />} />
          <NavRailItem label="Settings" icon={<Settings />} />
          <NavRailItem
            label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            icon={collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            onClick={() => setCollapsed((was) => !was)}
          />
        </NavRailFooter>
        <NavRailSeparator />
        <NavRailAccount
          name="Duty operator"
          email="operator@example.org"
          color={4}
          footer={
            <Button variant="outline" className="w-full">
              Sign out
              <LogOut data-icon="inline-end" />
            </Button>
          }
        >
          <NavRailAccountRow
            icon={<UserRound />}
            title="Personal settings"
            description="Manage your personal info"
          />
        </NavRailAccount>
      </NavRail>

      <div className="bg-background flex min-w-0 flex-1 items-center justify-center p-6">
        <p className="text-muted-foreground text-sm">{current}</p>
      </div>
    </div>
  );
}
