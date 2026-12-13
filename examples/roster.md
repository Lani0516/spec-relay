# Roster import

A registrar needs one entry per student ID and a way to review conflicting names. This example covers rows with both fields present. Missing values are still undecided.

## Decisions

Keep IDs in first-seen order. Collapse exact duplicates. If an ID has more than one name, withhold every row for that ID and show all its original rows for review. Keeping only the last row would hide evidence of the conflict.

## Acceptance examples

| Input in order | Imported | For review |
| --- | --- | --- |
| B Chen, A Lin, B Chen | B Chen, A Lin | Empty |
| B Chen, A Lin, B Lee | A Lin | B Chen, B Lee |

## Handoff

These are expected results. No importer has been run. Once implementation is authorized, run both examples and compare both output lists. Replace any test that expects the last conflicting name to win.
