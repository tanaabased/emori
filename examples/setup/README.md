# Setup

## What this example does

Runs one credential-backed cold install in an isolated OpenClaw profile.
Checks the installed agent and GitHub account, a loaded Canon plugin exposing
skills, manifest-declared models, iMessage routing and send-only messaging, SQLite
vector loading, and that Workshop mode stays unset on first install. Host session visibility and
clean checkouts must survive setup. Agent System owns the required Codex dependency
pair; this scenario checks its requirement rather than adding another pin.

The `--yes` consent applies only to this isolated CI profile. Automatic cron
execution is disabled so registered schedules cannot start model turns during
the checks. A temporary local manifest overlay pauses issue pickup so setup does
not depend on live milestone state; intake lifecycle belongs to Agent System.

## What it doesn't do

Configuration is not execution. This scenario sends no messages, runs no skills
or model turns, and does not test memory indexing or recall. It does not reinstall;
explicit Workshop modes are covered by the [configuration unit tests](../../setup/openclaw-config.spec.js).
[Agent System](https://github.com/tanaabased/openclaw-agent-system/tree/main/examples/os-install-online)
owns credential and intake lifecycle checks. Its
[prerequisite tests](https://github.com/tanaabased/openclaw-agent-system/blob/main/test/codex-plugin-lifecycle.spec.ts)
cover shared plugin ordering and reuse. This example verifies the dependency pair
actually installed on EMORI's runner. Setup and model expectations come from the
manifest. The scenario checks that every declared setup step completes, without
requiring unrelated steps to stay in a particular order.

## Setup

```bash
# should store EMORI's 1Password service account credential in the isolated profile
test -n "${OP_SERVICE_ACCOUNT_TOKEN:-}"
openclaw agent-system credentials set op --from-env

# should prepare EMORI's checked-out workspace
mkdir -p "$HOME/tanaab"
git clone --no-local "$GITHUB_WORKSPACE" "$HOME/tanaab/emori"

# should read expected setup and model declarations from the workspace
cd "$GITHUB_WORKSPACE"
bun --eval '
  import { readFileSync } from "node:fs";
  import { resolve } from "node:path";
  const directory = resolve(".agent-system");
  const yaml = (file) => Bun.YAML.parse(readFileSync(file, "utf8"));
  const manifest = yaml(resolve(directory, "agent.yaml"));
  const setup = ["setup-host", "setup-agent"].flatMap((key) => yaml(resolve(directory, manifest[key].file)).steps.map(({ id }) => id));
  console.log(JSON.stringify({ setup, models: manifest.models, runtime: manifest.agent.runtime }));
' > "${TMPDIR}/setup-expected.json"

# should isolate setup from live issue pickup prerequisites
test ! -e "$GITHUB_WORKSPACE/.agent-system/agent.local.yaml"
cp "$GITHUB_WORKSPACE/examples/setup/setup-overlay.yaml" "$GITHUB_WORKSPACE/.agent-system/agent.local.yaml"

# should start the isolated gateway for session dispatch enrollment
openclaw config set cron.enabled false --strict-json
openclaw config set logging.consoleStyle '"json"' --strict-json
openclaw config set tools.sessions.visibility '"all"' --strict-json
openclaw-gateway start --debug

# should prepare a fresh setup with existing host session visibility
cd "$GITHUB_WORKSPACE"
test ! -e "$HOME/tanaab/canon"
openclaw plugins list --json | jq -e 'all(.plugins[]; .id != "codex")'
```

## Testing

```bash
# should complete all declared EMORI setup tasks
set -euo pipefail
cd "$GITHUB_WORKSPACE"
openclaw agent-system install --yes --json > "${TMPDIR}/setup-install.json" 2> "${TMPDIR}/setup-install.stderr" || {
  printf 'Agent System install exited with status %s\n' "$?" >&2
  exit 1
}
jq -e --slurpfile expected "${TMPDIR}/setup-expected.json" '
  .agentId == "emori" and
  (.blocked == null) and ((.unattempted // []) | length == 0) and
  (.outcomes as $outcomes |
    all($expected[0].setup[]; . as $stepId |
      any($outcomes[]; .component == "setup" and .stepId == $stepId and
        (.status == "updated" or .status == "unchanged")))) and
  all(.outcomes[] | select(.component == "setup"); .status == "updated" or .status == "unchanged")
' "${TMPDIR}/setup-install.json"
test -d "$GITHUB_WORKSPACE/memory"
test -f "$GITHUB_WORKSPACE/MEMORY.md"

# should authenticate to GitHub as EMORI
set -euo pipefail
cd "$GITHUB_WORKSPACE"
openclaw agent-system tool gh -- api user --jq .login 2> "${TMPDIR}/setup-identity.stderr" | grep -Fxq emoriwan

# should expose the checked-out Canon plugin with at least one skill
git -C "$HOME/tanaab/canon" remote get-url origin | grep -Fx 'git@github.com:tanaabased/canon.git'
openclaw plugins inspect tanaab --json | jq -e --arg dist "$HOME/tanaab/canon/dist" '
  .plugin.rootDir == $dist and .install.sourcePath == $dist and
  .plugin.enabled == true and
  .plugin.status == "loaded" and
  (.install.acceptedSurface.skills | length > 0)
'

# should resolve the Codex dependency pair owned by Agent System
openclaw plugins inspect agent-system --json > "${TMPDIR}/agent-system.json"
openclaw plugins inspect codex --json > "${TMPDIR}/codex.json"
node "$GITHUB_WORKSPACE/examples/setup/codex-dependencies.mjs" "${TMPDIR}/agent-system.json" "${TMPDIR}/codex.json"

# should select and bind the manifest-declared models and effort
openclaw config get agents.entries.emori --json | jq -e --slurpfile expected "${TMPDIR}/setup-expected.json" '
  . as $agent |
  .model.primary == $expected[0].models.default.model and
  .thinkingDefault == $expected[0].models.default.effort and
  ([$expected[0].models | .default.model, .low.model, .medium.model, .high.model] | unique |
    all(.[]; . as $model | $agent.models[$model].agentRuntime.id == $expected[0].runtime))
'

# should configure EMORI's execution policy
openclaw config get agents.entries.emori.tools --json | jq -e '
  .profile == "coding" and
  .exec.mode == "auto" and
  (.alsoAllow | index("agent_system_git")) != null and
  (.alsoAllow | index("agent_system_github")) != null and
  (.exec.pathPrepend | length) > 0
'

# should preserve Agent System grants while allowing only message sends
openclaw config get agents.entries.emori.tools --json | jq -e '
  (.alsoAllow | index("message")) != null and
  .message.actions.allow == ["send"] and
  (.message | has("crossContext") | not)
'

# should configure EMORI's iMessage route without changing session scope
openclaw config get channels.imessage --json | jq -e '
  .enabled == true and
  .defaultAccount == "emori" and
  .dmPolicy == "pairing" and
  .groupPolicy == "allowlist" and
  .accounts.emori == {"enabled": true} and
  (has("defaultTo") | not) and
  (has("allowFrom") | not) and
  (.accounts.emori | has("cliPath") | not) and
  (.accounts.emori | has("dbPath") | not)
'
openclaw config get bindings --json | jq -e '
  [.[] | select(.type == "route" and .match.channel == "imessage" and .match.accountId == "emori")] == [{
    "type": "route",
    "agentId": "emori",
    "match": {"channel": "imessage", "accountId": "emori"}
  }]
'
! openclaw config get session.dmScope --json >/dev/null 2>&1

# should leave Workshop mode unset on first install
jq -e '
  ((.skills // {}) | has("workshop") | not) and
  ((.plugins.entries["skill-workshop"].config.autonomous // {}) | has("mode") | not)
' "$OPENCLAW_CONFIG_PATH"

# should preserve collaboration-managed session visibility after workspace setup
openclaw config get tools.sessions.visibility --json | jq -e '. == "all"'

# should configure the installed vector extension
case "$(uname -m)" in
  arm64) SQLITE_VECTOR_PACKAGE="sqlite-vec-darwin-arm64" ;;
  x86_64) SQLITE_VECTOR_PACKAGE="sqlite-vec-darwin-x64" ;;
  *) exit 1 ;;
esac
EXPECTED_VECTOR_EXTENSION="$(npm root --global)/${SQLITE_VECTOR_PACKAGE}/vec0.dylib"
test -f "$EXPECTED_VECTOR_EXTENSION"
node "$GITHUB_WORKSPACE/examples/setup/vector-extension.mjs" "$EXPECTED_VECTOR_EXTENSION"
openclaw config get agents.entries.emori.memory.search.store.vector --json | jq -e \
  --arg extension "$EXPECTED_VECTOR_EXTENSION" \
  '.enabled == true and .extensionPath == $extension'

# should enable shared recall on the first install
shellcheck --version
openclaw config get plugins.entries.active-memory --json | jq -e ' .enabled and .config.enabled'
openclaw config get memory.search --json | jq -e '.enabled and .rememberAcrossConversations'

# should enable private same-agent recall without the legacy memory hook
openclaw config get agents.entries.emori.memory.search.rememberAcrossConversations --json | jq -e '. == true'
openclaw config get agents.entries.emori.memory.search.sources --json | jq -e '. == ["memory", "sessions"]'
openclaw config get agents.entries.emori.memory.search.experimental.sessionMemory --json | jq -e '. == true'
openclaw config get hooks.internal.entries.session-memory.enabled --json | jq -e '. == false'
openclaw hooks list --json | jq -e '
  [.hooks[] | select(.name == "session-memory")] |
  length == 1 and
  .[0].disabled == true and
  .[0].enabledByConfig == false
'

# should leave a valid OpenClaw configuration
openclaw config validate --json | jq -e '.valid == true'

# should preserve EMORI's clean checkouts
rm "$GITHUB_WORKSPACE/.agent-system/agent.local.yaml"
test -z "$(git -C "$GITHUB_WORKSPACE" status --short --untracked-files=all)"
test -z "$(git -C "$HOME/tanaab/emori" status --short --untracked-files=all)"
```

## Cleanup

```bash
# should remove the temporary setup overlay even after a failed assertion
rm -f "$GITHUB_WORKSPACE/.agent-system/agent.local.yaml"
```
