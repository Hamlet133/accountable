# Plan: building the Accountable MVP

How the MVP in `docs/spec.md` gets built: which files, in what order, what could go wrong and how it's proved. Codes such as N3 are the spec's rules. If this plan and the spec disagree, the spec wins, and the plan gets corrected.

All nine phases are built. Where the build turned out differently, this plan has been corrected.

## Before the build starts

### For the product owner

1. **Move the project out of OneDrive.** Done before the build. The course's setup guide says to keep it out of synced folders: the build adds thousands of small files (`node_modules/`, `.venv/`), and syncing can lock them while they're being written.
2. **Records don't survive a change to the tables yet.** U1 to U5 are undecided, so during the build a changed table means starting the database again. Use only sample data until that's settled.

### Cases the spec doesn't settle

The build does the following unless the product owner says otherwise.

| Code | Case | What the build does |
|---|---|---|
| G1 | A deal goes straight from Won to Lost, or back | What the first move changed is put back first, then the new move applies. So a contact who became a customer only through this deal stops being one. |
| G2 | Undo after winning or losing | It puts back everything the move changed: also a probability set by hand, and the card's place. A contact status changed by hand since then stays (W4). Moving the deal back by hand later gives the stage's usual probability (D6). Moves between open stages have no Undo, because dragging the card back does the same. |
| G3 | A deal added straight into Won or Lost moves to an open stage | It never had an open close date, so the date becomes empty. |
| G4 | Two won deals share a contact, and both are moved back | The contact gets the status they had before the first win. The first move back leaves them a customer, because the other deal is still won (W4). |
| G5 | The stage is changed in a deal's form | It's the same move, with the same message, Undo and offers. A close date typed in the same form is kept. |
| G6 | A follow-up on a won deal that's larger than every open deal | Its dot gets the largest size, not a bigger one (F2). |
| G7 | Sample records that stay because the salesperson's own records need them (S5) | They stop counting as sample, so the line offering to clear sample data goes away. |
| G8 | The help button on screens with no history (H3) | It reads "Help" there, and "History and help" on a deal's page, so it never promises something that isn't there. |
| G9 | Expected revenue of the columns and of the whole board | Each is rounded once, half a dollar up, from exact figures. The columns can differ from the total by a dollar or two. |
| G10 | A won deal in the funnel, when it skipped stages or was added straight into Won | It counts at every stage. F5 counts a deal at its furthest open stage, and these may never have had one, so Won could otherwise be larger than the stages before it. |
| G11 | The close date of a won or lost deal is emptied | It can't be. The form says a closed deal needs one, because the monthly charts count by it. A deal added straight into Won or Lost without one gets today. |
| G12 | A won deal's main contact is changed, or the deal is deleted | No contact's status changes. Only winning makes a customer, and only undoing that win, or moving the deal back, takes it away. |
| G13 | A deal's main contact is from another organization | Allowed, because people change jobs (D2). The form lists the organization's own contacts first. |

## 1. Files that change

Everything is new except `AGENTS.md`, `docs/STATUS.md` and this file. `README.md` is the course's and isn't touched. `.gitignore` already covers what the build creates.

### Repo root

| File | What it's for |
|---|---|
| `package.json`, `package-lock.json` | `frontend/` as a workspace, the three commands, and Playwright |
| `pyproject.toml`, `uv.lock`, `.python-version` | Python 3.12 and the backend's packages |
| `playwright.config.ts` | End-to-end tests in the installed Chrome (`channel: 'chrome'`) |
| `scripts/dev.mjs` | Installs what's missing, starts both halves, prints the address, starts the backend again when its code changes, and stops both together |
| `scripts/test.mjs` | Runs every kind of test, even after one fails, and fails if any did |
| `scripts/seed.mjs` | Passes `npm run seed` on to the backend |
| `scripts/shared.mjs` | Finding `uv`, starting programs the same way on Windows, Mac and Linux, and clear messages when Node.js or uv is missing |

The scripts use only what Node.js includes, because `npm run dev` has to work before anything is installed (S2).

### How it runs

| | `npm run dev` | End-to-end tests |
|---|---|---|
| Frontend | Vite on `127.0.0.1:5173`, the address it prints. It passes `/api` on to the backend. | Built once, before the tests. Each backend serves that copy, and sends any page address that isn't a file to `index.html` (R6). |
| Backend | Uvicorn on `127.0.0.1:8000`. `scripts/dev.mjs` starts it again when a file in `backend/app/` changes, because Uvicorn's own way hung on Windows. | One for each test file, on a free port |
| Database | `~/Accountable/accountable.db` | A temporary file for each backend |

If a port is taken, `npm run dev` says which one and stops, rather than moving to another address.

### Backend: `backend/app/`

| Path | What it's for |
|---|---|
| `main.py` | The app: routes, error messages, and serving the built frontend when there is one |
| `config.py` | Settings: where the database is (`ACCOUNTABLE_DB`, otherwise `~/Accountable/accountable.db`) and the port |
| `guard.py` | Q4: only `localhost` and `127.0.0.1` as host, and no requests from other websites |
| `today.py` | Q5: reads the browser's date from the `X-Today` header. A request that needs it and doesn't send it is refused. |
| `tables.py`, `db.py` | The tables, and one function that opens a transaction. Changes take turns through a single lock, because two at once can silently lose one. |
| `running.py` | Holds a lock file beside the database while the app runs (`filelock`). `npm run seed` and a second copy of the app check it. The system lets go of it if the app crashes. |
| `rules/stages.py` | Stages, usual probabilities, open, late (D6, D7) |
| `rules/next_steps.py` | Groups, order, reasons, days until due, the first item, the three beside it, and the 24 for the sunburst (N1 to N8, F2, F8) |
| `rules/moves.py` | What a move changes and what moving back restores (W1 to W6, G1 to G5) |
| `rules/figures.py` | Totals, expected revenue, funnel, months (F3, F5, T8) |
| `rules/checks.py`, `words.py` | What a record may hold (D3, D4, W1, A1), and putting counts and lists into words |
| `refused.py` | A refusal, with the words the screen shows |
| `store/` | Reading and writing, one file per kind of record, plus `timeline.py`, `dashboard.py`, and `log.py` for a deal's stage entries |
| `routes/` | The API, one file per section |
| `sample/data.py`, `fill.py`, `start.py`, `clear.py` | The sample records as days before or after today, filling, filling only a new database, and clearing (S3 to S6) |
| `copies.py` | Making a dated copy of the database with Python's own SQLite backup, which is safe while the app is open. It's the only file that knows the database is SQLite, apart from the address in `config.py`. |
| `seed.py` | `npm run seed` (S7) |

`rules/` holds plain functions: records and a date go in, answers come out. They don't touch the database, the clock or the web, which is what K3 asks for.

### Frontend: `frontend/src/`

| Path | What it's for |
|---|---|
| `main.tsx`, `app/` | Addresses, the sidebar, the top of every page, and the sample data line |
| `api/` | One place that calls the backend, sends today's date and turns failures into messages; the types |
| `styles/tokens.css`, `base.css` | The brand: colors, fonts, sizes, corners. No other file holds a color. |
| `components/` | Button, field, dialog, table, message with Undo, empty screen, label, stage picker |
| `dashboard/` | The page, `Sunburst.tsx`, the first task, a task row, the "what's next?" prompt, the funnel and recent activity |
| `lib/sunburst.ts` | Turns days and values into lines and dots. Drawing only, no rules. |
| `lib/format.ts` | Money and dates (B7) |
| `lib/useAllDrawn.ts` | Long lists draw what can be seen first and the rest right after (Q2) |
| `record/` | What the three record pages share, and the next steps at the top of two of them |
| `organizations/`, `contacts/`, `deals/` | Each section's table, form and record page. `deals/` also has the two monthly charts. Their look is described below. |
| `pipeline/` | The board, a column and a card |
| `timeline/` | The timeline and the activity form |
| `help/` | The help button and its panel, three to five steps for each screen, and a deal's history (H1 to H3) |

### Pages without a mockup

The product owner decided on December 26, 2026 that the Deals page needs no mockup, and is styled like the two in mockup E. The other tables and the record pages follow it.

- **Top of the page:** as on the pipeline. The page's name at 28 px, two figures beside it (on Deals, open pipeline and expected revenue), and on the right the Sea Green "Add deal" and the white help button.
- **Deals, the monthly charts:** side by side, straight on the page with no panel, like the dashboard's funnel. A 16 px heading, this month's figure in JetBrains Mono, thin Midnight marks, square bar ends and hardly any grid. The current month is labeled "so far". At most 150 px high, so five rows of the table fit at 1280 by 720 (T8).
- **The table:** one white panel with 8 px corners. The search box sits above it. Rows are 44 px high and separated by space and a pale background under the pointer, not by lines. Names are semibold, money and dates in JetBrains Mono, and money is lined up on the right.
- **Stage:** its name beside a small square in the stage's color, as the bar does on the pipeline.
- **Late and no next step:** the same red label and dashed circle as on the cards.
- **Record pages:** the record's name as the page's name, the next step at the top in the dashboard's task style, the timeline on the left, and the details on the right.
- **Forms** open in a panel at the side, so the page behind stays in view. Questions before deleting are a small window in the middle.

### Tests

`backend/tests/` (pytest), `*.test.ts(x)` beside the frontend's code (Vitest) and `e2e/` (Playwright). Section 4 lists them.

### Libraries

Versions are the current ones on December 26, 2026.

| For | Library | Why this one |
|---|---|---|
| Addresses | React Router 8 | Every page has its own address (R6) |
| Talking to the backend | TanStack Query 5 | Refreshes data after a change or when the page is looked at again (Q5), and can undo a card move that failed to save (Q3) |
| Tables | TanStack Table 9 | Sorting and searching, with our own look |
| Board | @hello-pangea/dnd 18 | Made for boards with columns. Dragging works from the keyboard and is announced to screen readers without extra work (Q1). |
| Monthly charts | Recharts 3 | Popular, with a line chart and a bar chart |
| Fonts | Fontsource: Instrument Sans, Instrument Serif, JetBrains Mono | Bundled, open license (B1) |
| Backend | FastAPI, SQLAlchemy 2 Core, Uvicorn | The stack |
| Knowing the app is running | filelock 4 | Works the same on Windows, Mac and Linux (S7) |
| Tests | Vitest 5, Testing Library, pytest 9, Playwright 1.66, axe | axe does Q1's contrast check |

The **sunburst** is our own drawing, in SVG. No chart library draws it, and it's little more than an angle and a length for each line. The mockup's `shared/burst.js` shows the arithmetic.

### Data

Dates are kept as dates, money as whole dollars and probability as whole percent. Every record also has `created_on` and `is_sample`.

| Table | Columns | Notes |
|---|---|---|
| `organizations` | name, website, industry, notes | |
| `contacts` | name, email, phone, job_title, organization_id, status, status_before_win | `status_before_win` is set when a win makes them a customer, and emptied when the status is changed by hand. That's all W4 and G4 need. |
| `deals` | name, organization_id, main_contact_id, stage, value, probability, close_date, position | `position` is the place in the column. A move numbers the column again. |
| `activities` | type, contact_id or deal_id, description, happened_on, follow_up, due_on, done_on, created_at | Exactly one of contact and deal, and at least one of description and follow_up (A3) |
| `stage_entries` | deal_id, at, on_date, from_stage, to_stage, changes | `at` is the exact time, in UTC, and only sets the order. `on_date` is the salesperson's date. `changes` lists what else changed: which record, field, before, after, and who did it. Naming the record matters: the deal may have another main contact by the time it's moved back. No route edits or deletes an entry. |
| `settings` | key, value | Remembers that the database was filled once, so a cleared one stays clear (S6) |

SQLite doesn't enforce links between tables unless it's told to with raw SQL, which the stack rules out. So deleting removes or empties linked records itself, in one transaction, and a test looks for leftovers after every kind of deletion.

**Two ways back.** Undo reads the deal's latest entry and puts back what it changed. Moving a deal back to an open stage by hand reads the entry that took it from open to closed, however long ago, and takes the close date and the contact's status from there. After Won, then Lost, then open, those are two different entries. Both ways add an entry of their own.

### API

JSON under `/api`. Every request sends `X-Today`. A refusal says what happened and what to do, in words the screen can show as they are.

| Address | What it does |
|---|---|
| `GET /api/dashboard` | Everything the dashboard shows, in one answer: the counts for the summary, `first`, `beside` (up to three), `groups`, how many are later, `sunburst` (up to 24, the total, and the value the dots are compared with), the two figures, the funnel, recent activity |
| `GET, POST /api/organizations`, `GET, PUT, DELETE /api/organizations/{id}` | The table, the record page, and changes |
| The same for `/api/contacts` and `/api/deals` | Adding a deal can add its organization, contact and next step in the same request (T4) |
| `GET /api/{kind}/{id}/deletion` | What deleting would do (T7) |
| `GET /api/deals/won-by-month` | The two monthly charts (T8) |
| `GET /api/pipeline` | The columns with their cards and figures |
| `GET /api/stages` | The stages with their usual probabilities, for the forms (D6) |
| `GET /api/health` | Whether the backend is ready, for `npm run dev` and the tests |
| `POST /api/deals/{id}/move` | The new stage, and the deal it should sit above (none means the bottom), which stays right even if the board on screen is out of date. Leaving the place out puts it at the top (P6). Answers with the message, what to offer next (W2, W5) and the entry that Undo needs. |
| `POST /api/deals/{id}/undo` | Undoes that entry, if it's still the deal's latest |
| `POST /api/activities`, `PUT, DELETE /api/activities/{id}` | Activities and follow-ups |
| `POST /api/activities/{id}/done`, `/not-done`, `/date` | From the list. Marking done is saved at once. The next follow-up is then added on its own (N7), so closing the page in between loses nothing. |
| `POST /api/deals/{id}/follow-ups/done` | Marks all of a lost deal's follow-ups done (W5) |
| `GET /api/sample`, `POST /api/sample/clear` | How many sample records there are and which would stay, then clearing |

Reasons, groups, totals and messages come from the backend (K2). The screens choose only how to draw them.

## 2. Order of work

Nine phases. The dashboard comes as early as it can, because it's the part that has to be excellent and a usage limit should never cut it short.

**How to work**

- Write the test for a rule before or with the rule, and run the tests as you go.
- A phase is done when its "Done when" is true, `npm test` passes and the screen has been looked at. Then update `docs/STATUS.md`, say in a line that it's a good point to commit, and carry on. Commits are the product owner's. If a usage limit stops the build, `docs/STATUS.md` says where to pick it up.
- Several libraries have new major versions (TanStack Table 9, React Router 8, TypeScript 7, Vitest 5). Read their current documentation before using them, not from memory.
- Keep mockup E open while building a screen.

### Phase 1: The three commands

The root files, a backend that answers `GET /api/health`, a frontend that shows the sidebar, and one test of each kind.

**Done when** a fresh copy of the project, with only Node.js and uv installed, starts with `npm run dev` and prints its address, on this computer too (see Downloads blocked, in Risks); `npm test` runs all three kinds of test and fails if one fails; and Ctrl+C leaves nothing running.

### Phase 2: The rules

`rules/` and its tests, with no database: stages, next steps, moves, figures.

**Done when** every rule in D, N, W, F3, F5 and G1 to G13 that decides something has a test with a fixed date.

### Phase 3: Records, sample data and the API

Tables, `store/`, `routes/`, sample data, clearing, copies and `npm run seed`.

**Done when** the API does everything in the table above, the sample data meets S3 and S4 on any starting date, and a failure halfway through a change leaves nothing changed (K4).

### Phase 4: The dashboard

The brand's tokens, the shell and the components first, then the whole dashboard: the sunburst, the first task, the list, marking done and "what's next?", new dates, the figures, the funnel and recent activity.

The help panel and clearing the sample data come in Phase 8, and the record pages that items open come in Phase 6. Until then their buttons and links lead to a plain "Not built yet".

**Done when** it matches mockup E side by side at 1440 and 1280 wide, the first four items show at 1280 by 720, everything in the list works with the mouse and the keyboard, and 24 lines can still be read.

From here the ten-second test can be done on the real thing, with someone who has never seen it. The build doesn't wait for it.

### Phase 5: The three tables

Organizations, Contacts and Deals, as described in Pages without a mockup: searching, sorting, the status filter, adding, "Save and add another", editing, and deleting with its message.

**Done when** criterion 4 passes after a refresh and a restart, and an organization with deals can't be deleted.

### Phase 6: Record pages and timelines

The three record pages, logging and editing activities, and the timelines. Dashboard items now open the right page.

**Done when** criteria 6 and 9 pass.

### Phase 7: The pipeline

The board, dragging between and inside columns, changing the stage from a card and from the deal's page, winning, losing, Undo, and adding in a column.

**Done when** criteria 7 and 8 pass with real dragging, and a save that fails puts the card back.

### Phase 8: The rest

The two monthly charts on the Deals page, the help panel and the deal's history, empty screens, and clearing the sample data from the app.

**Done when** criteria 5 and 11 pass, and every screen has been seen empty.

### Phase 9: The whole app

The speed test, the contrast check on every screen, the time zone tests, no "Not built yet" left anywhere, instructions in `docs/STATUS.md` for running the app and bringing a copy back, `npm test` in `AGENTS.md`, and a walk through everything with the browser's console open.

**Done when** all of section 4 passes.

If time runs short, cut in this order: the table view of the monthly charts, then the monthly charts, then the finer points of the sunburst (numbers beside small dots, edges between dots). Never the list.

## 3. Risks

### What's most likely to go wrong

| Risk | Why | What the build does about it |
|---|---|---|
| **Winning, losing and moving back** (the riskiest rules) | One move changes up to four things, and they have to be put back correctly, even weeks later | One function decides every move, tested alone with a table of cases, before any screen uses it |
| **Dragging** (the riskiest screen) | Dropping in the right place while columns scroll, and figures that change at once | A library made for boards, tests that really drag, and the backend's answer always replaces what the screen assumed |
| **Downloads blocked** on the product owner's computer | Seen on December 26, 2026. Avast checks secure traffic with a certificate of its own. Windows trusts it, but `uv` doesn't look there, and Anaconda's `SSL_CERT_FILE` points it to a list without it. | If a download by `uv` fails, `scripts/shared.mjs` tries once more with `UV_NATIVE_TLS=1` and without `SSL_CERT_FILE`, for that command only. Tried, and it works. Certificates are always checked: never turn that off. The builder needs the same for `uv add`. |
| **Two saves at once** | A double click, or two tabs. Tried with 8 at a time: 70 of 80 changes were lost, without an error. | One lock for all changes in `db.py`. With it, all 80 were kept. |
| **"What's next?" gets lost** | Marking the first item done refreshes the list, and the next item takes the place where the question should be (N7, F8) | The question holds its place until it's answered or skipped, and only then does the next item move up |
| **OneDrive** locks files | See "Before the build starts" | Move the project first. The database is outside it either way (S1). |
| **"Today" is wrong** | Midnight, time zones, a page left open | One header, no clock in the rules, and tests on both sides of midnight |
| **Sample data ages badly** | It's worked out from the day it's created, and month ends move wins into other months | A test that fills it for every day of two years, one of them a leap year |
| **New library versions** | The builder may remember an older way of using them | Read the current documentation, and pin versions in the lock files |
| **Windows** | Programs start differently, and an open database file can't be replaced | One shared script for starting programs. `npm run seed` refuses while the app runs (S7). |
| **Speed with 5,000 activities** | The dashboard reads from four tables | Few queries, indexes on the links and due dates, and a timed test. 1,000 rows were slow to draw on a busy computer, so a long list draws what can be seen first and the rest right after. The library for the monthly charts loads only on the Deals page. |
| **The sunburst gets crowded** | 24 lines leave little room near the center | Tried on the mockup: 24 can be read, with a few dots touching. Test it with 24 in Phase 4. |

### What this could break

Nothing that exists: there's no app yet. After the first run, the salesperson's records are in the `Accountable` folder in their home folder, and three things touch that folder: the app, `npm run seed` and clearing. The last two always make a copy first. Tests refuse to start if their database would be in that folder.

### Decided against

- **Putting the dashboard first**, before the rules. It would show something sooner, but on made-up answers that then have to be replaced.
- **Working out the restored close date and status when moving back**, from whatever the records say then. Writing down the values before each move is simpler, and stays right after later edits.
- **dnd-kit** for the board. Its stable version was last updated in 2024, its replacement isn't at version 1 yet, and moving a card to another column from the keyboard would take code of our own.
- **A chart library for the sunburst.** None draws it, and bending one into shape is more code than drawing it.
- **A ready-made set of components.** Mockup E has few parts and a look of its own, so most of a kit would be overridden.
- **Working out figures in the browser** for speed. It breaks K2, and the dashboard and the board could then disagree.
- **A special "reset" address for tests.** It would be a way to wipe real data. Each test starts its own backend with its own database instead.
- **A tool for database changes** (such as Alembic). It belongs to U1 to U5, which are undecided.

## 4. Proof

`npm test` runs everything in the first three tables, plus type checking. Each end-to-end test file starts its own backend, on a free port with a temporary database, so files can run side by side and never touch real data. The backend's and the frontend's tests run at the same time. The browser tests come after them, because everything at once overloads a laptop and takes longer. `test_speed.py` and `speed.spec.ts` run last, each alone, so nothing slows them down. The run ends with a table of what passed and failed.

### Backend: `backend/tests/`

| File | What it proves |
|---|---|
| `test_stages.py` | Usual probabilities, one set by hand is kept until the stage changes, Won and Lost fixed, late from the day after the close date, never late without one (D3, D6, D7) |
| `test_next_steps.py` | The four groups and their order, ties by value, contact-only follow-ups last, reasons with a late deal, 7 days against later, the first item, the three beside it, no item twice, and the 24 for the sunburst (N1 to N8, F2, F8) |
| `test_moves.py` | Every pair of stages; close date and contact put back; a status changed by hand stays; two won deals with one contact; Undo; straight into Won or Lost; the main contact changed or deleted between the win and the move back (W1 to W6, G1 to G5, G11, G12) |
| `test_figures.py` | Expected revenue and its rounding, the funnel for skipped, lost and mistakenly won deals, twelve months with empty ones (F3, F5, T8, G9, G10) |
| `test_records.py` | Adding, editing and deleting each kind; what each deletion does and says; no leftovers (T4, T7) |
| `test_timeline.py` | Order, what appears on each page, and no way to edit a stage entry (A1 to A4, R1 to R4, H3) |
| `test_sample.py` | S3 and S4 for every day of two years; clearing keeps the salesperson's own records and what they need; cleared stays clear (S5, S6, G7) |
| `test_seed_and_copies.py` | Asks first, `--yes`, a copy every time, none overwritten, a copy can be brought back, refuses while the app runs (S7, S8) |
| `test_all_or_nothing.py` | A failure in the middle of each change that touches several records leaves nothing changed (K4). Eighty changes sent eight at a time are all kept, also when each one reads before it writes. |
| `test_guard.py` | Other hosts and other websites are refused, and the app listens only on this computer (Q4) |
| `test_speed.py` | Every answer with 500 organizations, 1,000 contacts, 500 deals and 5,000 activities (Q2) |

### Frontend: beside the code

| File | What it proves |
|---|---|
| `lib/sunburst.test.ts` | A line's length follows its days and a dot's area its value; the limits at both ends; none beyond the largest size (F2, G6) |
| `lib/format.test.ts` | Money, dates with and without the year, and singular and plural (B7) |
| `api/client.test.ts` | Today's date is sent, and a failure becomes a message (Q3, Q5) |
| `components/table.test.tsx` | Searching, sorting, and empty cells last (T1, T2) |
| `pipeline/moving.test.ts` | Where a card goes on screen before the backend has answered (P3) |
| `dashboard/*.test.tsx` | Nothing to do, one item, more than four urgent, and no deal at all (N8, F8) |

### End to end: `e2e/`

| File | What it proves | Criterion |
|---|---|---|
| `start.spec.ts` | `npm run dev` starts and opens on the dashboard, with sample data on every screen, and starts the backend again when its code changes | 1 |
| `next-steps.spec.ts` | Every follow-up is listed until done; marking done offers the next; a new date moves it; the sunburst and the list agree; four items show at 1280 by 720 | 3, 10 |
| `records.spec.ts` | Add, search, sort, edit and delete, after a refresh and a restart | 4 |
| `sample.spec.ts` | Clear, restart, still clear, and every empty screen | 5 |
| `pages.spec.ts` | The status filter, linked records, timelines, and Back and refresh | 6, 9 |
| `pipeline.spec.ts` | Dragging between and inside columns, with the mouse and with the keyboard; figures; adding in a column | 7 |
| `winning.spec.ts` | Win, Undo, win again, move back the next day, lose with follow-ups still to do | 8 |
| `figures.spec.ts` | The dashboard's, the board's and the Deals charts' figures against known records, and against each other | 10 |
| `help.spec.ts` | Help on every screen, history on a deal, and nothing opens by itself | 11 |
| `failures.spec.ts` | A failed save says so, keeps what was typed and puts the card back; text that looks like code stays text; only web links open | |
| `midnight.spec.ts` | The browser and the backend in different time zones, just before and after midnight | |
| `speed.spec.ts` | With the same number of records as `test_speed.py`, every screen opens and responds within a second (Q2) | |
| `quality.spec.ts` | Contrast on every screen, the main tasks by keyboard alone, no errors in the console, nothing loaded from the internet | 12, 13 |

### Where every rule goes

| Rules | Built in phase | Proved by |
|---|---|---|
| D1 to D7 | 2, 3 | `test_stages.py`, `test_records.py` |
| A1 to A4 | 3, 6 | `test_records.py`, `test_timeline.py`, `pages.spec.ts` |
| N1 to N8 | 2, 4 | `test_next_steps.py`, `next-steps.spec.ts` |
| W1 to W6 | 2, 7 | `test_moves.py`, `winning.spec.ts` |
| F1, F2, F8 | 2, 4 | `test_next_steps.py`, `sunburst.test.ts`, `next-steps.spec.ts` |
| F3, F5, F6 | 2, 4 | `test_figures.py`, `figures.spec.ts` |
| F4, T8 | 8 | `test_figures.py`, `figures.spec.ts` |
| F7 | | The order for cutting, at the end of section 2 |
| T1 to T5, T7 | 3, 5 | `test_records.py`, `table.test.tsx`, `records.spec.ts` |
| T6 | 5, 7 | `records.spec.ts`, `pipeline.spec.ts` |
| R1 to R6 | 3, 6 | `test_timeline.py`, `pages.spec.ts` |
| P1 to P6 | 7 | `pipeline.spec.ts` |
| H1 to H3 | 8 | `help.spec.ts` |
| E1, E2 | 5, 8 | `sample.spec.ts`, `records.spec.ts` |
| S1 to S8 | 1, 3, 8 | `start.spec.ts`, `test_sample.py`, `test_seed_and_copies.py`, `sample.spec.ts` |
| U1 to U5 | Not built | Undecided |
| B1 to B7 | 4 to 8 | `quality.spec.ts`, `format.test.ts`, and the product owner's eye |
| Q1 to Q6 | 3, 4, 7, 9 | `quality.spec.ts`, `test_speed.py`, `speed.spec.ts`, `failures.spec.ts`, `test_guard.py`, `midnight.spec.ts` |
| K1 to K8 | 1 to 3 | `test_all_or_nothing.py`, and the layout in section 1: only `store/` and `sample/` use the database, only `rules/` decides |

### By people

| Check | Who | When |
|---|---|---|
| The ten-second test (2) | Someone who has never seen Accountable | On mockup E now, and on the app after Phase 4 |
| The look (12) | The product owner, app beside mockup | Any time after Phase 4, and in the Test stage |
| Start on a clean computer, and bring a copy back (1, 5) | Anyone, following only `docs/STATUS.md` | Phase 9 |
| Used end to end (13) | The product owner | Phase 9 |
| A week with real records | Mariusz | After release, once U1 to U5 are settled |

### What isn't proved

- Mac and Linux, until someone has one to hand (K7).
- U1 to U5, which aren't built.
