from app.core.config import settings
from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
def healthcheck():
    return {"status": "ok", "service": settings.app_name}


@router.get("/config")
def read_config():
    return {
        "similarity_duplicate_threshold": settings.similarity_duplicate_threshold,
        "similarity_similar_threshold": settings.similarity_similar_threshold,
        "blur_min_score": settings.blur_min_score,
        "quality_delete_margin": settings.quality_delete_margin,
        "enable_brisque": settings.enable_brisque,
        "clip_model_name": settings.clip_model_name,
    }
