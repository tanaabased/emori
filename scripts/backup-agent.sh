#!/usr/bin/env bash
set -euo pipefail
umask 077

source "${BASH_SOURCE[0]%/*}/maintenance-report.sh"

report_backup() {
  local result=$? message
  if [ "$result" -eq 0 ]; then
    message='Backup uploaded to Google Drive. Local cleanup and remote retention complete.'
  elif $delivered; then
    message="Backup uploaded to Google Drive; $stage failed. Exit $result."
  else
    message="Backup delivery failed during $stage. Local archive retained if created. Exit $result."
  fi
  maintenance_report backup-agent 'BACKUP AGENT' "$result" "$message" || :
  exit "$result"
}

stage=setup
delivered=false
trap report_backup EXIT

gog=${AGENT_SYSTEM_GOG:?}
stage='destination verification'
folder=1rSRlVHUrApaqxpNZVAO_IXnVuVhdiZVV
# The archive contains private agent state; do not upload to a shared drive or public folder.
"$gog" drive get "$folder" --fields id,mimeType,driveId,capabilities,permissions |
  jq -e --arg folder "$folder" '
    .file | .id == $folder and .mimeType == "application/vnd.google-apps.folder" and
    (.driveId | not) and .capabilities.canAddChildren == true and
    (.permissions | length > 0 and all(.[]; .type == "user"))
  ' > /dev/null

stage='archive creation'
printf 'Creating agent backup\n' >&2
created=$(openclaw agent-system backup create --json)
archive=$(jq -er 'select(.status == "created" and .agentId == "emori") | .archive | strings' <<< "$created")
output=$(jq -er '.settings.output | strings | select(startswith("/"))' <<< "$created")
name=${archive##*/}
pattern='[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}-[0-9]{2}-[0-9]{2}-[0-9]{3}Z-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.tar\.gz'
[[ $name =~ ^emori-$pattern$ && $archive == "$output/$name" ]]
[[ -d $output && ! -L $output && -f $archive && ! -L $archive ]]
[[ $output == "$(cd "$output" && pwd -P)" ]]
nightly=emori-nightly-${name#emori-}

stage='upload confirmation'
uploaded=$("$gog" drive upload "$archive" --name "$nightly" --parent "$folder" --mime-type application/gzip)
remote=$(jq -er '.file.id | strings | select(length > 0)' <<< "$uploaded")
delivered=true

stage='local cleanup'
rm -- "$archive"

stage='remote retention'
file_fields='id,name,mimeType,parents,ownedByMe,trashed'
files='[]'
seen='[]'
page=''
# use My Drive only: GoG defaults to allDrives, where DRIVE can return partial search results.
while :; do
  args=(drive ls --parent "$folder" --all-drives=false --query 'trashed = false' --max 100
    --fields "files($file_fields),nextPageToken,incompleteSearch")
  [[ -z $page ]] || args+=(--page "$page")
  listing=$("$gog" "${args[@]}")
  jq -e --argjson seen "$seen" '
    has("files") and (.files == null or (.files | type == "array")) and
    (.incompleteSearch == null or .incompleteSearch == false) and
    (.nextPageToken | type == "string") and
    (if has("has_more") then .has_more == (.nextPageToken != "") else true end) and
    (.nextPageToken == "" or (.nextPageToken as $token | $seen | index($token) == null))
  ' <<< "$listing" >/dev/null
  files=$(jq -c --argjson previous "$files" '$previous + (.files // [])' <<< "$listing")
  page=$(jq -r '.nextPageToken' <<< "$listing")
  [[ -n $page ]] || break
  seen=$(jq -c --arg page "$page" '. + [$page]' <<< "$seen")
done

eligible='
  (.name | test($pattern)) and .ownedByMe == true and
  (.trashed == null or .trashed == false) and
  .mimeType == "application/gzip" and .parents == [$folder]
'
excess=$(jq -cr --arg remote "$remote" --arg nightly "$nightly" \
  --arg pattern "^emori-nightly-$pattern$" --arg folder "$folder" '
    if all(.[]; (.id | type == "string" and length > 0) and (.name | type == "string")) and
       length == (map(.id) | unique | length) then
      map(select('"$eligible"')) |
      if any(.[]; .id == $remote and .name == $nightly) then
        map(select(.id != $remote)) | sort_by(.name, .id) | reverse | .[4:] | .[]
      else error("confirmed upload missing from managed listing")
      end
    else error("invalid or duplicate Drive listing entries")
    end
  ' <<< "$files")
while IFS= read -r candidate; do
  [[ -n $candidate ]] || continue
  id=$(jq -r '.id' <<< "$candidate")
  expected=$(jq -r '.name' <<< "$candidate")
  "$gog" drive get --fields "$file_fields" -- "$id" |
    jq -e --arg id "$id" --arg expected "$expected" \
      --arg pattern "^emori-nightly-$pattern$" --arg folder "$folder" '
        .file | .id == $id and .name == $expected and ('"$eligible"')
      ' >/dev/null
  # GOG drive delete moves items to trash unless --permanent is supplied.
  "$gog" drive delete --force -- "$id" >/dev/null
done <<< "$excess"
