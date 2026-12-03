# User-facing PR review

Give an independent second opinion on the changed user journey, not a second CI
report. Read the exact PR revision, linked requirements, relevant discussion,
and the changed behavior or copy. Identify the user, what they are trying to do,
and the states the diff actually changes.

- Can they tell what happened, including whether work is pending, failed, or
  complete?
- Can they tell what to do next, particularly when blocked or asked to recover?
- Can they verify that they got the promised outcome, rather than just a receipt
  for an attempt?

Flag consequential gaps on the changed lines. Describe the scenario, what the
user sees or cannot verify, and the smallest useful correction. Leave equivalent
wording and cosmetic preferences alone. Name missing evidence rather than
guessing or claiming a live result. Report when there is no actionable gap in
the inspected scope.

Do not rerun tests, grade coverage, diagnose CI, or broaden the review into a
general audit. Respect Agent System's CI eligibility, revision checks, and
formal review publication rules. Do not approve if required evidence is missing
or CI is not acceptable. The author owns repairs.
