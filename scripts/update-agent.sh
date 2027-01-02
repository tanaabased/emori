#!/usr/bin/env bash
set -eu

source "${BASH_SOURCE[0]%/*}/maintenance-report.sh"

result=0
step() {
  local label=$1 detail=$2
  shift 2
  if [ "$result" -ne 0 ]; then
    rows+=("| $label | — not run | — |")
  elif "$@" >&2; then
    rows+=("| $label | ✅ complete | $detail |")
  else
    result=$?
    rows+=("| $label | ❌ failed | exit $result |")
  fi
}

rows=()
step repository 'fast-forward-only pull completed.' "${AGENT_SYSTEM_GIT:?}" pull --ff-only
if [ "$result" -eq 0 ]; then
  revision=$("$AGENT_SYSTEM_GIT" rev-parse --short HEAD) || revision=unknown
  if [[ "$revision" =~ ^[0-9a-f]{7,64}$ ]]; then
    rows[0]="| repository | ✅ complete | $revision |"
  fi
fi
step dependencies 'frozen dependencies installed.' bun install --frozen-lockfile --ignore-scripts
step INSTALL 'configuration applied. setup skipped.' openclaw agent-system install --skip-setup

maintenance_report update-agent 'UPDATE AGENT' "$result" \
  '| STEP | STATUS | RESULT |' '| --- | --- | --- |' "${rows[@]}" \
  '| DOCTOR | — not run | not part of this update. |' || :
exit "$result"
