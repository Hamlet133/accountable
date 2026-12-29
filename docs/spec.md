# Spec: the Accountable MVP

This says what the MVP does and how it should look, precisely enough that two people building from it would build the same product. `docs/intent.md` says why, and `docs/TECH_STACK.md` says what it's built with. How the code is organized belongs in `docs/plan.md`, within the limits set here in How it's built.

How to read it:

- Unmarked lines come from the intent or from the product owner's answers.
- **[default]** fills a gap the intent left. It covers everything after it on that line or in that table cell, and stands unless the product owner changes it.
- **[free]** is left to the designer or builder on purpose.
- Rules have a short code, such as N3, so the plan and the tests can point to them.

## Concerns

### For the product owner to check

1. **Moving in from a spreadsheet is typing.** The final test is a week of real use with real records, but importing is out of scope. The spec makes adding quick instead (T4, T5). If there are more than about 50 records to bring over, reconsider the import.
2. **The stage colors bend the brand.** There are six stages and five brand colors, and the brand makes the fifth, Raspberry, the alert color as well. Won would look like a warning. The spec keeps Raspberry for overdue and late only, and gives Won Midnight and Lost Sea Mist (B3). In the chosen look they appear only on the pipeline, as a bar under each stage's name, so none depends on its color alone and Won doesn't weigh the page down.
3. **Late deals aren't listed for being late.** The intent's list holds follow-ups and deals with no next step. A late deal with a next step appears when that step is due, and its lateness is part of the reason shown (N6).
4. **Undecided: keeping records through updates.** Nothing says yet what happens to real records when a new version changes the database. The product owner will decide later, with the course: Day 3 doesn't cover it, and Week 1 Day 5 brings in database updates with the move to Supabase. U1 to U5 are a proposal, and the MVP doesn't build them. Decide before keeping real records in Accountable.

### Gaps and contradictions found in the intent, and what the spec does

The intent has since been brought up to date where these change what it promises.

| In the intent | The problem | Settled in |
|---|---|---|
| Follow-ups have a date, and the list must say what to do | Nothing recorded what the next step is, only what had happened | A2, A3 |
| "In the order to do it" | The order was never given | N2 |
| Every follow-up "until it's marked done", without overwhelming | Dozens of far-off follow-ups would bury today's | N3 |
| Deleting "says what will happen" to linked records | What happens was never decided | T7 |
| The funnel shows value that "reaches" each stage | Unclear for deals that skip stages, are added midway, are lost or are won by mistake | F5 |
| Clearing leaves every section empty, and the salesperson's own records are kept | Their own deal may belong to a sample organization | S5 |
| No internet needed | The brand's fonts come from Google Fonts, and the first installation needs downloads | B1, S2 |
| One command, for someone non-technical | Node.js and uv must be installed first | S2 |
| Follow the brand | Sea Green, Marigold and Coral are too pale for thin shapes on white, and white text on Raspberry or Cerulean is too faint when small | B2, B4 |
| Late deals "stand out" | The usual colored edge on a card is on the brand's avoid list | B5 |
| Drag a card to change the stage | Dragging can't be the only way, for a trackpad or a keyboard | P6 |
| "Qualified" | It's both a contact's status and a deal's stage | D5 |
| A lost deal | Its follow-ups would stay on the dashboard with nothing to say about them | W5 |
| Every change is kept | Nothing said what happens when a save fails | Q3 |
| Every change is kept | Later versions will change the database, and SQLAlchemy doesn't alter existing tables by itself | Undecided, see concern 4 |
| Figures on the dashboard and the board | If both halves of the app work them out, they can disagree | K2 |
| "Today" | The later host runs on UTC, so its date can differ from the salesperson's | Q5 |

## Decisions

Made by the product owner on December 26, 2026:

- Mariusz sells **services to small businesses**.
- Each follow-up **says what to do**, and marking it done **offers to set the next one**.
- The dashboard's list is ordered **by date, and value breaks ties**.
- An organization **can't be deleted while it has deals**.
- The look is **mockup E**: space, few graphics, and a sunburst of the next steps at the top of the dashboard (Chosen look).
- **Revenue won and deals won by month move to the Deals page**, off the dashboard.

And on December 27, 2026:

- The thirteen cases the plan had settled by itself **become rules** (G1 to G13, in Special cases), with one change: correcting the main contact of a won deal **moves the customer status** to the right person (G12).

Three more questions, open in an earlier version of the intent, keep the answers it suggested: a mistaken win or loss is restored (W4), only a follow-up on the deal itself counts as its next step (N1), and clearing sample data keeps the salesperson's own records (S5).

## The records

[default] The fields marked as required, and the values a new record starts with, are as given below. Every record also keeps the day it was added, and whether it's sample data (S5).

### Organization

Name (required), website, industry, notes. It has many contacts and many deals.

### Contact

Name (required), email, phone, job title, organization, status (Lead, Qualified or Customer; Lead unless changed).

- **D1** [default] The organization is optional, because a lead may be a person whose company isn't known yet.
- **D2** [default] When a contact moves to another organization, their deals stay with the organization they were made with.

### Deal

Name (required), organization (required), main contact, stage (New unless changed), value, probability of close, close date, and its place in its column on the board (P3).

- **D3** [default] The main contact, value and close date can be left empty, so nobody has to invent one. An empty value reads "No value yet" and counts as $0. A deal with no close date is never late.
- **D4** [default] Values are whole US dollars, zero or more. Probabilities are whole percentages from 0 to 100.
- **D5** [default] The Qualified stage and the Qualified status are separate. Moving a deal never changes its contact's status, except when it's won (W2) or that win is taken back (W4, G1).

Each stage's usual probability **[default]**:

| New | Qualified | Proposal | Negotiation | Won | Lost |
|---|---|---|---|---|---|
| 10% | 25% | 50% | 75% | 100% | 0% |

- **D6** A deal takes the new stage's probability when it moves. One set by hand is kept until the stage changes. [default] Won and Lost are fixed at 100% and 0%.
- **D7** New, Qualified, Proposal and Negotiation are the **open** stages. An open deal is **late** when its close date is before today.

### Activity

It belongs to one contact or one deal, and has a type (note, call or email).

- **A1** It can record **what happened**: a description, and when it happened. [default] That can't be in the future.
- **A2** It can carry one **follow-up**: what to do, in a few words ("Send the revised quote"), the date it's due, and whether it's done.
- **A3** [default] It needs at least one of the two. An activity with only a follow-up is a plain next step.
- **A4** [default] Marking a follow-up done keeps it in the timeline with the day it was done. It can be marked not done again.

### Stage entry

Accountable adds one each time a deal changes stage, and one when a deal is added ("Added at Proposal"). It holds when, from which stage, to which stage, who, and what else changed, with the values before and after, which is what W4 puts back. It can't be edited or deleted, and goes only with its deal.

## What needs doing next

This is the part that has to be excellent. It leads the dashboard. Its rules are simple and fixed, with no AI, so the salesperson can always tell why something is there.

- **N1** An open deal has a **next step** when it has at least one follow-up still to do, on the deal itself. [default] An overdue one counts.
- **N2** The list has four groups, in this order. [default] Empty groups aren't shown.

| Group | What's in it | Order inside |
|---|---|---|
| Overdue | Follow-ups due before today | Oldest due date first |
| Today | Follow-ups due today | Largest deal first |
| No next step | Open deals without one | Largest deal first |
| Coming up | Follow-ups due after today | Soonest first |

- Same date: the larger deal comes first. [default] Follow-ups on a contact alone come last.
- **N3** [default] Coming up shows the next 7 days. Later ones sit behind "Show 12 later" in the same place, so every follow-up can be reached without crowding today's.
- **N4** Each item shows what to do and why it's there: "Overdue by 3 days", "Due today", "No next step". [default] It also shows who and which deal it's for, and the deal's value.
- **N5** [default] Each follow-up can be marked done or given a new date from the list. Each deal in No next step can be given one from the list. Clicking an item opens its deal or contact.
- **N6** [default] When the deal is late, the reason says so: "Due today. Deal is 5 days past its close date".
- **N7** Marking a follow-up done offers the next one in the same spot: what to do, and a date. It can be skipped with one click. If the deal is open and nothing else is planned, it then appears under No next step.
- **N8** [default] With nothing to do, the list says so in plain words, and shows the next follow-up that's coming up if there is one.

## Winning and losing

- **W1** Moving a deal to Won or Lost sets its close date to today. It can be corrected by hand. [default] Any day up to today is allowed.
- **W2** Winning also makes the main contact a customer, if there is one, and offers a follow-up to accept, change or dismiss. [default] It suggests "Agree the first step with Dana", due in 7 days.
- **W3** [default] A short message says what changed ("Won. Close date set to today. Dana is now a customer.") with an Undo button. Nothing blocks the screen.
- **W4** Undo, or moving the deal back to an open stage at any later time, puts back the close date it had while open. The contact's status goes back too, and the log keeps both moves. [default] The status stays if it was changed by hand since, or if they're the main contact of another won deal. A follow-up already accepted stays.
- **W5** [default] Losing a deal that still has follow-ups to do offers to mark them all done. Otherwise they stay on the list.
- **W6** [default] A deal can be added straight into Won or Lost with a past close date, so earlier sales can be entered. Its contact becomes a customer if it's won, and a follow-up is offered only when the close date is today.

## Special cases

What happens where two rules above or below meet, or where they leave a case open. The product owner agreed to these on December 27, 2026.

| Code | Case | What happens |
|---|---|---|
| G1 | A deal goes straight from Won to Lost, or back | What the first move changed is put back first, then the new move applies. So a contact who became a customer only through this deal stops being one. |
| G2 | Undo after winning or losing | It puts back everything the move changed: also a probability set by hand, and the card's place. A contact status changed by hand since then stays (W4). Moving the deal back by hand later gives the stage's usual probability (D6). Moves between open stages have no Undo, because dragging the card back does the same. |
| G3 | A deal added straight into Won or Lost moves to an open stage | It never had an open close date, so the date becomes empty. |
| G4 | Two won deals share a contact, and both are moved back | The contact gets the status they had before the first win. The first move back leaves them a customer, because the other deal is still won (W4). |
| G5 | The stage is changed in a deal's form | It's the same move, with the same message, Undo and offers. A close date typed in the same form is kept, and the follow-up is offered whatever that date is: W6's limit to today is only for deals added as won. |
| G6 | A follow-up on a won deal that's larger than every open deal | Its dot gets the largest size, not a bigger one (F2). |
| G7 | Sample records that stay because the salesperson's own records need them (S5) | They stop counting as sample, so the line offering to clear sample data goes away. |
| G8 | The help button on screens with no history (H3) | It reads "Help" there, and "History and help" on a deal's page, so it never promises something that isn't there. |
| G9 | Expected revenue of the columns and of the whole board | Each is rounded once, half a dollar up, from exact figures. The columns can differ from the total by a dollar or two. |
| G10 | A won deal in the funnel, when it skipped stages or was added straight into Won | It counts at every stage. F5 counts a deal at its furthest open stage, and these may never have had one, so Won could otherwise be larger than the stages before it. |
| G11 | The close date of a won or lost deal is emptied | It can't be. The form says a closed deal needs one, because the monthly charts count by it. A deal added straight into Won or Lost without one gets today. |
| G12 | A won deal's main contact is changed | While a deal is won, the customer it made is its main contact. So the new contact becomes a customer, and the one before gets back the status they had before the win. They keep it if it was changed by hand since, or if they're the main contact of another won deal (W4). The message says what changed. With the main contact emptied, only the second half applies. Deleting a won deal changes nobody's status, because the sale did happen. Its main contact then stays a customer, also when another won deal of theirs is moved back later. |
| G13 | A deal's main contact is from another organization | Allowed, because people change jobs (D2). The form lists the organization's own contacts first. |

## Screens

The five sections are always in view in a sidebar on the left, with names as well as icons: Dashboard, Organizations, Contacts, Deals, Pipeline.

### Dashboard

```
+---------------+--------------------------------------------------------+
| Accountable   | Saturday, December 26                            [Help]|
|               | Two things are overdue, and two are due today.         |
| Dashboard     |                                                        |
| Organizations |        \    |    /          Do this first              |
| Contacts      |     o   \   |   /   o       SEND THE                   |
| Deals         |      '---.-----.---'        REVISED QUOTE              |
| Pipeline      |    o----(  TODAY  )----O    Dana Reyes at Harbor Lane  |
|               |      .---'-----'---.        [Mark done] [Change date]  |
|               |     O   /   |   \   o                                  |
|               |        /    |    \          2 Call Helen       $38,000 |
|               |       o     O     o         3 Ask Nina         $32,000 |
|               |  (sunburst of next steps)   4 Call Priya       $16,500 |
|               |                                                        |
|               | No next step  + Monthly bookkeeping   Open pipeline    |
|               |                                       $266,200         |
|               |               + Payroll setup         Expected revenue |
|               |                                       $119,060         |
|               | Coming up     o Agree the start date                   |
| Sample data   |                                       Sales funnel     |
| Clear it      |               o Ask about their setup Recent activity  |
+---------------+--------------------------------------------------------+
```

- **F1** The list takes the most space and the strongest type, with its first item as the largest words on the page (F8). [default] At 1280 by 720, its first four items are visible without scrolling.
- **F2** The **sunburst** shows the next steps as lines from one center. The shorter the line, the sooner it's due. The bigger the dot at its end, the larger the deal. [default] Its other rules:
  - A Marigold circle, the sun, is the time up to today. A follow-up due today ends on its edge and an overdue one ends inside it. Thin circles mark one week and two weeks from today.
  - The scale of days is even. A follow-up more than 7 days overdue, or more than 19 days away, stops at that length.
  - A dot's area follows the deal's value, compared with the largest open deal. A follow-up with no deal, or a deal with no value yet, gets the smallest dot.
  - Lines go clockwise from the top, soonest first. After them come the open deals with no next step, as rings without a line.
  - Overdue dots are Raspberry and the rest are Midnight. The dots of the items beside the sunburst (F8) are numbered from 1, in the order to do them. When a dot is too small for its number, the number sits next to it.
  - It shows at most 24, the first ones in the list's order (N2), and says so: "Showing the first 24 of 61". With more than that, the lines can't be told apart.
  - Where dots touch, an edge in the page's color keeps them apart.
  - Hovering over or focusing on a dot shows what to do, the deal, its value and when it's due. Clicking it opens the deal or contact.
  - One line under it says how to read it. The list holds everything it shows, so nobody needs the graph to work.
- **F3** **Open pipeline** is the total value of open deals. **Expected revenue** is each open deal's value times its probability, added up and rounded to the dollar. Both match the pipeline board's.
- **F4** [default] Hovering over or focusing on a chart shows the exact figure. The monthly charts (T8) can also be read as a table.
- **F5** The **sales funnel** is the visual of the pipeline. It shows the value that reached New, Qualified, Proposal, Negotiation and Won, over all deals. [default] A deal counts at its furthest open stage and every stage before it, so skipped stages still count. A lost deal counts up to the furthest stage it reached, and one added straight into Lost counts at New. Only deals that are won now count at Won. It's drawn as one thin Midnight bar per stage, with its name and figure.
- **F6** **Recent activity** shows the latest activities and stage entries, newest first. [default] It shows 8, each opening its record.
- **F7** If time runs short, F4's table and the finer points of the charts go before anything in N1 to N8.
- **F8** "Do this first" stands to the right of the sunburst. It holds the first item of the list, whichever group it's in, with everything N4 asks for and its buttons in words. [default] Its other rules:
  - Under it are the next items that are overdue or due today, up to three, numbered from 2.
  - Everything else follows below, under the names of its groups. If more than four are overdue or due today, the rest come first there.
  - No item appears twice. When one is done or gets a later date, the next takes its place.
  - For a deal with no next step, the button is "Add next step".
  - With nothing to do, N8's message takes its place, and the sun stands without lines.

### Tables: Organizations, Contacts and Deals

- **T1** Each has a search box, headings that sort when clicked, a button to add a record, and edit and delete on each row. Contacts can also be filtered by status. [default] Clicking a row opens the record.
- **T2** [default] Search covers what's shown in the table, ignores capitals and filters while typing. Empty cells sort last.
- **T3** [default] Columns:

| Organizations | Contacts | Deals |
|---|---|---|
| Name, industry, website, contacts, open deals, open value | Name, organization, job title, email, phone, status | Name, organization, main contact, stage, value, probability, close date, next step |

- **T4** [default] The form for a deal can add a new organization and a new contact without leaving it, and can take a next step.
- **T5** [default] "Save and add another" is on every add form.
- **T6** Late deals stand out and open deals with no next step are marked quietly, in the table and on the cards.
- **T7** Deleting asks first, names the record and says what will happen:

| Deleting | What happens |
|---|---|
| An organization with deals, open or closed | It can't be deleted until they're deleted or moved to another organization. The message links to them. |
| An organization without deals | It goes. Its contacts stay, without an organization. |
| A contact [default] | The activities logged on them go. Their deals stay, without a main contact. |
| A deal | Its log goes. [default] Its activities go too. If it was won, the message says how much won revenue goes with it. |
| An activity | It goes. [default] Its follow-up goes with it. |

- **T8** The Deals page also shows **revenue won by month**, as a line chart, and **deals won by month**, as a bar chart. [default] They cover the last 12 months, the current one included and marked as so far, by close date, and searching the table doesn't change them. They're two charts because dollars and counts don't share a scale. They sit side by side above the table, short enough that at 1280 by 720 the table's first five rows are visible without scrolling.

### Pages for one record

- **R1** An organization's page shows its details, contacts, deals, and one timeline of everything that has happened with any of them.
- **R2** A contact's page shows their details, organization, deals and timeline. [default] The timeline includes what happened on deals where they're the main contact.
- **R3** A deal's page shows its details, organization, main contact, next step and timeline. [default] The next step is at the top.
- **R4** Timelines are newest first. [default] They say which contact or deal each item belongs to. A plain next step sits at the day it was added.
- **R5** An activity can be logged from any contact's or deal's page, and edited or deleted in the timeline.
- **R6** [default] Every page has its own address, so refresh and the browser's Back button work as expected.

### Pipeline

- **P1** Six columns, one per stage. [default] All are visible at 1280 wide without scrolling sideways, and long columns scroll by themselves.
- **P2** A card shows whether its deal is late or has no next step. [default] It also shows the deal's name, organization, value and close date, and clicking it opens the deal.
- **P3** Dragging to another column changes the stage. Dragging within a column changes the place. A card stays where it's dropped.
- **P4** The board shows the total value and expected revenue of open deals. Each open column shows its own. Figures change as the card lands. [default] Every column also shows its number of deals. Won and Lost show their number and value only. These sit in an open heading, with a bar in the stage's color under it.
- **P5** Each column has a way to add a deal at that stage. [default] A new deal goes to the top of its column.
- **P6** [default] The stage can also be changed without dragging, from the card and from the deal's page. The card then goes to the top of its new column.

### History and help

- **H1** One small button, in the same place on every screen, opens history and help. Nothing opens by itself. [default] It's in the top right corner and opens a panel at the side.
- **H2** **Help** gives a few short steps for the screen it's opened on, such as "Drag a card to change its stage". [default] Three to five.
- **H3** **History** lists every stage entry of a deal: when, from and to, who, and what else changed. "Who" is "You", or "Accountable" for what it did by itself. It can't be edited. [default] It's there only on a deal's page. Other screens show Help alone.

### Empty screens

- **E1** After clearing, each section says what it's for and what to add first, with the button to do it. [default] Charts say what will appear in them instead of drawing empty axes.
- **E2** [default] A search that finds nothing says so and offers to clear the search.

## Sample data and starting

- **S1** [default] The database and its copies live in an `Accountable` folder in the user's home folder, outside the project. OneDrive doesn't normally sync that folder, and the data survives a fresh download of the project. Tests use their own.
- **S2** Setting up once needs Node.js and uv installed. After that, `npm run dev` is the one command. [default] Its first run fetches what's missing and needs the internet, and later runs don't. It prints the address to open.
- **S3** The sample data suits someone selling services to small businesses. [default] These are websites, bookkeeping, marketing, IT support and training, as projects and retainers of about $2,000 to $50,000, with about 12 organizations in at least 6 industries, 25 contacts, 30 deals and 60 activities.
- **S4** [default] Its dates are set from the day it's created, so the first dashboard shows 2 or 3 follow-ups overdue, 2 today, 2 or 3 open deals with no next step, a few follow-ups this week and later, a few late deals, and wins in most of the past 12 months. Every deal's stage entries agree with its stage. Names are invented, emails use `example.com`, and phone numbers can't be real.
- **S5** One action in the app clears the sample data. It asks first, keeps a copy, and removes only sample records. [default] While sample data is present, a quiet line at the foot of the sidebar offers it, and the question says how many records go. A sample record that one of the salesperson's own depends on stays, and the question names it. Sample records they've edited still count as sample, and the question says so.
- **S6** A cleared database stays clear after a restart. Only a new database is filled with sample data.
- **S7** `npm run seed` asks first, keeps a copy, and replaces everything with fresh sample data. [default] If the app is running, it says to stop it first and changes nothing. `npm run seed -- --yes` skips the question, for scripts, and still keeps a copy.
- **S8** `docs/STATUS.md` says how to run the app and how to bring a copy back. [default] Copies are named by date and time and never overwritten.

## Keeping records through updates

**Undecided.** This is a proposal to evaluate later (concern 4). The plan leaves it out until then.

Accountable remembers for the salesperson, so a new version must never cost them a record.

- **U1** [default] A new version keeps every record.
- **U2** [default] The database notes which version it was made for. When a newer version starts, it keeps a copy first, then brings the database up to date by itself. The salesperson has nothing to do.
- **U3** [default] If an update fails, the database stays exactly as it was. The app says so, names the copy, and doesn't run on a half-updated database.
- **U4** [default] An older version of the app won't open a newer database. It says so and changes nothing.
- **U5** [default] Every change to the database's structure is a recorded step in the project, tested on a database from the version before, with records in it. [free] The tool for it.

## Look and feel

The brand skill (`.claude/skills/brand/SKILL.md`) decides. The dataviz and frontend-design skills help where the brand is silent. Light mode only, for a laptop or desktop screen. [default] That means 1280 wide and up.

### Character

Space first. Bauhaus here means one plain graphic, large type, a strict grid, flat color and room around everything, inside the brand. Mockup E in `docs/mockups/` shows it (Chosen look). There are no decorative shapes. [default] The boldness goes in one place, the sunburst and the first task beside it, and everything else stays quiet.

### Brand rules for this product

- **B1** The fonts are bundled with the app, so they work offline. All three have packages under an open license.
  - Instrument Sans: headings and body.
  - JetBrains Mono: numbers. [default] That means money, counts, percentages and dates in tables, charts and figures. Numbers inside a sentence stay in the sentence's font.
  - Instrument Serif: the accent. [default] One line per screen at most, for the dashboard's summary ("Three things are overdue") and the welcome on an empty screen.
  - The sizes are mockup E's. [default] The first task's name is 50 to 64 px, depending on the window's width. The dashboard's summary is 36 px, the main figures 30 px, other tasks' names 17 px and headings 16 px. Nothing is under 12 px.
- **B2** Text is Midnight. [default] Colored text, lines and small shapes on white or on the page use these darker steps, measured against the page background:

| Color | Brand | Lines and small shapes (3:1) | Small text (4.5:1) |
|---|---|---|---|
| Sea Green | `#06D6A0` | `#049E76` | `#037D5D` |
| Marigold | `#FFC145` | `#BD7E00` | `#966400` |
| Coral | `#F78C6B` | `#F35727` | `#CB380B` |
| Cerulean | `#118AB2` | `#118AB2` | `#0F7799` |
| Raspberry | `#EF476F` | `#EF476F` | `#D91342` |

- **B3** [default] Stage colors, the same everywhere they're used:

| New | Qualified | Proposal | Negotiation | Won | Lost |
|---|---|---|---|---|---|
| Sea Green | Marigold | Coral | Cerulean | Midnight | Sea Mist |

  - [default] A stage's name is always beside its color. Marigold and Coral are close enough to be mistaken for each other, and large pale fills need a label and a figure.
  - [default] The dashboard doesn't use stage colors, so its Marigold sun can't be read as Qualified.
  - [default] Figures about won deals use Won's color.
  - [default] Raspberry means overdue or late, and nothing else.
- **B4** Main buttons are Sea Green with Midnight text. [default] "Mark done" on the dashboard is Midnight with white text, so the sunburst keeps the color. Small white text on Raspberry or Cerulean uses the darker steps, `#D91342` and `#0F7799`.
- **B5** [default] Late and overdue use a small filled label with words ("5 days late"). No next step uses plain words and an outline icon, with no color. Color is never the only sign.
- **B6** Panels and cards are rounded, white and without outlines, on `#F0F4F5`. The sidebar is Midnight. The dashboard has no panels: its parts sit straight on the page, with space between them. No border on one edge of a panel, no line across the top of a page, and no gradients as decoration. [default] Every corner is 8 px, except labels, which are 4 px. Bars in charts have square ends.
- **B7** Money shows its currency everywhere, chart axes included: "$12,400", or "$40k" on an axis. [default] Dates read "Dec 28", with the year when it isn't this one.

### Words

Plain business English, short labels, sentence case, no exclamation marks. [default] A button says what it does, and the message after it uses the same word: "Mark done", then "Marked done". Errors say what happened and what to do.

## Quality

- **Q1** [default] Text and controls meet WCAG 2.2 AA contrast. Everything works from the keyboard with a visible focus. Movement is reduced for people who ask their computer for that.
- **Q2** [default] With 500 organizations, 1,000 contacts, 500 deals and 5,000 activities, every screen still opens and responds within a second.
- **Q3** [default] If a save fails, the app says so, keeps what was typed, and puts a moved card back. It never looks saved when it isn't.
- **Q4** [default] The app answers only to the computer it runs on. Text the salesperson types is shown as text and never run, and website links open only `http` and `https` addresses.
- **Q5** [default] "Today" is the date where the salesperson is. The browser sends it, and the backend uses it for every rule that needs a date, so a server in another time zone can't change what's overdue. Only filling in sample data, which no browser asks for, uses the computer's own date. A page left open overnight catches up when it's next looked at.
- **Q6** [default] It's checked in current Chrome.

## How it's built

`docs/TECH_STACK.md` decides the technology, and wins if this section disagrees with it. `docs/plan.md` decides the files and the code. These are the limits both work within.

- **K1** There are two halves: a TypeScript frontend in `frontend/`, using React and Vite, and a Python 3.12 backend in `backend/`, using FastAPI and uv. They meet only at the backend's JSON API, and only the backend touches the database.
- **K2** [default] Every rule lives in the backend, once: what's late, what has no next step, the list's groups, order, reasons and days until due, probabilities, totals, the funnel, and what winning or losing changes. The screens show its answers and never work them out again.
- **K3** [default] Each rule can be run and tested by itself, with a given date and given records, without opening a screen.
- **K4** [default] A change that touches several records happens completely or not at all. Winning a deal saves its stage, close date, contact and stage entry together.
- **K5** Data is kept in a SQLite file through SQLAlchemy Core, with no raw SQL. [default] Nothing relies on a feature only SQLite has, because Supabase comes later. Where the database is kept is a setting, which the tests use too.
- **K6** The tables, the charts and the drag-and-drop board use popular, well-supported libraries. [default] The ones chosen must be able to meet P3 and Q1.
- **K7** `npm run dev`, `npm test` and `npm run seed` work the same on Mac, Linux and Windows.
- **K8** Vitest tests the frontend, pytest the backend, and Playwright Test the whole app in the installed Google Chrome, from `e2e/`. `npm test` runs them all, needs nothing else running, and never touches the salesperson's data.

### Left to the designer and builder

- [free] Which libraries, within K6.
- [free] The names and shape of the API. The plan writes them down, so both halves agree.
- [free] How the screens that have no mockup are laid out, in the same style as mockup E.
- [free] Whether forms open in a panel, a window or a page of their own.
- [free] Icons, spacing, shadows and movement, within the brand and Q1.
- [free] The exact words of help, messages and empty screens, within Words.

## Not in the MVP

Everything the intent lists as out of scope stays out. [default] Also out: a search across all sections, warnings about duplicates, attachments, a trash or general undo beyond W3, and AI of any kind.

## How it's proved

### The intent's success criteria

| Intent criterion | Where | How it's shown |
|---|---|---|
| 1. Starts with one command | S2, S4 | Follow the documentation on a clean computer |
| 2. Ten-second test | N1 to N8, F1 | Someone other than Mariusz looks at the dashboard; first on the mockup, then on the app |
| 3. The list is complete | N1 to N3, N7 | Tests, with follow-ups beyond 7 days included |
| 4. Add, search, sort, edit, delete | T1 to T7 | Tests, with a refresh and a restart |
| 5. Clear, reset, bring back | S5 to S8 | Tests, and following the documentation by hand |
| 6. Filter and linked records | T1, R1, R2 | Tests |
| 7. Pipeline | P1 to P6, D6, T6 | Browser tests that really drag |
| 8. Won and lost | W1 to W6 | Tests, with a mistaken win undone |
| 9. Timelines and log | A1 to A4, R4, H3 | Tests |
| 10. Dashboard and Deals figures | F2 to F6, T8 | Tests that compare them with known records, the length of a line and the size of a dot included |
| 11. Help | H1, H2 | Browser test on every screen |
| 12. Look | B1 to B7 | Screenshots compared with mockup E |
| 13. Used end to end | All | A person goes through everything, with the browser's console open |

### Everything else

| Rules | How it's shown |
|---|---|
| K2, K3 | Backend tests of each rule by itself, and a browser test that the dashboard's and the board's figures agree |
| K4, Q3 | Tests that make a save fail halfway, then check that nothing changed and the screen says so |
| U1 to U4, once decided | Tests that update a database with records in it, make an update fail, and open a newer database |
| Q1 | An automatic contrast check on every screen, and the main tasks done with the keyboard alone |
| Q2 | Timed on a database of that size |
| Q4 | Tests with text that looks like code and links that aren't websites, and a check that other computers can't connect |
| Q5 | Tests with the browser and the backend in different time zones, just before and after midnight |
| Q6, K8 | `npm test`, in the installed Chrome |
| K7 | Checked on Windows. The other systems are checked when someone has one to hand. |

## Chosen look

**Mockup E, Sun**, is the reference for the build: `docs/mockups/e-sun-dashboard.html` and `e-sun-pipeline.html`, each with a screenshot beside it. The product owner chose it on December 26, 2026, out of six. Where it disagrees with a rule in this spec, the rule wins.

How it came about:

| Mockup | What stayed in E |
|---|---|
| A, Desk | The type, the two figures, the narrow funnel and the recent activity on the right, and the group names at the side of the list |
| B, First thing | The dark sidebar, and the first task set far larger than the rest |
| C, Ledger | Nothing |
| D, Bauhaus: B with parts of A, and a shape for each stage | The tighter corners. The shapes were dropped as decoration, and the monthly charts moved to the Deals page (T8). |
| F, Horizon: a half sun inside B's green panel, by stage | Nothing. It was made beside E, as the other answer to the same request. |

What the mockups had to answer:

- **Is what needs doing next the first thing seen?** To be shown by the ten-second test (criterion 2), which needs someone who has never seen it. At 1280 by 720 the first four items are visible, as F1 asks.
- **Do the stage colors work?** Yes, as bars on the pipeline. Won no longer weighs more than the rest.
- **Do six columns fit at 1280 wide?** Yes, without scrolling sideways. Longer deal names, and some dates, take a second line.
- **Is it visually stunning, or only tidy?** The product owner loves it.
- **Does the sunburst hold up on a busy day?** Up to a point. Tried with more records than the sample data has, 24 lines can still be read, with a few dots touching, and 50 can't. That's where F2's limit comes from.

The Deals page, which holds the two monthly charts (T8), has no mockup. The product owner decided on December 26, 2026 that it doesn't need one: it's styled like the dashboard and the pipeline. `docs/plan.md` describes how.
