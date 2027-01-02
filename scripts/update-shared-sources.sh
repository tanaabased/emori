#!/usr/bin/env bash
set -eu

source "${BASH_SOURCE[0]%/*}/maintenance-report.sh"

git_launcher=${AGENT_SYSTEM_GIT:?}

update_source() {
  local name=$1 directory=$2
  local revision=— before= detail status rc=0

  if ! cd "$directory"; then
    printf '| %s | ❌ failed | — | checkout unavailable. |\n' "$name"
    return 1
  fi

  before=$("$git_launcher" rev-parse --short HEAD) || before=
  if "$git_launcher" pull --ff-only >&2; then
    revision=$("$git_launcher" rev-parse --short HEAD) || revision=—
    if [[ ! "$revision" =~ ^[0-9a-f]{7,64}$ ]]; then
      revision=—
    elif [[ "$before" =~ ^[0-9a-f]{7,64}$ && "$before" != "$revision" ]]; then
      revision="$before → $revision"
    fi
    if bun install --frozen-lockfile >&2; then
      detail='dependencies installed.'
      if [ "$name" = 'CANON' ]; then
        if bun run build:plugin >&2; then
          detail="$detail plugin built."
        else
          rc=$?
          detail="$detail plugin build failed (exit $rc)."
        fi
      elif [ "$name" = 'AGENT SYSTEM' ]; then
        if bun run sync >&2; then
          detail="$detail build/sync completed."
        else
          rc=$?
          detail="$detail build/sync failed (exit $rc)."
        fi
      fi
    else
      rc=$?
      detail="dependency install failed (exit $rc)."
    fi
  else
    rc=$?
    detail="git pull failed (exit $rc)."
  fi

  status='✅ complete'
  if [ "$rc" -ne 0 ]; then
    status='❌ failed'
  fi
  printf '| %s | %s | %s | %s |\n' "$name" "$status" "$revision" "$detail"
  return "$rc"
}

result=0
canon=$(update_source CANON "$HOME/tanaab/canon") || result=$?
agent_system=$(update_source 'AGENT SYSTEM' "$HOME/tanaab/openclaw-agent-system") || result=$?
maintenance_report update-shared-sources 'UPDATE SOURCES' "$result" \
  '| REPOSITORY | STATUS | REVISION | RESULT |' '| --- | --- | --- | --- |' \
  "$canon" "$agent_system" '' \
  'running GATEWAY activation was not checked. no GATEWAY restart was performed.' || :
exit "$result"
