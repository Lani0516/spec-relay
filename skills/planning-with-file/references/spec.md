# From an idea to a checkable spec

Use only the parts the task needs. Preserve a supplied format. For a new blank
document, adapt the [short template](../assets/SPEC.template.md). A small change
can fit in a paragraph and two examples.

## Start with a real case

Name the person or consumer, what they do and the observable outcome. For research,
name the question and the evidence that could change the answer. For a document,
identify the reader, use and delivery constraints. Identify what is outside scope.
Distinguish requested behavior from current behavior and proposed implementation.

Read the nearest relevant source first. A failing test, a sample input, a screenshot
or an existing artifact often answers more than a broad interview. Surface conflicts.
If the user wants to explore, share a provisional interpretation and ask about the
highest-impact gap. Respect any requested question format or pacing.

## Find decisions that matter

Walk a normal example and a case likely to change the design. Consider failure,
undo, permissions, accessibility or missing data only where relevant.
Ask about differences the user would notice. When choices change cost, architecture,
contracts or reversibility, give realistic options, their consequences and a reasoned
recommendation. Group related blockers. Skip questions already answered by evidence.

Record a settled choice with a short reason and, when useful, the rejected alternative.
Keep proposals and open questions distinct. Separate confirmed user intent from
implementation choices made under delegated authority. If only a decision blocked
authorized implementation, resume after the answer. A planning-only request stays
in planning even when every question is answered.

## Make success observable

Write each important case as a starting condition, an action and a visible result.
Pair it with a check or source. Use stable labels when linking multiple artifacts.
For visual taste, describe what to inspect and leave human review pending when required.
Avoid inventing numerical targets, features, approvals or tests. If asked for an
implementation plan, derive the smallest ordered work from the criteria and actual
dependencies. Keep it distinct from lasting requirements.

## Example of a revision

A reader taps a map marker on a phone. The old rule opened a page immediately.
The user now wants a preview first so visitors can explore without losing their place.

| Case | Expected result | Evidence |
| --- | --- | --- |
| First tap on A | Preview A, keep the map open | Old direct-open test is obsolete. Test on touch. |
| Tap B while A is selected | Pending choice about switching selection | Ask before implementing this transition. |
| Keyboard opens a link | Existing keyboard behavior remains required | Retain the earlier result for its tested revision. Recheck if shared code changes. |

One useful question is whether tapping B should preview B or open it immediately.
Recommend previewing B for consistency. If the user already specified this rule,
record it and skip the question. Never describe these example checks as executed.
