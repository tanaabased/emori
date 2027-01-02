# Advanced operations

Use these commands to inspect or reconcile the installed workspace. Start with
the [README quickstart](../README.md#quickstart) for initial setup.

## Command cheat sheet

Run individual commands as needed from the installed checkout.

```sh
# validate without applying changes.
openclaw agent-system validate

# apply workspace configuration and run setup.
openclaw agent-system install --yes

# check installed state without changing it.
openclaw agent-system doctor

# skip all setup checks and tasks; this does not establish full setup readiness.
openclaw agent-system install --skip-setup

# confirm the GITHUB identity is emoriwan.
openclaw agent-system tool gh -- api user --jq .login

# check installed schedules after applying automation changes.
openclaw agent-system automations list

# inspect recent backup and update runs.
openclaw agent-system automations runs backup-agent --limit 10
openclaw agent-system automations runs update-shared-sources --limit 10
openclaw agent-system automations runs update-agent --limit 10
```

All three jobs report in **REPORTS → SYSTEM UPDATE**. Avoid editing checkouts
during updates. If an update fails, check its run history and checkout before
retrying. Run Doctor separately to check readiness.

If a backup upload fails, the archive stays local. Review the backup run before
retrying the upload.

## Helpful links

- [Agent System installation](https://github.com/tanaabased/openclaw-agent-system#installation) and [upgrades](https://github.com/tanaabased/openclaw-agent-system/blob/main/UPGRADING.md)
- [Manifest reference](https://github.com/tanaabased/openclaw-agent-system/blob/main/MANIFEST.md)
- [Google onboarding](https://github.com/tanaabased/openclaw-agent-system/blob/main/tools/google/README.md#per-agent-onboarding)
- [Automation commands](https://github.com/tanaabased/openclaw-agent-system/blob/main/CLI.md#openclaw-agent-system-automations-list)
- [Backup configuration](https://github.com/tanaabased/openclaw-agent-system/blob/main/MANIFEST.md#backup) and [backup commands](https://github.com/tanaabased/openclaw-agent-system/blob/main/CLI.md#openclaw-agent-system-backup-create)
