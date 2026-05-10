# tfm.image.gallery

Galería profesional en React + TypeScript + Material UI con grid masonry, visor fullscreen, carga local, OAuth preparado para Google Photos y empaquetado móvil con Capacitor.

## Stack

- React 19
- TypeScript
- MUI 9
- React Router 7
- Zustand
- ESLint 10
- Prettier 3
- Capacitor para Android e iOS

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
pnpm build:mobile
pnpm cap:sync
pnpm cap:android
pnpm cap:ios
pnpm lint
pnpm format
```

## Capacitor

La app web también queda preparada para empaquetarse con Capacitor en Android e iOS usando `dist/` como origen:

```bash
pnpm cap:sync
pnpm cap:android
pnpm cap:ios
```
