# Change a workspace skill

Start with [Skill Author](../../skills/skill-author/SKILL.md). Keep `skills/<slug>/`
short, with `name: emori-<slug>` and publisher `tanaab`. Preserve the invocation
prompt and icons in `agents/openai.yaml`. Run `bun run lint:skills`.

For behavior changes, compare a matching request and a near miss using the
[offline cases](../../references/customization-validation.md). Keep drafts offline.
