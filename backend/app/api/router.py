from app.api.routes import health, photos, similarity
from fastapi import APIRouter

api_router = APIRouter()
api_router.include_router(health.router, tags=["health"])
api_router.include_router(photos.router, prefix="/photos", tags=["photos"])
api_router.include_router(similarity.router, tags=["similarity"])
