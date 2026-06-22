from __future__ import annotations

from datetime import datetime
from pathlib import Path
from uuid import UUID

from app.models import (
    DecisionSource,
    DecisionType,
    DeletionSuggestion,
    Photo,
    PhotoQualityMetrics,
    ProcessingStatus,
    SimilarityGroup,
    SimilarityGroupItem,
    UserDecision,
)
from app.schemas.photo import (
    DeletionSuggestionRead,
    PhotoRead,
    QualityMetricsRead,
    SimilarityGroupItemRead,
    SimilarityGroupRead,
)
from app.services.storage import storage_service
from sqlalchemy import delete, desc, select
from sqlalchemy.orm import Session, selectinload


class PhotoService:
    def create_photo(
        self,
        db: Session,
        original_filename: str,
        storage_path: str,
        sha256: str,
        mime_type: str | None,
        file_size_bytes: int,
    ) -> Photo:
        photo = Photo(
            original_filename=original_filename,
            storage_path=storage_path,
            mime_type=mime_type,
            file_size_bytes=file_size_bytes,
            sha256=sha256,
            processing_status=ProcessingStatus.pending,
        )
        db.add(photo)
        db.commit()
        db.refresh(photo)
        return photo

    def get_photo_by_sha256(self, db: Session, sha256: str) -> Photo | None:
        return db.execute(
            select(Photo)
            .where(Photo.sha256 == sha256)
            .options(selectinload(Photo.quality_metrics), selectinload(Photo.decisions))
        ).scalar_one_or_none()

    def get_photo(self, db: Session, photo_id: UUID) -> Photo | None:
        return db.execute(
            select(Photo)
            .where(Photo.id == photo_id)
            .options(selectinload(Photo.quality_metrics), selectinload(Photo.decisions))
        ).scalar_one_or_none()

    def list_photos(self, db: Session) -> list[Photo]:
        return db.execute(
            select(Photo)
            .options(selectinload(Photo.quality_metrics), selectinload(Photo.decisions))
            .order_by(desc(Photo.uploaded_at))
        ).scalars().all()

    def list_groups(self, db: Session) -> list[SimilarityGroup]:
        return db.execute(
            select(SimilarityGroup)
            .options(
                selectinload(SimilarityGroup.items)
                .selectinload(SimilarityGroupItem.photo)
                .selectinload(Photo.quality_metrics),
                selectinload(SimilarityGroup.items)
                .selectinload(SimilarityGroupItem.photo)
                .selectinload(Photo.decisions),
            )
            .order_by(desc(SimilarityGroup.updated_at))
        ).scalars().all()

    def list_ready_photos(self, db: Session) -> list[Photo]:
        return db.execute(
            select(Photo)
            .where(Photo.processing_status == ProcessingStatus.ready)
            .options(selectinload(Photo.quality_metrics), selectinload(Photo.decisions))
        ).scalars().all()

    def list_suggestions(self, db: Session) -> list[DeletionSuggestion]:
        return db.execute(
            select(DeletionSuggestion)
            .options(
                selectinload(DeletionSuggestion.photo).selectinload(Photo.quality_metrics),
                selectinload(DeletionSuggestion.photo).selectinload(Photo.decisions),
            )
            .order_by(desc(DeletionSuggestion.created_at))
        ).scalars().all()

    def create_decision(self, db: Session, photo: Photo, decision_type, note: str | None) -> UserDecision:
        decision = UserDecision(
            photo_id=photo.id,
            decision_type=decision_type,
            source=DecisionSource.user,
            note=note,
            created_at=datetime.utcnow(),
        )
        db.add(decision)
        db.commit()
        db.refresh(decision)
        return decision

    def mark_processing(self, db: Session, photo: Photo) -> None:
        photo.processing_status = ProcessingStatus.processing
        photo.analysis_error = None
        db.add(photo)
        db.commit()

    def mark_analysis_failed(self, db: Session, photo: Photo, error_message: str) -> None:
        photo.processing_status = ProcessingStatus.failed
        photo.analysis_error = error_message[:1000]
        db.add(photo)
        db.commit()

    def upsert_quality_metrics(
        self,
        db: Session,
        photo: Photo,
        *,
        thumbnail_path: str,
        metadata: dict,
        blur_score: float,
        exposure_score: float,
        resolution_score: float,
        brisque_score: float | None,
        quality_score: float,
        neighbors: list[dict],
    ) -> None:
        photo.thumbnail_path = thumbnail_path
        photo.width = metadata["width"]
        photo.height = metadata["height"]
        photo.format = metadata["format"]
        photo.file_size_bytes = metadata["file_size_bytes"]
        photo.captured_at = datetime.fromisoformat(metadata["captured_at"]) if metadata["captured_at"] else None
        photo.quality_score = quality_score
        photo.processing_status = ProcessingStatus.ready
        photo.analysis_error = None
        metrics = photo.quality_metrics or PhotoQualityMetrics(photo_id=photo.id)
        metrics.blur_score = blur_score
        metrics.exposure_score = exposure_score
        metrics.resolution_score = resolution_score
        metrics.brisque_score = brisque_score
        metrics.metadata_json = {**metadata, "neighbors": neighbors}
        metrics.computed_at = datetime.utcnow()
        db.add(photo)
        db.add(metrics)
        db.commit()

    def delete_photo(self, db: Session, photo: Photo) -> None:
        paths_to_remove = [photo.storage_path, photo.thumbnail_path]
        db.execute(delete(DeletionSuggestion))
        db.execute(delete(SimilarityGroupItem))
        db.execute(delete(SimilarityGroup))
        db.delete(photo)
        db.commit()

        for raw_path in paths_to_remove:
            if not raw_path:
                continue
            path = Path(raw_path)
            if path.exists():
                path.unlink()

    def delete_photos(self, db: Session, photos: list[Photo]) -> list[UUID]:
        if not photos:
            return []

        photo_ids = [photo.id for photo in photos]
        paths_to_remove = []
        for photo in photos:
            paths_to_remove.extend([photo.storage_path, photo.thumbnail_path])

        db.execute(delete(DeletionSuggestion))
        db.execute(delete(SimilarityGroupItem))
        db.execute(delete(SimilarityGroup))
        for photo in photos:
            db.delete(photo)
        db.commit()

        for raw_path in paths_to_remove:
            if not raw_path:
                continue
            path = Path(raw_path)
            if path.exists():
                path.unlink()

        return photo_ids

    def list_similar_photos(self, photo: Photo, photos_by_id: dict[UUID, Photo]) -> list[tuple[Photo, float]]:
        if photo.quality_metrics is None:
            return []
        items: list[tuple[Photo, float]] = []
        neighbors = photo.quality_metrics.metadata_json.get("neighbors", [])
        for neighbor in neighbors:
            neighbor_id = UUID(str(neighbor["photo_id"]))
            related_photo = photos_by_id.get(neighbor_id)
            if related_photo is None:
                continue
            score = float(neighbor["score"])
            items.append((related_photo, score))
        return items

    def serialize_photo(self, photo: Photo) -> PhotoRead:
        latest_decision = photo.decisions[-1].decision_type if photo.decisions else None
        quality_metrics = None
        if photo.quality_metrics:
            quality_metrics = QualityMetricsRead.model_validate(photo.quality_metrics, from_attributes=True)
        return PhotoRead(
            id=photo.id,
            original_filename=photo.original_filename,
            image_url=storage_service.build_media_url(photo.storage_path) or "",
            thumbnail_url=storage_service.build_media_url(photo.thumbnail_path),
            mime_type=photo.mime_type,
            file_size_bytes=photo.file_size_bytes,
            width=photo.width,
            height=photo.height,
            format=photo.format,
            captured_at=photo.captured_at,
            uploaded_at=photo.uploaded_at,
            is_favorite=photo.is_favorite,
            is_edited=photo.is_edited,
            processing_status=photo.processing_status,
            quality_score=photo.quality_score,
            analysis_error=photo.analysis_error,
            protected_from_deletion=bool(
                photo.is_favorite or photo.is_edited or latest_decision == DecisionType.keep
            ),
            quality_metrics=quality_metrics,
        )

    def serialize_group(self, group: SimilarityGroup) -> SimilarityGroupRead:
        items = []
        for item in sorted(group.items, key=lambda current: current.rank_in_group):
            items.append(
                SimilarityGroupItemRead(
                    photo=self.serialize_photo(item.photo),
                    similarity_score=item.similarity_score,
                    rank_in_group=item.rank_in_group,
                    is_recommended_keep=item.is_recommended_keep,
                )
            )
        return SimilarityGroupRead(
            id=group.id,
            group_type=group.group_type,
            anchor_photo_id=group.anchor_photo_id,
            recommended_keep_photo_id=group.recommended_keep_photo_id,
            created_at=group.created_at,
            updated_at=group.updated_at,
            items=items,
        )

    def serialize_suggestion(self, suggestion: DeletionSuggestion) -> DeletionSuggestionRead:
        return DeletionSuggestionRead(
            id=suggestion.id,
            photo=self.serialize_photo(suggestion.photo),
            group_id=suggestion.group_id,
            reason_code=suggestion.reason_code,
            reason_text=suggestion.reason_text,
            confidence=suggestion.confidence,
            status=suggestion.status,
            created_at=suggestion.created_at,
            updated_at=suggestion.updated_at,
        )


photo_service = PhotoService()
