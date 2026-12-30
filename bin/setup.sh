#!/usr/bin/env bash
# Put Polly on a Sprite of her own, or bring one up to date.
#   bin/setup.sh <org> [sprite]
set -euo pipefail
cd "$(dirname "$0")/.."
org=${1:?which Fly.io organisation?}
name=${2:-polly-esther}
nest=/home/sprite/polly
on=(-o "$org" -s "$name")

fly sprites info -o "$org" "$name" >/dev/null 2>&1 ||
  fly sprites create -o "$org" "$name" --skip-console --max-cpus 1 --max-ram-gb 1
fly sprites spend-limit set -o "$org" "$name" "${POLLY_LIMIT:-5}"

fly sprites file push "${on[@]}" -p -r src public package.json "$nest/"
fly sprites exec "${on[@]}" -- sudo chown -R sprite:sprite "$nest"

node_at=$(fly sprites exec "${on[@]}" -- bash -lc 'mise which node 2>/dev/null || command -v node' | tail -1 | tr -d '\r')

# Her front door, which is the Sprite's own address, and a second one only you can open.
fly sprites services register "${on[@]}" http --port 8080 --cwd "$nest" -- "$node_at" src/server.mjs
fly sprites services register "${on[@]}" owner --port 8081 --cwd "$nest" -- "$node_at" src/server.mjs --owner

# Out on the hour through the night, then the news at half past seven. She sleeps in between.
fly sprites automations create "${on[@]}" voyage --cron '0 22-23,0-7 * * *' --timezone "${POLLY_ZONE:-Europe/London}" \
  --exec --after sleep_if_woken --timeout 20m -- "$node_at" "$nest/src/voyage.mjs" --minutes 10
fly sprites automations create "${on[@]}" squawk --cron '30 7 * * *' --timezone "${POLLY_ZONE:-Europe/London}" \
  --exec --after sleep_if_woken --timeout 5m -- "$node_at" "$nest/src/voyage.mjs" --squawk

fly sprites url -o "$org" "$name"
fly sprites services list "${on[@]}"  # the one called owner is where you tell her what you want
echo "Private until you say otherwise:  fly sprites config update -o $org $name --url-auth public"
