# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: why we're building it, for whom, and what counts as success
- `docs/spec.md`: what the app does and how it looks, rule by rule
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far, and how to run it
- `docs/plan.md`: where the code is, and which test proves which rule

## When something new is discovered

At any stage, testing included, ask these in order and stop at the first yes:

1. Does it change why we're building this, for whom, or what counts as success? Start at `docs/intent.md`
2. Would the salesperson notice the difference, in what the app does or how it looks? Start at `docs/spec.md`
3. Does it only change how it's built or tested? Start at `docs/plan.md`
4. None of these: the app doesn't do what the documents say. Fix the code and leave the documents alone

From there work downwards, through intent, spec, plan, tests and code, and change only what's affected. The product owner decides changes to the intent and the spec, before the code changes. Never change the spec just to match what the code does

If it changes the intent and this version doesn't need it, add it under "For a later intent" in `docs/intent.md` and carry on

## Testing

Run `npm test` before you call a change done. It runs every test, ends with a table of what passed and failed, and never touches the salesperson's records. If anything fails, fix the cause and run it again until everything passes. Never skip, loosen or delete a test to get there. Report the table, failures included

While you work, run only the part you're changing:

- Backend: `uv run pytest backend/tests/test_moves.py`
- Frontend: `npm exec -w frontend -- vitest run src/lib`
- In the browser: `npx playwright test e2e/pipeline.spec.ts`

Which test to write:

- A rule, a figure or a date: pytest, beside the others in `backend/tests/`, with a fixed date and no database
- Saving, deleting, or anything that changes several records: pytest, through the API
- How a part of the screen draws or sorts: Vitest, beside the code
- Something a person does across the app: Playwright, in `e2e/`. These are slow, so only for what matters most
- A bug: first a test that fails because of it, then the fix

A new test has to fail when the thing it protects is broken. Check that once, by breaking it on purpose

Update `docs/STATUS.md` when you finish a piece of work
