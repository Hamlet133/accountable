# Review policy

Every change is reviewed against this policy before it merges. The reviewer starts fresh, not in the session that wrote the change. It reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these, in this order:

1. **Records:** nothing the salesperson typed can be lost, changed without them knowing, or left half saved. Look hardest at winning, losing, moving back, deleting, clearing and resetting.
2. **Bugs:** the code does what it's meant to, including when something goes wrong: a save that fails, an empty field, two changes at once, midnight.
3. **Security:** no secrets or personal data are exposed, only this computer can reach the app, and text someone typed is never run.
4. **Matches spec.md and plan.md:** the change does what those documents say, with nothing missing and nothing extra. If they disagree, the spec wins. If the code and the spec disagree, report it and don't assume which one is wrong: the product owner decides.
5. **Tests:** every rule that's new or changed has a test that would fail if the rule broke. No test was skipped, loosened or deleted to make the run pass.

## Findings

Each finding says:

- where it is: the file and line
- what goes wrong, as steps someone could follow and what they'd see
- the rule it breaks, by its code, such as W4, if there is one
- whether it was **confirmed**, by running it or following the code all the way through, or is only **suspected**

Look for what would prove a finding wrong before reporting it. Leave out anything that can't be given steps.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change:

- loses or damages records, or shows something as saved when it isn't
- breaks behavior that should work, or a rule in the spec
- shows a wrong figure or date, or the wrong thing to do next
- exposes data, or lets in someone who shouldn't be
- weakens a test, or leaves a new or changed rule without one

A suspected finding can be Important too. It's checked before anything is fixed.

## Nits

A nit is a small point, such as style, naming or a document that's slightly behind, that doesn't block the merge. Report at most five per review, and say how many more there were.

## Not findings

- What the intent or the spec leaves out on purpose, or lists as undecided, such as how records survive a new version (U1 to U5). Do report a change that makes one of these worse.
- Ideas for new features. They go to the product owner, apart from the findings.

## The answer

Start with one line: ready to merge, or how many Important findings to fix first. Then list the Important findings, worst first, then the nits. Say what wasn't checked, and why. If a pass found nothing, say so.
