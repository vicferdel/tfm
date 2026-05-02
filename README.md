# Mosaic Gallery

Galería profesional en React + TypeScript + Material UI con grid masonry, visor fullscreen, carga local, OAuth preparado para Google Photos y shell Expo para Android.

## Stack

- React 19
- TypeScript
- MUI 9
- React Router 7
- Zustand
- ESLint 10
- Prettier 3
- Expo 54 en `expo-shell/`

## Arranque

```bash
pnpm install
pnpm dev
```

App web: `http://localhost:5173`

## Variables

```bash
pnpm install
cp .env.example .env
```

Configura:

```bash
VITE_GOOGLE_CLIENT_ID=tu_client_id_google
```

## Scripts

```bash
pnpm dev
pnpm build
pnpm lint
pnpm format
pnpm mobile:start
pnpm mobile:android
```

## APK con Expo

```bash
cd expo-shell
pnpm install
pnpm start
pnpm dlx eas-cli build -p android --profile preview
```

Antes del build define `EXPO_PUBLIC_WEB_URL` apuntando a tu despliegue web o a tu IP local para pruebas internas.
