# Control page — UI spec

For Jimmy and Florent. The design is the `control-workspace` block:
[`apps/www/registry/vianova/blocks/control-workspace.tsx`](../apps/www/registry/vianova/blocks/control-workspace.tsx),
rendered at `/blocks/control-workspace` on the docs site. Where this document
and the block disagree, the block is right — it is the thing that runs.

Katell's priority 2 of 26 Nov, after the Alerts page. One page per scope, for
the city's coordinators, its field controllers, and each operator in its own
scope.

---

## 1. Where it comes from

- **Desktop** follows Katell's prototype of 23 Nov, itself built on Florent's
  Control draft: a map over a table, four layers, four filters, and a *Manage
  reported device* dialog.
- **Phone and tablet** are designed here. The prototype stops at the desktop,
  and the brief is "phone native": controllers are in the street.
- **Three decisions Miguel took on 28 Nov:** below 1024px the map is the
  screen and the list rides in a pull-up sheet; the reporter's photo is the
  evidence and Street View is a link out, not an embedded panorama; v1 covers
  all four roles.

What it replaces: the *Reported devices* saved map. Nothing in the backend
changes shape for this page. As Katell wrote on 20 Nov, it is a new front on
the same API.

## 2. The model the UI assumes

```ts
type ReportStatus = "pending_review" | "new" | "seen" | "closed";
type ReportOutcome = "fixed_on_site" | "moved" | "deleted" | "abandoned" | "rejected";
type RejectReason = "legal_parking" | "wrong_vehicle" | "other";
type ReportOrigin = "officer" | "citizen" | "automatic";
type ReportReason =                       // the tender's six, as the citizen app
  | "bad_parking" | "traffic_obstruction" | "traffic_danger"
  | "defect_damage" | "vandalism" | "other";

type ReportedDevice = {
  id: string;
  caseNumber: string;          // "MVV-182"
  status: ReportStatus;
  outcome?: ReportOutcome;     // closed only
  rejectReason?: RejectReason; // outcome "rejected" only
  reason: ReportReason;
  operator: string | null;     // null while pending_review
  vehicleId: string | null;    // null when the reporter did not know it
  vehicleType: string;
  origin: ReportOrigin;
  reportedAt: string;          // ISO 8601
  closedAt?: string;
  position: [number, number];  // [lon, lat]
  comment?: string;            // the reporter's
  photos: number;              // how many; the files load separately, §6
  place?: {                    // frozen when filed (VIA-1878)
    relation: "inside" | "next_to";
    ruleType: RuleType;        // colours the line with the regulation's icon
    name: string;              // the regulation or the parking
    parkingDistanceM: number;
  };
  events: {                    // the timeline, in order
    at: string;
    kind: "reported" | "reviewed" | "sent" | "seen"
        | "fixed_on_site" | "rejected" | "moved" | "deleted" | "abandoned";
    by?: string;               // a coordinator's name, or the operator
    note?: string;             // what they wrote
  }[];
};
```

Two things in it are the UI's reading, not yours, and are questions 1 and 2:

- **Closed is one status with an outcome.** Florent's MR shows *Resolved ·
  fixed on site / moved / deleted / abandoned* and *Rejected · reason*; your
  16 Nov post lists resolved, rejected and abandoned as statuses. The badge
  reads **Resolved** for fixed, moved and deleted, **Rejected** and
  **Abandoned** for the other two, so either shape maps onto it.
- **The timeline is a list of events.** The page needs, per report: when it
  was filed and by whom, when the e-mail left (VIA-1877), when the operator
  first opened it (VIA-1876), and when and how it closed, with the comment.

The map's other three layers are read-only here:

| Layer | Source | What a row needs |
|---|---|---|
| Vehicles | MDS real-time positions | short id, operator, type, state, battery, last event, position |
| Infringements | MDS infringements, open only | vehicle id, operator, type, rule broken, since, position |
| Regulations | The Regulations page's regulations in force, and their zones | rule type, ring |

## 3. Roles

| | Admin | Member | Controller | Operator |
|---|---|---|---|---|
| Sees | Everything in the scope | Everything | Everything | **Its own** vehicles, infringements and reports |
| Report a device | Yes | Yes | Yes | No |
| Review a held citizen report and pick its operator | Yes | Yes | No | No |
| Delete a report | Yes | Yes | No | No |
| Fixed on site / Reject | No | No | No | Yes |
| Marks a report seen by opening it | No | No | No | Yes |
| Operator filter | Yes | Yes | Yes | Hidden: it has one value |
| *Operator response times* button | Yes | Yes | Yes | Never |

Admin and Member are identical. Nothing in the tender or the channel separates
them for reports. Question 3.

The *View as* control in the band is the demo's. VIP knows who is signed in:
it passes `role` (and `operator` for an operator scope) and sets
`roleSwitch={false}`.

## 4. The layouts

### Below 1024px: map and sheet

- The map fills the page. Over it: a **Filter** button, the four layer
  switches in a row that scrolls sideways, and zoom and *Centre the map on me*.
- A **sheet** at the bottom, dragged between three heights (15, 55 and 90 % of
  the map). From 768px it is a 380px column at the left instead of full width.
- The sheet holds every view that is not the map: the work list, a report, a
  tapped vehicle or infringement, the report form, the filters. Back returns
  to the list at the height it was left at.
- Every control is at least 44px.

### From 1024px: map over table

- Band: the title, a search (a case or a vehicle), *View as*.
- Over the map, top left: the four layer switches and the filters as menus, in
  one `FacetFilterBar` with **Clear all** at its end. A menubar, so moving
  from one filter to the next is one click and not two.
- Under the map: **Vehicles / Infringements / Reported devices**, then
  *To handle / Closed / All* and **Export CSV**.
- A tapped mark opens a card at the top right of the map. A report and the
  form are dialogs.
- Controls follow the house sizes and grow to 44px on a coarse pointer.

## 5. The map

| Layer | Drawn as |
|---|---|
| Reported devices | A filled dot with a halo, coloured by status: amber pending review, red new, blue seen, grey closed |
| Infringements | A hollow red ring |
| Vehicles | The operator's badge |
| Regulations | Every rule in force, in the Regulations page's colours, at a faint fill. Parking is the one fill that reads |

- Each layer switch carries the mark its layer draws, so the switches are the
  legend.
- **The map shows what the list lists.** Filters, search and *To handle /
  Closed / All* drive both.
- Only four rule types are drawn: parking, no parking, no go, low speed. A
  multi-parking regulation draws as its parking and no-parking rules. Fleet
  caps, floors and fees are not drawn.
- A tap picks the nearest mark within 16px; a report outranks an infringement,
  which outranks a vehicle. A tap on bare map puts the card or the sheet's
  preview away.
- *Show on the map* in a table row flies there and selects the mark.

## 6. A report

The same content in the sheet and in the dialog.

1. Status, and *Open for 35 min* or *Closed after 8 min*.
2. Case number and reason; operator, vehicle type and id, when and by which
   origin.
3. The reporter's comment.
4. **Evidence.** The reporter's photo when `photos > 0`, else "No photo was
   attached." Then **Open Street View**, a link to Google Maps at the
   report's position in a new tab, with "Street View shows the place, not the
   vehicle, and may be years old."
5. **Place.** *Inside "No parking · Historic centre"* or *Next to "Parking
   bays · Baixa"*, and *38 m from the nearest parking, when it was reported*.
6. **What happened**: the timeline. A held report ends on "Waiting for a
   coordinator to pick the operator — Nobody has been told yet".
7. The actions, pinned at the bottom.

**From the backend, for 4:** the photo files. Today's count comes with the
report and the block draws a placeholder; the host fills the images from the
photo endpoint (VIA-1660). Citizen photos are wiped 30 days after closing, so
a closed report can have `photos > 0` and no file: question 7.

### Actions, by role and status

| Role | Status | Actions |
|---|---|---|
| Admin, Member | pending review | **Review and send**, Delete |
| Admin, Member | new, seen | Delete |
| Controller | pending review | none: "A coordinator picks the operator before this is sent." |
| Controller | new, seen | none: "Sent to Voi. It answers from its own Control page." |
| Operator | new, seen | **Fixed on site**, Reject |
| any | closed | none: "Closed. Report the vehicle again to open a new case." |

Each action asks once, in place of the buttons, and then acts:

- **Review and send** — *Which operator is it?*, a list of the scope's
  operators. Required. Becomes `new`; the timeline gains *Reviewed by* and the
  e-mail. Your duplicate check happens here; the block has no state for it
  being refused yet: question 5.
- **Fixed on site** — "Mark this report fixed on site? It closes the report."
  Comment optional.
- **Reject** — *Legal parking / Wrong vehicle / Other*. A reason is required;
  a comment is required for *Other* and optional otherwise, as VIA-1695 ships
  it. (The Loom of 20 Nov says both answers need a comment; the MR does not.)
- **Delete** — "Delete this report? It closes as deleted and stays in the
  history, with your name." Comment optional. A soft delete.

### Seen

- An operator **opening** a report marks it seen: on a phone, a row or a tap
  on its dot; on a desktop, the dialog. The card that a tap on the desktop map
  shows does not count.
- On the desktop table an operator can tick several **new** reports and
  **Mark as seen**.
- A coordinator or a controller opening a report marks nothing.
- Loading the page marks nothing. Your rule of 26 Nov.

## 7. Reporting a device

From a vehicle or an infringement: a tap on the map, or **Report** in the
Vehicles and Infringements tables.

- Three questions: **What is wrong?** (the six reasons, required), **Comment**
  (required for *Other*, 500 characters), **Photo** (optional, up to 5; opens
  the rear camera on a phone).
- The operator, its address, the vehicle and the position come from the
  vehicle. Nobody types an e-mail.
- **Send to Voi** files it as `new` with origin `officer`, and opens the new
  case.
- **A vehicle with an open report cannot be reported.** The action reads
  **Open report** and goes to that case; the tables show the case number in a
  *Reported* column. This needs the open case on the vehicle rows of the
  operator scopes too, which Florent's MR lists as a known gap.

An operator cannot report.

## 8. The filters

Five, and they do not all reach the same distance. Each menu says which, under
its own heading, because they wear the same button and the same count badge:

| Filter | Narrows |
|---|---|
| Operator | every table and the map |
| Vehicle type | every table and the map |
| Status | reported devices |
| Infringement | infringements |
| Regulation type | the regulation areas on the map, and no table |

- **Empty means all**, and the menu says so: an **All** row carries the ticked
  state when nothing else does, and the trigger reads *All* in words. So
  keeping one value out of eight is one tick, not seven unticks. A ninth
  regulation type arriving in the feed shows up rather than hiding behind a box
  nobody ticked.
- A checkbox menu **stays open** while it is ticked.
- **Infringement** is the rule a vehicle broke as the infringements stream
  names it -- "Sidewalk parking", "Blocking access", "Fallen vehicle" -- and is
  not a regulation type. The two vocabularies only partly overlap, and the tab
  needs its own filter rather than borrowing one that cannot match. Its values
  come from the rows, so nothing in the UI decides what is in that list.
- The filters **survive the visit**, kept per scope. The layers, the search and
  the chosen table do not: those are where you are in a piece of work, not how
  you work.

## 9. The list and the tables

- **To handle** (the default) is every open report: pending review first, then
  the oldest. **Closed** is newest first. **All** is both.
- A row: case number, status, operator, reason, and how long it has been open.
- Desktop columns: Case, Status, Reason, Operator, Vehicle, Origin, Open since
  (sortable), Outcome, Actions (show on the map, manage).
- Vehicles and Infringements show the first 50 rows and say how many more
  there are; they are for finding one vehicle with the filters and the search,
  not for reading the fleet.
- Export CSV saves what the current table lists.

## 10. What this page keeps for Operator response times

Priority 3 reads this page's data. Per report it needs `reportedAt`, the time
of the `sent` event, the time of the first `seen` event, `closedAt`, `outcome`
and `rejectReason`, `origin`, and `place`. All are in §2. The band has a slot
for the way in (`onOpenResponseTimes`), shown to the city's roles and never to
an operator.

## 11. Open questions

| # | Question | Who |
|---|---|---|
| 1 | Is "abandoned" a status of its own or a way a report closes? And is "deleted" a resolution method, as Katell proposed on 19 Oct? The UI takes either | Jimmy |
| 2 | Can the report come with its events (who, when, comment), or does the page build the timeline from timestamps? | Jimmy |
| 3 | Admin and Member do the same things here. Should a Member be unable to delete, or to review? | Katell |
| 4 | Controller: this page assumes "sees everything, reports with a photo, cannot review or delete". Is that the role? Does it exist in VIP yet, and is a controller limited to an area? | Katell, Jimmy |
| 5 | Review and send: what does the page say when the vehicle already has an open report with that operator (your 409)? | Jimmy |
| 6 | Delete: the tender only asks for automatic reports, and Munich is set that way today. The block offers Delete on any open report. Should it follow the zone's setting and hide the button otherwise? | Katell, Jimmy |
| 7 | Photos of a closed citizen report after the 30-day wipe: does the count drop to 0, or does the page say "Photo deleted after 30 days"? | Jimmy |
| 8 | Hybrid mode: a scope set to automatic never has a pending report. Is there anything for the page to hide, or is an empty status enough? | Jimmy |
| 9 | Regulations layer: is "in force now" (active and ending soon, by its dates) the right set, or should it follow each rule's schedule hour by hour? | Katell |
| 10 | Street View as a link out: enough for Munich, or do they expect the panorama inside VIP? It needs a Google key and is billed per load. `streetView` is the slot | Katell |
| 11 | The e-mail's link: does it open this page on the case (`?case=MVV-182`), with the report open and therefore seen? | Jimmy, Florent |
| 12 | Districts and sub-districts as a fifth layer, raised and left open on the call | Katell |
| 13 | What is the real `infringement_type` vocabulary in prod, and does any of it map onto the four regulation types? The sample feed has five values and only two map. The UI builds the Infringement filter from the rows either way, so this is not blocking — it decides whether the two filters can ever be one | Jimmy, Florent |

## 12. States the block already draws

- **Loading** — skeleton rows in the list and the table; the map draws no
  reports until they are there.
- **Error** — "The reports could not be loaded. Nothing was changed." with Try
  again.
- **Vehicles and infringements failed** — a notice over the map with Try
  again. The reports and the map still work.
- **Empty, two kinds** — "Nothing to handle" and "No report matches" (with
  *Clear filters and search*). `DataEmpty` carries the shape and the `reason`;
  the sentences stay this page's own. The pair is not a nicety: showing "no
  match" where there is simply nothing sends a reader hunting for a filter that
  is not set.
- **No WebGL** — "The map could not be drawn on this device. The list still
  works."
- **Location** — refused, or not found, each with what to do.
- **Sending a report** — the button reads *Sending* with a spinner.
- **A report that left the list** — "This report is no longer in your list."

## 13. Out, on purpose

- Layer settings: colour, size, basemap, saved views. That is the Map page.
- Fleet rules on the map.
- Operator response times. Next page.
- Street search. It needs the host's geocoder.
- A comments thread. Munich has not said who may answer whom (Gian-Luca,
  19 Nov).
- Disputing a rejection. The city reports the vehicle again (Katell, 19 Oct).
- Fixing or rejecting from the e-mail without signing in.
- Dragging the border between the map and the table.
