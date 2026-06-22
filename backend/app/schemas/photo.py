from __future__ import annotations

from datetime import datetime
from uuid import UUID

from app.models import DecisionType, GroupType, ProcessingStatus, SuggestionStatus
from pydantic import BaseModel, ConfigDict


class QualityMetricsRead(BaseModel):
    blur_score: float
    exposure_score: float
    resolution_score: float
    brisque_score: float | None = None
    metadata_json: dict
    computed_at: datetime


class PhotoRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    original_filename: str
    image_url: str
    thumbnail_url: str | None
    mime_type: str | None
    file_size_bytes: int | None
    width: int | None
    height: int | None
    format: str | None
    captured_at: datetime | None
    uploaded_at: datetime
    is_favorite: bool
    is_edited: bool
    processing_status: ProcessingStatus
    quality_score: float | None
    analysis_error: str | None
    protected_from_deletion: bool
    quality_metrics: QualityMetricsRead | None = None


class PhotosListResponse(BaseModel):
    items: list[PhotoRead]


class SimilarityGroupItemRead(BaseModel):
    photo: PhotoRead
    similarity_score: float
    rank_in_group: int
    is_recommended_keep: bool


class SimilarPhotoRead(BaseModel):
    photo: PhotoRead
    similarity_score: float
    group_type: GroupType


class SimilarityGroupRead(BaseModel):
    id: UUID
    group_type: GroupType
    anchor_photo_id: UUID | None
    recommended_keep_photo_id: UUID | None
    created_at: datetime
    updated_at: datetime
    items: list[SimilarityGroupItemRead]


class SimilarityGroupsResponse(BaseModel):
    items: list[SimilarityGroupRead]


class SimilarPhotosResponse(BaseModel):
    source_photo_id: UUID
    items: list[SimilarPhotoRead]


class DeletionSuggestionRead(BaseModel):
    id: UUID
    photo: PhotoRead
    group_id: UUID | None
    reason_code: str
    reason_text: str
    confidence: float
    status: SuggestionStatus
    created_at: datetime
    updated_at: datetime


class DeletionSuggestionsResponse(BaseModel):
    items: list[DeletionSuggestionRead]


class DecisionPayload(BaseModel):
    decision_type: DecisionType
    note: str | None = None


class BulkPhotoDeletePayload(BaseModel):
    photo_ids: list[UUID]


class DecisionResponse(BaseModel):
    photo_id: UUID
    decision_type: DecisionType
    protected_from_deletion: bool
    message: str


class SimilarityRebuildResponse(BaseModel):
    message: str


class BulkPhotoDeleteResponse(BaseModel):
    deleted_count: int
    message: str
