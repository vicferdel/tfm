from __future__ import annotations

from uuid import UUID

from app.core.config import settings
from qdrant_client import QdrantClient
from qdrant_client.http.exceptions import UnexpectedResponse
from qdrant_client.http import models as qmodels


class VectorStoreService:
    def __init__(self) -> None:
        self.client = QdrantClient(url=settings.qdrant_url, check_compatibility=False)
        self._initialized = False

    def _ensure_collection(self) -> None:
        if self._initialized:
            return
        collections = {collection.name for collection in self.client.get_collections().collections}
        if settings.qdrant_collection_name in collections:
            self._initialized = True
            return
        try:
            self.client.create_collection(
                collection_name=settings.qdrant_collection_name,
                vectors_config=qmodels.VectorParams(size=settings.embedding_dimension, distance=qmodels.Distance.COSINE),
            )
        except UnexpectedResponse as exc:
            # Another worker may create the collection first between the list and create calls.
            if "already exists" not in str(exc):
                raise
        self._initialized = True

    def upsert_photo_embedding(self, photo_id: UUID, vector: list[float], payload: dict) -> None:
        self._ensure_collection()
        self.client.upsert(
            collection_name=settings.qdrant_collection_name,
            points=[qmodels.PointStruct(id=str(photo_id), vector=vector, payload=payload)],
        )

    def delete_photo_embedding(self, photo_id: UUID) -> None:
        self._ensure_collection()
        self.client.delete(
            collection_name=settings.qdrant_collection_name,
            points_selector=[str(photo_id)],
            wait=True,
        )

    def delete_photo_embeddings(self, photo_ids: list[UUID]) -> None:
        if not photo_ids:
            return
        self._ensure_collection()
        self.client.delete(
            collection_name=settings.qdrant_collection_name,
            points_selector=[str(photo_id) for photo_id in photo_ids],
            wait=True,
        )

    def search_similar(self, vector: list[float], exclude_photo_id: UUID) -> list[dict]:
        self._ensure_collection()
        response = self.client.query_points(
            collection_name=settings.qdrant_collection_name,
            query=vector,
            limit=settings.qdrant_top_k,
        )
        results = response.points
        return [
            {"photo_id": item.id, "score": float(item.score), "payload": item.payload}
            for item in results
            if str(item.id) != str(exclude_photo_id)
        ]

    def search_similar_by_photo_id(self, photo_id: UUID) -> list[dict]:
        self._ensure_collection()
        response = self.client.query_points(
            collection_name=settings.qdrant_collection_name,
            query=str(photo_id),
            limit=settings.qdrant_top_k,
        )
        return [
            {"photo_id": item.id, "score": float(item.score), "payload": item.payload}
            for item in response.points
            if str(item.id) != str(photo_id)
        ]


vector_store_service = VectorStoreService()
