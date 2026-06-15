"""initial schema

Revision ID: 0001_init
Revises:
Create Date: 2026-06-06
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "0001_init"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "photos",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("storage_path", sa.String(length=512), nullable=False),
        sa.Column("thumbnail_path", sa.String(length=512), nullable=True),
        sa.Column("mime_type", sa.String(length=100), nullable=True),
        sa.Column("file_size_bytes", sa.Integer(), nullable=True),
        sa.Column("width", sa.Integer(), nullable=True),
        sa.Column("height", sa.Integer(), nullable=True),
        sa.Column("format", sa.String(length=40), nullable=True),
        sa.Column("captured_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("uploaded_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("sha256", sa.String(length=64), nullable=False),
        sa.Column("is_favorite", sa.Boolean(), nullable=False),
        sa.Column("is_edited", sa.Boolean(), nullable=False),
        sa.Column("processing_status", sa.Enum("pending", "processing", "ready", "failed", name="processingstatus"), nullable=False),
        sa.Column("quality_score", sa.Float(), nullable=True),
        sa.Column("analysis_error", sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("sha256"),
    )
    op.create_table(
        "photo_quality_metrics",
        sa.Column("photo_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("blur_score", sa.Float(), nullable=False),
        sa.Column("exposure_score", sa.Float(), nullable=False),
        sa.Column("resolution_score", sa.Float(), nullable=False),
        sa.Column("brisque_score", sa.Float(), nullable=True),
        sa.Column("metadata_json", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("computed_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["photo_id"], ["photos.id"]),
        sa.PrimaryKeyConstraint("photo_id"),
    )
    op.create_table(
        "similarity_groups",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("group_type", sa.Enum("duplicate", "similar", "related", name="grouptype"), nullable=False),
        sa.Column("anchor_photo_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("recommended_keep_photo_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["anchor_photo_id"], ["photos.id"]),
        sa.ForeignKeyConstraint(["recommended_keep_photo_id"], ["photos.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "similarity_group_items",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("group_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("photo_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("similarity_score", sa.Float(), nullable=False),
        sa.Column("rank_in_group", sa.Integer(), nullable=False),
        sa.Column("is_recommended_keep", sa.Boolean(), nullable=False),
        sa.ForeignKeyConstraint(["group_id"], ["similarity_groups.id"]),
        sa.ForeignKeyConstraint(["photo_id"], ["photos.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("group_id", "photo_id", name="uq_group_photo"),
    )
    op.create_table(
        "deletion_suggestions",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("photo_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("group_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("reason_code", sa.String(length=64), nullable=False),
        sa.Column("reason_text", sa.String(length=255), nullable=False),
        sa.Column("confidence", sa.Float(), nullable=False),
        sa.Column("status", sa.Enum("pending", "kept", "ignored", "suggested_delete", name="suggestionstatus"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["group_id"], ["similarity_groups.id"]),
        sa.ForeignKeyConstraint(["photo_id"], ["photos.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "user_decisions",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("photo_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("decision_type", sa.Enum("keep", "suggest_delete", "ignore", name="decisiontype"), nullable=False),
        sa.Column("source", sa.Enum("user", "system_seed", name="decisionsource"), nullable=False),
        sa.Column("note", sa.String(length=255), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["photo_id"], ["photos.id"]),
        sa.PrimaryKeyConstraint("id"),
    )


def downgrade() -> None:
    op.drop_table("user_decisions")
    op.drop_table("deletion_suggestions")
    op.drop_table("similarity_group_items")
    op.drop_table("similarity_groups")
    op.drop_table("photo_quality_metrics")
    op.drop_table("photos")
    sa.Enum(name="processingstatus").drop(op.get_bind(), checkfirst=False)
    sa.Enum(name="grouptype").drop(op.get_bind(), checkfirst=False)
    sa.Enum(name="suggestionstatus").drop(op.get_bind(), checkfirst=False)
    sa.Enum(name="decisiontype").drop(op.get_bind(), checkfirst=False)
    sa.Enum(name="decisionsource").drop(op.get_bind(), checkfirst=False)
