#!/usr/bin/env bash
# Call one Finava Live harness endpoint.
#
# Fails on a non-2xx rather than passing an error body downstream: a step that
# "succeeds" with an error payload would let the pipeline continue and publish a
# day built on nothing.
set -euo pipefail

METHOD="$1"
PATH_="$2"
BODY="${3:-}"

: "${APP:?FINAVA_APP_URL repository variable is not set}"
: "${LIVE_HARNESS_SECRET:?LIVE_HARNESS_SECRET secret is not set}"

ARGS=(-sS --fail-with-body -X "$METHOD" "$APP$PATH_"
      -H "x-live-secret: $LIVE_HARNESS_SECRET"
      -H "content-type: application/json"
      --max-time 320)

[ -n "$BODY" ] && ARGS+=(-d "$BODY")

curl "${ARGS[@]}"
