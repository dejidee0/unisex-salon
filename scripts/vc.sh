#!/bin/sh
# Vercel, signed in as the owner. An old VERCEL_TOKEN on this PC would override that sign-in, so it is dropped here.
#   sh scripts/vc.sh whoami | deploy | inspect <url>
unset VERCEL_TOKEN
export VERCEL_TELEMETRY_DISABLED=1
cd "$(dirname "$0")/.." || exit 1
bin=$(ls -t "$HOME"/AppData/Local/npm-cache/_npx/*/node_modules/vercel/dist/vc.js 2>/dev/null | head -1)
[ -n "$bin" ] || { npx --yes vercel "$@"; exit $?; }
# Some mobile networks cannot reach the API's usual address.
if curl -s -o /dev/null -m 6 https://api.vercel.com/; then exec node "$bin" "$@"; fi
exec node scripts/vercel-route.mjs node "$bin" "$@"
