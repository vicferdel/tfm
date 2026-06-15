from __future__ import annotations

import enum
import uuid
from datetime import datetime

from app.db.session import Base
from sqlalchemy import Boolean, DateTime, Enum, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship


class ProcessingStatus(str, enum.Enum):
    pending = "pending"
    processing = "processing"
    ready = "ready"
    failed = "failed"


class GroupType(str, enum.Enum):
    duplicate = "duplicate"
    similar = "similar"
    related = "related"


class SuggestionStatus(str, enum.Enum):
    pending = "pending"
    kept = "kept"
    ignored = "ignored"
    suggested_delete = "suggested_delete"


class DecisionType(str, enum.Enum):
    keep = "keep"
    suggest_delete = "suggest_delete"
    ignore = "ignore"


class DecisionSource(str, enum.Enum):
    user = "user"
    system_seed = "system_seed"


class Photo(Base):
    __tablename__ = "photos"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    original_filename: Mapped[str] = mapped_column(String(255))
    storage_path: Mapped[str] = mapped_column(String(512))
    thumbnail_path: Mapped[str | None] = mapped_column(String(512), nullable=True)
    mime_type: Mapped[str | None] = mapped_column(String(100), nullable=True)
    file_size_bytes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    width: Mapped[int | None] = mapped_column(Integer, nullable=True)
    height: Mapped[int | None] = mapped_column(Integer, nullable=True)
    format: Mapped[str | None] = mapped_column(String(40), nullable=True)
    captured_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    sha256: Mapped[str] = mapped_column(String(64), unique=True)
    is_favorite: Mapped[bool] = mapped_column(Boolean, default=False)
    is_edited: Mapped[bool] = mapped_column(Boolean, default=False)
    processing_status: Mapped[ProcessingStatus] = mapped_column(
        Enum(ProcessingStatus), default=ProcessingStatus.pending
    )
    quality_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    analysis_error: Mapped[str | None] = mapped_column(Text, nullable=True)

    quality_metrics: Mapped["PhotoQualityMetrics | None"] = relationship(
        back_populates="photo", uselist=False, cascade="all, delete-orphan"
    )
    similarity_items: Mapped[list["SimilarityGroupItem"]] = relationship(
        back_populates="photo", cascade="all, delete-orphan"
    )
    suggestions: Mapped[list["DeletionSuggestion"]] = relationship(
        back_populates="photo", cascade="all, delete-orphan"
    )
    decisions: Mapped[list["UserDecision"]] = relationship(
        back_populates="photo", cascade="all, delete-orphan"
    )


class PhotoQualityMetrics(Base):
    __tablename__ = "photo_quality_metrics"

    photo_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("photos.id"), primary_key=True)
    blur_score: Mapped[float] = mapped_column(Float)
    exposure_score: Mapped[float] = mapped_column(Float)
    resolution_score: Mapped[float] = mapped_column(Float)
    brisque_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    metadata_json: Mapped[dict] = mapped_column(JSONB, default=dict)
    computed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    photo: Mapped[Photo] = relationship(back_populates="quality_metrics")


class SimilarityGroup(Base):
    __tablename__ = "similarity_groups"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    group_type: Mapped[GroupType] = mapped_column(Enum(GroupType))
    anchor_photo_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("photos.id"), nullable=True)
    recommended_keep_photo_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("photos.id"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    items: Mapped[list["SimilarityGroupItem"]] = relationship(
        back_populates="group", cascade="all, delete-orphan"
    )
    suggestions: Mapped[list["DeletionSuggestion"]] = relationship(back_populates="group")


class SimilarityGroupItem(Base):
    __tablename__ = "similarity_group_items"
    __table_args__ = (UniqueConstraint("group_id", "photo_id", name="uq_group_photo"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    group_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("similarity_groups.id"))
    photo_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("photos.id"))
    similarity_score: Mapped[float] = mapped_column(Float)
    rank_in_group: Mapped[int] = mapped_column(Integer)
    is_recommended_keep: Mapped[bool] = mapped_column(Boolean, default=False)

    group: Mapped[SimilarityGroup] = relationship(back_populates="items")
    photo: Mapped[Photo] = relationship(back_populates="similarity_items")


class DeletionSuggestion(Base):
    __tablename__ = "deletion_suggestions"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    photo_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("photos.id"))
    group_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("similarity_groups.id"), nullable=True)
    reason_code: Mapped[str] = mapped_column(String(64))
    reason_text: Mapped[str] = mapped_column(String(255))
    confidence: Mapped[float] = mapped_column(Float)
    status: Mapped[SuggestionStatus] = mapped_column(Enum(SuggestionStatus), default=SuggestionStatus.pending)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    photo: Mapped[Photo] = relationship(back_populates="suggestions")
    group: Mapped[SimilarityGroup | None] = relationship(back_populates="suggestions")


class UserDecision(Base):
    __tablename__ = "user_decisions"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    photo_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("photos.id"))
    decision_type: Mapped[DecisionType] = mapped_column(Enum(DecisionType))
    source: Mapped[DecisionSource] = mapped_column(Enum(DecisionSource), default=DecisionSource.user)
    note: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    photo: Mapped[Photo] = relationship(back_populates="decisions")
