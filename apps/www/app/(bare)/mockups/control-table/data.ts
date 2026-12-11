/**
 * The rows the control-table mockup is built on, and the slices its cards
 * count.
 *
 * Rebuilt on 7 Dec 2026 against the real Control workspace on staging, read
 * through the browser: the columns, the status and regulation vocabularies and
 * the operator list are the product's own, not invented. What is invented is
 * the rows themselves -- the API was past its 24-hour request limit, so only
 * two live reports were visible, and these stand in for the rest in the shape
 * the real ones have.
 *
 * Every number on a card is derived from these rows, so clicking a card and
 * reading the table that comes back is a fair test. That is why Vehicles holds
 * twelve rows and not the hundreds a real city has: a card that says 3 and a
 * table that shows none is worse than no mockup. The scale problem is written
 * into E's note instead of faked here.
 *
 * Three things the real page does that this now copies:
 *
 * 1. A time cell is a timestamp AND an age in one column -- "Dec 7, 09:36 · 5
 *    h" -- rather than a date column and an age column side by side.
 * 2. A vehicle id is a full UUID. It is 36 characters and it eats a column;
 *    showing a short hash here would have hidden a real layout problem.
 * 3. Status has five values, with Resolved and Rejected kept apart, and the
 *    outcome of a closed case lives in its own column.
 *
 * Hidden keys start with `_`. They never appear as a column: `_at` sorts,
 * `_age` is the bare age the panel's row list shows, and `_open` / `_last` /
 * `_battery` / `_reported` / `_regType` are the buckets a filter offers for a
 * column whose cells hold something finer. The cell shows the fine value, the
 * filter offers the bucket.
 *
 * "Now" is 7 Dec 2026, 15:00, which is when the real page was read.
 *
 * TEMPORARY. Deleted with app/(bare)/mockups/control-table/.
 */

export type Dataset = "reports" | "infringements" | "vehicles" | "regulations";

export type Row = Record<string, string>;

/** One card: a named slice of a dataset, and how it stood a period ago. */
export type Slice = {
  id: string;
  label: string;
  /** What the card's filter button writes. `null` means every row. */
  filter: { column: string; values: string[] } | null;
  /** The same slice one week earlier. */
  previous: number;
  /** Six weeks, oldest first, for the panel's comparison. */
  history: number[];
  /** Up is bad for most of these, so sentiment is stated, never inferred. */
  intent: "negative" | "neutral" | "positive";
  /** One line in the panel saying what the slice is. */
  hint: string;
};

export type DatasetSpec = {
  id: Dataset;
  label: string;
  /** The singular, for a merged list's Type column. */
  singular: string;
  count: number;
  columns: string[];
  /** The columns a filter hangs off. */
  filters: string[];
  /** Columns whose filter reads a different key than the cell shows. */
  keys?: Record<string, string>;
  rows: Row[];
  slices: Slice[];
};

/** The nine the product's Operator filter lists, in its order. */
export const OPERATORS = [
  "Billy Bird",
  "BoltEU",
  "Dott",
  "Felyx",
  "Lime",
  "Neuron",
  "Pony",
  "Poppy",
  "Voi",
] as const;

/** The four the product's Regulation type filter lists. */
export const REGULATION_TYPES = ["Parking", "No parking", "No go", "Low speed"] as const;

/** The five the product's Status filter lists. "Open" is the first three. */
export const STATUSES = [
  "Pending review",
  "New",
  "Seen",
  "Resolved",
  "Rejected",
] as const;

const OPEN_STATUSES = ["Pending review", "New", "Seen"];
const CLOSED_STATUSES = ["Resolved", "Rejected"];

/** The three the shipped page gives a table. Regulations is built below. */
const BASE_DATASETS: DatasetSpec[] = [
  {
    id: "reports",
    label: "Reported devices",
    singular: "Report",
    count: 12,
    columns: [
      "Case #",
      "Status",
      "Reason",
      "Operator",
      "Vehicle",
      "Origin",
      "Open since",
      "Closed on",
      "Outcome",
    ],
    filters: ["Status", "Reason", "Operator", "Origin", "Open since", "Outcome"],
    keys: { "Open since": "_open" },
    slices: [
      {
        id: "overdue",
        label: "Open over 24 h",
        filter: { column: "Open since", values: ["Over 24 h"] },
        previous: 7,
        history: [6, 5, 7, 8, 7, 4],
        intent: "negative",
        hint: "Not closed a day after the operator was told.",
      },
      {
        id: "open",
        label: "To handle",
        filter: { column: "Status", values: OPEN_STATUSES },
        previous: 11,
        history: [12, 10, 11, 13, 11, 9],
        intent: "neutral",
        hint: "Pending review, New and Seen — the product calls these Open.",
      },
      {
        id: "closed",
        label: "Closed",
        filter: { column: "Status", values: CLOSED_STATUSES },
        previous: 5,
        history: [4, 6, 5, 4, 5, 3],
        intent: "neutral",
        hint: "Resolved or rejected. The Outcome column says which.",
      },
      {
        id: "all",
        label: "All",
        filter: null,
        previous: 16,
        history: [16, 16, 16, 17, 16, 12],
        intent: "neutral",
        hint: "Every reported device in this scope.",
      },
    ],
    rows: [
      { "Case #": "QA-201", Status: "Pending review", Reason: "Vandalism", Operator: "Poppy", Vehicle: "f43d1076-05be-d26e-0a0c-012a7c7f58c1", Origin: "Officer", "Open since": "Dec 4, 12:40 · 3 d", "Closed on": "—", Outcome: "—", _open: "Over 24 h", _age: "3 d", _at: "2026-12-04T12:40" },
      { "Case #": "QA-207", Status: "Pending review", Reason: "Obstruction of traffic", Operator: "Voi", Vehicle: "f10be8d2-da22-1d02-ad67-568ac16ec893", Origin: "Officer", "Open since": "Dec 5, 08:36 · 2 d 6 h", "Closed on": "—", Outcome: "—", _open: "Over 24 h", _age: "2 d 6 h", _at: "2026-12-05T08:36" },
      { "Case #": "QA-212", Status: "Seen", Reason: "Bad parking", Operator: "Felyx", Vehicle: "d8c71b35-9e42-4a07-83bd-6f1e0c94a5e7", Origin: "Officer", "Open since": "Dec 6, 01:12 · 1 d 14 h", "Closed on": "—", Outcome: "—", _open: "Over 24 h", _age: "1 d 14 h", _at: "2026-12-06T01:12" },
      { "Case #": "QA-214", Status: "Pending review", Reason: "Bad parking", Operator: "—", Vehicle: "unknown", Origin: "Citizen", "Open since": "Dec 6, 11:55 · 1 d 3 h", "Closed on": "—", Outcome: "—", _open: "Over 24 h", _age: "1 d 3 h", _at: "2026-12-06T11:55" },
      { "Case #": "QA-210", Status: "New", Reason: "Obstruction of traffic", Operator: "Poppy", Vehicle: "a5e61f23-0efb-87d5-f404-b9a66fe417e0", Origin: "Officer", "Open since": "Dec 6, 19:02 · 20 h", "Closed on": "—", Outcome: "—", _open: "Under 24 h", _age: "20 h", _at: "2026-12-06T19:02" },
      { "Case #": "QA-216", Status: "New", Reason: "Fallen over", Operator: "Lime", Vehicle: "c0212373-aa35-cace-779e-1e3f46f9d25e", Origin: "Citizen", "Open since": "Dec 7, 06:10 · 9 h", "Closed on": "—", Outcome: "—", _open: "Under 24 h", _age: "9 h", _at: "2026-12-07T06:10" },
      { "Case #": "QA-218", Status: "Seen", Reason: "Vandalism", Operator: "Billy Bird", Vehicle: "2e9f4a81-6c05-4d3a-b7e1-90fc1b5d7a22", Origin: "Automatic", "Open since": "Dec 7, 09:30 · 6 h", "Closed on": "—", Outcome: "—", _open: "Under 24 h", _age: "6 h", _at: "2026-12-07T09:30" },
      { "Case #": "QA-219", Status: "New", Reason: "Blocking a ramp", Operator: "Dott", Vehicle: "7b41c9e0-3a18-4f6b-9c20-5d8e2a71bb34", Origin: "Citizen", "Open since": "Dec 7, 11:20 · 4 h", "Closed on": "—", Outcome: "—", _open: "Under 24 h", _age: "4 h", _at: "2026-12-07T11:20" },
      { "Case #": "QA-221", Status: "New", Reason: "Bad parking", Operator: "—", Vehicle: "unknown", Origin: "Citizen", "Open since": "Dec 7, 14:20 · 40 min", "Closed on": "—", Outcome: "—", _open: "Under 24 h", _age: "40 min", _at: "2026-12-07T14:20" },
      { "Case #": "QA-196", Status: "Resolved", Reason: "Bad parking", Operator: "BoltEU", Vehicle: "61d4a7f9-8b20-4c35-91ea-3f06d85c7b19", Origin: "Officer", "Open since": "—", "Closed on": "Dec 3, 16:05", Outcome: "Moved by operator", _open: "Closed", _age: "—", _at: "2026-12-03T16:05" },
      { "Case #": "QA-199", Status: "Resolved", Reason: "Fallen over", Operator: "Pony", Vehicle: "93a0e5c7-1d6b-4f82-a4c9-7e35b018df60", Origin: "Citizen", "Open since": "—", "Closed on": "Dec 4, 09:48", Outcome: "Fixed on site", _open: "Closed", _age: "—", _at: "2026-12-04T09:48" },
      { "Case #": "QA-203", Status: "Rejected", Reason: "Obstruction of traffic", Operator: "Neuron", Vehicle: "5fb82d14-7a93-4e61-8c05-2b7d93ea14c8", Origin: "Citizen", "Open since": "—", "Closed on": "Dec 4, 18:22", Outcome: "No breach found", _open: "Closed", _age: "—", _at: "2026-12-04T18:22" },
    ],
  },
  {
    id: "infringements",
    label: "Infringements",
    singular: "Infringement",
    count: 8,
    columns: [
      "Vehicle",
      "Operator",
      "Vehicle type",
      "Regulation",
      "Last event",
      "State",
      "Reported",
    ],
    filters: ["Operator", "Vehicle type", "Regulation", "Last event", "State", "Reported"],
    keys: { Regulation: "_regType", "Last event": "_last", Reported: "_reported" },
    slices: [
      {
        id: "overdue",
        label: "Running over 24 h",
        filter: { column: "Last event", values: ["Over 24 h"] },
        previous: 5,
        history: [4, 6, 5, 6, 5, 3],
        intent: "negative",
        hint: "Breaking the same rule for more than a day.",
      },
      {
        id: "nogo",
        label: "In a no-go zone",
        filter: { column: "Regulation", values: ["No go"] },
        previous: 2,
        history: [2, 1, 3, 2, 2, 3],
        intent: "negative",
        hint: "A vehicle standing where none may go.",
      },
      {
        id: "today",
        label: "Started today",
        filter: { column: "Last event", values: ["Under 24 h"] },
        previous: 6,
        history: [7, 6, 8, 6, 6, 5],
        intent: "neutral",
        hint: "Began within the last day and is still running.",
      },
      {
        id: "all",
        label: "All",
        filter: null,
        previous: 11,
        history: [11, 12, 13, 12, 11, 8],
        intent: "neutral",
        hint: "Every infringement in force right now.",
      },
    ],
    rows: [
      { Vehicle: "c0212373-aa35-cace-779e-1e3f46f9d25e", Operator: "Lime", "Vehicle type": "Scooter", Regulation: "No parking — Rue du Midi", "Last event": "Dec 5, 08:45 · 2 d 6 h", State: "Parked", Reported: "QA-216", _regType: "No parking", _last: "Over 24 h", _reported: "Yes", _age: "2 d 6 h", _at: "2026-12-05T08:45" },
      { Vehicle: "e27b6049-5c83-4a1f-90d7-14be8f3c0a95", Operator: "Voi", "Vehicle type": "Scooter", Regulation: "No go — Parc du Cinquantenaire", "Last event": "Dec 5, 12:30 · 2 d 2 h", State: "Parked", Reported: "—", _regType: "No go", _last: "Over 24 h", _reported: "No", _age: "2 d 2 h", _at: "2026-12-05T12:30" },
      { Vehicle: "f10be8d2-da22-1d02-ad67-568ac16ec893", Operator: "Voi", "Vehicle type": "Scooter", Regulation: "No go — Bois de la Cambre", "Last event": "Dec 6, 05:40 · 1 d 9 h", State: "Parked", Reported: "QA-207", _regType: "No go", _last: "Over 24 h", _reported: "Yes", _age: "1 d 9 h", _at: "2026-12-06T05:40" },
      { Vehicle: "5fb82d14-7a93-4e61-8c05-2b7d93ea14c8", Operator: "Neuron", "Vehicle type": "Scooter", Regulation: "No go — Grand-Place", "Last event": "Dec 7, 09:55 · 5 h", State: "Parked", Reported: "—", _regType: "No go", _last: "Under 24 h", _reported: "No", _age: "5 h", _at: "2026-12-07T09:55" },
      { Vehicle: "f43d1076-05be-d26e-0a0c-012a7c7f58c1", Operator: "Poppy", "Vehicle type": "Car", Regulation: "RPZ (regulated parking zone) — Saint-Gilles", "Last event": "Dec 7, 11:50 · 3 h", State: "Parked", Reported: "QA-201", _regType: "Parking", _last: "Under 24 h", _reported: "Yes", _age: "3 h", _at: "2026-12-07T11:50" },
      { Vehicle: "8d1f3c62-ab57-4e90-85c1-6029df74b3ea", Operator: "Dott", "Vehicle type": "Scooter", Regulation: "RPZ (regulated parking zone) — Ixelles", "Last event": "Dec 7, 13:32 · 1 h", State: "Parked", Reported: "—", _regType: "Parking", _last: "Under 24 h", _reported: "No", _age: "1 h", _at: "2026-12-07T13:32" },
      { Vehicle: "7b41c9e0-3a18-4f6b-9c20-5d8e2a71bb34", Operator: "Dott", "Vehicle type": "Scooter", Regulation: "Low speed — Rue Neuve", "Last event": "Dec 7, 14:12 · 48 min", State: "In use", Reported: "QA-219", _regType: "Low speed", _last: "Under 24 h", _reported: "Yes", _age: "48 min", _at: "2026-12-07T14:12" },
      { Vehicle: "0ac593e6-4f71-48d2-b6a3-8c1950de2f74", Operator: "Lime", "Vehicle type": "Scooter", Regulation: "No parking — Place Flagey", "Last event": "Dec 7, 14:35 · 25 min", State: "Parked", Reported: "—", _regType: "No parking", _last: "Under 24 h", _reported: "No", _age: "25 min", _at: "2026-12-07T14:35" },
    ],
  },
  {
    id: "vehicles",
    label: "Vehicles",
    singular: "Vehicle",
    count: 12,
    columns: ["Vehicle", "Operator", "Vehicle type", "State", "Battery", "Last event", "Reported"],
    filters: ["Operator", "Vehicle type", "State", "Battery", "Reported"],
    keys: { Battery: "_battery", Reported: "_reported" },
    slices: [
      {
        id: "battery",
        label: "Low battery",
        filter: { column: "Battery", values: ["Low"] },
        previous: 5,
        history: [5, 4, 6, 5, 5, 3],
        intent: "negative",
        hint: "Under 20%: it will strand where it stands.",
      },
      {
        id: "maintenance",
        label: "In maintenance",
        filter: { column: "State", values: ["Maintenance"] },
        previous: 3,
        history: [3, 2, 3, 4, 3, 2],
        intent: "neutral",
        hint: "Out of service and still on the street.",
      },
      {
        id: "reported",
        label: "With an open report",
        filter: { column: "Reported", values: ["Yes"] },
        previous: 9,
        history: [8, 9, 10, 9, 9, 7],
        intent: "negative",
        hint: "Reported, and the case is not closed.",
      },
      {
        id: "all",
        label: "All",
        filter: null,
        previous: 14,
        history: [14, 15, 14, 16, 14, 12],
        intent: "neutral",
        hint: "Every vehicle on the street in this scope.",
      },
    ],
    rows: [
      { Vehicle: "f43d1076-05be-d26e-0a0c-012a7c7f58c1", Operator: "Poppy", "Vehicle type": "Car", State: "Parked", Battery: "64%", "Last event": "Dec 7, 14:00 · 1 h", Reported: "QA-201", _battery: "Fine", _reported: "Yes", _age: "1 h", _at: "2026-12-07T14:00" },
      { Vehicle: "a5e61f23-0efb-87d5-f404-b9a66fe417e0", Operator: "Poppy", "Vehicle type": "Car", State: "Parked", Battery: "41%", "Last event": "Dec 7, 13:05 · 2 h", Reported: "QA-210", _battery: "Fine", _reported: "Yes", _age: "2 h", _at: "2026-12-07T13:05" },
      { Vehicle: "abd33f17-ce83-a9f2-52ff-aae6e5ec58dc", Operator: "Poppy", "Vehicle type": "Car", State: "In use", Battery: "78%", "Last event": "Dec 7, 14:48 · 12 min", Reported: "—", _battery: "Fine", _reported: "No", _age: "12 min", _at: "2026-12-07T14:48" },
      { Vehicle: "c0212373-aa35-cace-779e-1e3f46f9d25e", Operator: "Lime", "Vehicle type": "Scooter", State: "Parked", Battery: "9%", "Last event": "Dec 7, 12:00 · 3 h", Reported: "QA-216", _battery: "Low", _reported: "Yes", _age: "3 h", _at: "2026-12-07T12:00" },
      { Vehicle: "f10be8d2-da22-1d02-ad67-568ac16ec893", Operator: "Voi", "Vehicle type": "Scooter", State: "Parked", Battery: "52%", "Last event": "Dec 6, 05:40 · 1 d 9 h", Reported: "QA-207", _battery: "Fine", _reported: "Yes", _age: "1 d 9 h", _at: "2026-12-06T05:40" },
      { Vehicle: "7b41c9e0-3a18-4f6b-9c20-5d8e2a71bb34", Operator: "Dott", "Vehicle type": "Scooter", State: "In use", Battery: "33%", "Last event": "Dec 7, 14:12 · 48 min", Reported: "QA-219", _battery: "Fine", _reported: "Yes", _age: "48 min", _at: "2026-12-07T14:12" },
      { Vehicle: "2e9f4a81-6c05-4d3a-b7e1-90fc1b5d7a22", Operator: "Billy Bird", "Vehicle type": "Bike", State: "Parked", Battery: "—", "Last event": "Dec 7, 09:30 · 6 h", Reported: "QA-218", _battery: "None", _reported: "Yes", _age: "6 h", _at: "2026-12-07T09:30" },
      { Vehicle: "d8c71b35-9e42-4a07-83bd-6f1e0c94a5e7", Operator: "Felyx", "Vehicle type": "Moped", State: "Maintenance", Battery: "18%", "Last event": "Dec 6, 01:12 · 1 d 14 h", Reported: "QA-212", _battery: "Low", _reported: "Yes", _age: "1 d 14 h", _at: "2026-12-06T01:12" },
      { Vehicle: "93a0e5c7-1d6b-4f82-a4c9-7e35b018df60", Operator: "Pony", "Vehicle type": "Bike", State: "Parked", Battery: "—", "Last event": "Dec 6, 17:10 · 22 h", Reported: "—", _battery: "None", _reported: "No", _age: "22 h", _at: "2026-12-06T17:10" },
      { Vehicle: "5fb82d14-7a93-4e61-8c05-2b7d93ea14c8", Operator: "Neuron", "Vehicle type": "Scooter", State: "Parked", Battery: "7%", "Last event": "Dec 7, 09:55 · 5 h", Reported: "—", _battery: "Low", _reported: "No", _age: "5 h", _at: "2026-12-07T09:55" },
      { Vehicle: "61d4a7f9-8b20-4c35-91ea-3f06d85c7b19", Operator: "BoltEU", "Vehicle type": "Scooter", State: "Maintenance", Battery: "60%", "Last event": "Dec 5, 15:00 · 2 d", Reported: "—", _battery: "Fine", _reported: "No", _age: "2 d", _at: "2026-12-05T15:00" },
      { Vehicle: "0ac593e6-4f71-48d2-b6a3-8c1950de2f74", Operator: "Lime", "Vehicle type": "Scooter", State: "Parked", Battery: "88%", "Last event": "Dec 7, 14:35 · 25 min", Reported: "—", _battery: "Fine", _reported: "No", _age: "25 min", _at: "2026-12-07T14:35" },
    ],
  },
];

/** The badge tone each status is drawn in. Five values, Resolved apart from Rejected. */
export const STATUS_TONE: Record<string, "warning" | "destructive" | "info" | "success" | "neutral"> = {
  "Pending review": "warning",
  New: "destructive",
  Seen: "info",
  Resolved: "success",
  Rejected: "neutral",
};

export function keyOf(set: DatasetSpec, column: string): string {
  return set.keys?.[column] ?? column;
}

export function sliceRows(set: DatasetSpec, slice: Slice): Row[] {
  if (!slice.filter) return set.rows;
  const key = keyOf(set, slice.filter.column);
  return set.rows.filter((row) => slice.filter!.values.includes(row[key] ?? ""));
}

/* -------------------------------------------------------------------------- */
/* Where each row sits on the map                                             */
/* -------------------------------------------------------------------------- */

/**
 * Brussels, which is the city the real workspace was showing.
 *
 * Kept beside the rows rather than inside them, keyed by vehicle, because one
 * vehicle is one place. The Voi scooter ending f10be8d2 is an infringement in
 * the Bois de la Cambre, report QA-207 and a row in Vehicles all at once --
 * three rows in three datasets for one scooter standing in one spot. A `_lon`
 * on each row would let those three drift apart, and the map would draw one
 * scooter three times in three places with nothing to say they are the same.
 */
export const VEHICLE_POSITION: Record<string, [number, number]> = {
  "f43d1076-05be-d26e-0a0c-012a7c7f58c1": [4.3425, 50.8295], // Saint-Gilles
  "a5e61f23-0efb-87d5-f404-b9a66fe417e0": [4.372, 50.8275], // Ixelles
  "abd33f17-ce83-a9f2-52ff-aae6e5ec58dc": [4.381, 50.8425], // European Quarter
  "c0212373-aa35-cace-779e-1e3f46f9d25e": [4.34898, 50.84537], // Rue du Midi
  "f10be8d2-da22-1d02-ad67-568ac16ec893": [4.38, 50.8095], // Bois de la Cambre
  "7b41c9e0-3a18-4f6b-9c20-5d8e2a71bb34": [4.35635, 50.85311], // Rue Neuve
  "2e9f4a81-6c05-4d3a-b7e1-90fc1b5d7a22": [4.3455, 50.852], // Sainte-Catherine
  "d8c71b35-9e42-4a07-83bd-6f1e0c94a5e7": [4.3905, 50.835], // Etterbeek
  "93a0e5c7-1d6b-4f82-a4c9-7e35b018df60": [4.376, 50.866], // Schaerbeek
  "5fb82d14-7a93-4e61-8c05-2b7d93ea14c8": [4.3524, 50.8467], // Grand-Place
  "61d4a7f9-8b20-4c35-91ea-3f06d85c7b19": [4.339, 50.812], // Uccle
  "0ac593e6-4f71-48d2-b6a3-8c1950de2f74": [4.3718, 50.8278], // Place Flagey
  "e27b6049-5c83-4a1f-90d7-14be8f3c0a95": [4.392, 50.841], // Cinquantenaire
  "8d1f3c62-ab57-4e90-85c1-6029df74b3ea": [4.3685, 50.8245], // Ixelles
};

/** The two reports whose vehicle is unknown: the place is all there is. */
const REPORT_POSITION: Record<string, [number, number]> = {
  "QA-214": [4.3485, 50.878], // Laeken
  "QA-221": [4.418, 50.84], // Woluwe
};

/** Where a row is drawn, or null if it cannot be placed. */
export function posOf(row: Row): [number, number] | null {
  const byVehicle = row.Vehicle ? VEHICLE_POSITION[row.Vehicle] : undefined;
  if (byVehicle) return byVehicle;
  // `Ref` is what the merged list calls `Case #`, so one row places the same
  // way whichever table it is read in.
  const ref = row["Case #"] ?? row.Ref;
  const byCase = ref ? REPORT_POSITION[ref] : undefined;
  return byCase ?? null;
}

/* -------------------------------------------------------------------------- */
/* Regulations                                                                */
/* -------------------------------------------------------------------------- */

/**
 * A regulation is an area, not a point, which is the one thing that makes it
 * unlike the other three datasets -- and the reason the shipped page keeps it
 * on the map and out of the table. The eight that are being breached hold the
 * vehicle breaching them, checked rather than eyeballed, so the dot really
 * does sit inside its zone instead of near it.
 */
/**
 * Where a regulation is, drawn the way the thing itself is shaped.
 *
 * A parking zone is a district and a no-go is a park, so both are areas with
 * their own outline. A no-parking on a street is neither: it is a strip the
 * length of the street, which is a line and a width. Circles were what this
 * held first, and a circle said the same wrong thing about all fourteen --
 * that a regulation is a radius around a point.
 *
 * Every outline here is OpenStreetMap's own, pulled from Nominatim and thinned
 * to between 6 and 26 points: the communes and the parks as their boundary
 * relations, the four streets as their centrelines merged out of the segments
 * OSM splits them into, the three squares as the convex hull of the pedestrian
 * area (the raw ring wanders up every adjoining alley), and Gare du Midi as
 * the hull of the Esplanade de l'Europe ways, since OSM holds the station
 * itself as a single node. Corridor widths are the street's, not padding for a
 * rough line.
 */
export type Zone =
  | { kind: "area"; ring: [number, number][] }
  | { kind: "corridor"; line: [number, number][]; width: number };

type RegulationSeed = {
  name: string;
  /** The product's four, as its Regulation type filter lists them. */
  type: (typeof REGULATION_TYPES)[number];
  zone: string;
  applies: string;
  active: string;
  /** Whether it is in force at 7 Dec 2026, 15:00 -- a Monday afternoon. */
  on: boolean;
  geometry: Zone;
};

/*
 * Fourteen regulations with the shape the thing itself has: a commune for a
 * parking zone, the carriageway for a street, the park's own outline for a
 * park. In the product's own order -- by type -- not by shape.
 */
const REGULATION_SEEDS: RegulationSeed[] = [
  { name: "RPZ (regulated parking zone) — Saint-Gilles", type: "Parking", zone: "Saint-Gilles", applies: "All operators", active: "Mon–Sat, 09:00–21:00", on: true, geometry: { kind: "area", ring: [[4.3259, 50.83055], [4.33471, 50.82798], [4.3393, 50.82498], [4.34145, 50.82264], [4.34454, 50.82112], [4.34529, 50.82159], [4.34801, 50.82084], [4.35357, 50.82054], [4.3539, 50.82252], [4.35845, 50.82494], [4.35855, 50.82727], [4.357, 50.82816], [4.35844, 50.83025], [4.35791, 50.83103], [4.35833, 50.83188], [4.35693, 50.83284], [4.35719, 50.83365], [4.35517, 50.83556], [4.34845, 50.83283], [4.343, 50.83297], [4.33995, 50.84023], [4.33605, 50.83894], [4.33586, 50.83812], [4.3327, 50.83589], [4.33222, 50.83433], [4.32965, 50.83154]] } },
  { name: "RPZ (regulated parking zone) — Ixelles", type: "Parking", zone: "Ixelles", applies: "All operators", active: "Mon–Sat, 09:00–21:00", on: true, geometry: { kind: "area", ring: [[4.35609, 50.83577], [4.36037, 50.83151], [4.36547, 50.83041], [4.3647, 50.82762], [4.37912, 50.81384], [4.38285, 50.81563], [4.39046, 50.80216], [4.39696, 50.80178], [4.39723, 50.80868], [4.39228, 50.81208], [4.39804, 50.81329], [4.39419, 50.81726], [4.40169, 50.81743], [4.40276, 50.82114], [4.39605, 50.82574], [4.38956, 50.82247], [4.37998, 50.83008], [4.38236, 50.83291], [4.37899, 50.83403], [4.37961, 50.83683], [4.3746, 50.83588], [4.37623, 50.83732], [4.37504, 50.84016]] } },
  { name: "RPZ (regulated parking zone) — Etterbeek", type: "Parking", zone: "Etterbeek", applies: "All operators", active: "Mon–Fri, 18:00–08:00", on: false, geometry: { kind: "area", ring: [[4.37899, 50.83403], [4.38236, 50.83291], [4.37998, 50.83008], [4.38956, 50.82247], [4.39704, 50.82624], [4.39934, 50.82486], [4.41219, 50.83046], [4.41046, 50.83085], [4.4098, 50.8319], [4.40975, 50.83391], [4.4051, 50.83762], [4.40756, 50.83887], [4.40556, 50.83884], [4.40109, 50.8406], [4.40147, 50.84134], [4.40097, 50.84258], [4.39891, 50.84467], [4.39603, 50.84341], [4.39333, 50.83794], [4.38026, 50.84001], [4.38066, 50.83791], [4.3792, 50.83629], [4.37958, 50.83557]] } },
  { name: "No parking — Rue du Midi", type: "No parking", zone: "Brussels centre", applies: "All operators", active: "Always", on: true, geometry: { kind: "corridor", line: [[4.34598, 50.84291], [4.34614, 50.84305], [4.3468, 50.84357], [4.34786, 50.84439], [4.34804, 50.84453], [4.34864, 50.845], [4.34898, 50.84537], [4.34956, 50.84597], [4.34969, 50.84611], [4.35, 50.84645], [4.35079, 50.84732], [4.35107, 50.84768]], width: 20 } },
  { name: "No parking — Place Flagey", type: "No parking", zone: "Ixelles", applies: "All operators", active: "Always", on: true, geometry: { kind: "area", ring: [[4.3716, 50.82781], [4.372, 50.82738], [4.37209, 50.8273], [4.37213, 50.82727], [4.37217, 50.82725], [4.37222, 50.82723], [4.37226, 50.82722], [4.37234, 50.82722], [4.37241, 50.82723], [4.37247, 50.82725], [4.37266, 50.82732], [4.37345, 50.82762], [4.37343, 50.82764], [4.37342, 50.82765], [4.37333, 50.82772], [4.37278, 50.82814], [4.37233, 50.82848], [4.3723, 50.82849], [4.37226, 50.82849], [4.37222, 50.82847]] } },
  { name: "No parking — Place Sainte-Catherine", type: "No parking", zone: "Brussels centre", applies: "All operators", active: "Always", on: true, geometry: { kind: "area", ring: [[4.34716, 50.85065], [4.34718, 50.85063], [4.34751, 50.85034], [4.3476, 50.85027], [4.34835, 50.85021], [4.35021, 50.85086], [4.35034, 50.85109], [4.35035, 50.85111], [4.34979, 50.85122], [4.34968, 50.85124], [4.34901, 50.85119], [4.34826, 50.85101], [4.34801, 50.85094], [4.34776, 50.85086], [4.34764, 50.85082], [4.34744, 50.85075]] } },
  { name: "No parking — Rue Royale", type: "No parking", zone: "Saint-Josse", applies: "All operators", active: "Sat–Sun, 10:00–20:00", on: false, geometry: { kind: "corridor", line: [[4.35994, 50.8426], [4.36044, 50.84317], [4.361, 50.84402], [4.36172, 50.8454], [4.36244, 50.84691], [4.36295, 50.848], [4.36415, 50.85031], [4.3645, 50.85083], [4.36562, 50.85291], [4.36611, 50.85382]], width: 26 } },
  { name: "No go — Bois de la Cambre", type: "No go", zone: "Ixelles", applies: "All operators", active: "Always", on: true, geometry: { kind: "area", ring: [[4.36783, 50.8139], [4.36966, 50.80965], [4.37165, 50.80869], [4.37237, 50.80773], [4.37289, 50.80667], [4.37175, 50.80651], [4.37219, 50.80559], [4.37635, 50.8055], [4.37682, 50.80442], [4.37747, 50.80403], [4.37727, 50.80321], [4.37894, 50.79927], [4.39, 50.79779], [4.39184, 50.79908], [4.38918, 50.80052], [4.38701, 50.80227], [4.38492, 50.80568], [4.38166, 50.80883], [4.37809, 50.8115], [4.37767, 50.81366], [4.37638, 50.81526]] } },
  // The one outline here that was not drawn by hand: OpenStreetMap's own ring
  // for the park, thinned from 74 points to 19.
  { name: "No go — Parc du Cinquantenaire", type: "No go", zone: "Etterbeek", applies: "All operators", active: "Always", on: true, geometry: { kind: "area", ring: [[4.38539, 50.84017], [4.38553, 50.83995], [4.39062, 50.83869], [4.39287, 50.83824], [4.3932, 50.83826], [4.39344, 50.83837], [4.39701, 50.83929], [4.39711, 50.8395], [4.3973, 50.83985], [4.39551, 50.84191], [4.39496, 50.84236], [4.39201, 50.84298], [4.38792, 50.84383], [4.38714, 50.84357], [4.38669, 50.84212], [4.38673, 50.84202], [4.3865, 50.84157], [4.38621, 50.84157], [4.38611, 50.84158]] } },
  { name: "No go — Grand-Place", type: "No go", zone: "Brussels centre", applies: "All operators", active: "Always", on: true, geometry: { kind: "area", ring: [[4.35122, 50.84665], [4.3517, 50.84615], [4.35313, 50.84602], [4.35325, 50.84605], [4.35356, 50.84619], [4.35372, 50.84639], [4.35311, 50.84699], [4.35261, 50.84739], [4.35257, 50.84742], [4.35248, 50.84744], [4.35156, 50.84733], [4.35146, 50.84727]] } },
  { name: "No go — Parc de Bruxelles", type: "No go", zone: "Brussels centre", applies: "All operators", active: "Always", on: true, geometry: { kind: "area", ring: [[4.36072, 50.84331], [4.36092, 50.84319], [4.36481, 50.84246], [4.36659, 50.84587], [4.36593, 50.84603], [4.36543, 50.84614], [4.36267, 50.84671], [4.36245, 50.84665]] } },
  { name: "No go — Gare du Midi", type: "No go", zone: "Saint-Gilles", applies: "All operators", active: "Always", on: true, geometry: { kind: "area", ring: [[4.33599, 50.83755], [4.33614, 50.83741], [4.33626, 50.83733], [4.33659, 50.8372], [4.33668, 50.83721], [4.33904, 50.83802], [4.34047, 50.83862], [4.34056, 50.83866], [4.34058, 50.83868], [4.34016, 50.83887], [4.3392, 50.83865]] } },
  { name: "Low speed — Rue Neuve", type: "Low speed", zone: "Brussels centre", applies: "Scooters, Mopeds", active: "Always", on: true, geometry: { kind: "corridor", line: [[4.35374, 50.85051], [4.3538, 50.85058], [4.35385, 50.85064], [4.35529, 50.85211], [4.35587, 50.85266], [4.35595, 50.85274], [4.35635, 50.85311], [4.35824, 50.855], [4.35829, 50.85506], [4.35835, 50.85513]], width: 18 } },
  { name: "Low speed — Chaussée d'Ixelles", type: "Low speed", zone: "Ixelles", applies: "Scooters, Bikes", active: "Always", on: true, geometry: { kind: "corridor", line: [[4.36193, 50.83822], [4.36206, 50.83754], [4.36224, 50.8372], [4.36286, 50.83631], [4.36372, 50.83543], [4.36472, 50.83453], [4.36605, 50.83365], [4.36691, 50.83235], [4.36765, 50.83183], [4.36838, 50.83132], [4.36954, 50.83], [4.37001, 50.82947], [4.3711, 50.82823], [4.37144, 50.8278]], width: 22 } },
];

/** How many infringements are running inside each regulation, counted, not typed. */
const BREACHES: Record<string, number> = {};
for (const row of BASE_DATASETS[1]!.rows) {
  const name = row.Regulation ?? "";
  BREACHES[name] = (BREACHES[name] ?? 0) + 1;
}

/** Where each zone is drawn, by regulation name. */
export const REGULATION_ZONE: Record<string, Zone> = Object.fromEntries(
  REGULATION_SEEDS.map((seed) => [seed.name, seed.geometry]),
);

/** A regulation's rule type as the DS names it, for `ruleTypeColor`. */
export const RULE_TYPE_KEY: Record<string, "parking" | "no_parking" | "no_go" | "low_speed"> = {
  Parking: "parking",
  "No parking": "no_parking",
  "No go": "no_go",
  "Low speed": "low_speed",
};

const REGULATIONS: DatasetSpec = {
  id: "regulations",
  label: "Regulations",
  singular: "Regulation",
  count: REGULATION_SEEDS.length,
  columns: ["Regulation", "Type", "Zone", "Applies to", "Active", "Breaching now"],
  filters: ["Type", "Zone", "Applies to", "Active", "Breaching now"],
  keys: { Active: "_on", "Breaching now": "_breached" },
  slices: [
    {
      id: "breached",
      label: "Breached now",
      filter: { column: "Breaching now", values: ["Breaching"] },
      previous: 6,
      history: [5, 7, 6, 7, 6, 8],
      intent: "negative",
      hint: "A vehicle is inside and breaking it right now.",
    },
    {
      id: "nogo",
      label: "No-go zones",
      filter: { column: "Type", values: ["No go"] },
      previous: 5,
      history: [4, 5, 5, 5, 5, 5],
      intent: "neutral",
      hint: "Where no vehicle may go at all.",
    },
    {
      id: "off",
      label: "Off right now",
      filter: { column: "Active", values: ["Off now"] },
      previous: 2,
      history: [2, 2, 3, 2, 2, 2],
      intent: "neutral",
      hint: "In force at other hours. Nothing to enforce yet.",
    },
    {
      id: "all",
      label: "All",
      filter: null,
      previous: 14,
      history: [13, 13, 14, 14, 14, 14],
      intent: "neutral",
      hint: "Every regulation on this city's map.",
    },
  ],
  rows: REGULATION_SEEDS.map((seed) => {
    const breaches = BREACHES[seed.name] ?? 0;
    return {
      Regulation: seed.name,
      Type: seed.type,
      Zone: seed.zone,
      "Applies to": seed.applies,
      Active: seed.active,
      "Breaching now": breaches === 0 ? "—" : String(breaches),
      // The words the badge shows, so the head's filter menu and the cell
      // beside it are not two vocabularies for one state.
      _on: seed.on ? "In force" : "Off now",
      _breached: breaches === 0 ? "Clear" : "Breaching",
      // A regulation has no clock of its own, so it sorts last under a
      // newest-first merge rather than claiming a time it does not have.
      _at: "",
      _age: "—",
    };
  }),
};

/** The three the shipped page gives a table, for the frames that show it. */
export const SHIPPED_DATASETS = BASE_DATASETS;

export const DATASETS: DatasetSpec[] = [...BASE_DATASETS, REGULATIONS];
