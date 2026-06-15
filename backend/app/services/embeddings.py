from __future__ import annotations

from pathlib import Path
from threading import Lock

from app.core.config import settings
from PIL import Image
from sentence_transformers import SentenceTransformer


class EmbeddingService:
    _model: SentenceTransformer | None = None
    _lock = Lock()

    def _get_model(self) -> SentenceTransformer:
        if self._model is None:
            with self._lock:
                if self._model is None:
                    self._model = SentenceTransformer(settings.clip_model_name)
        return self._model

    def encode_image(self, image_path: Path) -> list[float]:
        model = self._get_model()
        image = Image.open(image_path).convert("RGB")
        vector = model.encode([image], convert_to_numpy=True, normalize_embeddings=True)[0]
        return vector.astype(float).tolist()


embedding_service = EmbeddingService()
