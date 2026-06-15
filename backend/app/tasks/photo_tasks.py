from __future__ import annotations

from pathlib import Path
from uuid import UUID

from app.core.celery_app import celery_app
from app.db.session import SessionLocal
from app.services.embeddings import embedding_service
from app.services.grouping import grouping_service
from app.services.image_analysis import image_analysis_service
from app.services.photo_service import photo_service
from app.services.vector_store import vector_store_service


@celery_app.task(name="photo.analyze")
def analyze_photo_task(photo_id: str) -> None:
    db = SessionLocal()
    try:
        photo = photo_service.get_photo(db, UUID(photo_id))
        if photo is None:
            return
        photo_service.mark_processing(db, photo)
        source_path = Path(photo.storage_path)
        payload = source_path.read_bytes()
        analysis = image_analysis_service.analyze(payload, photo.original_filename, source_path)
        vector = embedding_service.encode_image(source_path)
        vector_store_service.upsert_photo_embedding(
            photo.id,
            vector,
            {
                "filename": photo.original_filename,
                "quality_score": analysis.quality_score,
            },
        )
        neighbors = vector_store_service.search_similar(vector, photo.id)
        photo_service.upsert_quality_metrics(
            db,
            photo,
            thumbnail_path=analysis.thumbnail_path,
            metadata=analysis.metadata,
            blur_score=analysis.blur_score,
            exposure_score=analysis.exposure_score,
            resolution_score=analysis.resolution_score,
            brisque_score=analysis.brisque_score,
            quality_score=analysis.quality_score,
            neighbors=neighbors,
        )
        grouping_service.refresh_neighbors_and_groups(db)
    except Exception as exc:
        if "photo" in locals() and photo is not None:
            photo_service.mark_analysis_failed(db, photo, str(exc))
        raise
    finally:
        db.close()
