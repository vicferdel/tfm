# Photo Similarity MVP

MVP full-stack para subir fotografías desde una app React + Capacitor, analizarlas con técnicas de visión por computador y recuperación vectorial, y proponer al usuario qué imágenes podrían ser duplicadas, muy parecidas o de menor calidad.

El proyecto está pensado como base para un TFM de IA aplicado a organización y curación de bibliotecas fotográficas. El objetivo no es borrar automáticamente, sino asistir la toma de decisiones mediante métricas objetivas, embeddings visuales y reglas de negocio explicables.

## Objetivo del sistema

El backend resuelve cuatro problemas principales:

1. Ingesta de imágenes y persistencia de metadatos.
2. Extracción automática de información visual y técnica.
3. Representación semántica de las imágenes mediante embeddings.
4. Agrupación por similitud y generación de sugerencias de revisión.

Desde el punto de vista funcional, el usuario sube una foto, el sistema la analiza, la compara contra el resto de imágenes indexadas y devuelve grupos de fotos relacionadas junto con una recomendación conservadora sobre cuál conviene mantener.

## Arquitectura general

- `src/`: frontend React + Capacitor.
- `backend/`: API FastAPI, lógica de negocio, análisis de imagen y persistencia.
- `postgres`: base de datos relacional para metadatos, grupos, decisiones y sugerencias.
- `redis`: broker/backend de Celery cuando el procesamiento se desacopla de la API.
- `qdrant`: base de datos vectorial para almacenar embeddings y ejecutar búsquedas por similitud.

## APK contra API local con Cloudflare Tunnel

Si quieres que el APK consuma una API que corre en tu propio ordenador, la app ya permite inyectar la URL pública del backend en build time.

### 1. Levanta el backend en local

La API debe quedar accesible en `http://127.0.0.1:8000` o en la URL que pongas en `LOCAL_API_URL`.

### 2. Crea y enruta un tunnel nombrado de Cloudflare

Ejemplo de flujo inicial:

```bash
cloudflared tunnel login
cloudflared tunnel create tfm-api
cloudflared tunnel route dns tfm-api api.vicferdel.org
```

Después exporta las variables que necesita el helper:

```bash
export CLOUDFLARED_TUNNEL_ID=<uuid-del-tunnel>
export CLOUDFLARED_CREDENTIALS_FILE=$HOME/.cloudflared/<uuid-del-tunnel>.json
export CLOUDFLARED_HOSTNAME=api.vicferdel.org
export LOCAL_API_URL=http://127.0.0.1:8000
pnpm run tunnel:api
```

### 3. Genera el APK apuntando al tunnel

```bash
MOBILE_API_BASE_URL=https://api.vicferdel.org/api pnpm run cap:apk:tunnel
```

También puedes copiar [.env.mobile.example](</Users/victor/desarrollo/tfm/.env.mobile.example>) y usar ese valor como referencia para tu hostname final.

## Componentes del backend

### 1. API HTTP con FastAPI

La entrada principal del backend es `backend/app/main.py`. La aplicación:

- crea la instancia de `FastAPI`
- configura CORS
- registra las rutas de la API
- expone los ficheros almacenados localmente mediante `/media`

La estructura principal de rutas está en:

- `backend/app/api/router.py`
- `backend/app/api/routes/photos.py`
- `backend/app/api/routes/similarity.py`
- `backend/app/api/routes/health.py`

### 2. Persistencia relacional con SQLAlchemy

El backend utiliza SQLAlchemy ORM para modelar las entidades de dominio y conectarse a PostgreSQL.

Responsabilidades:

- guardar cada foto subida
- almacenar métricas de calidad
- persistir grupos de similitud
- registrar sugerencias de borrado o revisión
- almacenar decisiones del usuario

La sesión de base de datos se define en `backend/app/db/session.py`, y el esquema ORM principal está en `backend/app/models/photo.py`.

### 3. Procesamiento asíncrono con Celery

El análisis de una foto puede ejecutarse como tarea asíncrona mediante Celery. Esto permite separar la respuesta HTTP de la carga de trabajo pesada.

Piezas principales:

- `backend/app/core/celery_app.py`: configuración de Celery.
- `backend/app/tasks/photo_tasks.py`: tarea `photo.analyze`.
- `backend/app/workers/celery_worker.py`: punto de entrada del worker.

Para demos o despliegues muy simples, el proyecto soporta `USE_EAGER_TASKS=true`, lo que hace que Celery ejecute la tarea dentro del mismo proceso de la API. Esto simplifica la infraestructura a costa de bloquear la respuesta de análisis dentro del servidor.

### 4. Almacenamiento de archivos

Los originales y miniaturas se guardan en disco local:

- `backend/storage/uploads`
- `backend/storage/thumbnails`

La lógica de almacenamiento se encuentra en `backend/app/services/storage.py`.

Flujo:

- se lee el binario subido
- se calcula un `sha256`
- se asigna un nombre único con UUID
- se escribe en disco
- posteriormente se expone una URL interna mediante `/media/...`

### 5. Análisis de imagen

La extracción de características visuales y técnicas se realiza en `backend/app/services/image_analysis.py`.

El análisis actual incluye:

- corrección de orientación mediante EXIF
- generación de miniatura
- extracción de metadatos básicos
- cálculo de nitidez aproximada mediante varianza del Laplaciano
- cálculo de exposición a partir de luminancia media
- puntuación de resolución a partir de megapíxeles
- soporte opcional para BRISQUE como métrica de calidad sin referencia

La salida del análisis se encapsula en `AnalysisArtifacts`, que contiene:

- `metadata`
- `thumbnail_path`
- `blur_score`
- `exposure_score`
- `resolution_score`
- `brisque_score`
- `quality_score`

### 6. Embeddings visuales

La representación vectorial de cada imagen se genera en `backend/app/services/embeddings.py`.

El sistema usa:

- `sentence-transformers`
- modelo CLIP configurable con `CLIP_MODEL_NAME`

Conceptualmente, CLIP proyecta las imágenes a un espacio vectorial donde la cercanía geométrica representa similitud semántica y visual. Esto permite comparar imágenes no solo por metadatos o hash exacto, sino por contenido.

En esta implementación:

- la imagen se abre con Pillow
- se convierte a RGB
- se codifica con `SentenceTransformer`
- el embedding se normaliza
- se devuelve como lista de `float`

### 7. Búsqueda vectorial con Qdrant

Los embeddings se almacenan y consultan en Qdrant a través de `backend/app/services/vector_store.py`.

Responsabilidades:

- crear la colección si no existe
- insertar o actualizar el embedding de una foto
- eliminar embeddings
- consultar vecinos más similares

Cada punto vectorial se guarda junto con metadatos útiles como:

- nombre de archivo
- `quality_score`

La similitud se calcula con distancia coseno, una opción habitual cuando los embeddings ya están normalizados.

### 8. Reglas de negocio para agrupación

La parte más importante del comportamiento del sistema está en `backend/app/services/grouping.py`.

Este servicio transforma una lista de vecinos similares en grupos interpretables por la aplicación:

- `duplicate`
- `similar`
- `related`

Además:

- decide qué foto debería conservarse dentro de un grupo
- marca qué fotos podrían revisarse o descartarse
- evita recomendar borrado cuando una foto está protegida

Se considera protegida una foto si:

- está marcada como favorita
- está marcada como editada
- el usuario decidió `keep`

Para evitar inconsistencias cuando varios procesos recalculan grupos a la vez, el servicio utiliza un `pg_advisory_lock` en PostgreSQL.

## Pipeline completo del backend

El flujo operativo del sistema es el siguiente:

1. El cliente envía una imagen a `POST /api/photos/upload`.
2. La ruta valida que el archivo sea una imagen.
3. `StorageService` guarda el binario en disco y calcula su hash.
4. `PhotoService` crea el registro inicial en PostgreSQL con estado `pending`.
5. Se lanza la tarea `analyze_photo_task`.
6. La tarea marca la foto como `processing`.
7. `ImageAnalysisService` genera miniatura, metadatos y métricas de calidad.
8. `EmbeddingService` calcula el embedding CLIP.
9. `VectorStoreService` guarda el embedding en Qdrant.
10. Qdrant devuelve vecinos similares para esa foto.
11. `PhotoService` persiste métricas y vecinos en PostgreSQL.
12. `GroupingService` recalcula vecinos, grupos y sugerencias.
13. La foto queda en estado `ready`.
14. El frontend consulta listas, grupos y sugerencias a través de la API.

## Funcionamiento interno de cada servicio

### `PhotoService`

Centraliza la lógica de acceso y serialización de entidades.

Responsabilidades principales:

- crear fotos
- consultar fotos individuales o listados
- actualizar estado del procesamiento
- persistir métricas de calidad
- borrar fotos y sus artefactos locales
- transformar modelos ORM en respuestas de la API

También calcula campos derivados útiles para el frontend, como `protected_from_deletion`.

### `ImageAnalysisService`

Implementa la parte de visión clásica y análisis técnico:

- carga segura de imagen
- normalización de orientación
- miniaturas
- extracción de EXIF
- cálculo de calidad visual

El `quality_score` final es una combinación ponderada de:

- nitidez
- exposición
- resolución
- BRISQUE opcional

Esto aporta una señal heurística interpretable, útil para justificar recomendaciones en el contexto del TFM.

### `EmbeddingService`

Se encarga exclusivamente de la codificación semántica de imágenes. Utiliza carga perezosa del modelo para evitar inicializar CLIP antes de la primera inferencia.

### `VectorStoreService`

Actúa como capa de acceso a Qdrant. Se ocupa de la inicialización de la colección y abstrae las operaciones de:

- `upsert`
- `delete`
- consulta de vecinos

### `GroupingService`

Es la capa de razonamiento simbólico del sistema. Parte de similitudes continuas y produce decisiones discretas de negocio:

- qué fotos pertenecen al mismo grupo
- qué tipo de grupo es
- cuál es la mejor imagen del conjunto
- cuáles merecen una sugerencia de revisión

Su comportamiento se basa en umbrales configurables y reglas transparentes, lo que hace la salida más defendible académicamente que una caja negra de decisión final.

## Modelo de datos

La estructura principal del esquema relacional es la siguiente:

### `photos`

Entidad principal del sistema. Guarda:

- identificador UUID
- nombre original
- ruta del original
- ruta de miniatura
- tipo MIME
- tamaño
- ancho y alto
- formato
- fecha de captura
- fecha de subida
- hash SHA-256
- banderas de favorito y edición
- estado de procesamiento
- puntuación de calidad global
- posible error de análisis

### `photo_quality_metrics`

Tabla 1:1 con `photos`. Guarda:

- `blur_score`
- `exposure_score`
- `resolution_score`
- `brisque_score`
- `metadata_json`
- fecha de cómputo

`metadata_json` incluye tanto metadatos de imagen como la lista de vecinos recuperados desde Qdrant.

### `similarity_groups`

Representa cada grupo detectado por el sistema.

Campos clave:

- tipo de grupo
- foto ancla
- foto recomendada para conservar
- marcas temporales

### `similarity_group_items`

Tabla intermedia que vincula fotos con grupos e incorpora:

- `similarity_score`
- posición dentro del grupo
- si es la foto recomendada

### `deletion_suggestions`

Registra recomendaciones no destructivas generadas por el sistema:

- motivo
- confianza
- estado
- relación opcional con un grupo

### `user_decisions`

Persistencia de la supervisión humana:

- `keep`
- `suggest_delete`
- `ignore`

Esta tabla es importante para justificar el carácter asistido del sistema: la decisión final sigue perteneciendo al usuario.

## Criterio de similitud y formación de grupos

El backend no usa un clasificador entrenado para decidir si una imagen debe borrarse. En su lugar, combina:

- embeddings CLIP
- búsqueda aproximada por similitud coseno
- umbrales configurables
- reglas heurísticas de calidad y protección

Los niveles de relación son:

- `duplicate`: similitud muy alta
- `similar`: similitud alta
- `related`: relación más débil, útil para exploración pero no para sugerir borrado

Los umbrales relevantes se configuran en `backend/.env`:

```bash
SIMILARITY_DUPLICATE_THRESHOLD=0.97
SIMILARITY_SIMILAR_THRESHOLD=0.90
BLUR_MIN_SCORE=80
QUALITY_DELETE_MARGIN=0.08
ENABLE_BRISQUE=false
```

### Elección de la mejor foto del grupo

Cuando varias fotos forman un mismo componente de similitud, el sistema las ordena priorizando:

1. decisiones explícitas de `keep`
2. fotos favoritas
3. fotos editadas
4. mayor `quality_score`
5. mayor resolución
6. antigüedad temporal como criterio de desempate

### Generación de sugerencias

Solo se propone revisar o descartar una foto cuando:

- no es la mejor del grupo
- no está protegida
- el grupo no es simplemente `related`
- la diferencia de calidad supera un margen mínimo

Los motivos explicables que puede producir el sistema son:

- `possible_duplicate`
- `less_sharp`
- `lower_resolution`
- `similar_lower_quality`

Este diseño busca equilibrio entre utilidad práctica y explicabilidad, algo especialmente valioso en un TFM.

## Endpoints principales

### Fotos

- `POST /api/photos/upload`: sube una imagen y lanza su análisis.
- `GET /api/photos`: devuelve todas las fotos con estado, métricas y URLs.
- `GET /api/photos/{photo_id}/similar`: devuelve vecinos similares de una foto concreta.
- `DELETE /api/photos/{photo_id}`: elimina la foto, su embedding y sus ficheros locales.
- `POST /api/photos/{photo_id}/decision`: registra una decisión manual del usuario.
- `POST /api/photos/{photo_id}/reanalyze`: vuelve a lanzar el análisis.

### Similitud y sugerencias

- `GET /api/similarity-groups`: lista los grupos detectados.
- `GET /api/deletion-suggestions`: lista las sugerencias generadas.
- `POST /api/similarity-groups/rebuild`: fuerza un recálculo global.

## Variables de entorno

Frontend:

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

Variables relevantes del backend:

```bash
DATABASE_URL=postgresql+psycopg://postgres:postgres@postgres:5432/photos
REDIS_URL=redis://redis:6379/0
QDRANT_URL=http://qdrant:6333
QDRANT_COLLECTION_NAME=photo_embeddings
UPLOAD_DIR=storage/uploads
THUMBNAIL_DIR=storage/thumbnails
CLIP_MODEL_NAME=sentence-transformers/clip-ViT-B-32
USE_EAGER_TASKS=false
QDRANT_TOP_K=20
EMBEDDING_DIMENSION=512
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

Esto levanta:

- `postgres`
- `redis`
- `qdrant`
- `api`
- `worker`

Si tu Docker falla con BuildKit al construir la imagen del backend, prueba:

```bash
DOCKER_BUILDKIT=0 docker compose up --build
```

La imagen del backend usa `python:3.11-slim-bookworm` para evitar incidencias de firma con variantes `trixie`.

API: `http://localhost:8000`

## Despliegue simple para demo

Si el objetivo es una demo barata y sencilla, la opción más práctica es:

- una única VM o EC2
- `docker compose`
- `postgres + redis + qdrant + api`
- sin worker dedicado
- `USE_EAGER_TASKS=true`

De este modo, el backend conserva la arquitectura conceptual del proyecto, pero reduce al mínimo la complejidad operativa.

## Limitaciones actuales

- no hay fine-tuning ni entrenamiento específico del dominio
- el sistema usa reglas heurísticas para la recomendación final
- el almacenamiento de imágenes es local, no distribuido
- `Base.metadata.create_all()` convive con migraciones Alembic, algo aceptable para MVP pero mejorable en producción
- el coste computacional del embedding CLIP puede crecer si aumenta mucho el volumen de imágenes

## Valor académico para el TFM

Este proyecto permite documentar y defender varias contribuciones de IA aplicada:

- uso de modelos multimodales preentrenados para representación visual
- recuperación por similitud mediante búsqueda vectorial
- combinación de señales heurísticas y semánticas para ranking de calidad
- diseño de un sistema asistido, explicable y no destructivo
- integración de técnicas de visión clásica, embeddings y reglas de negocio en un pipeline real

En otras palabras, no es solo una API de subida de ficheros: es un pipeline completo de análisis visual, indexación semántica y apoyo a la decisión humana.
