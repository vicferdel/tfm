from __future__ import annotations

from collections import defaultdict
from contextlib import contextmanager
from datetime import datetime
from typing import Iterable
from uuid import UUID

from app.core.config import settings
from app.models import (
    DecisionType,
    DeletionSuggestion,
    GroupType,
    Photo,
    ProcessingStatus,
    SimilarityGroup,
    SimilarityGroupItem,
    SuggestionStatus,
)
from app.services.vector_store import vector_store_service
from sqlalchemy import delete, select, text
from sqlalchemy.orm import Session, selectinload

SIMILARITY_REBUILD_LOCK_ID = 20260616


class GroupingService:
    @contextmanager
    def advisory_lock(self, db: Session):
        db.execute(text("SELECT pg_advisory_lock(:lock_id)"), {"lock_id": SIMILARITY_REBUILD_LOCK_ID})
        try:
            yield
        finally:
            db.execute(text("SELECT pg_advisory_unlock(:lock_id)"), {"lock_id": SIMILARITY_REBUILD_LOCK_ID})

    def rebuild_groups(self, db: Session) -> None:
        with self.advisory_lock(db):
            photos = self._load_ready_photos(db)
            self._rebuild_loaded_groups(db, photos)
            db.commit()

    def refresh_neighbors_and_groups(self, db: Session) -> None:
        with self.advisory_lock(db):
            photos = self._load_ready_photos(db)
            for photo in photos:
                if photo.quality_metrics is None:
                    continue
                metadata = dict(photo.quality_metrics.metadata_json or {})
                metadata["neighbors"] = vector_store_service.search_similar_by_photo_id(photo.id)
                photo.quality_metrics.metadata_json = metadata
                db.add(photo.quality_metrics)
            db.flush()
            self._rebuild_loaded_groups(db, photos)
            db.commit()

    def relation_type(self, score: float) -> GroupType | None:
        return self._relation_type(score)

    def _load_ready_photos(self, db: Session) -> list[Photo]:
        photos = db.execute(
            select(Photo)
            .where(Photo.processing_status == ProcessingStatus.ready)
            .options(selectinload(Photo.quality_metrics), selectinload(Photo.decisions))
        ).scalars().all()
        return photos

    def _rebuild_loaded_groups(self, db: Session, photos: list[Photo]) -> None:
        groups = self._build_similarity_groups(photos)
        db.execute(delete(DeletionSuggestion))
        db.execute(delete(SimilarityGroupItem))
        db.execute(delete(SimilarityGroup))
        db.flush()

        for group_payload in groups:
            group = SimilarityGroup(
                group_type=group_payload["group_type"],
                anchor_photo_id=group_payload["anchor_photo_id"],
                recommended_keep_photo_id=group_payload["recommended_keep_photo_id"],
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow(),
            )
            db.add(group)
            db.flush()
            for index, item in enumerate(group_payload["items"], start=1):
                db.add(
                    SimilarityGroupItem(
                        group_id=group.id,
                        photo_id=item["photo"].id,
                        similarity_score=item["score"],
                        rank_in_group=index,
                        is_recommended_keep=item["photo"].id == group_payload["recommended_keep_photo_id"],
                    )
                )
            for suggestion in group_payload["suggestions"]:
                db.add(
                    DeletionSuggestion(
                        photo_id=suggestion["photo"].id,
                        group_id=group.id,
                        reason_code=suggestion["reason_code"],
                        reason_text=suggestion["reason_text"],
                        confidence=suggestion["confidence"],
                        status=SuggestionStatus.pending,
                        created_at=datetime.utcnow(),
                        updated_at=datetime.utcnow(),
                    )
                )
    def _build_similarity_groups(self, photos: list[Photo]) -> list[dict]:
        relation_map: dict[UUID, list[tuple[Photo, float, GroupType]]] = defaultdict(list)
        by_id = {photo.id: photo for photo in photos}

        for photo in photos:
            neighbors = photo.quality_metrics.metadata_json.get("neighbors", []) if photo.quality_metrics else []
            for neighbor in neighbors:
                neighbor_id = UUID(neighbor["photo_id"])
                if neighbor_id not in by_id:
                    continue
                score = float(neighbor["score"])
                relation_type = self._relation_type(score)
                if relation_type is None:
                    continue
                relation_map[photo.id].append((by_id[neighbor_id], score, relation_type))

        visited: set[UUID] = set()
        groups: list[dict] = []
        for photo in photos:
            if photo.id in visited:
                continue
            component = self._collect_component(photo.id, relation_map, visited)
            if len(component) < 2:
                continue
            component_photos = [by_id[photo_id] for photo_id in component]
            group_type = self._group_type(component_photos, relation_map)
            ranked = self._rank_photos(component_photos)
            best_photo = ranked[0]
            items = []
            suggestions = []
            for member in ranked:
                score = self._best_score(member.id, component, relation_map)
                items.append({"photo": member, "score": score})
                if member.id == best_photo.id or self._is_protected(member):
                    continue
                quality_gap = (best_photo.quality_score or 0.0) - (member.quality_score or 0.0)
                if group_type == GroupType.related or quality_gap < settings.quality_delete_margin:
                    continue
                reason_code, reason_text = self._build_reason(member, best_photo, group_type)
                suggestions.append(
                    {
                        "photo": member,
                        "reason_code": reason_code,
                        "reason_text": reason_text,
                        "confidence": min(max(score, 0.0), 1.0),
                    }
                )
            groups.append(
                {
                    "group_type": group_type,
                    "anchor_photo_id": best_photo.id,
                    "recommended_keep_photo_id": best_photo.id,
                    "items": items,
                    "suggestions": suggestions,
                }
            )
        return groups

    def _collect_component(
        self,
        root_photo_id: UUID,
        relation_map: dict[UUID, list[tuple[Photo, float, GroupType]]],
        visited: set[UUID],
    ) -> set[UUID]:
        stack = [root_photo_id]
        component: set[UUID] = set()
        while stack:
            current = stack.pop()
            if current in visited:
                continue
            visited.add(current)
            component.add(current)
            for neighbor, _, relation_type in relation_map.get(current, []):
                if relation_type == GroupType.related:
                    continue
                if neighbor.id not in visited:
                    stack.append(neighbor.id)
        return component

    def _group_type(
        self,
        photos: Iterable[Photo],
        relation_map: dict[UUID, list[tuple[Photo, float, GroupType]]],
    ) -> GroupType:
        strongest = GroupType.related
        photo_ids = {photo.id for photo in photos}
        for photo_id in photo_ids:
            for neighbor, _, relation_type in relation_map.get(photo_id, []):
                if neighbor.id not in photo_ids:
                    continue
                if relation_type == GroupType.duplicate:
                    return GroupType.duplicate
                if relation_type == GroupType.similar:
                    strongest = GroupType.similar
        return strongest

    def _rank_photos(self, photos: list[Photo]) -> list[Photo]:
        def rank_key(photo: Photo) -> tuple:
            latest_decision = photo.decisions[-1].decision_type if photo.decisions else None
            return (
                0 if latest_decision == DecisionType.keep else 1,
                0 if photo.is_favorite else 1,
                0 if photo.is_edited else 1,
                -(photo.quality_score or 0.0),
                -(photo.width or 0) * (photo.height or 0),
                photo.captured_at or photo.uploaded_at,
            )

        return sorted(photos, key=rank_key)

    def _is_protected(self, photo: Photo) -> bool:
        latest_decision = photo.decisions[-1].decision_type if photo.decisions else None
        return photo.is_favorite or photo.is_edited or latest_decision == DecisionType.keep

    def _best_score(
        self,
        photo_id: UUID,
        component: set[UUID],
        relation_map: dict[UUID, list[tuple[Photo, float, GroupType]]],
    ) -> float:
        score = 0.0
        for neighbor, similarity_score, _ in relation_map.get(photo_id, []):
            if neighbor.id in component:
                score = max(score, similarity_score)
        return score

    def _relation_type(self, score: float) -> GroupType | None:
        if score >= settings.similarity_duplicate_threshold:
            return GroupType.duplicate
        if score >= settings.similarity_similar_threshold:
            return GroupType.similar
        if score >= settings.similarity_similar_threshold - 0.08:
            return GroupType.related
        return None

    def _build_reason(self, photo: Photo, best_photo: Photo, group_type: GroupType) -> tuple[str, str]:
        if group_type == GroupType.duplicate:
            return "possible_duplicate", "posible duplicado"
        if (photo.quality_metrics and best_photo.quality_metrics
                and photo.quality_metrics.blur_score < best_photo.quality_metrics.blur_score):
            return "less_sharp", "menos nítida"
        photo_pixels = (photo.width or 0) * (photo.height or 0)
        best_pixels = (best_photo.width or 0) * (best_photo.height or 0)
        if photo_pixels < best_pixels:
            return "lower_resolution", "menor resolución"
        return "similar_lower_quality", "muy parecida a otra mejor"


grouping_service = GroupingService()
