# Photo Similarity MVP

MVP full-stack para subir fotos desde una app Capacitor, analizarlas con modelos preentrenados y proponer qué revisar por duplicado, similitud o peor calidad.

## Arquitectura

- `src/`: app móvil/web con React + Capacitor.
- `backend/`: FastAPI + SQLAlchemy + Celery + Qdrant.
- `postgres`: metadatos, grupos, sugerencias y decisiones.
- `redis`: cola de jobs.
- `qdrant`: búsqueda vectorial por embeddings CLIP.

## Funcionalidad del MVP

- Subida de imágenes desde selección múltiple, carpeta o captura móvil.
- Generación de miniaturas y extracción de metadatos.
- Embeddings visuales con CLIP vía `sentence-transformers`.
- Cálculo de `blur_score`, exposición, resolución y `quality_score`.
- Agrupación por similitud en `duplicate`, `similar` y `related`.
- Sugerencias manuales de revisión, sin borrado automático.

## Variables

Frontend `.env`:

```bash
cp .env.example .env
```

Valores relevantes:

```bash
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id
VITE_API_BASE_URL=http://localhost:8000/api
```

Backend:

```bash
cp backend/.env.example backend/.env
```

Umbrales configurables:

```bash
SIMILARITY_DUPLICATE_THRESHOLD=0.97
SIMILARITY_SIMILAR_THRESHOLD=0.90
BLUR_MIN_SCORE=80
QUALITY_DELETE_MARGIN=0.08
ENABLE_BRISQUE=false
```

## Arranque local

### Frontend

```bash
pnpm install
pnpm dev
```

App web: `http://localhost:5173`

Si necesitas forzar el host explícitamente:

```bash
pnpm dev --host 127.0.0.1
```

### Backend con Docker

```bash
docker compose up --build
```

Si tu Docker falla con BuildKit al construir la imagen del backend, prueba:

```bash
DOCKER_BUILDKIT=0 docker compose up --build
```

La imagen del backend usa `python:3.11-slim-bookworm` para evitar incidencias de firma con variantes `trixie`.

API: `http://localhost:8000`

Endpoints principales:

- `POST /api/photos/upload`
- `GET /api/photos`
- `GET /api/similarity-groups`
- `GET /api/deletion-suggestions`
- `POST /api/photos/{photo_id}/decision`
- `POST /api/photos/{photo_id}/reanalyze`

## Flujo

1. La app sube una imagen al backend.
2. FastAPI guarda el original y crea el registro `Photo`.
3. Celery genera miniatura, metadatos, métricas de calidad y embedding CLIP.
4. El embedding se indexa en Qdrant.
5. El backend recalcula grupos similares y sugerencias de eliminación.
6. La app muestra los grupos detectados y las acciones manuales disponibles.

## Notas

- No hay fine-tuning en esta versión.
- No se elimina ningún archivo automáticamente.
- Google Photos sigue como conector futuro; el flujo operativo del MVP es el backend propio.
- BRISQUE queda soportado por configuración, pero puede mantenerse desactivado para simplificar instalación.
