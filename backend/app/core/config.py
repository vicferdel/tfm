from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "photo-mvp-backend"
    database_url: str = "postgresql+psycopg://postgres:postgres@postgres:5432/photos"
    redis_url: str = "redis://redis:6379/0"
    qdrant_url: str = "http://qdrant:6333"
    qdrant_collection_name: str = "photo_embeddings"
    upload_dir: str = "./storage/uploads"
    thumbnail_dir: str = "./storage/thumbnails"
    cors_origins: list[str] = Field(default_factory=lambda: ["http://localhost:5173", "capacitor://localhost"])
    clip_model_name: str = "sentence-transformers/clip-ViT-B-32"
    similarity_duplicate_threshold: float = 0.97
    similarity_similar_threshold: float = 0.9
    blur_min_score: float = 80.0
    quality_delete_margin: float = 0.08
    enable_brisque: bool = False
    thumbnail_max_size: int = 720
    qdrant_top_k: int = 20
    embedding_dimension: int = 512
    use_eager_tasks: bool = True

    @property
    def backend_root(self) -> Path:
        return Path(__file__).resolve().parents[2]

    @property
    def media_root(self) -> Path:
        return self.backend_root / "storage"

    @property
    def uploads_path(self) -> Path:
        return self.backend_root / self.upload_dir

    @property
    def thumbnails_path(self) -> Path:
        return self.backend_root / self.thumbnail_dir


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.uploads_path.mkdir(parents=True, exist_ok=True)
    settings.thumbnails_path.mkdir(parents=True, exist_ok=True)
    return settings


settings = get_settings()
