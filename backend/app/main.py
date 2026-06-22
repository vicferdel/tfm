from app.api.router import api_router
from app.core.config import settings
from app.db.session import Base, engine
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles


def create_application() -> FastAPI:
    Base.metadata.create_all(bind=engine)

    app = FastAPI(
        title="Photo Similarity MVP",
        version="0.1.0",
        summary="Photo analysis backend for grouping similar images and deletion suggestions.",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_origin_regex=settings.cors_origin_regex,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(api_router, prefix="/api")
    app.mount("/media", StaticFiles(directory=str(settings.media_root)), name="media")
    return app


app = create_application()
