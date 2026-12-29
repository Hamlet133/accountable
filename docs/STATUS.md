The MVP is built, following all nine phases in `docs/plan.md`, and `npm test` passes. The checks that need a person are left (see Next).

## Running Accountable

You need [Node.js](https://nodejs.org) 24 or later and [uv](https://docs.astral.sh/uv/getting-started/installation/). In a terminal, in the project's folder:

| Command | What it does |
|---|---|
| `npm run dev` | Starts Accountable and prints the address to open, http://127.0.0.1:5173. The first run fetches what's missing, so it takes longer and needs the internet. Later runs don't. Ctrl+C stops it. |
| `npm run seed` | Replaces everything with fresh sample data. It asks first and keeps a copy. Stop Accountable before you run it. `npm run seed -- --yes` skips the question. |
| `npm test` | Runs every test, which takes about two minutes. It needs Google Chrome, and never touches your records. |

The first start fills Accountable with sample data. To clear it, use "Clear it" at the foot of the sidebar.

## Your records

They're in one file, `accountable.db`, in the `Accountable` folder in your home folder (`C:\Users\<you>\Accountable` on Windows). Clearing the sample data and `npm run seed` each put a copy in its `copies` folder first, named by date and time, such as `accountable 2026-12-26 21.15.04.db`. Copies are never overwritten.

To bring a copy back:

1. Stop Accountable with Ctrl+C.
2. In the `Accountable` folder, rename `accountable.db` to something else, such as `before.db`. If there's a file called `accountable.db-journal`, move it out of the folder.
3. Copy the file you want out of `copies`, and rename it to `accountable.db`.
4. Start Accountable again.

**Don't keep real records in it yet.** How records survive a new version is undecided (U1 to U5 in `docs/spec.md`), so a later version may need the database started again.

## What's done

- **Plan:** `docs/intent.md` is up to date with the spec.
- **Design:** `docs/spec.md` settles the intent's open questions. Its concerns, and the lines marked **[default]**, are for the product owner to check.
- **Mockups:** six looks are in `docs/mockups/`. **E (Sun) is chosen**, and the app follows it. The others are kept for comparison.
- **Build:** the dashboard, organizations, contacts, deals and pipeline, with a page for each record, timelines, the monthly charts, help, a deal's history, and sample data that can be cleared and reset. `docs/plan.md` says where everything is, and which test proves which rule.
- **Look:** the dashboard and the pipeline were measured against mockup E at 1440 and 1280 wide, on the same date, and what differed was fixed. What still differs follows a rule: "Help" on screens with no history (G8), in the same place on every screen (H1).
- **Review:** the branch was reviewed against `docs/REVIEW.md` on December 29, 2026. Its 8 Important findings and one nit are fixed, each with a test. The product owner settled two rules on the way: a win offers a next step whatever its close date (G5), and a deleted sale still counts for its contact (G12).
- **Checked on Windows only.** Mac and Linux are checked when someone has one to hand.

## Next

1. Someone who has never seen Accountable takes the ten-second test on the dashboard (criterion 2).
2. The product owner compares the app with mockup E (criterion 12), and goes through everything with the browser's console open (criterion 13).
3. The branch is merged into `main`.
4. The product owner decides U1 to U5, before keeping real records.
