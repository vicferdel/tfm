#!/bin/sh

set -eu

if [ -n "${MOBILE_API_BASE_URL:-}" ]; then
  export VITE_API_BASE_URL="$MOBILE_API_BASE_URL"
fi

if [ "${REQUIRE_MOBILE_API_BASE_URL:-0}" = "1" ] && [ -z "${VITE_API_BASE_URL:-}" ]; then
  echo "Define MOBILE_API_BASE_URL o VITE_API_BASE_URL con la URL publica de la API."
  echo "Ejemplo: MOBILE_API_BASE_URL=https://api.vicferdel.org/api pnpm run build:mobile:tunnel"
  exit 1
fi

if [ -n "${VITE_API_BASE_URL:-}" ]; then
  case "$VITE_API_BASE_URL" in
    http://*|https://*) ;;
    *)
      echo "VITE_API_BASE_URL debe empezar por http:// o https://"
      exit 1
      ;;
  esac

  echo "Construyendo la app movil contra: $VITE_API_BASE_URL"
fi

pnpm build
pnpm exec cap sync
