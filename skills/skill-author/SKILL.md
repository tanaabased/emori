---
name: emori-skill-author
description: EMORI-based authoring, standardization, and validation of EMORI-local skills. Use when a user wants to scaffold, refine, optimize, or validate a skill owned by this workspace.
license: MIT
metadata:
  type: generic
  org: tanaab
  status: complete
  owner: emoriwan
  tags:
    - emoriwan
    - meta
    - skills
  openclaw:
    emoji: '🛠️'
    homepage: https://github.com/tanaabased/emori/tree/main/skills/skill-author
    requires:
      bins:
        - bun
---

# Skill Author

## Modes

Use the advisor’s write, normalize or review mode.

## Scope

Create or review an EMORI workspace skill. Delegate the actual authoring and validation rules to `$tanaab-skill-advisor`.

## Inputs

Target directory, requested behavior and existing skill metadata.

## Workflow

1. Follow `$tanaab-skill-advisor` in the requested mode. Keep the short directory `skills/<slug>/` and public name `emori-<slug>`.
2. Use publisher `tanaab` and pass `--namespace emori` separately. Preserve EMORI's emoji, local artwork, green brand color (`#00c88a`) and invocation prompt. Do not replace existing custom interface metadata with defaults.
3. Run `bun run lint:skills` from the workspace root. For a new skill, try a matching request and a near miss without sending anything.

## Verification

Confirm the workspace validator accepts the skill and rejects a mismatched namespace. Check both icons and referenced files in an isolated copy.

## Failure handling

If required context is missing, identify the gap. Never infer identity or authority.

## Output

Report changed paths, validation results and outstanding manual checks.

## Related skills

`$tanaab-skill-advisor` owns shared skill conventions.
