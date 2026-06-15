from __future__ import annotations

from uuid import UUID

from app.core.config import settings
from qdrant_client import QdrantClient
from qdrant_client.http import models as qmodels


class VectorStoreService:
    def __init__(self) -> None:
        self.client = QdrantClient(url=settings.qdrant_url)
        self._initialized = False

    def _ensure_collection(self) -> None:
        if self._initialized:
            return
        collections = {collection.name for collection in self.client.get_collections().collections}
        if settings.qdrant_collection_name in collections:
            self._initialized = True
            return
        self.client.create_collection(
            collection_name=settings.qdrant_collection_name,
            vectors_config=qmodels.VectorParams(size=settings.embedding_dimension, distance=qmodels.Distance.COSINE),
        )
        self._initialized = True

    def upsert_photo_embedding(self, photo_id: UUID, vector: list[float], payload: dict) -> None:
        self._ensure_collection()
        self.client.upsert(
            collection_name=settings.qdrant_collection_name,
            points=[qmodels.PointStruct(id=str(photo_id), vector=vector, payload=payload)],
        )

    def search_similar(self, vector: list[float], exclude_photo_id: UUID) -> list[dict]:
        self._ensure_collection()
        results = self.client.search(
            collection_name=settings.qdrant_collection_name,
            query_vector=vector,
            limit=settings.qdrant_top_k,
        )
        return [
            {"photo_id": item.id, "score": float(item.score), "payload": item.payload}
            for item in results
            if str(item.id) != str(exclude_photo_id)
        ]


vector_store_service = VectorStoreService()
