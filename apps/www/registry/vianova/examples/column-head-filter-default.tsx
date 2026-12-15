"use client";

import * as React from "react";

import { ColumnHeadFilter } from "@/registry/vianova/product/column-head-filter";
import type { SortDirection } from "@/registry/vianova/patterns/table-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/registry/vianova/ui/table";

const ROWS = [
  { vehicle: "VOI-2831", operator: "Voi", rule: "Sidewalk parking", since: "2 h" },
  { vehicle: "BOLT-9920", operator: "Bolt", rule: "No-parking zone", since: "4 h" },
  { vehicle: "LIME-4471", operator: "Lime", rule: "Blocking access", since: "6 h" },
  { vehicle: "DOTT-1182", operator: "Dott", rule: "Sidewalk parking", since: "9 h" },
  { vehicle: "VOI-7733", operator: "Voi", rule: "Fallen vehicle", since: "1 d" },
];

const distinct = (key: "operator" | "rule") => [
  ...new Set(ROWS.map((r) => r[key])),
].sort();

export default function ColumnHeadFilterDefault() {
  /* Seeded with every value: the filter's `value` is exactly what it shows,
     so an empty list here would open on an empty table. */
  const [operators, setOperators] = React.useState<string[]>(() => distinct("operator"));
  const [rules, setRules] = React.useState<string[]>(() => distinct("rule"));
  const [sort, setSort] = React.useState<SortDirection | undefined>(undefined);

  const rows = ROWS.filter(
    (r) => operators.includes(r.operator) && rules.includes(r.rule),
  );

  const counted = (key: "operator" | "rule") =>
    distinct(key).map((value) => ({
      value,
      label: value,
      count: ROWS.filter((r) => r[key] === value).length,
    }));

  return (
    <div className="w-full max-w-2xl">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Vehicle</TableHead>
            <ColumnHeadFilter
              label="Operator"
              options={counted("operator")}
              value={operators}
              onValueChange={setOperators}
            />
            <ColumnHeadFilter
              label="Regulation broken"
              options={counted("rule")}
              value={rules}
              onValueChange={setRules}
            />
            {/* A column with no values worth choosing from passes no options,
                and the menu is the sort alone. */}
            <ColumnHeadFilter label="Open since" direction={sort} onSort={setSort} />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.vehicle}>
              <TableCell className="font-mono text-xs">{row.vehicle}</TableCell>
              <TableCell>{row.operator}</TableCell>
              <TableCell>{row.rule}</TableCell>
              <TableCell className="tabular-nums">{row.since}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
