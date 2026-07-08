#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

mkdir -p data

if [ ! -s hoyo.curl ]; then
  echo "ERREUR: hoyo.curl est vide ou absent."
  exit 1
fi

node scripts/extract-curl-info.js > data/curl-info.json

ROLE_ID="$(jq -r '.role_id // empty' data/curl-info.json)"
SERVER="$(jq -r '.server // "os_euro"' data/curl-info.json)"
COOKIE="$(jq -r '.cookie // empty' data/curl-info.json)"
COOKIE_LENGTH="$(jq -r '.cookie_length // 0' data/curl-info.json)"

echo "=== Infos détectées depuis hoyo.curl ==="
echo "ROLE_ID: ${ROLE_ID:-inconnu}"
echo "Serveur: ${SERVER:-inconnu}"
echo "Cookie détecté: ${COOKIE_LENGTH} caractères"

if [ -z "$ROLE_ID" ]; then
  echo "ERREUR: impossible de trouver role_id dans hoyo.curl"
  exit 1
fi

if [ -z "$SERVER" ] || [ "$SERVER" = "null" ]; then
  SERVER="os_euro"
fi

echo ""
echo "=== Test du cURL original ==="
bash hoyo.curl > data/basicInfo.json

if ! jq empty data/basicInfo.json >/dev/null 2>&1; then
  echo "ERREUR: le cURL original n'a pas retourné du JSON."
  head -c 500 data/basicInfo.json
  echo ""
  exit 1
fi

jq '{retcode, message, data_keys:(.data | keys? // [])}' data/basicInfo.json

make_ds() {
  local query="$1"

  node - "$query" <<'NODE'
const crypto = require("crypto");

const query = process.argv[2] || "";
const salt = "xV8v4Qu54lUKrEYFZkJhB8cuOh9Asafs";
const t = Math.floor(Date.now() / 1000);
const r = Math.random().toString(36).slice(2, 8);
const c = crypto
  .createHash("md5")
  .update(`salt=${salt}&t=${t}&r=${r}&b=&q=${query}`)
  .digest("hex");

console.log(`${t},${r},${c}`);
NODE
}

call_hoyo() {
  local url="$1"
  local query="$2"
  local ds_value
  ds_value="$(make_ds "$query")"

  curl -sS "${url}?${query}" \
    -H "Cookie: ${COOKIE}" \
    -H "DS: ${ds_value}" \
    -H 'User-Agent: Mozilla/5.0' \
    -H 'Accept: application/json, text/plain, */*' \
    -H 'Referer: https://act.hoyolab.com/' \
    -H 'Origin: https://act.hoyolab.com' \
    -H 'x-rpc-app_version: 2.49.1' \
    -H 'x-rpc-client_type: 5' \
    -H 'x-rpc-language: fr-fr' \
    --compressed
}

echo ""
echo "=== Récupération Index / Bilan Genshin ==="

INDEX_QUERY="avatar_list_type=0&server=${SERVER}&role_id=${ROLE_ID}"

echo "Query index: ${INDEX_QUERY}"

call_hoyo \
  "https://sg-act-public-api.hoyolab.com/event/game_record/genshin/api/index" \
  "$INDEX_QUERY" > data/index.json

jq '{retcode, message, data_keys:(.data | keys? // [])}' data/index.json

echo ""
echo "=== Récupération Carnage chtonien ==="

HARD_QUERY="server=${SERVER}&role_id=${ROLE_ID}"

call_hoyo \
  "https://sg-act-public-api.hoyolab.com/event/game_record/genshin/api/hard_challenge" \
  "$HARD_QUERY" > data/hardChallenge.json

jq '{retcode, message, data_keys:(.data | keys? // [])}' data/hardChallenge.json

echo ""
echo "=== Tentative Daily Note / résine ==="

DAILY_QUERY="server=${SERVER}&role_id=${ROLE_ID}"
DAILY_OK=0

for endpoint in \
  "https://sg-public-api.hoyolab.com/event/game_record/genshin/api/dailyNote" \
  "https://sg-act-public-api.hoyolab.com/event/game_record/genshin/api/dailyNote" \
  "https://api-os-takumi-record.hoyolab.com/game_record/app/genshin/api/dailyNote"
do
  echo "Test: $endpoint"

  call_hoyo "$endpoint" "$DAILY_QUERY" > data/dailyNote.try.json

  if jq empty data/dailyNote.try.json >/dev/null 2>&1; then
    RET="$(jq -r '.retcode // "?"' data/dailyNote.try.json)"
    MSG="$(jq -r '.message // ""' data/dailyNote.try.json)"
    echo "retcode=${RET} message=${MSG}"

    if [ "$RET" = "0" ]; then
      cp data/dailyNote.try.json data/dailyNote.json
      DAILY_OK=1
      break
    fi
  else
    echo "Réponse non JSON"
  fi
done

if [ "$DAILY_OK" != "1" ]; then
  echo '{"retcode":-1,"message":"dailyNote unavailable","data":null}' > data/dailyNote.json
  echo "INFO: dailyNote indisponible."
fi

echo ""
echo "=== Construction du widget ==="
node scripts/build-widget.js
node scripts/patch-carnage.js

echo ""
echo "=== Aperçu widget ==="
cat data/widget.json | jq

echo ""
echo "OK: refresh terminé"
