#!/bin/sh

set -eu

if ! command -v cloudflared >/dev/null 2>&1; then
  echo "cloudflared no esta instalado. En macOS: brew install cloudflared"
  exit 1
fi

if [ -z "${CLOUDFLARED_TUNNEL_ID:-}" ]; then
  echo "Falta CLOUDFLARED_TUNNEL_ID."
  exit 1
fi

if [ -z "${CLOUDFLARED_CREDENTIALS_FILE:-}" ]; then
  echo "Falta CLOUDFLARED_CREDENTIALS_FILE."
  exit 1
fi

if [ -z "${CLOUDFLARED_HOSTNAME:-}" ]; then
  echo "Falta CLOUDFLARED_HOSTNAME."
  echo "Ejemplo: CLOUDFLARED_HOSTNAME=api.vicferdel.org"
  exit 1
fi

LOCAL_API_URL="${LOCAL_API_URL:-http://127.0.0.1:8000}"

TMP_CONFIG=$(mktemp "${TMPDIR:-/tmp}/cloudflared-tfm.XXXXXX.yml")
cleanup() {
  rm -f "$TMP_CONFIG"
}
trap cleanup EXIT INT TERM

cat >"$TMP_CONFIG" <<EOF
tunnel: ${CLOUDFLARED_TUNNEL_ID}
credentials-file: ${CLOUDFLARED_CREDENTIALS_FILE}
ingress:
  - hostname: ${CLOUDFLARED_HOSTNAME}
    service: ${LOCAL_API_URL}
  - service: http_status:404
EOF

echo "Abriendo tunnel hacia ${LOCAL_API_URL} en https://${CLOUDFLARED_HOSTNAME}"
cloudflared tunnel --config "$TMP_CONFIG" run "$CLOUDFLARED_TUNNEL_ID"
