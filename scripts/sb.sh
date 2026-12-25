#!/usr/bin/env bash
# Runs the Supabase CLI against THIS project only. The ref comes from .env; it stops if the name is wrong.
#   scripts/sb.sh query "select 1" | sqlfile path.sql | deploy fn [--no-verify-jwt] | migrate | types
set -euo pipefail
cd "$(dirname "$0")/.."
ref=$(sed -nE 's#^SUPABASE_URL="?https://([a-z0-9]+)\.supabase\.co.*#\1#p' .env)
[ -n "$ref" ] || { echo "SUPABASE_URL is missing or malformed"; exit 1; }
sb() { npx --yes supabase@3.8.0 "$@"; }
stamp=.local/sb-project-ok
if [ "$(cat "$stamp" 2>/dev/null)" != "$ref" ]; then
  sb projects list -o json </dev/null 2>/dev/null | node -e '
    let s=""; process.stdin.on("data",d=>s+=d).on("end",()=>{
      const p=JSON.parse(s.slice(s.indexOf("["))).find(x=>(x.id??x.ref)===process.argv[1]);
      if(p?.name!=="ladyjempire"){console.error("Refusing: .env does not point at the ladyjempire project");process.exit(1)}
    })' "$ref"
  mkdir -p .local; echo "$ref" > "$stamp"
fi
cmd=$1; shift
case "$cmd" in
  query) sb db query --remote="$ref" --yes -o json "$1" </dev/null ;;
  sqlfile) sb db query --remote="$ref" --yes -o json -f "$1" </dev/null ;;
  deploy) sb functions deploy "$@" --remote="$ref" --use-api --yes </dev/null ;;
  undeploy) sb functions delete "$1" --remote="$ref" --yes </dev/null ;;
  raw) sb "$@" --remote="$ref" </dev/null ;;
  *) echo "unknown command"; exit 1 ;;
esac
