"use client";

import * as React from "react";

import {
  createDataGridColumns,
  DataGrid,
  type DataGridColumn,
} from "@/registry/vianova/product/data-grid";
import { Button } from "@/registry/vianova/ui/button";

type Row = { id: string; vehicle: string; operator: string; rule: string };

const ROWS: Row[] = [
  { id: "1", vehicle: "VOI-2831", operator: "Voi", rule: "Sidewalk parking" },
  { id: "2", vehicle: "BOLT-9920", operator: "Bolt", rule: "No-parking zone" },
  { id: "3", vehicle: "LIME-4471", operator: "Lime", rule: "Blocking access" },
];

const helper = createDataGridColumns<Row>();
const columns = helper.columns([
  helper.accessor("vehicle", { header: "Vehicle" }),
  helper.accessor("operator", { header: "Operator" }),
  helper.accessor("rule", { header: "Regulation broken" }),
]) as DataGridColumn<Row>[];

type Which = "loading" | "ready" | "filtered" | "none" | "error";

/**
 * The four states a grid fed from a fetch passes through, and the one it
 * starts in.
 *
 * `filtered` and `none` are the pair worth looking at side by side: the grid
 * is handed rows that are already filtered, so it cannot tell which it is and
 * has to be told. Before `status` existed the grid said "No rows match the
 * current filter" for the length of every request, naming a cause it could
 * not know.
 */
export default function DataGridStates() {
  const [which, setWhich] = React.useState<Which>("loading");

  const data =
    which === "ready" ? ROWS : ([] as Row[]);

  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {(["loading", "ready", "filtered", "none", "error"] as Which[]).map(
          (state) => (
            <Button
              key={state}
              variant={which === state ? "default" : "outline"}
              size="sm"
              onClick={() => setWhich(state)}
            >
              {state}
            </Button>
          ),
        )}
      </div>

      <DataGrid
        caption="Infringements"
        data={data}
        columns={columns}
        getRowId={(row) => row.id}
        height={260}
        subject="infringements"
        status={
          which === "loading" ? "loading" : which === "error" ? "error" : "ready"
        }
        filtered={which === "filtered"}
        onRetry={() => setWhich("ready")}
        onClearFilters={() => setWhich("ready")}
      />
    </div>
  );
}
