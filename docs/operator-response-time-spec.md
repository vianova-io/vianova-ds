# Operator response times — UI spec

For Jimmy and Florent (VIA-1879, VIA-1848), and for Katell to check the
product reading. The design is the `operator-response-times-workspace` block:
[`apps/www/registry/vianova/blocks/operator-response-times-workspace.tsx`](../apps/www/registry/vianova/blocks/operator-response-times-workspace.tsx),
rendered at `/blocks/operator-response-times-workspace` on the docs site.
Where this document and the block disagree, the block is right — it is the
thing that runs.

One page per scope, opened from Control. Built after Control; order and
timing are decided after Minit.

---

## 1. Where this comes from

- **Jimmy's plan of 26 Nov** (*Operator Response Times: what we build first*),
  the eight statements at its end, and the thread under Katell's post of
  23 Nov in #munich-reported-device-lifecycle. The plan lists every block of
  Katell's mockup and what each one means; the page follows that list block
  for block.
- **The call of 26 Nov**: a period like the Dashboard's, compared with the one
  before; and the example the page is built to make visible — the operator
  sent the most reports can be the one that answers best.
- **Control**, which writes everything this page reads, and whose band has the
  button that opens it (`onOpenResponseTimes`).

Not read: Katell's mockup itself. The artifact link asks for a sign-in this
session did not have. If the mockup shows something the plan's table does
not list, it is missing here — question 17.

## 2. What the page is

A city reports a vehicle to its operator. This page says how each operator
answers: how many reports it looked at, how they ended, how many closed
inside the city's deadline, and how long that took.

- **For cities, v1.** Operators answer their reports on Control and do not
  get this page (statement 1). The operator's own view is VIA-1880, on hold.
- **A page of its own**, not a panel of Control. Katell asked which (23 Nov);
  the plan, VIA-1848 and Control's band button settled it. Control is worked
  in, standing in a street; this is read at a desk and exported.
- **It reads and changes nothing.** No report is opened, answered or deleted
  here. *Open in Control* goes to the reports behind a number.

## 3. The model the UI assumes

```ts
type ResponseReport = {
  id: string;
  caseNumber: string;            // "LIS-182"
  operator: string;
  origin: "officer" | "citizen" | "automatic";
  district?: string;             // frozen at report time (VIA-1878); absent until the city gives districts
  reportedAt: string;            // ISO 8601
  sentAt?: string;               // the operator's e-mail went out (VIA-1877); absent = never sent
  seenAt?: string;               // first opened or marked as seen by the operator (VIA-1876)
  closedAt?: string;
  outcome?: "fixed_on_site" | "moved" | "rejected" | "abandoned" | "deleted";
  rejectReason?: "legal_parking" | "wrong_vehicle" | "other";
};

type ResponseOperator = { name: string; connected: boolean };   // connected = has a VIP space for this city
type ResponseTarget   = { deadlineHours: number; share: number }; // 24 and 0.8 by default, set by Vianova
```

The outcomes and reject reasons are Control's own, so the two pages cannot
name the same ending two ways.

**The block takes reports and counts them itself; production should not.**
The plan has one route compute every figure so the page and the PDF always
match (VIA-1879). `responseFigures()` in the block stands in for that route
and is written to be read: each rule in §4 is a few lines of it. What the
page needs back, for a period and a deadline:

```ts
type ResponseFigures = {
  sent: number;        // reports whose e-mail went out in the period
  reviewable: number;  // of sent, the ones sent to a connected operator
  reviewed: number;    // of reviewable, seen before the report closed
  due: number;         // of sent, the ones the deadline can be judged on
  inTime: number;      // of due, closed within the deadline
  answered: number;    // reports the median is taken over
  medianMs: number | null;
  outcomes: { fixed_on_site; moved; rejected; abandoned; open };  // counts
  rejections: { legal_parking; wrong_vehicle; other };            // counts
};
```

One of these for all operators, one per operator, one per origin, the same
for the period before (for the changes on the tiles), and per week:
`{ start, inTime, due }` for all operators and for each operator. Plus the
count of reports filed in the period and never sent, and reports per district.

## 4. What each number means

Every clock starts when the operator is **sent** the report (statement 4).

| Number | What is counted | Out of | Comes from |
|---|---|---|---|
| **Sent to operators** | Reports whose e-mail went out in the period | — | `sentAt`, VIA-1877 |
| **Reviewed** | Seen by the operator — opened in VIP or marked as seen — before the report closed | Reports sent to a **connected** operator | `seenAt`, VIA-1876 |
| **Closed within X** | Closed inside the deadline: fixed by the operator, vehicle moved, or rejected | Reports that are closed, or have been open longer than X | `closedAt − sentAt` |
| **Median time** | Median of `closedAt − sentAt` | Closed reports that were not abandoned | same |
| **How they ended** | Fixed by the operator · Vehicle moved · Rejected · Abandoned after 7 days · Still open | Reports sent | `outcome` |
| **Week by week** | *Closed within X*, by the week the report was sent | per week | same as above |
| **Who rejects, and why** | Rejected reports, and the reason given | Reports sent, per operator or per origin | `rejectReason`, `origin` |
| **Where reports come from** | Reports per district | Reports with a district | `district`, VIA-1878 |

Where the plan is silent, the block had to decide. Each of these is an open
question in §9, and each is one condition in `responseFigures()`:

1. **A report belongs to the period it was sent in**, not filed or closed.
2. **A report that was never sent is counted nowhere.** The page says how
   many there were: *9 reported devices were filed in this period and never
   sent to an operator. They are not counted.*
3. **A deleted report is counted nowhere.** The city took it back.
4. **Abandoned is not an answer.** It never counts as closed in time and is
   left out of the median. Without this rule the 7-day shortcut is wrong: a
   report is abandoned 7 days after it was *filed*, which is a little under 7
   days after it was *sent*, so every abandoned report would count as "closed
   within 7 days".
5. **Rejected is an answer** and counts as closed in time. If the city
   disagrees it reports the vehicle again, and that is a new report with its
   own clock (Katell, 19 Oct, Q4).
6. **A report still open inside its deadline is not judged yet.** A report
   sent an hour ago has neither met nor missed a 24 h deadline. It is left
   out of the share until it closes or the deadline passes, or the latest
   days would always look worse than they are.
7. **"Reviewed" needs someone who could have looked.** An operator with no
   VIP space shows **Not connected**, never 0 % (statement 3), and its reports
   are left out of the Reviewed total. They still count as sent, and still
   close — when the vehicle moves, or after 7 days.
8. **A share never stands without its count.** Every percentage on the page
   has "n of m" beside it, so 100 % of three reports reads as three reports.

## 5. The two choices

One row above everything. Every number on the page is counted from these two,
so no block can be reading a different month from its neighbour.

- **Period** — Last 30 days, Last 3 months (the default), Last 6 months. The
  tiles show the change against the period of the same length before it.
- **Closed within** — opens on the city's own deadline, marked *city target*.
  The shortcuts are the plan's: 1 h, 4 h, 24 h, 48 h, 7 days. **Custom…**
  takes any whole number of hours or days from 1 hour to 7 days.

**The target is only drawn against its own deadline.** A target is a pair —
80 % within 24 h. Held against 4 h, the 80 % means nothing. So when the
deadline is moved off the city's own, the target line, the target tick on
every meter and the "under target" words all go, and the summary says *The
city's target is 80 % within 24 h. Back to 24 h*.

The target is stated, not edited: Vianova sets it per city (statement 6).

**How this is counted**, at the end of the row, opens the definitions of §4
in plain words. A city takes these numbers into a meeting with an operator,
and the first question is what counts. The PDF should carry the same text.

## 6. The page, top to bottom

1. **Band** — *Operator response times*, a back arrow to Control when the
   host passes `onOpenControl`, and **Export PDF**.
2. **The two choices** (§5).
3. **One sentence** — *In the last 3 months, Lisbon sent 319 reported devices
   to 5 operators. 72 % were closed within 24 h, 8 points under the 80 %
   target.* Built from the same figures as the tiles.
4. **A notice when an operator is not connected** — which ones, and what that
   does to the numbers. When none is: *No operator is connected to VIP yet*.
5. **Four tiles** — Sent to operators · Reviewed · Closed within X · Median
   time. Each with its change against the period before. A slower median is
   the red one: up is bad there.
6. **By operator** — the table. *All operators* first, then one row each:

   | Column | Shows |
   |---|---|
   | Operator | The operator's mark and name |
   | Sent | Count |
   | Reviewed | Share, and *n of m*. **Not connected** in its place |
   | Closed within X | Share, *n of m*, a meter with the target as a tick, and *4 points under target* in words |
   | Median time | The time, and *over n* |
   | How they ended | One bar split into the outcomes; the counts on hover or focus |
   | Week by week | The operator's own small line, with the target as a hairline |
   | — | *Open in Control*, on that operator's reported devices |

   Sent, Reviewed, Closed within and Median time sort. **It opens sorted by
   Closed within, best first** — not by Sent. Volume is not the verdict.
7. **Closed within X, week by week** — one line and the target. A picker
   shows one operator at a time, with *All operators* behind it in grey.
8. **Who rejects, and why** — per operator or per origin (officer, citizen,
   automatic): the share of its reports rejected, and the reasons with counts.
9. **Where reports come from** — districts, ranked by their share of the
   period's reports. Before the city's districts are loaded it says so:
   *Needs Lisbon's districts*, and what to do.
10. **A line of small print** — the dates of the period and the target.

**Colour.** Two greens for the two ways a report ends well (fixed by the
operator; vehicle moved), amber for rejected, grey for abandoned, an empty
track for still open. Checked for colour-blind separation in both themes;
the counts are always available in words. Operators are never told apart by
colour: each is a row with its own line, not one of five lines on one chart.

## 7. Phone and tablet

VIP is used on tablets and phones, and a coordinator may open this from
Control on one.

- **Below 1024px the table becomes cards**, one per operator, *All operators*
  first. A card leads with *Closed within X* and its meter, then Sent,
  Reviewed and Median time, then the outcome bar **with its counts written
  under it** — there is no hover on a phone. Two columns of cards on a tablet.
- **Controls are 44px** below 1024px, and grow back to 44px above it on a
  touch screen (`pointer-coarse:`). The same rule as Control.
- The two choices sit side by side and fill the width. Export PDF is an icon.
- The week-by-week line on each card is left out; the chart below has it.

## 8. From the backend

- **VIA-1876** — `seenAt`. The page needs the *first* time, and needs it to be
  the operator's: a city user opening a report must not set it.
- **VIA-1877** — `sentAt`. Also the count of reports that were never sent.
- **VIA-1878** — `district`, frozen. The Control detail line (regulation,
  distance to parking) is Control's, not this page's.
- **VIA-1879** — the figures of §3, for a period and a deadline given by the
  page. The deadline has to be a parameter: the page lets a city look at its
  reports against any deadline from 1 hour to 7 days, not only its own.
- **`connected` per operator**, for the scope.
- **The city's target** — deadline and share.
- **VIA-1848, the PDF** — the block calls `onExport({ from, to, deadlineHours })`
  and shows *Building…* until it returns. The page and the PDF read the same
  figures, so the two choices are all the host needs to pass.

## 9. Open questions

| # | Question | Who |
|---|---|---|
| 1 | Abandoned: never "closed in time" and left out of the median (§4.4)? Otherwise every abandoned report counts as closed within 7 days | Jimmy, Katell |
| 2 | Rejected counts as closed in time (§4.5). OK, or should a city be able to see the share *fixed* in time apart from the share *answered* in time? | Katell |
| 3 | A report still open inside its deadline is left out of the share until it is due (§4.6). OK? | Jimmy |
| 4 | Deleted reports and never-sent reports are counted nowhere (§4.2, 4.3). OK? Can the route return the never-sent count? | Jimmy |
| 5 | The period is by `sentAt` (§4.1). OK? And weeks: Monday to Sunday on the scope's clock? | Jimmy |
| 6 | Is a deadline clock hours, or the operator's working hours? A report sent at 23:00 against a 4 h deadline is the case. Marseille's 7 h suggests someone has a working day in mind | Katell |
| 7 | An operator who fixes or rejects through the API without opening the report in VIP: is that Reviewed? The block assumes any answer by the operator sets `seenAt` | Jimmy |
| 8 | A citizen report waits for a coordinator before it is sent. The clock starts at `sentAt`, so that wait is the city's, not the operator's. Confirm | Jimmy |
| 9 | "All operators · Reviewed" leaves not-connected operators out of both sides (§4.7). OK? | Jimmy |
| 10 | Can the route return the period before as well, for the changes on the tiles? | Jimmy |
| 11 | The week-by-week chart follows the chosen deadline, and shows the target only at the city's own. The plan says "closed within 1 day, week by week". Is following the deadline right? | Katell |
| 12 | One operator's weeks are few reports each, so its line swings between 0 % and 100 %. Keep weekly and show the counts on hover (as built), or smooth to a 4-week rolling share? | Katell |
| 13 | "Where reports come back, by district" — built as reports per district. Did you mean that, or the places a vehicle is reported again after a report closed? The second needs a rule for "the same place" | Katell |
| 14 | Should districts also show how fast reports close there, not only how many? | Katell |
| 15 | Who may open the page: Admin and Member only, or Controller too? | Katell |
| 16 | *Open in Control* on a row wants Control to open filtered on one operator. Can Control's URL carry that filter? | Florent |
| 17 | The mockup: does it show anything the plan's table does not list? I could not open it | Katell |
| 18 | The PDF: built by our servers like the Reports page's files, or printed from the page? And does it carry *How this is counted*? | Florent |
| 19 | Munich at launch: no operator connected, so the page opens on the *No operator is connected* notice and Reviewed reads "—". Is that what we want a city to see first, or is the page hidden until one operator is set up? | Katell |

## 10. States the block already draws

- **Loading** — skeleton tiles, table and chart.
- **Error** — "We could not load the response times. The reported devices
  themselves are untouched, and operators can still answer them. This is the
  page that failed to load." with Try again.
- **Empty, two kinds** — "Nothing was sent to an operator in the last 30
  days" (with *Show the last 6 months*) and "No reported device has been sent
  yet" (with *Open Control*). Showing the wrong one sends someone through
  every period looking for reports that do not exist.
- **Not connected** — one operator, several, or all of them (§4.7, §6.4).
- **No districts** — the block says what it is waiting for.
- **Nothing rejected** — one line, not five rows of "none".
- **Nothing due yet** — a share with no report to judge says so, not 0 %.
- **Off the city's deadline** — no target anywhere, and the way back (§5).

## 11. Out, on purpose

- **The operator's view**, and operators compared from the operator's side.
  Later, a paid extra, only with three or more operators (statement 7).
- **Editing the target.** Vianova sets it.
- **A list of reports.** Control has it.
- **"Share response times to another page."** Open until someone says who
  reads it (statement 8).
- **Fines or fees** from a missed deadline. The call raised it as a possible
  later module.
- **Fixing or rejecting from the e-mail.** Only if a city asks.
- **Infringements.** The call names two ways to judge an operator: how many
  infringements it has, and how it answers a report. This page is the second.
