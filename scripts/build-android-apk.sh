#!/bin/sh

set -eu

if [ -n "${MOBILE_API_BASE_URL:-}" ]; then
  export VITE_API_BASE_URL="$MOBILE_API_BASE_URL"
fi

if [ "${REQUIRE_MOBILE_API_BASE_URL:-0}" = "1" ] && [ -z "${VITE_API_BASE_URL:-}" ]; then
  echo "Define MOBILE_API_BASE_URL o VITE_API_BASE_URL con la URL publica de la API."
  echo "Ejemplo: MOBILE_API_BASE_URL=https://api.vicferdel.org/api pnpm run cap:apk:tunnel"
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

  echo "Generando APK contra: $VITE_API_BASE_URL"
fi

if [ -n "${ANDROID_HOME:-}" ] && [ -d "$ANDROID_HOME" ]; then
  ANDROID_SDK_CANDIDATE="$ANDROID_HOME"
elif [ -n "${ANDROID_SDK_ROOT:-}" ] && [ -d "$ANDROID_SDK_ROOT" ]; then
  ANDROID_SDK_CANDIDATE="$ANDROID_SDK_ROOT"
elif [ -d "$HOME/Library/Android/sdk" ]; then
  ANDROID_SDK_CANDIDATE="$HOME/Library/Android/sdk"
else
  ANDROID_SDK_CANDIDATE=""
fi

if [ -n "$ANDROID_SDK_CANDIDATE" ]; then
  export ANDROID_HOME="$ANDROID_SDK_CANDIDATE"
  export ANDROID_SDK_ROOT="$ANDROID_SDK_CANDIDATE"

  if [ ! -f "android/local.properties" ]; then
    printf 'sdk.dir=%s\n' "$ANDROID_SDK_CANDIDATE" > android/local.properties
    echo "Creado android/local.properties con sdk.dir=$ANDROID_SDK_CANDIDATE"
  fi
fi

if [ -x "/Applications/Android Studio.app/Contents/jbr/Contents/Home/bin/java" ]; then
  JAVA_CANDIDATE="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
elif JAVA_21_HOME=$(/usr/libexec/java_home -v 21 2>/dev/null); then
  JAVA_CANDIDATE="$JAVA_21_HOME"
elif JAVA_17_HOME=$(/usr/libexec/java_home -v 17 2>/dev/null); then
  JAVA_CANDIDATE="$JAVA_17_HOME"
elif [ -n "${JAVA_HOME:-}" ] && [ -x "$JAVA_HOME/bin/java" ]; then
  JAVA_CANDIDATE="$JAVA_HOME"
elif [ -x "$HOME/.sdkman/candidates/java/current/bin/java" ]; then
  JAVA_CANDIDATE="$HOME/.sdkman/candidates/java/current"
else
  JAVA_CANDIDATE=""
fi

if [ -n "$JAVA_CANDIDATE" ]; then
  export JAVA_HOME="$JAVA_CANDIDATE"
  export PATH="$JAVA_HOME/bin:$PATH"
fi

JAVA_VERSION=$(java -version 2>&1 | awk -F'[\".]' '/version/ { if ($2 == 1) print $3; else print $2 }')

if [ -z "$JAVA_VERSION" ] || [ "$JAVA_VERSION" -lt 17 ] || [ "$JAVA_VERSION" -ge 25 ]; then
  echo "Java compatible requerido: 17-24. Version detectada: ${JAVA_VERSION:-desconocida}. Usa JDK 21 o 17."
  exit 1
fi

./scripts/build-mobile.sh
pnpm exec cap sync android

cd android
./gradlew assembleDebug

echo
echo "APK generado en: android/app/build/outputs/apk/debug/app-debug.apk"
